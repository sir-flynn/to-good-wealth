package server

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math"
	"testing"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

type seat struct {
	*testClient
	id, token string
}

// table is a room of people with no bots, who must always all be shown the same game.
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

// everyoneSees reads one message each and insists they are all the same state.
func (tb *table) everyoneSees(seats []*seat) *game.State {
	tb.t.Helper()
	var first []byte
	for _, s := range seats {
		data, err := s.readRaw()
		if err != nil {
			tb.t.Fatal(err)
		}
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
	for giveUp := time.Now().Add(2 * time.Minute); state.Phase != "over"; state = tb.play(state) {
		if time.Now().After(giveUp) {
			t.Fatalf("no winner by turn %d", state.TurnNo)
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
