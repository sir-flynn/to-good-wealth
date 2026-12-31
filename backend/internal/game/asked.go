package game

// The garage and the Ministry of Brown Envelopes ask their questions in the same way as somebody whose roof leaks. This joins their cards
// to the others that wait for an answer.

func (m *Mending) waits() bool { return m != nil && m.Outcome == nil }

// asks tells whether a card waits for an answer from whoever's turn it is.
func (c *Card) asks() bool { return c.unanswered() || c.Row.waits() || c.asked().waits() }

// asked is what any of these want to know.
func (c *Card) asked() *Mending {
	switch {
	case c.home != nil:
		return c.home
	case c.Car != nil:
		return c.Car
	case c.Hobby != nil:
		return &c.Hobby.Mending
	case c.Favour != nil:
		return c.Favour
	}
	return c.Tax
}

// Answered tells whether one of these has had its answer, and shown what came of it.
func (c *Card) Answered() bool {
	if c.Row != nil {
		return !c.Row.waits()
	}
	m := c.asked()
	return m != nil && m.Outcome != nil
}

func (g *Game) answerAsked(p *Player, option int, ref string) error {
	card := g.state.Card
	if g.state.Phase == phaseCard && card.Row != nil {
		return g.answerRow(p, option, ref)
	}
	if g.state.Phase != phaseCard || p.ID != g.state.TurnID || !card.asked().waits() {
		return g.answer(p, option)
	}
	m := card.asked()
	switch {
	case option < 0 || option >= len(m.Answers):
		return refuse("choose one of the answers")
	case m.Costs[option] > p.Cash:
		return refuse("you do not have enough cash")
	case card.Return != nil && option == returnTime && p.canPay(card.Return.Tax):
		return refuse("you can pay it all today, and the Ministry has noticed")
	}
	g.settleAsked(p, option, option)
	return nil
}

// leaveAsked is what happens when nobody answers. Nothing is bought, but a tax return is sent, because somebody who is away should never
// come back to a fine.
func (g *Game) leaveAsked(p *Player) {
	card := g.state.Card
	switch {
	case card.Row.waits():
		g.leaveRow(p)
	case card.Car.waits():
		g.settleAsked(p, -1, carPutOff)
	case card.home.waits():
		g.settleAsked(p, -1, homeStay)
	case card.Hobby != nil && card.Hobby.waits():
		g.settleAsked(p, -1, hobbyNo)
	case card.Favour.waits():
		g.settleAsked(p, -1, favourLeave)
	case card.Return != nil && card.Tax.waits():
		does := returnPay
		if !p.canPay(card.Return.Tax) {
			does = returnTime
		}
		g.settleAsked(p, -1, does)
	case card.VAT == askDue && card.Tax.waits():
		g.settleAsked(p, -1, vatRegister) // for the same reason
	case card.VAT != "" && card.Tax.waits():
		g.settleAsked(p, -1, vatLeave)
	case card.Tax.waits():
		g.settleAsked(p, -1, receiptsLost)
	default:
		g.leaveUnanswered(p)
	}
}

func (g *Game) settleAsked(p *Player, chosen, does int) {
	card := g.state.Card
	defer p.markCard(card)
	switch {
	case card.home != nil:
		g.settleHome(p, chosen, does)
	case card.Car != nil:
		g.settleCar(p, chosen, does)
	case card.Hobby != nil:
		g.settleHobby(p, chosen, does)
	case card.Favour != nil:
		g.settleFavour(p, chosen, does)
	case card.Return != nil:
		g.settleReturn(p, chosen, does)
	case card.VAT != "":
		g.settleVAT(p, chosen, does)
	case card.Approach != nil && g.truth.false:
		g.settleFalse(p, chosen, does)
	case p.Ring == ringOuter:
		g.settleAdvice(p, chosen, does)
	default:
		g.settleReceipts(p, chosen, does)
	}
}
