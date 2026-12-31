package room

import (
	"testing"
	"testing/synctest"
	"time"
)

// play has everybody move as the game itself would for them, each after thinking for so long, until a round begins.
func play(t *testing.T, view *fakeClient, sessions map[string]*Session, think time.Duration, until int) {
	t.Helper()
	for range 2_000 {
		if view.state().Race.Round >= until || view.state().Closing != nil {
			return
		}
		time.Sleep(think)
		synctest.Wait()
		s := sessions[view.state().TurnID]
		id := s.room.game.Pending()[0]
		s = sessions[id]
		must(t, s.Act(s.room.game.IdleAction(id)))
		time.Sleep(time.Second) // so that no update is held back
		synctest.Wait()
	}
	t.Fatal("the rounds never came")
}

func TestAfterFiveRoundsTheTableIsToldHowLongIsLeftAtItsOwnPace(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, guest, view, _ := table(t, m)
		must(t, host.Start())
		both := map[string]*Session{host.playerID: host, guest.playerID: guest}
		began := time.Now()
		play(t, view, both, 9*time.Second, 5)
		if left := view.state().Race.Minutes; left != 0 {
			t.Fatalf("%d minutes, from no more than a guess", left)
		}
		play(t, view, both, 9*time.Second, 6)
		race := view.state().Race
		aRound := time.Since(began).Minutes() / 5
		if want := aRound * float64(race.Rounds-race.Round+1); float64(race.Minutes) < want*0.9 || float64(race.Minutes) > want*1.1 {
			t.Errorf("%d minutes to go, where about %.0f are", race.Minutes, want)
		}
	})
}

func TestTurnsAreTimedForWhoeverIsThereAndNobodyElse(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, guest, view, _ := table(t, m)
		must(t, host.Start())
		both := map[string]*Session{host.playerID: host, guest.playerID: guest}
		play(t, view, both, 10*time.Second, 2)
		heard := m.TakeHeard()
		if heard.Turns != 2 || heard.Seconds < 40 || heard.Seconds > 160 {
			t.Fatalf("two turns of a roll and a card or more at 11 seconds each: %+v", heard)
		}
		if again := m.TakeHeard(); again.Turns != 0 {
			t.Fatalf("counted twice: %+v", again)
		}
		time.Sleep(2 * time.Minute) // and then a pause, in which no clock runs
		must(t, host.Pause())
		must(t, guest.AgreePause())
		time.Sleep(20 * time.Minute)
		must(t, host.Resume())
		play(t, view, both, 10*time.Second, 3)
		if heard = m.TakeHeard(); heard.Seconds > 5*60 {
			t.Errorf("the pause was counted: %+v", heard)
		}
		guest.Disconnect()
		time.Sleep(10 * time.Minute) // the game plays for whoever has gone, and for whoever never moves
		synctest.Wait()
		if heard = m.TakeHeard(); heard.Turns != 0 {
			t.Errorf("turns that nobody took: %+v", heard)
		}
	})
}
