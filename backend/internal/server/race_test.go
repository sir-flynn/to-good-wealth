package server

import "testing"

func TestTheHostChoosesTheRaceFromThePage(t *testing.T) {
	host := dial(t, defaultServer(t))
	_, state := host.create("Ada")
	if n := len(state.Race.Choices); n != 3 {
		t.Fatalf("%d lengths to choose from", n)
	}
	host.send(map[string]any{"type": "setLength", "length": "short"})
	if race := host.next("state").State.Race; race.Length != "short" || race.Flag != race.Choices[0].Flag {
		t.Errorf("chose short, got %+v", race)
	}
	host.send(map[string]any{"type": "setHeadStart", "on": false})
	if host.next("state").State.Race.HeadStart {
		t.Error("the running start is still on")
	}
	host.send(map[string]any{"type": "setHeadStart", "on": true})
	if !host.next("state").State.Race.HeadStart {
		t.Error("the running start is still off")
	}
	host.send(map[string]any{"type": "setLength", "length": "for ever"})
	host.refused("not_allowed")
}
