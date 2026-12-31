package room

import (
	"slices"
	"strings"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// turnOf gives somebody the turn, before they roll.
func turnOf(t *testing.T, s *Session) {
	t.Helper()
	must(t, s.room.locked(func() error {
		state := s.room.game.State()
		state.TurnNo++
		state.TurnID, state.Phase, state.Card, state.Waiting = s.playerID, "roll", nil, []string{}
		s.room.commit()
		return nil
	}))
}

// quietly gives a player so many turns of their own, one after another, and lets the clock run out as each begins.
func quietly(t *testing.T, s *Session, turns int) {
	t.Helper()
	for range turns {
		turnOf(t, s)
		time.Sleep(s.room.turnTime() + time.Second)
		synctest.Wait()
	}
}

// waitFor is how long the room gives somebody from now.
func waitFor(t *testing.T, s *Session) (wait time.Duration) {
	t.Helper()
	must(t, s.room.locked(func() error {
		wait = time.Until(s.room.dueAt(s.playerID))
		return nil
	}))
	return wait
}

// stillTable is a table of two in play, where the guest has let the clock run out in as many turns as it takes.
func stillTable(t *testing.T) (host, guest *Session, hostView, guestView *fakeClient) {
	t.Helper()
	timings := DefaultTimings()
	timings.ShowEvery = 0 // nothing is held back, so every change is told at once
	host, guest, hostView, guestView = table(t, NewManager(timings, 5))
	must(t, host.Start())
	quietly(t, guest, idleTurns)
	if !hostView.player(guest.playerID).Still {
		t.Fatal("nobody was told that the guest is played for")
	}
	return host, guest, hostView, guestView
}

func timesSaid(view *fakeClient, words string) (n int) {
	for _, entry := range view.state().Log {
		if strings.Contains(entry.Text, words) {
			n++
		}
	}
	return n
}

func TestSomebodyWhoSitsStillIsPlayedForAfterTwoTurns(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		quietly(t, guest, 1)
		if view.player(guest.playerID).Still || waitFor(t, guest) < time.Minute {
			t.Fatal("hurried after a single turn")
		}
		quietly(t, guest, 1)
		if !view.player(guest.playerID).Still || timesSaid(view, "has not moved for two turns") != 1 {
			t.Fatal("the table was not told")
		}
		for range 3 {
			turnOf(t, guest)
			if view.state().Deadline != 0 {
				t.Fatal("the page counts down for somebody nobody waits for")
			}
			began := view.state().TurnNo
			time.Sleep(15 * time.Second)
			synctest.Wait()
			if view.state().TurnNo == began && view.state().TurnID == guest.playerID && slices.Contains(host.room.game.Pending(), guest.playerID) {
				t.Fatal("still waited for")
			}
		}
		if n := timesSaid(view, "has not moved for two turns"); n != 1 {
			t.Fatalf("said %d times", n)
		}
		turnOf(t, host)
		if left := timeLeft(view); left != 3*time.Minute {
			t.Fatalf("the other has %v", left)
		}
	})
}

func TestSomebodyWhoSatStillIsToldWhatWasDoneForThem(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		_, guest, _, view := stillTable(t)
		turnOf(t, guest)
		time.Sleep(20 * time.Second)
		synctest.Wait()
		must(t, guest.Here())
		me := view.player(guest.playerID)
		if me.Missed == nil || me.Missed.Turns != 1 || me.Missed.After != me.Cash {
			t.Fatalf("told %+v", me.Missed)
		}
	})
}

func TestSeveralStepsOfOneTurnCountOnce(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		turnOf(t, guest)
		turn := view.state().TurnNo
		for range 3 {
			must(t, host.room.locked(func() error {
				host.room.noteIdle(guest.playerID)
				return nil
			}))
		}
		if view.state().TurnNo != turn || guest.room.seats[guest.playerID].idle != 1 {
			t.Fatalf("counted %d", guest.room.seats[guest.playerID].idle)
		}
	})
}

func TestTheFirstPressGivesBackAllTheirTime(t *testing.T) {
	for name, press := range map[string]func(*Session) error{
		"anywhere": (*Session).Here,
		"a move":   func(s *Session) error { return s.Act(game.Action{Type: "vote"}) }, // which is refused, and came all the same
	} {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				_, guest, view, guestView := stillTable(t)
				turnOf(t, guest)
				time.Sleep(100 * time.Millisecond) // and the dice are not thrown for them yet
				_ = press(guest)
				if view.player(guest.playerID).Still {
					t.Fatal("still played for")
				}
				if left := timeLeft(view); left != 3*time.Minute {
					t.Fatalf("%v left, want all of it", left)
				}
				if missed := guestView.player(guest.playerID).Missed; missed != nil && missed.After != guestView.player(guest.playerID).Cash {
					t.Fatalf("told %+v", missed)
				}
				quietly(t, guest, 1)
				if view.player(guest.playerID).Still {
					t.Fatal("the turns before the press were counted again")
				}
			})
		})
	}
}

