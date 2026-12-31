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
		p.landings = 1 // so the press come on the first landing after a dream, and a problem on the second: something else may take one of them
		p.refresh()
	}
	g.state.Race.Flag = freedomPoints + len(rungs)*rungPoints + dreamPoints // which the first dream reaches
}
