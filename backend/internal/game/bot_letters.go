package game

// botLetter reads a letter rightly two times in three. It pays for one it believes until the last lap is called, unless that would put
// off its dream.
func (g *Game) botLetter(p *Player) Action {
	believed := g.letter.real == (g.rng.IntN(3) > 0)
	cost := g.state.Card.Publicity.Costs[answerRight]
	if believed && cost <= p.Cash && g.state.Closing == nil && !g.putsOffDream(p, cost) {
		return Action{Type: "answer", Option: answerRight}
	}
	return Action{Type: "answer", Option: answerLeave}
}

// putsOffDream tells whether paying this now would leave a bot short of a dream that it has the money for and may well reach on this roll, or
// that its next payday brings within reach.
func (g *Game) putsOffDream(p *Player, cost int) bool {
	if p.hasDream() || g.stampsShort(p) > 0 {
		return false
	}
	price, nextPayday := g.dreamToPay(p), p.Cash+p.Finances.Cashflow
	if p.Cash >= price && p.Cash-cost < price {
		if _, near := g.dreamAtHand(p); near {
			return true
		}
	}
	return nextPayday >= price && nextPayday-cost < price
}
