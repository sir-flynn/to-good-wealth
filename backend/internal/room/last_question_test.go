package room

import (
	"slices"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// atTheLastQuestion is a table of so many people, all of them asked where their last money stands, in the order they sit in. The
// last turn was the last one's.
func atTheLastQuestion(t *testing.T, people int) ([]*Session, []*fakeClient) {
	t.Helper()
	timings := DefaultTimings()
	timings.ShowEvery = 0 // nothing is held back, so every change is told at once
	m := NewManager(timings, 5)
	host, guest, hostView, guestView := table(t, m)
	sessions, views := []*Session{host, guest}, []*fakeClient{hostView, guestView}
	for _, name := range []string{"Cleo", "Dev"}[:people-2] {
		view := &fakeClient{}
		s, err := m.Join(hostView.state().Code, name, view)
		must(t, err)
		must(t, s.SetReady(true))
		sessions, views = append(sessions, s), append(views, view)
	}
	must(t, host.Start())
	must(t, host.room.locked(func() error {
		s := host.room.game.State()
		for _, p := range s.Players {
			p.Ring, p.Pos, p.Cash, p.Holdings = "outer", 1, 1_000_000, []game.Holding{}
		}
		s.Closing, s.TurnID = &game.Closing{Left: 1, Total: 11}, s.Players[people-1].ID
		host.room.commit()
		return nil
	}))
	for range 40 { // the last turn of all, whatever it brings
		if s := hostView.state(); game.IsLastQuestion(s) {
			if len(s.Waiting) != people || s.TurnID != s.Players[people-1].ID {
				t.Fatalf("%v were asked, and it is %s's turn", s.Waiting, s.TurnID)
			}
			seated, sees := make([]*Session, people), make([]*fakeClient, people)
			for i, p := range s.Players { // the start draws who sits where
				at := slices.IndexFunc(sessions, func(s *Session) bool { return s.playerID == p.ID })
				seated[i], sees[i] = sessions[at], views[at]
			}
			return seated, sees
		}
		must(t, host.room.locked(func() error {
			for _, id := range host.room.game.Pending() {
				must(t, host.room.game.PlayFor(id))
			}
			host.room.commit()
			return nil
		}))
	}
	t.Fatalf("the last question never came: %+v", hostView.state().Card)
	return nil, nil
}

func TestTheLastQuestionWaitsForEverybodyAndForNobodyTooLong(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		people, views := atTheLastQuestion(t, 3)
		silent, dropped, asleep := people[0], people[1], people[2]
		view, asked := views[0], time.Now()
		must(t, asleep.GoToBed())
		dropped.Disconnect()
		if want := asked.Add(DefaultTimings().Turn).UnixMilli(); view.state().Deadline != want {
			t.Fatalf("they have until %d, want %d", view.state().Deadline, want)
		}
		waitsFor := func(after time.Duration, want ...*Session) {
			t.Helper()
			time.Sleep(time.Until(asked.Add(after)))
			synctest.Wait()
			s := view.state()
			if !game.IsLastQuestion(s) || len(s.Waiting) != len(want) {
				t.Fatalf("after %v: %s, waiting for %v", after, s.Phase, s.Waiting)
			}
			for _, w := range want { // in whatever order they were seated
				if !slices.Contains(s.Waiting, w.playerID) {
					t.Fatalf("after %v the table waits for %v", after, s.Waiting)
				}
			}
		}
		waitsFor(10*time.Second, silent, dropped)
		waitsFor(140*time.Second, silent, dropped)
		waitsFor(160*time.Second, silent)
		waitsFor(179*time.Second, silent)
		time.Sleep(2 * time.Second)
		synctest.Wait()
		if s := view.state(); s.Phase != "over" || s.Result == nil || len(s.Result.Quarters) != 4 {
			t.Fatalf("still %s, waiting for %v", s.Phase, s.Waiting)
		}
	})
}

func TestLeavingDuringTheLastQuestionGivesNobodyMoreTime(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		people, views := atTheLastQuestion(t, 3)
		by := views[0].state().Deadline
		time.Sleep(2 * time.Minute)
		synctest.Wait()
		must(t, people[2].Leave()) // whose turn was the last
		if s := views[0].state(); !game.IsLastQuestion(s) || s.TurnID == people[2].playerID || s.Deadline != by {
			t.Fatalf("they had until %d, and now until %d", by, s.Deadline)
		}
		time.Sleep(61 * time.Second)
		synctest.Wait()
		if s := views[0].state(); s.Phase != "over" {
			t.Fatalf("still waiting for %v", s.Waiting)
		}
	})
}
