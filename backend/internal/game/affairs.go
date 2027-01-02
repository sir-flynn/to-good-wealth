package game

import "slices"

// How often each of a player's affairs comes up. The casino is drawn first and then tax, so whenever neither can come the others share
// their place as they share everything else.
const (
	casinoPercent = 10
	dealPercent   = 40 // of the rest: a big deal
	ownPercent    = 40 // something they own. What is left is a buyer for one of those
)

// affairs fills a landing that would otherwise ask nothing. It always puts a card on the table, or the game would stop: where nothing
// else will do, there is a big deal.
func (g *Game) affairs(p *Player) {
	if g.askAboutMoving(p) {
		return
	}
	if !p.hasAffairs() {
		g.offerBigDeal(p)
		return
	}
	if g.casinoOpen(p) && g.chance(casinoPercent) {
		g.openCasino(p)
		return
	}
	if g.taxAffair(p) {
		return
	}
	n := g.rng.IntN(100)
	if n < dealPercent {
		g.offerBigDeal(p)
		return
	}
	if n < dealPercent+ownPercent && g.ownAffair(p) {
		return
	}
	if !g.buyerCalls(p) {
		g.offerBigDeal(p)
	}
}

// hasAffairs is owning something that could need its owner, which shares never do.
func (p *Player) hasAffairs() bool {
	return slices.ContainsFunc(p.Holdings, func(h Holding) bool { return h.Kind != kindShares })
}

// ownAffair brings news of something a player owns: one of their businesses, or something that needs mending. It reports false if there
// is none to bring.
func (g *Game) ownAffair(p *Player) bool {
	trading := slices.ContainsFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindBusiness })
	if g.squeezeTill(p) {
		return true
	}
	if !(trading && g.chance(50)) && g.repair(p) {
		return true
	}
	if trading {
		g.landCompany(p)
	}
	return trading
}
