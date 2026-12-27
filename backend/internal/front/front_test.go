package front

import (
	"context"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/sir-flynn/to-good-wealth/backend/internal/originkey"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
	"github.com/sir-flynn/to-good-wealth/backend/internal/server"
	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

const key = "key-key-key-key-key-key-key-key-key-"

// machine is a front desk with two real game servers behind it.
type machine struct {
	t       *testing.T
	root    string
	web     *httptest.Server
	servers map[slot.Slot]*httptest.Server
	control map[slot.Slot]string
	desk    *sockets
}

func start(t *testing.T) *machine { return startWith(t, DefaultLimits(), server.DefaultLimits()) }

func startWith(t *testing.T, limits Limits, behind server.Limits) *machine {
	root, err := os.MkdirTemp("", "front")
	must(t, err)
	t.Cleanup(func() { _ = os.RemoveAll(root) }) // Windows holds on to folders that a server has open
	m := &machine{t: t, root: root, servers: map[slot.Slot]*httptest.Server{}, control: map[slot.Slot]string{}}
	keys, err := originkey.Parse(key)
	must(t, err)
	addresses := map[slot.Slot]string{}
	for _, place := range []slot.Slot{slot.A, slot.B} {
		page := filepath.Join(m.root, string(place), "page")
		must(t, os.MkdirAll(filepath.Join(page, "assets"), 0o755))
		must(t, os.WriteFile(filepath.Join(page, "index.html"), []byte("page "+place), 0o644))
		must(t, os.WriteFile(filepath.Join(page, "assets", string(place)+".js"), []byte("script "+place), 0o644))
		must(t, os.WriteFile(filepath.Join(page, "both.txt"), []byte("both "+place), 0o644))
		config := server.Config{StaticDir: page, OriginKeys: keys, TrustedProxies: 1, MaxRooms: 5, Slot: place}
		s, err := server.New(config, behind, room.NewManager(room.DefaultTimings(), 5).In(place))
		must(t, err)
		web := httptest.NewServer(s)
		control, err := net.Listen("tcp", "127.0.0.1:0")
		must(t, err)
		ctx, cancel := context.WithCancel(context.Background())
		go s.ServeControl(ctx, control)
		t.Cleanup(func() {
			cancel()
			s.Shutdown(ctx)
			web.Close()
		})
		m.servers[place], m.control[place] = web, control.Addr().String()
		addresses[place] = web.Listener.Addr().String()
	}
	m.open(slot.A)
	d := newDesk(Config{Root: m.root, Servers: addresses, Proxies: 1, Limits: limits})
	m.desk = d.sockets
	desk := originkey.Require(keys, d)
	m.web = httptest.NewServer(desk)
	t.Cleanup(m.web.Close)
	return m
}

// open makes a slot the current one.
func (m *machine) open(place slot.Slot) {
	must(m.t, os.WriteFile(filepath.Join(m.root, "current"), []byte(place+"\n"), 0o644))
}

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func (m *machine) get(path string) (int, string) {
	m.t.Helper()
	r, err := http.NewRequest(http.MethodGet, m.web.URL+path, nil)
	must(m.t, err)
	r.Header.Set(originkey.Header, key)
	response, err := http.DefaultClient.Do(r)
	must(m.t, err)
	defer response.Body.Close()
	body, err := io.ReadAll(response.Body)
	must(m.t, err)
	return response.StatusCode, string(body)
}

func TestEverybodyGetsTheRightPage(t *testing.T) {
	m := start(t)
	m.open(slot.B)
	for path, want := range map[string]string{
		"/":            "page b",
		"/privacy":     "page b",
		"/play/AAAAA":  "page a", // this room is on the older release
		"/play/zzzzz":  "page b",
		"/play/what":   "page b",
		"/both.txt":    "both b",
		"/assets/a.js": "script a", // only the older release still has it
		"/assets/b.js": "script b",
		"/healthz":     "ok\n",
	} {
		if status, body := m.get(path); status != 200 || body != want {
			t.Errorf("%s: %d %q, want %q", path, status, body, want)
		}
	}
	for _, path := range []string{"/assets/c.js", "/a/page/index.html.bak"} {
		if status, _ := m.get(path); status != 404 {
			t.Errorf("%s: %d", path, status)
		}
	}
}

func TestOnceTheOlderReleaseHasClosedTheCurrentOneAnswers(t *testing.T) {
	m := start(t)
	m.open(slot.B)
	m.servers[slot.A].Close()
	if status, body := m.get("/play/AAAAA"); status != 200 || body != "page b" {
		t.Errorf("got %d %q", status, body)
	}
	c := m.dial("AAAAA")
	c.send(map[string]string{"type": "rejoin", "code": "AAAAA", "token": "x"})
	if got := c.next("error"); got.Code != "no_room" {
		t.Errorf("got %+v", got)
	}
	m.servers[slot.B].Close()
	if status, _ := m.get("/"); status != 502 {
		t.Errorf("with nobody behind it: %d", status)
	}
}

func TestTheKeyIsStillNeeded(t *testing.T) {
	m := start(t)
	response, err := http.Get(m.web.URL)
	must(t, err)
	response.Body.Close()
	if response.StatusCode != http.StatusForbidden {
		t.Errorf("got %d", response.StatusCode)
	}
}

type message struct {
	Type, Code, Token, Message string
	State                      *struct {
		Phase   string
		Players []struct{ Name string }
	}
}

type player struct {
	t  *testing.T
	ws *websocket.Conn
}

func (m *machine) dial(code string) *player { return m.dialFrom("203.0.113.9", code) }

func (m *machine) dialFrom(address, code string) *player {
	m.t.Helper()
	ws, _, err := m.tryFrom(address, code)
	must(m.t, err)
	ws.SetReadLimit(1 << 20)
	m.t.Cleanup(func() { _ = ws.CloseNow() })
	return &player{m.t, ws}
}

func (m *machine) tryFrom(address, code string) (*websocket.Conn, *http.Response, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	header := http.Header{originkey.Header: {key}, "Origin": {m.web.URL}, "X-Forwarded-For": {address}}
	return websocket.Dial(ctx, m.web.URL+"/ws?room="+code, &websocket.DialOptions{HTTPHeader: header})
}

func (m *machine) refusedFrom(address string) int {
	m.t.Helper()
	ws, response, err := m.tryFrom(address, "")
	if err == nil {
		_ = ws.CloseNow()
		return http.StatusSwitchingProtocols
	}
	return response.StatusCode
}

// freed waits until this many sockets are open at the desk.
func (m *machine) freed(open int) {
	m.t.Helper()
	for range 1000 {
		m.desk.mu.Lock()
		total := m.desk.total
		m.desk.mu.Unlock()
		if total == open {
			return
		}
		time.Sleep(10 * time.Millisecond)
	}
	m.t.Fatalf("the desk never had %d sockets", open)
}

func (p *player) send(body any) {
	p.t.Helper()
	data, err := json.Marshal(body)
	must(p.t, err)
	must(p.t, p.ws.Write(context.Background(), websocket.MessageText, data))
}

func (p *player) next(kind string) (m message) {
	p.t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	for m.Type != kind {
		m = message{}
		_, data, err := p.ws.Read(ctx)
		must(p.t, err)
		must(p.t, json.Unmarshal(data, &m))
	}
	return m
}

func (m *machine) tell(place slot.Slot, path, body string) string {
	m.t.Helper()
	var response *http.Response
	var err error
	if body == "" {
		response, err = http.Get("http://" + m.control[place] + path)
	} else {
		response, err = http.Post("http://"+m.control[place]+path, "application/json", strings.NewReader(body))
	}
	must(m.t, err)
	defer response.Body.Close()
	data, err := io.ReadAll(response.Body)
	must(m.t, err)
	if response.StatusCode >= 300 {
		m.t.Fatalf("%s: %d %s", path, response.StatusCode, data)
	}
	return string(data)
}

func TestAGamePlaysOnThroughARelease(t *testing.T) {
	m := start(t)
	ada := m.dial("")
	ada.send(map[string]string{"type": "create", "name": "Ada"})
	seat := ada.next("joined")
	if slot.Of(seat.Code) != slot.A {
		t.Fatalf("the first room is %s", seat.Code)
	}

	m.open(slot.B)
	m.tell(slot.A, "/retire", `{"to":"`+m.control[slot.B]+`"}`)
	ada.send(map[string]string{"type": "addBot"}) // the same connection goes on working
	ada.next("state")
	ben := m.dial(seat.Code) // and an invitation leads to the same table
	ben.send(map[string]string{"type": "join", "code": seat.Code, "name": "Ben"})
	ben.next("joined")
	again := m.dial(seat.Code)
	again.send(map[string]string{"type": "rejoin", "code": seat.Code, "token": seat.Token})
	again.next("joined")

	cleo := m.dial("")
	cleo.send(map[string]string{"type": "create", "name": "Cleo"})
	if other := cleo.next("joined"); slot.Of(other.Code) != slot.B {
		t.Fatalf("a new room opened on the older release: %s", other.Code)
	}
	eve := m.dial("A2222") // which is where the older release is
	eve.send(map[string]string{"type": "create", "name": "Eve"})
	if got := eve.next("error"); got.Code != "not_allowed" {
		t.Errorf("the older release opened a room: %+v", got)
	}
	if got := m.tell(slot.A, "/activity", ""); !strings.Contains(got, `"rooms":1`) {
		t.Errorf("the older release says %s", got)
	}
	m.tell(slot.A, "/warn", `{"message":"Ten minutes left."}`)
	if got := ben.next("error"); got.Code != "closing" || got.Message != "Ten minutes left." {
		t.Errorf("got %+v", got)
	}
	late := m.dial(seat.Code)
	late.send(map[string]string{"type": "rejoin", "code": seat.Code, "token": seat.Token})
	if got := late.next("error"); got.Code != "closing" {
		t.Errorf("somebody who came back was told %+v", got)
	}
}

func TestSocketsAreCountedForBothReleasesTogether(t *testing.T) {
	m := startWith(t, Limits{Sockets: 5, PerAddress: 2}, server.DefaultLimits())
	first, second := m.dialFrom("203.0.113.1", "A2222"), m.dialFrom("203.0.113.1", "Z2222")
	if status := m.refusedFrom("203.0.113.1"); status != http.StatusTooManyRequests {
		t.Errorf("a third socket from one address: %d", status)
	}
	m.dialFrom("203.0.113.2", "")
	m.dialFrom("203.0.113.3", "")
	m.dialFrom("203.0.113.4", "")
	if status := m.refusedFrom("203.0.113.5"); status != http.StatusServiceUnavailable {
		t.Errorf("a sixth socket: %d", status)
	}
	_ = first.ws.CloseNow()
	_ = second.ws.CloseNow()
	m.freed(3)
	m.dialFrom("203.0.113.1", "")
}

// A visitor who never hangs up must not keep a place that the game server has already given away.
func TestTheDeskHangsUpWhenTheGameDoes(t *testing.T) {
	behind := server.DefaultLimits()
	behind.JoinWithin = 50 * time.Millisecond
	m := startWith(t, DefaultLimits(), behind)
	conn, err := net.Dial("tcp", m.web.Listener.Addr().String())
	must(t, err)
	defer conn.Close()
	_, err = io.WriteString(conn, "GET /ws HTTP/1.1\r\nHost: game\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n"+
		"Sec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nX-Origin-Key: "+key+"\r\n\r\n")
	must(t, err)
	m.freed(1) // it has arrived
	m.freed(0)
}
