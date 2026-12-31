package room

import (
	"slices"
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

// The points are on the table to the last turn, and everybody is sent the same ones.
func TestEverybodySeesThePointsInTheLastLap(t *testing.T) {
	host, guest, hostView, guestView := nearTheEnd(t, 1)
	current, _ := inTurn(host, guest, hostView)
	must(t, current.Act(game.Action{Type: "roll", Dice: 1}))
	mine, theirs := hostView.state().Scores, guestView.state().Scores
	if len(mine) != 2 || !slices.Equal(mine, theirs) {
		t.Fatalf("one sees %+v and the other %+v", mine, theirs)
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
