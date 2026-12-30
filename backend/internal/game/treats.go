package game

import "slices"

// treatEvery is how many turns somebody in The Grind may go without being offered an outing. After that, the next landing that would ask
// nothing of them brings one.
const treatEvery = 12

// treat offers an outing to somebody who has waited long enough for one, and reports whether it did. Paid is the payday they have just had,
// if that is what they landed on.
func (g *Game) treat(p *Player, paid int) bool {
	if p.sinceTreat <= treatEvery {
		return false
	}
	g.offerOuting(p, paid)
	return true
}

func (g *Game) offerOuting(p *Player, paid int) {
	p.sinceTreat = 0
	place := g.drawSplurge(p)
	g.show(p, Card{Kind: kindSplurge, Title: place.Name, Body: outingBody(place), Place: &place, Cost: outingCost(place), Cashflow: paid})
}

// unwanted is whether nobody at the table has anything that this buyer is looking for.
func (g *Game) unwanted(buyer Card) bool {
	return !slices.ContainsFunc(g.state.Players, buyer.waitsFor)
}
