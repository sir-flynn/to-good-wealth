package room

import (
	"testing"
	"testing/synctest"
	"time"
)

func TestAbsentPlayerLosesLobbySeatAfterAMinute(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, guest, _, view := table(t, m)
		host.Disconnect()
		if view.player(host.playerID).Connected {
			t.Fatal("host still shown as connected")
		}
		time.Sleep(59 * time.Second)
		synctest.Wait()
		if len(view.state().Players) != 2 {
			t.Fatal("seat freed too early")
		}
		time.Sleep(2 * time.Second)
		synctest.Wait()
		if len(view.state().Players) != 1 || view.state().HostID != guest.playerID {
			t.Fatalf("want only the guest, as host; got %d players, host %s", len(view.state().Players), view.state().HostID)
		}
	})
}

func TestRejoinCancelsLobbyRemoval(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		host, _, hostView, view := table(t, m)
		host.Disconnect()
		time.Sleep(50 * time.Second)
		back := &fakeClient{}
		again, err := m.Rejoin(view.state().Code, hostView.token, back)
		must(t, err)
		again.Disconnect()
		time.Sleep(50 * time.Second) // the first absence would have run out by now
		synctest.Wait()
		if len(view.state().Players) != 2 {
			t.Fatal("a stale alarm removed the player")
		}
	})
}

func TestEmptyRoomKeepsSeatsThenCloses(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 5)
		view := &fakeClient{}
		host, err := m.Create("Ada", view, func() {})
		must(t, err)
		host.Disconnect()
		time.Sleep(9 * time.Minute)
		back, err := m.Rejoin(view.state().Code, view.token, view)
		must(t, err)
		back.Disconnect()
		time.Sleep(9 * time.Minute)
		if _, err := m.find(view.state().Code); err != nil {
			t.Fatal("room closed on a stale alarm")
		}
		time.Sleep(2 * time.Minute)
		synctest.Wait()
		if _, err := m.Rejoin(view.state().Code, view.token, view); err != errNoRoom {
			t.Fatalf("want no room, got %v", err)
		}
	})
}

func TestNewerConnectionReplacesOlder(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, _, hostView, guestView := table(t, m)
	_, err := m.Rejoin(hostView.state().Code, hostView.token, &fakeClient{})
	must(t, err)
	if len(hostView.dropped()) != 1 || hostView.dropped()[0] != DropReplaced {
		t.Fatalf("old client not dropped: %v", hostView.dropped())
	}
	if err := host.AddBot(); err != errReplaced {
		t.Fatalf("old session still works: %v", err)
	}
	host.Disconnect()
	if !guestView.player(host.playerID).Connected {
		t.Fatal("the old socket closing marked the player as away")
	}
}

func TestLastHumanLeavingClosesTheRoom(t *testing.T) {
	m := NewManager(DefaultTimings(), 1)
	view := &fakeClient{}
	host, err := m.Create("Ada", view, func() {})
	must(t, err)
	must(t, host.AddBot())
	if _, err := m.Create("Ben", &fakeClient{}, func() {}); err != errServerFull {
		t.Fatalf("want server full, got %v", err)
	}
	must(t, host.Leave())
	_, err = m.Create("Ben", &fakeClient{}, func() {})
	must(t, err)
}

func TestPanicClosesOnlyThatRoom(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	broken, _, view, _ := table(t, m)
	healthy, _, _, _ := table(t, m)
	if err := broken.change(func() error { panic("boom") }); err != errNoRoom {
		t.Fatalf("want no room, got %v", err)
	}
	if len(view.dropped()) != 1 || view.dropped()[0] != DropRoomClosed {
		t.Fatalf("players not told: %v", view.dropped())
	}
	must(t, healthy.AddBot())
}

func TestGuestMayRematchWhenTheHostIsAway(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, guest, _, view := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		must(t, guest.change(func() error {
			guest.room.game.State().Phase = "over"
			return nil
		}))
		if err := guest.Rematch(); err == nil {
			t.Fatal("a guest overruled a host who is still here")
		}
		host.Disconnect()
		must(t, guest.Rematch())
		time.Sleep(61 * time.Second)
		synctest.Wait()
		if state := view.state(); state.Phase != "lobby" || state.HostID != guest.playerID {
			t.Fatalf("phase %s, host %s", state.Phase, state.HostID)
		}
	})
}

func TestHostRemovesAPerson(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, guest, hostView, guestView := table(t, m)
	if err := guest.RemovePlayer(host.playerID); err != errHostOnly {
		t.Fatalf("a guest removed the host: %v", err)
	}
	if err := host.RemovePlayer(host.playerID); err != errOwnSeat {
		t.Fatalf("got %v", err)
	}
	must(t, host.RemovePlayer(guest.playerID))
	if len(guestView.dropped()) != 1 || guestView.dropped()[0] != DropRemoved {
		t.Fatalf("the guest was not told: %v", guestView.dropped())
	}
	if n := len(hostView.state().Players); n != 1 {
		t.Fatalf("%d players left", n)
	}
	if _, err := m.Rejoin(hostView.state().Code, guestView.token, &fakeClient{}); err != errBadToken {
		t.Fatalf("the old seat still works: %v", err)
	}
	if err := host.RemovePlayer(guest.playerID); err != errNotHere {
		t.Fatalf("got %v", err)
	}
	must(t, host.AddBot())
	must(t, host.Start())
	if err := host.RemovePlayer(hostView.state().Players[0].ID); err == nil {
		t.Fatal("removed a player in the middle of a game")
	}
}

func TestSilentRoomCloses(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, _, view, _ := table(t, NewManager(DefaultTimings(), 5))
		time.Sleep(50 * time.Minute)
		must(t, host.AddBot())
		time.Sleep(50 * time.Minute)
		synctest.Wait()
		if len(view.dropped()) != 0 {
			t.Fatal("closed although somebody was active")
		}
		time.Sleep(11 * time.Minute)
		synctest.Wait()
		if len(view.dropped()) != 1 || view.dropped()[0] != DropRoomClosed {
			t.Fatalf("still open after an hour of silence: %v", view.dropped())
		}
	})
}

func TestFullServerGivesUpTheLongestAbandonedLobby(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		m := NewManager(DefaultTimings(), 3)
		views := []*fakeClient{{}, {}, {}}
		var hosts []*Session
		for _, view := range views {
			host, err := m.Create("Ada", view, func() {})
			must(t, err)
			hosts = append(hosts, host)
		}
		must(t, hosts[2].AddBot())
		must(t, hosts[2].Start())
		hosts[2].Disconnect() // a game in progress is never given up
		hosts[1].Disconnect()
		time.Sleep(30 * time.Second)
		if _, err := m.Create("Ben", &fakeClient{}, func() {}); err != errServerFull {
			t.Fatalf("a host who stepped out lost the room at once: %v", err)
		}
		time.Sleep(31 * time.Second)
		_, err := m.Create("Ben", &fakeClient{}, func() {})
		must(t, err)
		if _, err := m.find(views[1].state().Code); err != errNoRoom {
			t.Fatal("the abandoned lobby is still open")
		}
		for _, kept := range []int{0, 2} {
			if _, err := m.find(views[kept].state().Code); err != nil {
				t.Fatalf("room %d was closed", kept)
			}
		}
		if _, err := m.Create("Cal", &fakeClient{}, func() {}); err != errServerFull {
			t.Fatalf("want server full, got %v", err)
		}
	})
}
