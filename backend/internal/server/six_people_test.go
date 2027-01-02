package server

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math"
	"slices"
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

type seat struct {
	*testClient
	id, token string
}

// table is a room of people with no bots, who must always all be shown the same game, besides what each of them alone may know.
type table struct {
	t     *testing.T
	code  string
	seats []*seat
}

// sit takes a seat, creating the room for the first person.
func (tb *table) sit(client *testClient, name string) {
	tb.t.Helper()
	message := map[string]any{"type": "join", "code": tb.code, "name": name}
	if len(tb.seats) == 0 {
		message["type"] = "create"
	}
	client.send(message)
	joined := client.next("joined")
	tb.code = joined.Code
	tb.seats = append(tb.seats, &seat{client, joined.PlayerID, joined.Token})
	tb.everyoneSees(tb.seats)
}

// everyoneSees reads one message each and insists they are all the same state. What only one of them is told must be about a case of theirs.
func (tb *table) everyoneSees(seats []*seat) *game.State {
	tb.t.Helper()
	var first []byte
	for _, s := range seats {
		data, err := s.readRaw()
		if err != nil {
			tb.t.Fatal(err)
		}
		data = tb.withoutTheirOwn(s, data)
		if first == nil {
			first = data
		} else if !bytes.Equal(first, data) {
			tb.t.Fatalf("two players were told different things:\n%.300s\n%.300s", first, data)
		}
	}
	var r reply
	if err := json.Unmarshal(first, &r); err != nil || r.Type != "state" {
		tb.t.Fatalf("got %q (%s %s, %v), want a state", r.Type, r.Code, r.Message, err)
	}
	return r.State
}

// but lists the seats with one put first, or left out.
func (tb *table) but(id string, putFirst bool) (seats []*seat) {
	for _, s := range tb.seats {
		switch {
		case s.id != id:
			seats = append(seats, s)
		case putFirst:
			seats = append([]*seat{s}, seats...)
		}
	}
	return seats
}

// play makes the next move, and hears from the mover first because only they are told of a refusal.
func (tb *table) play(state *game.State) *game.State {
	tb.t.Helper()
	mover := state.TurnID
	if len(state.Waiting) > 0 {
		mover = state.Waiting[0]
	}
	seats := tb.but(mover, true)
	seats[0].send(personMove(state, mover))
	return tb.everyoneSees(seats)
}

// withoutTheirOwn checks the part of a message that is for one player's eyes, and takes it off.
func (tb *table) withoutTheirOwn(s *seat, data []byte) []byte {
	tb.t.Helper()
	at := bytes.LastIndex(data, []byte(`,"mine":`))
	if at < 0 {
		return data
	}
	var r struct {
		State *game.State `json:"state"`
		Mine  struct {
			game.Mine
			Player game.Player `json:"player"`
		} `json:"mine"`
	}
	if err := json.Unmarshal(data, &r); err != nil {
		tb.t.Fatal(err)
	}
	if r.Mine.Player.ID != s.id {
		tb.t.Fatalf("%s was sent all of %s", s.id, r.Mine.Player.ID)
	}
	for ref := range r.Mine.Evidence {
		theirs := slices.ContainsFunc(r.State.Suits, func(c game.Suit) bool { return c.ID == ref && (c.FromID == s.id || c.ToID == s.id) })
		theirs = theirs || slices.ContainsFunc(r.Mine.Player.Grounds, func(gr game.Ground) bool { return gr.ID == ref })
		if !theirs {
			tb.t.Fatalf("%s was told about %s, which is somebody else's", s.id, ref)
		}
	}
	return append(slices.Clone(data[:at]), '}')
}

func (tb *table) dropAndReturn(s *seat, replacement *testClient) *game.State {
	tb.t.Helper()
	_ = s.ws.CloseNow()
	for _, p := range tb.everyoneSees(tb.but(s.id, false)).Players {
		if p.Connected == (p.ID == s.id) {
			tb.t.Fatalf("%s is shown with connected=%v", p.Name, p.Connected)
		}
	}
	s.testClient = replacement
	s.send(map[string]any{"type": "rejoin", "code": tb.code, "token": s.token})
	if again := s.next("joined"); again.PlayerID != s.id {
		tb.t.Fatal("came back to somebody else's seat")
	}
	return tb.everyoneSees(tb.seats)
}

// Six people play from the lobby to a win. Each of them loses the connection once and comes back to the same seat.
func TestSixPeoplePlayAWholeGame(t *testing.T) {
	const people, turnsBetweenDrops = 6, 5
	t.Parallel()
	limits := DefaultLimits()
	limits.MessageBurst, limits.AddressBurst = math.MaxInt32, math.MaxInt32
	timings := room.DefaultTimings()
	timings.ShowEvery = 0
	web := startServer(t, Config{}, limits, timings)
	tb := &table{t: t}
	for i := range people {
		tb.sit(dial(t, web), fmt.Sprintf("Person %d", i+1))
	}
	seventh := dial(t, web)
	seventh.send(map[string]any{"type": "join", "code": tb.code, "name": "Person 7"})
	seventh.refused("room_full")

	for _, s := range tb.seats[1:] {
		s.send(map[string]any{"type": "setReady", "ready": true})
		tb.everyoneSees(tb.seats)
	}
	tb.seats[0].send(map[string]any{"type": "start"})
	state := tb.everyoneSees(tb.seats)
	dropped := 0
	// People may play as badly as they like. The flag walks to them in the end, five points a round, and the last lap takes two rounds more.
	lastRound := state.Race.Walks + state.Race.Flag/5 + 2
	for ; state.Phase != "over"; state = tb.play(state) {
		if state.Race.Round > lastRound {
			t.Fatalf("no winner by round %d, on turn %d", state.Race.Round, state.TurnNo)
		}
		if dropped < people && state.TurnNo > (dropped+1)*turnsBetweenDrops {
			state = tb.dropAndReturn(tb.seats[dropped], dial(t, web))
			dropped++
		}
	}
	if state.WinnerID == "" || dropped != people {
		t.Fatalf("winner %q after %d dropped connections", state.WinnerID, dropped)
	}
	t.Logf("won on turn %d", state.TurnNo)
}
