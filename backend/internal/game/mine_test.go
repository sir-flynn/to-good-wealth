package game

import (
	"strings"
	"testing"
)

func TestWhatIsConfidedStaysOutOfTheState(t *testing.T) {
	g := newBotGame(t, 2, 3)
	must(t, g.SetHeadStart("p0", false)) // or whoever goes first has a letter about tax, which is a private matter of its own
	must(t, g.Start("p0"))
	if g.Mine("p0") != nil || g.Mine("nobody") != nil {
		t.Fatal("there is nothing to keep quiet about yet")
	}
	g.Confide("p1", "suit-1", "She kept the receipt.")
	g.Confide("nobody", "suit-1", "Lost.")
	equal(t, "told to one", g.Mine("p1").Evidence["suit-1"], "She kept the receipt.")
	if g.Mine("p0") != nil || g.Mine("p2") != nil {
		t.Fatal("somebody else knows")
	}
	if strings.Contains(snapshot(t, g), "receipt") {
		t.Fatal("it is in the state, which everybody gets")
	}
	g.Mine("p1").Evidence["suit-1"] = "Changed."
	equal(t, "a copy", g.Mine("p1").Evidence["suit-1"], "She kept the receipt.")

	g.Confide("p1", "suit-1", "")
	equal(t, "taken back", g.Mine("p1") == nil, true)

	g.Confide("p1", "suit-2", "Another.")
	g.openLobby()
	equal(t, "gone with the game", g.Mine("p1") == nil, true)
}
