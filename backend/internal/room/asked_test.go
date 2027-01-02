package room

import (
	"maps"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

func TestWhoeverGoesToBedIsPlayedForAtOnceAndMayComeBack(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := table(t, NewManager(DefaultTimings(), 5))
		if err := guest.GoToBed(); err != errNothingOn {
			t.Fatalf("from the lobby: %v", err)
		}
		must(t, host.Start())
		sleeper, sleeperView, view := guest, guestView, view
		if view.state().TurnID == host.playerID {
			sleeper, sleeperView, view = host, view, guestView
		}
		must(t, sleeper.GoToBed())
		if p := view.player(sleeper.playerID); p.Connected || !p.Asleep {
			t.Fatalf("still up: %+v", p)
		}
		time.Sleep(10 * time.Second) // far less than the wait for somebody who has dropped
		synctest.Wait()
		if view.state().LastRoll == nil {
			t.Fatal("the table was kept waiting for somebody in bed")
		}
		back, err := sleeper.room.rejoin(sleeperView.token, sleeperView)
		must(t, err)
		if p := view.player(back.playerID); !p.Connected || p.Asleep || p.Missed != nil {
			t.Errorf("the other was told: %+v", p)
		}
		if p := sleeperView.player(back.playerID); p.Missed == nil || p.Missed.Turns == 0 {
			t.Errorf("not told what they missed: %+v", p)
		}
		back.Disconnect()
		if sleeper.room.seats[back.playerID].asleep {
			t.Error("a dropped connection is not a bedtime")
		}
	})
}

func TestTimeInBedIsNotTakenOffThePatienceForALostConnection(t *testing.T) {
	for name, everybodyGoes := range map[string]bool{"while the other plays on": false, "and then the other goes too": true} {
		t.Run(name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				host, guest, _, guestView := table(t, NewManager(DefaultTimings(), 5))
				must(t, host.Start())
				must(t, guest.GoToBed())
				time.Sleep(4 * time.Minute)
				synctest.Wait()
				if everybodyGoes {
					host.Disconnect()
				}
				_, err := host.room.rejoin(guestView.token, guestView)
				must(t, err)
				held := host.room.seats[guest.playerID]
				if wait := host.room.patience(held); wait != DefaultTimings().Absent {
					t.Errorf("the table would wait %v", wait)
				}
			})
		})
	}
}

func TestFourPeopleHaveAMinuteAndAHalfEach(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, _, view, _ := table(t, m)
		must(t, host.AddBot())
		must(t, host.AddBot())
		for _, name := range []string{"Cat", "Dan"} {
			if len(view.state().Players) == 5 {
				must(t, host.StartWithout(nil))
				if left := time.Until(time.UnixMilli(view.state().Deadline)); view.state().TurnID[0] == 'p' && left != 3*time.Minute {
					t.Fatalf("%v with three people and two bots", left)
				}
				return
			}
			s, err := m.Join(view.state().Code, name, &fakeClient{})
			must(t, err)
			must(t, s.SetReady(true))
		}
	})
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, _, view, _ := table(t, m)
		for _, name := range []string{"Cat", "Dan"} {
			s, err := m.Join(view.state().Code, name, &fakeClient{})
			must(t, err)
			must(t, s.SetReady(true))
		}
		must(t, host.Start())
		if left := time.Until(time.UnixMilli(view.state().Deadline)); left != 90*time.Second {
			t.Fatalf("%v with four people", left)
		}
	})
}

func TestTheQuestionsAfterAGameAreCountedOnceEach(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, guest, _, guestView := table(t, m)
	must(t, host.Start())
	if err := host.TellUs("knew", 1); err != errNotAsked {
		t.Fatalf("answered during the game: %v", err)
	}
	must(t, host.room.locked(func() error {
		host.room.game.State().Result = &game.Result{}
		return nil
	}))
	for _, bad := range []struct {
		question string
		option   int
	}{{"knew", 4}, {"knew", -1}, {"name", 0}, {"next", 5}} {
		if err := host.TellUs(bad.question, bad.option); err != errNotAsked {
			t.Errorf("%+v: %v", bad, err)
		}
	}
	before := len(guestView.raw)
	must(t, host.TellUs("knew", 1))
	must(t, host.TellUs("knew", 2)) // which changes nothing
	must(t, host.TellUs("next", 0))
	must(t, guest.TellUs("knew", 1))
	if len(guestView.raw) != before {
		t.Error("the others were told")
	}
	if got, want := m.TakeHeard().Answers, map[string]int{"knew:1": 2, "next:0": 1}; !maps.Equal(got, want) {
		t.Errorf("got %v, want %v", got, want)
	}
}
