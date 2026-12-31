//go:build smoke

package game

import "fmt"

// shorten lets frontend/tools/smoke.mjs see an escape and a win within a minute: everyone starts rich enough to leave The Grind
// on their first turn, with a full passport. It is only in builds made with -tags smoke.
func (g *Game) shorten() {
	for _, p := range g.state.Players {
		p.Holdings = []Holding{{ID: "smoke", Kind: kindBusiness, Name: "A gold mine", Qty: 1, Cashflow: 100_000, Plot: new(int)}}
		for i := range g.dream(p.DreamID).Stamps {
			p.stamp(Stamp{Name: fmt.Sprintf("Place %d", i+1)})
		}
		p.landings = publicEvery - 1 // the game ends soon after the dream, so the press come at once
		p.refresh()
	}
	// The first dream falls a step short of the flag, which walks that step by the time somebody has met the press. With two players, whoever
	// reached it has no turn after that. That is after about as many turns at any table, so with more players it is fewer rounds.
	g.state.Race.Flag = freedomPoints + len(rungs)*rungPoints + dreamPoints + flagStep
	g.state.Race.Walks = 1 + 12/len(g.state.Players)
}
