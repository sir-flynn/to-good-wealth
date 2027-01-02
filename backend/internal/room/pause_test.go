package room

import (
	"slices"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// pausedTable is a game between two people, a minute into a turn, that both have agreed to pause.
func pausedTable(t *testing.T, m *Manager) (host, guest *Session, hostView, guestView *fakeClient) {
	t.Helper()
	host, guest, hostView, guestView = table(t, m)
	must(t, host.Start())
	time.Sleep(time.Minute)
	must(t, host.Pause())
	if pause := guestView.state().Pause; pause == nil || pause.On || pause.ByID != host.playerID {
		t.Fatalf("the guest was asked %+v", pause)
	}
	must(t, guest.AgreePause())
	if pause := hostView.state().Pause; pause == nil || !pause.On {
		t.Fatalf("everybody agreed, and the pause is %+v", pause)
	}
	return host, guest, hostView, guestView
}

func timeLeft(view *fakeClient) time.Duration {
	return time.Until(time.UnixMilli(view.state().Deadline))
}

func TestAPauseStopsEveryClockAndAnybodyMayEndIt(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := pausedTable(t, NewManager(DefaultTimings(), 5))
		current, _ := inTurn(host, guest, view)
		if view.state().Deadline != 0 {
			t.Fatal("a countdown is still showing")
		}
		if err := current.Act(current.room.game.IdleAction(current.playerID)); err != errPaused {
			t.Fatalf("a move during a pause: %v", err)
		}
		time.Sleep(20 * time.Minute)
		synctest.Wait()
		if view.state().LastRoll != nil {
			t.Fatal("the game went on without them")
		}
		must(t, guest.Resume())
		must(t, host.Resume()) // at the same moment, which must not do anything more
		if left := timeLeft(view); view.state().Pause != nil || left != 2*time.Minute {
			t.Fatalf("%v left, want the two minutes there were", left)
		}
	})
}

func TestBotsStandStillAndHaveNoSay(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		view := &fakeClient{}
		host, err := NewManager(DefaultTimings(), 5).Create("Ada", view, func() {})
		must(t, err)
		for range 4 {
			must(t, host.AddBot())
		}
		must(t, host.Start())
		if err := host.Pause(); err != nil || !view.state().Pause.On {
			t.Fatalf("a lone player had to wait for somebody: %v", err)
		}
		turn, seq := view.state().TurnNo, view.state().LastRoll
		time.Sleep(25 * time.Minute)
		synctest.Wait()
		if view.state().TurnNo != turn || view.state().LastRoll != seq {
			t.Fatal("a bot moved during a pause")
		}
	})
}

func TestWhoeverHasLostTheirConnectionHoldsUpNoPause(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		must(t, host.Pause())
		guest.Disconnect()
		if !view.state().Pause.On {
			t.Fatal("still waiting for somebody who is not here")
		}
	})
}

func TestAnAbsenceDoesNotRunOutDuringAPause(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, goneView, view := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		gone, here := inTurn(host, guest, view)
		if gone == guest {
			goneView, view = view, goneView
		}
		gone.Disconnect()
		time.Sleep(50 * time.Second)
		must(t, here.Pause())
		time.Sleep(10 * time.Minute)
		must(t, here.Resume())
		if left := timeLeft(view); left != 100*time.Second {
			t.Fatalf("%v left for them to come back, want 1m40s", left)
		}
		back, err := gone.room.rejoin(goneView.token, goneView)
		must(t, err)
		back.Disconnect()
		if left := timeLeft(view); left != 100*time.Second {
			t.Fatalf("%v left the next time, so the pause was counted against them", left)
		}
	})
}

func TestAPauseEndsByItselfAndTheRoomOutlivesIt(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 1)
		host, guest, view, _ := pausedTable(t, m)
		host.Disconnect()
		guest.Disconnect()
		code := view.state().Code
		time.Sleep(4 * time.Minute)
		if r, err := m.find(code); err != nil || r.abandoned() {
			t.Fatal("a paused room would make way for another almost at once")
		}
		time.Sleep(25 * time.Minute)
		if r, err := m.find(code); err != nil || !r.abandoned() {
			t.Fatal("the room was forgotten during a pause, or could never make way for another")
		}
		back, err := m.Rejoin(code, view.token, view)
		must(t, err)
		if !view.state().Pause.On {
			t.Fatal("coming back ended the pause")
		}
		time.Sleep(time.Minute + time.Second)
		synctest.Wait()
		if view.state().Pause != nil || view.state().Deadline == 0 {
			t.Fatal("a pause outlasted half an hour")
		}
		back.Disconnect()
		time.Sleep(11 * time.Minute)
		synctest.Wait()
		if _, err := m.find(code); err != errNoRoom {
			t.Fatal("the room was never cleared away")
		}
	})
}

func TestAnEmptyRoomIsClearedAwayAfterItsPause(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 1)
		host, guest, view, _ := pausedTable(t, m)
		host.Disconnect()
		guest.Disconnect()
		time.Sleep(39 * time.Minute)
		if _, err := m.find(view.state().Code); err != nil {
			t.Fatal("closed too early")
		}
		time.Sleep(2 * time.Minute)
		synctest.Wait()
		if m.Open() != 0 {
			t.Fatal("the room was never cleared away")
		}
	})
}

