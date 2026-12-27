package game

// botLetter reads a letter rightly two times in three. It pays for one it believes while nobody has their dream yet, unless that would
// put off its own.
func (g *Game) botLetter(p *Player) Action {
	believed := g.letter.real == (g.rng.IntN(3) > 0)
	cost, price := g.state.Card.Publicity.Costs[answerRight], g.dreamPrice(g.dream(p.DreamID))
	nextPayday := p.Cash + p.Finances.Cashflow
	putsOff := g.stampsShort(p) == 0 && nextPayday >= price && nextPayday-cost < price
	if believed && cost <= p.Cash && g.state.Closing == nil && !putsOff {
		return Action{Type: "answer", Option: answerRight}
	}
	return Action{Type: "answer", Option: answerLeave}
}
