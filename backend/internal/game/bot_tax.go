package game

// botTax settles a late return, which only happens to a bot that has taken over from somebody.
func (g *Game) botTax(p *Player) (Action, bool) {
	m := p.Ministry
	switch {
	case m == nil:
	case m.Late != nil && p.canPay(m.Late.owed()):
		return Action{Type: "sendReturn", Option: returnPay}, true
	case m.Late != nil:
		return Action{Type: "sendReturn", Option: returnTime}, true
	}
	return Action{}, false
}

// botAsked answers the garage and the Ministry.
func (g *Game) botAsked(p *Player, card *Card) (Action, bool) {
	if p.ID != g.state.TurnID || !card.Car.waits() && !card.Tax.waits() {
		return Action{}, false
	}
	answer := func(option int) (Action, bool) { return Action{Type: "answer", Option: option}, true }
	switch {
	case card.Return != nil && p.canPay(card.Return.Tax):
		return answer(returnPay)
	case card.Return != nil:
		return answer(returnTime)
	case card.Tax != nil && p.Cash >= card.Tax.Costs[receiptsKept]:
		return answer(receiptsKept)
	case card.Tax != nil:
		return answer(receiptsLost)
	case p.Car != nil && p.Cash-card.Car.Costs[carService] >= botReserve(p)/2:
		return answer(carService)
	case p.Car == nil && p.Cash >= card.Car.Costs[carService] && g.state.TurnNo%3 > 0: // so that some of them find out
		return answer(carService)
	}
	return answer(carPutOff)
}
