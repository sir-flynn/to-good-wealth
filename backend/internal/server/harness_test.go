package server

import (
	"context"
	"encoding/json"
	"net"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

const patience = 10 * time.Second

type reply struct {
	Type, Code, Message, PlayerID, Token string
	State                                *game.State
}

type testClient struct {
	t  *testing.T
	ws *websocket.Conn
}

func startServer(t *testing.T, config Config, limits Limits, timings room.Timings) *httptest.Server {
	t.Helper()
	config.MaxRooms = max(config.MaxRooms, 10)
	s, err := New(config, limits, room.NewManager(timings, config.MaxRooms))
	if err != nil {
		t.Fatal(err)
	}
	web := httptest.NewServer(s)
	t.Cleanup(func() {
		ctx, cancel := context.WithTimeout(context.Background(), patience)
		defer cancel()
		s.Shutdown(ctx)
		web.Close()
	})
	return web
}

func defaultServer(t *testing.T) *httptest.Server {
	return startServer(t, Config{}, DefaultLimits(), room.DefaultTimings())
}

func tryDial(web *httptest.Server, header http.Header) (*websocket.Conn, *http.Response, error) {
	return dialWith(web, &websocket.DialOptions{
		HTTPHeader: header, CompressionMode: websocket.CompressionNoContextTakeover,
	})
}

func dialWith(web *httptest.Server, options *websocket.DialOptions) (*websocket.Conn, *http.Response, error) {
	ctx, cancel := context.WithTimeout(context.Background(), patience)
	defer cancel()
	return websocket.Dial(ctx, web.URL+"/ws", options)
}

func dial(t *testing.T, web *httptest.Server) *testClient {
	t.Helper()
	ws, _, err := tryDial(web, nil)
	if err != nil {
		t.Fatal(err)
	}
	ws.SetReadLimit(1 << 20)
	t.Cleanup(func() { _ = ws.CloseNow() })
	return &testClient{t, ws}
}

func (c *testClient) send(message any) {
	c.t.Helper()
	data, err := json.Marshal(message)
	if err != nil {
		c.t.Fatal(err)
	}
	ctx, cancel := context.WithTimeout(context.Background(), patience)
	defer cancel()
	if err := c.ws.Write(ctx, websocket.MessageText, data); err != nil {
		c.t.Fatal(err)
	}
}

func (c *testClient) readRaw() ([]byte, error) {
	ctx, cancel := context.WithTimeout(context.Background(), patience)
	defer cancel()
	_, data, err := c.ws.Read(ctx)
	return data, err
}

func (c *testClient) read() (reply, error) {
	var r reply
	data, err := c.readRaw()
	if err == nil {
		err = json.Unmarshal(data, &r)
	}
	return r, err
}

func (c *testClient) next(kind string) reply {
	c.t.Helper()
	r, err := c.read()
	if err != nil {
		c.t.Fatal(err)
	}
	if r.Type != kind {
		c.t.Fatalf("got %q (%s %s), want %q", r.Type, r.Code, r.Message, kind)
	}
	return r
}

func (c *testClient) refused(code string) {
	c.t.Helper()
	if r := c.next("error"); r.Code != code || r.Message == "" {
		c.t.Fatalf("got error %q %q, want %q", r.Code, r.Message, code)
	}
}

func (c *testClient) closedWith(status websocket.StatusCode) {
	c.t.Helper()
	for {
		if _, err := c.read(); err != nil {
			if got := websocket.CloseStatus(err); got != status {
				c.t.Fatalf("closed with %v (%v), want %v", got, err, status)
			}
			return
		}
	}
}

func (c *testClient) create(name string) (joined reply, state *game.State) {
	c.t.Helper()
	c.send(map[string]any{"type": "create", "name": name})
	return c.next("joined"), c.next("state").State
}

func listen(t *testing.T) (net.Listener, string) {
	t.Helper()
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	return listener, listener.Addr().String()
}

// spacesFor counts the spaces of the outer ring that hold a dream.
func spacesFor(state *game.State, dreamID string) (n int) {
	for _, space := range state.Outer {
		if space.DreamID == dreamID {
			n++
		}
	}
	return n
}

// unseatedDreams are the dreams in the catalogue that no space holds.
func unseatedDreams(state *game.State) (ids []string) {
	for _, dream := range state.Dreams {
		if spacesFor(state, dream.ID) == 0 {
			ids = append(ids, dream.ID)
		}
	}
	return ids
}
