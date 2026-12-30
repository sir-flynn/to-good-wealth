package game

// botVAT puts right a registration that is late. Bots never leave one, but somebody who has gone may have.
func botVAT(p *Player) (Action, bool) {
	l := p.till.late
	switch {
	case l == nil || p.Ministry == nil:
		return Action{}, false
	case p.canPay(l.owed()):
		return Action{Type: "registerVat", Option: returnPay}, true
	}
	return Action{Type: "registerVat", Option: returnTime}, true
}

// botVATAnswer is what a bot says about VAT. Most prepare, some never do, and only a provocateur listens to the friend at the barbecue.
func (g *Game) botVATAnswer(p *Player, card *Card) int {
	costs := card.Tax.Costs
	switch card.VAT {
	case askDue:
		if p.Style == styleProvocateur && p.Cash-costs[vatSplit] >= botReserve(p) && g.rng.IntN(4) == 0 {
			return vatSplit
		}
		return vatRegister
	case askNear:
		if p.paidByPublic() == 0 { // nobody they sell to would mind
			return 0
		}
		return g.rng.IntN(vatLeave + 1)
	}
	switch {
	case g.rng.IntN(3) == 0:
		return vatLeave
	case p.Cash-costs[1] >= botReserve(p):
		return 1
	}
	return 0
}