// Somebody who is back on a step that has already been moved on for them would otherwise have only the seconds that are left after that.
func TestAPressAfterAMoveMadeForThemGivesAllTheirTimeToo(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		_, guest, view, _ := stillTable(t)
		turnOf(t, guest)
		must(t, guest.room.locked(func() error {
			guest.room.step.movedAt[guest.playerID] = time.Now()
			return nil
		}))
		time.Sleep(100 * time.Millisecond)
		must(t, guest.Here())
		if left := timeLeft(view); left != 3*time.Minute {
			t.Fatalf("%v left, want all of it", left)
		}
	})
}

func TestPressingSomethingNowAndThenIsNotSittingStill(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		for range 4 {
			quietly(t, guest, 1)
			_ = guest.Act(game.Action{Type: "vote"}) // refused, and yet a press
		}
		if view.player(guest.playerID).Still {
			t.Fatal("played for although they are there")
		}
	})
}

// With nobody left who would be kept waiting, the game must not run on to its end by itself.
func TestNobodyIsPlayedForWhenNobodyWaits(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := stillTable(t)
		quietly(t, host, idleTurns)
		if view.player(guest.playerID).Still || view.player(host.playerID).Still {
			t.Fatal("a game with nobody at it plays itself")
		}
		turnOf(t, guest)
		if left := timeLeft(view); left != 3*time.Minute {
			t.Fatalf("%v left", left)
		}
		must(t, host.Here())
		if view.player(host.playerID).Still || !view.player(guest.playerID).Still {
			t.Fatal("one of them is back, and waits for the other")
		}
		if n := timesSaid(view, "has not moved for two turns"); n != 1 {
			t.Fatalf("said %d times", n)
		}
	})
}

func TestSomebodyAloneWithBotsIsNeverPlayedForWhileTheyThink(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		view := &fakeClient{}
		host, err := NewManager(DefaultTimings(), 5).Create("Ada", view, func() {})
		must(t, err)
		must(t, host.AddBot())
		must(t, host.Start())
		quietly(t, host, 3)
		if view.player(host.playerID).Still {
			t.Fatal("nobody is kept waiting")
		}
		turnOf(t, host)
		if left := timeLeft(view); left != 10*time.Minute {
			t.Fatalf("%v left", left)
		}
	})
}

func TestSittingStillLeavesTheWaitForALostConnectionAlone(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		_, guest, view, guestView := stillTable(t)
		turnOf(t, guest)
		guest.Disconnect()
		if view.player(guest.playerID).Still {
			t.Fatal("somebody who is not there does not sit still")
		}
		if left := timeLeft(view); left != 150*time.Second {
			t.Fatalf("waiting %v for a lost connection, want 2m30s", left)
		}
		if away := guest.room.seats[guest.playerID].away; away != 0 {
			t.Fatalf("%v taken off their patience", away)
		}
		back, err := guest.room.rejoin(guestView.token, guestView)
		must(t, err)
		if !view.player(guest.playerID).Still {
			t.Fatal("a page that connects again by itself is not a press")
		}
		must(t, back.Here())
		if view.player(guest.playerID).Still || timeLeft(view) != 3*time.Minute {
			t.Fatalf("%v left", timeLeft(view))
		}
	})
}

func TestTimeAwayDoesNotCountAsSittingStill(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		guest.Disconnect()
		quietly(t, guest, 3)
		_, err := guest.room.rejoin(guestView.token, guestView)
		must(t, err)
		if view.player(guest.playerID).Still {
			t.Fatal("turns they were away for were counted")
		}
	})
}

func TestGoingToBedStillWaitsForNobodyAndStartsAfresh(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		_, guest, view, guestView := stillTable(t)
		must(t, guest.GoToBed())
		if p := view.player(guest.playerID); p.Still || !p.Asleep {
			t.Fatalf("still %v, asleep %v", p.Still, p.Asleep)
		}
		turnOf(t, guest)
		if wait := waitFor(t, guest); wait > 5*time.Second {
			t.Fatalf("waiting %v for somebody in bed", wait)
		}
		_, err := guest.room.rejoin(guestView.token, guestView)
		must(t, err)
		if view.player(guest.playerID).Still || waitFor(t, guest) < time.Minute {
			t.Fatal("up again, and hurried")
		}
	})
}

