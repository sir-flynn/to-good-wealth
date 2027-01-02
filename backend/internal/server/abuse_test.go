package server

import (
	"context"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

func TestBadMessages(t *testing.T) {
	client := dial(t, defaultServer(t))
	for _, message := range []any{
		"hello", 7, nil, map[string]any{"type": "dance"}, map[string]any{"type": "roll", "dice": 1},
		map[string]any{"type": "create", "name": " \x00 "},
	} {
		client.send(message)
		if r := client.next("error"); r.Code != "bad_request" && r.Code != "not_allowed" {
			t.Errorf("%v: got %s", message, r.Code)
		}
	}
	client.create("Ada")
	for _, message := range []any{
		map[string]any{"type": "dance"}, map[string]any{"type": "roll", "dice": -1},
		map[string]any{"type": "borrow", "amount": 1e12}, map[string]any{"type": "borrow", "amount": 1.5},
	} {
		client.send(message)
		client.refused("bad_request")
	}
	client.send(map[string]any{"type": "create", "name": "Ada"})
	client.refused("not_allowed")
	client.send(map[string]any{"type": "create", "name": strings.Repeat("a", 5000)})
	client.closedWith(websocket.StatusMessageTooBig)
}

func TestMessageRateLimit(t *testing.T) {
	limits := DefaultLimits()
	limits.MessageBurst, limits.MessagesPerS, limits.MaxStrikes = 3, 0.001, 2
	client := dial(t, startServer(t, Config{}, limits, room.DefaultTimings()))
	for _, want := range []string{"not_allowed", "not_allowed", "not_allowed", "rate_limited", "rate_limited"} {
		client.send(map[string]any{"type": "done"})
		client.refused(want)
	}
	client.send(map[string]any{"type": "done"})
	client.closedWith(websocket.StatusPolicyViolation)
}

// Every change of dream has every player's screen build a model, so flicking between two is held back well below the message limit.
func TestDreamRateLimit(t *testing.T) {
	limits := DefaultLimits()
	limits.DreamsPerS = 0.001
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	host, guest := dial(t, web), dial(t, web)
	joined, _ := host.create("Ada")
	guest.send(map[string]any{"type": "join", "code": joined.Code, "name": "Ben"})
	guest.next("joined")
	state := guest.next("state").State
	host.next("state")
	unseated := unseatedDreams(state)

	for i := range int(limits.MessageBurst) - 1 {
		host.send(map[string]any{"type": "setDream", "dreamId": unseated[i%2]})
		if i >= int(limits.DreamBurst) {
			host.refused("rate_limited")
			continue
		}
		if got := guest.next("state").State.Players[0].DreamID; got != unseated[i%2] {
			t.Fatalf("change %d: the guest sees %s", i, got)
		}
		host.next("state")
	}
}

func TestChoosingTheSameDreamAgainTellsNobody(t *testing.T) {
	host := dial(t, defaultServer(t))
	_, state := host.create("Ada")
	host.send(map[string]any{"type": "setDream", "dreamId": state.Players[0].DreamID})
	host.send(map[string]any{"type": "setDream", "dreamId": "castle"})
	host.refused("not_allowed") // and no state before it
}

func TestAddressLimits(t *testing.T) {
	limits := DefaultLimits()
	limits.ConnsPerIP, limits.CreateBurst, limits.CreatesPerS = 2, 1, 0.001
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	first, second := dial(t, web), dial(t, web)
	first.create("Ada")
	second.send(map[string]any{"type": "create", "name": "Ben"})
	second.refused("rate_limited")

	if _, response, err := tryDial(web, nil); err == nil || response.StatusCode != http.StatusTooManyRequests {
		t.Fatalf("third connection: %v", err)
	}
	_ = second.ws.Close(websocket.StatusNormalClosure, "")
	for giveUp := time.Now().Add(patience); ; time.Sleep(5 * time.Millisecond) {
		if ws, _, err := tryDial(web, nil); err == nil {
			_ = ws.CloseNow()
			break
		}
		if time.Now().After(giveUp) {
			t.Fatal("a closed connection still counts")
		}
	}
}

// Several connections from one address share a budget, and one that uses it up is refused without being cut off.
func TestAddressMessageLimit(t *testing.T) {
	limits := DefaultLimits()
	limits.AddressBurst, limits.AddressPerS, limits.MaxStrikes = 3, 0.001, 0
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	first, second := dial(t, web), dial(t, web)
	for range 3 {
		first.send(map[string]any{"type": "done"})
		first.refused("not_allowed")
	}
	for range 2 {
		second.send(map[string]any{"type": "done"})
		second.refused("rate_limited")
	}
}

func TestSeatedPlayerCanMoveWhileANeighbourFloods(t *testing.T) {
	limits := DefaultLimits()
	limits.AddressBurst, limits.AddressPerS = 1, 0.001
	limits.SeatBurst, limits.SeatPerS = 2, 0.001
	web := startServer(t, Config{}, limits, room.DefaultTimings())
	player, flooder := dial(t, web), dial(t, web)
	player.create("Ada") // spends the shared budget
	flooder.send(map[string]any{"type": "done"})
	flooder.refused("rate_limited")
	for range 2 {
		player.send(map[string]any{"type": "addBot"})
		player.next("state")
	}
	player.send(map[string]any{"type": "addBot"})
	player.refused("rate_limited")
}

// One player flicking between two pieces must not have the server send the whole table every change.
func TestFlurryOfChangesIsCombined(t *testing.T) {
	timings := room.DefaultTimings()
	timings.ShowBurst, timings.ShowEvery = 3, 200*time.Millisecond // two arrivals and one change
	web := startServer(t, Config{}, DefaultLimits(), timings)
	host, guest := dial(t, web), dial(t, web)
	joined, state := host.create("Ada")
	guest.send(map[string]any{"type": "join", "code": joined.Code, "name": "Ben"})
	guest.next("joined")
	guest.next("state")
	pieces := []string{"yacht", "jet"}
	const changes = 15
	for i := range changes {
		host.send(map[string]any{"type": "setPiece", "piece": pieces[i%2], "colour": state.Players[0].Colour})
	}
	last := pieces[(changes-1)%2]
	time.Sleep(3 * timings.ShowEvery)
	host.send(map[string]any{"type": "addBot"})
	for updates := 1; ; updates++ {
		seen := guest.next("state").State
		if len(seen.Players) < 3 {
			continue
		}
		if seen.Players[0].Piece != last {
			t.Fatalf("the table ended on %s, want %s", seen.Players[0].Piece, last)
		}
		if updates > 5 {
			t.Fatalf("%d updates for %d quick changes", updates, changes)
		}
		return
	}
}

func TestOrigins(t *testing.T) {
	config := Config{AllowedOrigins: []string{"https://togoodwealth.com"}}
	web := startServer(t, config, DefaultLimits(), room.DefaultTimings())
	allowed := map[string]bool{
		web.URL: true, "https://togoodwealth.com": true, "http://togoodwealth.com": false,
		"https://evil.example": false, "https://togoodwealth.com.evil.example": false,
		devOrigin: false, "null": false,
	}
	for origin, want := range allowed {
		ws, response, err := tryDial(web, http.Header{"Origin": {origin}})
		if (err == nil) != want {
			t.Errorf("origin %s: %v", origin, err)
		}
		if err == nil {
			_ = ws.CloseNow()
		} else if response.StatusCode != http.StatusForbidden {
			t.Errorf("origin %s: status %d", origin, response.StatusCode)
		}
	}
}

func TestSlowClientDoesNotHoldUpTheRoom(t *testing.T) {
	limits := DefaultLimits()
	limits.SendQueue, limits.MessageBurst, limits.DreamBurst = 4, 1e6, 1e6
	limits.AddressBurst = 1e6
	limits.WriteTimeout = time.Second // states never fill its queue, so this is what ends it
	timings := room.DefaultTimings()
	timings.ShowEvery = 0
	web := startServer(t, Config{}, limits, timings)
	ws, _, err := dialWith(web, nil) // uncompressed, to fill the network buffers sooner
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = ws.CloseNow() })
	host, slow := dial(t, web), &testClient{t, ws}
	joined, state := host.create("Ada")
	slow.send(map[string]any{"type": "join", "code": joined.Code, "name": "Ben"}) // and never reads again
	host.next("state")

	for sent := 0; ; sent++ {
		if sent > 20_000 {
			t.Fatal("the slow client was never dropped")
		}
		started := time.Now()
		dream := state.Dreams[0].ID
		if dream == state.Players[0].DreamID {
			dream = state.Dreams[1].ID // choosing the same one again would show nothing
		}
		host.send(map[string]any{"type": "setDream", "dreamId": dream})
		state = host.next("state").State
		if waited := time.Since(started); waited > 2*time.Second {
			t.Fatalf("the room stalled for %v", waited)
		}
		if !state.Players[1].Connected {
			return
		}
	}
}

func TestShutdownSaysGoodbye(t *testing.T) {
	s, err := New(Config{}, DefaultLimits(), room.NewManager(room.DefaultTimings(), 1))
	if err != nil {
		t.Fatal(err)
	}
	ctx, stop := context.WithCancel(context.Background())
	listener, address := listen(t)
	done := make(chan error, 1)
	go func() { done <- s.Serve(ctx, listener) }()

	ws, _, err := websocket.Dial(context.Background(), "ws://"+address+"/ws", nil)
	if err != nil {
		t.Fatal(err)
	}
	ws.SetReadLimit(1 << 20)
	client := &testClient{t, ws}
	client.create("Ada")
	stop()
	client.closedWith(websocket.StatusServiceRestart)
	select {
	case err := <-done:
		if err != nil {
			t.Fatal(err)
		}
	case <-time.After(patience):
		t.Fatal("never stopped")
	}
}
