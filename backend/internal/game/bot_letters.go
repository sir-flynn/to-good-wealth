package game

// botLetter reads a letter rightly two times in three. It pays for one it believes while nobody has their dream yet, unless that would
// put off its own.
func (g *Game) botLetter(p *Player) Action {
	believed := g.letter.real == (g.rng.IntN(3) > 0)
	cost := g.state.Card.Publicity.Costs[answerRight]
	if believed && cost <= p.Cash && g.state.Closing == nil && !g.putsOffDream(p, cost) {
		return Action{Type: "answer", Option: answerRight}
	}
	return Action{Type: "answer", Option: answerLeave}
}

// putsOffDream reports whether spending this much would cost a player a dream they could otherwise afford by their next payday.
func (g *Game) putsOffDream(p *Player, cost int) bool {
	price, nextPayday := g.dreamPrice(g.dream(p.DreamID)), p.Cash+p.Finances.Cashflow
	return !p.hasDream() && g.stampsShort(p) == 0 && nextPayday >= price && nextPayday-cost < price
}
