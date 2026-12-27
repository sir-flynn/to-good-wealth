package room

import (
	"slices"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// inTurn returns the session whose turn it is, then the other one.
func inTurn(host, guest *Session, view *fakeClient) (current, other *Session) {
	if view.state().TurnID == host.playerID {
		return host, guest
	}
	return guest, host
}

func TestConnectedPlayerHasThreeMinutes(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, _, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		if want := time.Now().Add(3 * time.Minute).UnixMilli(); view.state().Deadline != want {
			t.Fatalf("deadline %d, want %d", view.state().Deadline, want)
		}
		time.Sleep(3*time.Minute - time.Second)
		synctest.Wait()
		if view.state().LastRoll != nil {
			t.Fatal("moved too early")
		}
		time.Sleep(2 * time.Second)
		synctest.Wait()
		if view.state().LastRoll == nil {
			t.Fatal("never moved for the idle player")
		}
	})
}

func TestPlayingOnlyBotsIsNotRushed(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.AddBot())
		must(t, host.Start())
		must(t, guest.Leave())
		must(t, host.room.locked(func() error {
			host.room.game.State().TurnID = host.playerID
			host.room.commit()
			return nil
		}))
		if left := time.Until(time.UnixMilli(view.state().Deadline)); left != 10*time.Minute {
			t.Fatalf("%v to move with nobody waiting", left)
		}
	})
}

func TestActingInTimeRestartsTheClock(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		current, _ := inTurn(host, guest, view)
		time.Sleep(3*time.Minute - time.Second)
		must(t, current.Act(current.room.game.IdleAction(current.playerID)))
		before := view.state()
		time.Sleep(3*time.Minute - 10*time.Second)
		synctest.Wait()
		if view.state() != before {
			t.Fatal("a stale turn alarm moved for a player with time left")
		}
	})
}

func TestAbsentPlayerHasTwentySeconds(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, hostView, guestView := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		current, _ := inTurn(host, guest, hostView)
		view := hostView
		if current == host {
			view = guestView
		}
		current.Disconnect()
		time.Sleep(19 * time.Second)
		synctest.Wait()
		if view.state().LastRoll != nil {
			t.Fatal("moved too early")
		}
		time.Sleep(2 * time.Second)
		synctest.Wait()
		if view.state().LastRoll == nil {
			t.Fatal("never moved for the absent player")
		}
	})
}

func TestGamePausesWhileNobodyIsConnected(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, guest, view, _ := table(t, m)
		must(t, host.Start())
		guest.Disconnect()
		host.Disconnect()
		time.Sleep(5 * time.Minute)
		back := &fakeClient{}
		_, err := m.Rejoin(view.state().Code, view.token, back)
		must(t, err)
		if back.state().LastRoll != nil {
			t.Fatal("the game went on without anyone")
		}
		if back.state().Deadline <= time.Now().UnixMilli() {
			t.Fatal("the clock did not restart on return")
		}
	})
}

// Every human here is idle, so the bots should win a whole game on the real timings.
func TestBotsPlayAWholeGame(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		timings := DefaultTimings()
		timings.Idle = 1000 * time.Hour
		m := NewManager(timings, 5)
		view := &fakeClient{}
		host, err := m.Create("Ada", view, func() {})
		must(t, err)
		for range 3 {
			must(t, host.AddBot())
		}
		must(t, host.Start())
		for minutes := 0; view.state().Phase != "over"; minutes += 10 {
			if minutes > 48*60 {
				t.Fatalf("no winner by turn %d", view.state().TurnNo)
			}
			time.Sleep(10 * time.Minute)
			synctest.Wait()
		}
		must(t, host.Rematch())
		if view.state().Phase != "lobby" || len(view.state().Players) != 4 {
			t.Fatalf("rematch: phase %s, %d players", view.state().Phase, len(view.state().Players))
		}
	})
}

// The interface hides a card until the piece has arrived, so a bot must leave time to read it after that.
func TestBotCardsCanBeReadOnceThePieceArrives(t *testing.T) {
	for _, bots := range []int{1, 4} {
		synctest.Test(t, func(t *testing.T) {
			view := &fakeClient{}
			timings := DefaultTimings()
			timings.TurnAlone = 90 * time.Second // Ada never moves, and it is the bots that are watched
			host, err := NewManager(timings, 5).Create("Ada", view, func() {})
			must(t, err)
			for range bots {
				must(t, host.AddBot())
			}
			must(t, host.Start())
			var card, seq = "", 0
			var arrives, shown time.Time
			seen := 0
			for range 60 * 60 * 20 { // an hour of play, looking twenty times a second
				time.Sleep(50 * time.Millisecond)
				synctest.Wait()
				state := view.state()
				if throw := state.LastRoll; throw != nil && throw.Seq != seq {
					seq, arrives = throw.Seq, time.Now().Add(throw.TravelTime())
				}
				id := ""
				if state.Card != nil {
					id = state.Card.ID
				}
				if id == card {
					continue
				}
				if card != "" {
					if read := time.Since(shown); read < time.Second {
						t.Fatalf("%d bots: a card could be read for only %v", bots, read)
					}
					seen++
				}
				card, shown = id, time.Now()
				if arrives.After(shown) {
					shown = arrives
				}
			}
			if seen < 20 {
				t.Fatalf("only %d cards seen", seen)
			}
		})
	}
}

func TestAnEmptyChairSlowsTheTableOnlyOnce(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		guest.Disconnect()
		started := time.Now()
		turns := 0
		for turns < 20 {
			synctest.Wait()
			state := view.state()
			mine := false
			var move game.Action
			must(t, host.room.locked(func() error {
				if mine = slices.Contains(host.room.game.Pending(), host.playerID); mine {
					move = host.room.game.IdleAction(host.playerID)
				}
				return nil
			}))
			if !mine {
				time.Sleep(100 * time.Millisecond)
				continue
			}
			must(t, host.Act(move))
			if state.Phase == "roll" {
				turns++
			}
		}
		if waited := time.Since(started); waited > 20*time.Second+20*8*time.Second {
			t.Fatalf("waited %v for somebody who had left", waited)
		}
		back, err := host.room.rejoin(guestView.token, &fakeClient{})
		must(t, err)
		if due := host.room.dueAt(back.playerID); time.Until(due) < time.Minute {
			t.Fatal("back at the table, but still being hurried")
		}
	})
}
