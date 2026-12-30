package game

// botTax sends a return that is late, and owns up once the Ministry has asked. Bots never leave a return, but somebody who has gone may have.
func botTax(p *Player) (Action, bool) {
	m := p.Ministry
	switch {
	case p.hides() && p.Taxes.asking:
		return Action{Type: "tellMinistry"}, true
	case m == nil || m.Late == nil:
	case p.canPay(m.Late.owed()):
		return Action{Type: "sendReturn", Option: returnPay}, true
	default:
		return Action{Type: "sendReturn", Option: returnTime}, true
	}
	return Action{}, false
}

// botAsked answers the garage and the Ministry.
func (g *Game) botAsked(p *Player, card *Card) (Action, bool) {
	if p.ID != g.state.TurnID || !card.asked().waits() {
		return Action{}, false
	}
	answer := func(option int) (Action, bool) { return Action{Type: "answer", Option: option}, true }
	switch {
	case card.home != nil:
		return answer(homeHelp)
	case card.Hobby != nil:
		return answer(botHobbyAnswer(p, card.Hobby))
	case card.Favour != nil:
		return answer(g.botFavour(p, card))
	case card.VAT != "":
		return answer(g.botVATAnswer(p, card))
	case p.Ring == ringOuter:
		return answer(g.botAdvised(p, card))
	case card.Return != nil && p.canPay(card.Return.Tax):
		return answer(returnPay)
	case card.Return != nil:
		return answer(returnTime)
	case card.misspelt():
		return answer(receiptsLost)
	case card.Tax != nil && p.Cash >= card.Tax.Costs[receiptsKept]:
		return answer(receiptsKept)
	case card.Tax != nil:
		return answer(receiptsLost)
	case p.Car != nil && p.Cash-card.Car.Costs[carService] >= botReserve(p)/2:
		return answer(carService)
	case p.Car == nil && p.Cash >= card.Car.Costs[carService] && g.rng.IntN(3) > 0: // drawn, not counted off by turn, which would pick out the same seats
		return answer(carService)
	}
	return answer(carPutOff)
}
