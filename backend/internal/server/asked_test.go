package server

import "testing"

func TestGoingToBedFromThePage(t *testing.T) {
	web := defaultServer(t)
	host, guest := dial(t, web), dial(t, web)
	joined, _ := host.create("Ada")
	host.send(map[string]any{"type": "goToBed"})
	host.refused("not_allowed") // there is nothing to play for them yet
	guest.send(map[string]any{"type": "join", "code": joined.Code, "name": "Bea"})
	seat := guest.next("joined")
	guest.next("state")
	host.next("state")
	guest.send(map[string]any{"type": "setReady", "ready": true})
	host.next("state")
	host.send(map[string]any{"type": "start"})
	host.next("state")
	host.send(map[string]any{"type": "tellUs", "question": "knew", "option": 0})
	host.refused("not_allowed") // nobody knows yet
	guest.send(map[string]any{"type": "goToBed"})
	guest.closedWith(statusAsleep)
	for _, p := range host.next("state").State.Players {
		if p.ID == seat.PlayerID && (!p.Asleep || p.Connected) {
			t.Errorf("not in bed: %+v", p)
		}
	}
	back := dial(t, web)
	back.send(map[string]any{"type": "rejoin", "code": joined.Code, "token": seat.Token})
	if again := back.next("joined"); again.PlayerID != seat.PlayerID {
		t.Fatal("the place was not kept")
	}
	for _, p := range back.next("state").State.Players {
		if p.Asleep {
			t.Error("still in bed")
		}
	}
}
