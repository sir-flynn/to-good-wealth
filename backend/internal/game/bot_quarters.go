package game

// How bots play for the quarters. What winning one is worth to them is in worthPoints and lastJobs.

// botStands is where a bot has a big deal stand that it expects to pay this much: in the next quarter if that would win it and this one would
// not be won, and otherwise where it is.
func (g *Game) botStands(p *Player, card *Card, pays int) int {
	if !p.unaware && g.wouldWin(p, card.standsIn(standsNext), pays) && !g.wouldWin(p, card.standsIn(standsHere), pays) {
		return standsNext
	}
	return standsHere
}

// quarterWith is the quarter that something a player owns stands in, or none.
func (p *Player) quarterWith(holdingID string) int {
	if h := p.holding(holdingID); h != nil {
		return h.Quarter
	}
	return 0
}