func TestAskingForAPauseCannotBeUsedToPester(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, view, guestView := table(t, NewManager(DefaultTimings(), 5))
		if err := host.Pause(); err != errNoGame {
			t.Fatalf("paused the lobby: %v", err)
		}
		must(t, host.Start())
		must(t, host.Pause())
		deadline := view.state().Deadline
		must(t, guest.Resume())
		if view.state().Pause != nil || view.state().Deadline != deadline || deadline == 0 {
			t.Fatal("asking changed the clock, or could not be turned down")
		}
		if told := view.heard(); !slices.Equal(told, []string{"Ben would rather play on."}) {
			t.Fatalf("whoever asked was told %q", told)
		}
		if err := host.Pause(); err != errAskedNow {
			t.Fatalf("asked again at once: %v", err)
		}
		must(t, guest.AgreePause()) // too late, which must not ask anything
		if view.state().Pause != nil {
			t.Fatal("agreeing too late asked the question again")
		}
		must(t, guest.Pause()) // it was the other one who was turned down
		time.Sleep(61 * time.Second)
		synctest.Wait()
		if view.state().Pause != nil || len(guestView.heard()) != 1 {
			t.Fatal("the question never lapsed, or nobody said so")
		}
		time.Sleep(time.Minute)
		must(t, host.Pause()) // some time has gone by
	})
}

func TestTwoWhoAskAtOnceAgree(t *testing.T) {
	host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
	must(t, host.Start())
	must(t, host.Pause())
	must(t, guest.Pause())
	if !view.state().Pause.On {
		t.Fatal("both asked, and there is no pause")
	}
}

func TestAPauseSurvivesSomebodyLeavingButNotTheGame(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, guest, _, view := pausedTable(t, m)
		must(t, host.Leave()) // the host, who asked for it
		if state := view.state(); !state.Pause.On || state.HostID != guest.playerID {
			t.Fatalf("the pause is %+v and the host is %s", state.Pause, state.HostID)
		}
		must(t, guest.Resume())
		if view.state().Deadline == 0 {
			t.Fatal("the game did not carry on")
		}
		must(t, guest.Pause())
		must(t, guest.change(func() error {
			guest.room.game.State().Phase = "over"
			return nil
		}))
		if view.state().Pause != nil {
			t.Fatal("a finished game is still paused")
		}
		must(t, guest.Rematch())
	})
}

func TestTheQuestionGoesWithWhoeverAskedIt(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, guest, view, _ := table(t, m)
	thirdView := &fakeClient{}
	third, err := m.Join(view.state().Code, "Cal", thirdView)
	must(t, err)
	must(t, third.SetReady(true))
	must(t, host.Start())
	must(t, third.Pause())
	must(t, guest.AgreePause())
	if view.state().Pause.On {
		t.Fatal("paused without the host's say")
	}
	must(t, third.Leave())
	if view.state().Pause != nil {
		t.Fatal("still asking for somebody who has left")
	}
}

func TestAPauseTakesNoTimeFromReadingWhatCameOfAnAnswer(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		timings := DefaultTimings()
		host, guest, view, _ := table(t, NewManager(timings, 5))
		must(t, host.Start())
		r := host.room
		var card *game.Card
		must(t, r.locked(func() error {
			card = asked(r)
			r.commit()
			return nil
		}))
		time.Sleep(timings.Turn - 5*time.Second)
		must(t, r.locked(func() error {
			card.Publicity.Outcome = &game.Outcome{}
			r.commit()
			return nil
		}))
		time.Sleep(10 * time.Second)
		want := timings.ReadResult - 10*time.Second
		if left := timeLeft(view); left != want {
			t.Fatalf("%v left before the pause, want %v", left, want)
		}
		must(t, host.Pause())
		must(t, guest.AgreePause())
		time.Sleep(10 * time.Minute)
		must(t, host.Resume())
		if left := timeLeft(view); left != want {
			t.Fatalf("%v left to read it, want %v", left, want)
		}
	})
}

func TestABotDoesNotHurryAfterAPause(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, err := NewManager(DefaultTimings(), 5).Create("Ada", &fakeClient{}, func() {})
		must(t, err)
		must(t, host.AddBot())
		must(t, host.Start())
		r := host.room
		var bot string
		var before time.Duration
		must(t, r.locked(func() error {
			for _, p := range r.game.State().Players {
				if p.Bot {
					bot = p.ID
				}
			}
			r.game.State().TurnID = bot
			card := asked(r)
			r.commit()
			card.Publicity.Outcome = &game.Outcome{}
			r.step.movedAt[bot] = time.Now()
			before = time.Until(r.autoDue(bot))
			return nil
		}))
		must(t, host.Pause())
		time.Sleep(10 * time.Minute)
		must(t, host.Resume())
		must(t, r.locked(func() error {
			if left := time.Until(r.autoDue(bot)); left != before || left <= 0 {
				t.Errorf("its answer is up for %v more, want %v", left, before)
			}
			return nil
		}))
	})
}
