package room

import "testing"

func TestTheHostMayStartWithoutWhoeverIsNotReady(t *testing.T) {
	m := NewManager(DefaultTimings(), 5)
	host, guest, view, guestView := table(t, m)
	must(t, guest.SetReady(false))
	if err := guest.StartWithout([]string{guest.playerID}); err != errHostOnly {
		t.Fatalf("a guest started it: %v", err)
	}
	if err := host.StartWithout([]string{guest.playerID}); err != errTooFew || len(view.state().Players) != 2 {
		t.Fatalf("started alone, or took somebody out for nothing: %v", err)
	}
	must(t, host.AddBot())
	if err := host.StartWithout([]string{"somebody"}); err != errSomebodyNew || len(view.state().Players) != 3 {
		t.Fatalf("took out somebody the host had not seen: %v", err)
	}
	must(t, host.StartWithout([]string{guest.playerID}))
	if state := view.state(); !underWay(state) || len(state.Players) != 2 || view.player(guest.playerID) != nil {
		t.Fatalf("%d players in phase %s", len(state.Players), state.Phase)
	}
	if dropped := guestView.dropped(); len(dropped) != 1 || dropped[0] != DropRemoved {
		t.Fatalf("they were told %v", dropped)
	}
	if _, err := m.Join(view.state().Code, "Ben", &fakeClient{}); err == nil {
		t.Fatal("they came back into a game that had begun")
	}
}
