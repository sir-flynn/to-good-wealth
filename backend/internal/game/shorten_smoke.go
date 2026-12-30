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
		p.refresh()
	}
}

// shortenClosing leaves two more rounds after the first dream, since the press come on the second landing after it.
func (g *Game) shortenClosing() { g.state.Closing.Least, g.state.Closing.Most = 3, 3 }
