package game

import "testing"

// checkQuarters is part of checkInvariants. Everything in The Good Life but shares stands in one of the quarters once there are any, and
// nothing in The Grind does.
func checkQuarters(t *testing.T, g *Game) {
	t.Helper()
	if g.state.Quarters == nil {
		return
	}
	equal(t, "quarters", len(g.state.Quarters), quarterCount)
	for _, p := range g.state.Players {
		for _, h := range p.Holdings {
			stands := p.Ring == ringOuter && h.Kind != kindShares
			if stands != (h.Quarter >= 1 && h.Quarter <= quarterCount) || !stands && h.Quarter != 0 {
				t.Fatalf("%s in %s stands in quarter %d", h.Name, p.Ring, h.Quarter)
			}
		}
	}
	for _, q := range g.state.Quarters {
		if q.RunnerID != "" && g.player(q.RunnerID) == nil {
			t.Fatalf("%s is run by somebody who has gone", q.Name)
		}
	}
}

func TestEveryQuarterBeginsWithAPayday(t *testing.T) {
	g := newBotGame(t, 1, 2)
	seen := map[int]int{}
	for space, s := range g.state.Outer {
		q := quarterOf(space)
		if seen[q]++; seen[q] == 1 && s.Kind != kindPayday {
			t.Errorf("quarter %d begins with %s", q, s.Kind)
		}
	}
	equal(t, "quarters with a name", len(content().quarters), quarterCount)
	for q := 1; q <= quarterCount; q++ {
		equal(t, "spaces", seen[q], quarterSpaces)
	}
}
