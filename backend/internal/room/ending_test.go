package room

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// everMessage hands over every message a client was ever sent.
func (c *fakeClient) everMessage() []string {
	c.mu.Lock()
	defer c.mu.Unlock()
	return slices.Clone(c.raw)
}

// nearTheEnd starts a game with this many rounds left, counting the one it is in.
func nearTheEnd(t *testing.T, left int) (host, guest *Session, hostView, guestView *fakeClient) {
	t.Helper()
	timings := DefaultTimings()
	timings.ShowEvery = 0 // nothing is held back, so every change is told at once
	host, guest, hostView, guestView = table(t, NewManager(timings, 5))
	must(t, host.Start())
	must(t, host.room.locked(func() error { // since the clocks are running by now
		host.room.game.State().Closing = &game.Closing{Left: left, Total: 11}
		return nil
	}))
	return host, guest, hostView, guestView
}

// While the standings are sealed, no message to anybody may hold somebody else's points or their place, whatever the page would show.
func TestSealedStandingsReachNobody(t *testing.T) {
	host, guest, hostView, guestView := nearTheEnd(t, 2)
	current, _ := inTurn(host, guest, hostView)
	before := len(hostView.everMessage())
	must(t, current.Act(game.Action{Type: "roll", Dice: 1}))
	back := &fakeClient{}
	_, err := host.room.manager.Rejoin(hostView.state().Code, guestView.token, back)
	must(t, err)

	sealed := 0
	for _, seat := range []struct {
		id       string
		messages []string
	}{{host.playerID, hostView.everMessage()[before:]}, {guest.playerID, back.everMessage()}} {
		for _, raw := range seat.messages {
			var m stateMessage
			must(t, json.Unmarshal([]byte(raw), &m))
			if m.State == nil {
				continue
			}
			sealed++
			if len(m.State.Scores) != 0 || m.Mine == nil || m.Mine.Score == nil || m.Mine.Score.PlayerID != seat.id {
				t.Fatalf("%s was sent %+v on the table and %+v in private", seat.id, m.State.Scores, m.Mine)
			}
			if n := strings.Count(raw, `"dreamWorth"`); n != 1 { // which is in every score, and nowhere else
				t.Fatalf("%s was sent %d scores", seat.id, n)
			}
		}
	}
	if sealed < 2 {
		t.Fatalf("only %d messages to look at", sealed)
	}
}

// overAt waits for the clocks to play a game out.
func overAt(t *testing.T, view *fakeClient) {
	t.Helper()
	for range 200 {
		if view.state().Phase == "over" {
			return
		}
		time.Sleep(10 * time.Second)
		synctest.Wait()
	}
	t.Fatal("nobody can finish it without the players")
}

func TestNobodyIsKeptWaitingAtTheEnd(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := nearTheEnd(t, 1)
		overAt(t, view)
		if len(view.state().Result.Watching) != 2 {
			t.Fatalf("shown to %v", view.state().Result.Watching)
		}
		must(t, host.Act(game.Action{Type: "watched"}))
		if host.Rematch() == nil || host.Act(game.Action{Type: "carryOn"}) == nil {
			t.Fatal("somebody was taken out of the finale")
		}
		time.Sleep(91 * time.Second)
		synctest.Wait()
		if len(view.state().Result.Watching) != 0 {
			t.Fatal("the table still waits for a page that never said it had finished")
		}
		must(t, host.Act(game.Action{Type: "carryOn"}))
		time.Sleep(50 * time.Second)
		synctest.Wait()
		if view.state().Encore != nil {
			t.Fatal("Ben had time left to answer")
		}
		time.Sleep(11 * time.Second)
		synctest.Wait()
		if view.state().Encore == nil || !view.player(guest.playerID).Resting || view.player(host.playerID).Resting {
			t.Fatal("the table should play on, with Ben played for")
		}
		must(t, host.room.locked(func() error {
			host.room.game.State().TurnID = guest.playerID
			host.room.commit()
			return nil
		}))
		time.Sleep(30 * time.Second)
		synctest.Wait()
		if view.state().TurnID == guest.playerID && view.state().Phase == "roll" {
			t.Fatal("everybody waits for somebody who is resting")
		}
		must(t, guest.Act(game.Action{Type: "carryOn"}))
		if view.player(guest.playerID).Resting {
			t.Fatal("Ben asked to join in")
		}
		must(t, host.Act(game.Action{Type: "stopHere"}))
		must(t, host.Rematch())
		if view.state().Result != nil || view.state().Phase != "lobby" {
			t.Fatal("a rematch starts clean")
		}
	})
}

func TestLosingTheConnectionHoldsUpNobodyAtTheEnd(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := nearTheEnd(t, 1)
		overAt(t, view)
		must(t, host.Act(game.Action{Type: "watched"}))
		guest.Disconnect()
		must(t, host.Act(game.Action{Type: "carryOn"}))
		if view.state().Encore == nil {
			t.Fatal("there is nobody left to ask")
		}
	})
}
