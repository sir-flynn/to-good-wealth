package server

import "testing"

func TestSayingThatOneIsHereIsNeverRefused(t *testing.T) {
	web := defaultServer(t)
	host := dial(t, web)
	host.create("Ada")
	host.send(map[string]any{"type": "here"}) // with nobody waiting for them, which changes nothing
	host.send(map[string]any{"type": "goToBed"})
	host.refused("not_allowed") // the first refusal is for this, and not for that
}