func TestAPauseKeepsSomebodyStillAndMakesNoMoves(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := stillTable(t)
		must(t, host.Pause())
		if view.state().Pause.On {
			t.Fatal("somebody who is connected was not asked")
		}
		turnOf(t, host) // so that nothing moves meanwhile
		time.Sleep(61 * time.Second)
		synctest.Wait()
		if view.state().Pause != nil {
			t.Fatal("the question outlasted its minute")
		}
		time.Sleep(2 * time.Minute)
		must(t, host.Here())
		turnOf(t, guest)
		must(t, host.Pause())
		must(t, guest.AgreePause()) // which is a press
		seq := view.state().LastRoll
		time.Sleep(20 * time.Minute)
		synctest.Wait()
		if !view.state().Pause.On || view.state().LastRoll != seq {
			t.Fatal("something moved during a pause")
		}
		must(t, host.Resume())
		if left := timeLeft(view); view.player(guest.playerID).Still || left != 3*time.Minute {
			t.Fatalf("%v left once the pause is over", left)
		}
	})
}

func TestAPressDuringAPauseCountsFromWhereTheClockStood(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := stillTable(t)
		turnOf(t, guest)
		must(t, host.room.locked(func() error { // as it would be if everybody had agreed
			host.room.game.SetPause(&game.Pause{ByID: host.playerID, Agreed: []string{host.playerID, guest.playerID}})
			host.room.commit()
			return nil
		}))
		time.Sleep(10 * time.Minute)
		if !view.player(guest.playerID).Still {
			t.Fatal("a pause is not a press")
		}
		must(t, guest.Here())
		time.Sleep(10 * time.Minute)
		must(t, host.Resume())
		if left := timeLeft(view); left != 3*time.Minute {
			t.Fatalf("%v left", left)
		}
	})
}

func TestAVoteStillAsksSomebodyWhoSitsStill(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := stillTable(t)
		turnOf(t, host)
		must(t, host.Act(game.Action{Type: "callTime"}))
		if call := view.state().Call; call == nil || !slices.Contains(call.Waiting, guest.playerID) {
			t.Fatalf("the table is being asked %+v", call)
		}
		must(t, guest.Act(game.Action{Type: "vote", Option: 1}))
		if view.state().Call != nil || view.player(guest.playerID).Still {
			t.Fatal("their answer counts, and shows that they are there")
		}
	})
}

func TestLeavingFreesWhoeverSatStill(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		timings := DefaultTimings()
		timings.ShowEvery = 0
		m := NewManager(timings, 5)
		host, guest, _, view := table(t, m)
		must(t, host.AddBot())
		must(t, host.Start())
		quietly(t, guest, idleTurns)
		if !view.player(guest.playerID).Still {
			t.Fatal("not played for")
		}
		must(t, host.Leave())
		if view.player(guest.playerID).Still {
			t.Fatal("only bots are left, and they wait for nobody")
		}
	})
}

func TestTheEndAndARematchStartAfresh(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := stillTable(t)
		must(t, host.room.locked(func() error {
			host.room.game.State().Closing = &game.Closing{Left: 3, Total: 11}
			return nil
		}))
		for range 400 { // the host moves, and nobody waits for the guest
			if view.state().Phase == "over" {
				break
			}
			var move game.Action
			mine := false
			must(t, host.room.locked(func() error {
				if mine = slices.Contains(host.room.game.Pending(), host.playerID); mine {
					move = host.room.game.IdleAction(host.playerID)
				}
				return nil
			}))
			if mine {
				must(t, host.Act(move))
			}
			time.Sleep(time.Second)
			synctest.Wait()
		}
		if view.state().Phase != "over" {
			t.Fatalf("still %s", view.state().Phase)
		}
		me := guestView.player(guest.playerID)
		if me.Still || me.Missed == nil || me.Missed.Turns == 0 || me.Missed.After != me.Cash {
			t.Fatalf("still %v at the end, and told %+v with %d", me.Still, me.Missed, me.Cash)
		}
		time.Sleep(91 * time.Second)
		synctest.Wait()
		must(t, host.Act(game.Action{Type: "carryOn"}))
		time.Sleep(61 * time.Second) // the guest says nothing, and so rests
		synctest.Wait()
		turnOf(t, guest)
		if p := view.player(guest.playerID); !p.Resting || p.Still {
			t.Fatalf("resting %v, still %v", p.Resting, p.Still)
		}
		must(t, host.Act(game.Action{Type: "stopHere"}))
		must(t, host.Rematch())
		must(t, guest.SetReady(true))
		must(t, host.Start())
		quietly(t, guest, 1)
		if view.player(guest.playerID).Still {
			t.Fatal("the last game was counted")
		}
	})
}

func TestComingBackWithARollStillTellsThemWhatTheyMissed(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		_, guest, _, view := stillTable(t)
		turnOf(t, guest)
		time.Sleep(20 * time.Second)
		synctest.Wait()
		turnOf(t, guest)
		must(t, guest.Act(game.Action{Type: "roll", Dice: 1}))
		me := view.player(guest.playerID)
		if me.Still || me.Missed == nil || me.Missed.Turns != 1 {
			t.Fatalf("still %v, told %+v", me.Still, me.Missed)
		}
	})
}
