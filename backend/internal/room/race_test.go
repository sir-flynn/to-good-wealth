package room

import "testing"

func TestTheHostChoosesTheRace(t *testing.T) {
	host, guest, view, _ := table(t, NewManager(DefaultTimings(), 5))
	if err := guest.SetLength("long"); err != errHostOnly {
		t.Errorf("a guest chose: %v", err)
	}
	if err := guest.SetHeadStart(false); err != errHostOnly {
		t.Errorf("a guest switched it off: %v", err)
	}
	if err := host.SetLength("endless"); err == nil {
		t.Error("there is no such length")
	}
	if !view.player("p2").Ready {
		t.Error("nothing has changed, so nobody is asked again")
	}
	flag := view.state().Race.Flag
	must(t, host.SetLength("long"))
	if race := view.state().Race; race.Length != "long" || race.Flag <= flag {
		t.Errorf("not planted further off: %+v", race)
	}
	if view.player("p2").Ready {
		t.Error("the guest said yes to another race")
	}
	must(t, host.SetHeadStart(false))
	if view.state().Race.HeadStart {
		t.Error("still switched on")
	}
	must(t, guest.SetReady(true))
	must(t, host.Start())
	if err := host.SetLength("short"); err != errLobbyOnly {
		t.Errorf("changed under way: %v", err)
	}
}
