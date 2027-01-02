package game

const (
	botStayMargin = 110 // percent of the first month's bill that a bot expects back before it moves in
	botSuiteOdds  = 50  // the chance of a stamp that makes another month in a suite worth it
)

// botResidency moves in for a good reason, never for the view.
func (g *Game) botResidency(p *Player, card *Card) bool {
	r := card.Residency
	if p.Ring == ringOuter {
		return r.odds(0) >= botSuiteOdds && g.stampsWanted(p) > 0
	}
	return r.Fee*r.odds(0) >= r.Cost*botStayMargin && p.Cash-card.Cost >= botReserve(p)
}

// botCheckOut leaves once another month is unlikely to pay for itself, or is all that keeps the bot in The Grind.
func (g *Game) botCheckOut(p *Player) (Action, bool) {
	r := p.Residency
	if p.mustCheckOut() {
		return Action{Type: "checkout"}, true
	}
	if r == nil || len(r.Months) == 0 {
		return Action{}, false
	}
	next, leave := r.odds(len(r.Months)), false
	if p.Ring == ringOuter {
		leave = next < botSuiteOdds || g.stampsWanted(p) == 0
	} else {
		leave = r.Fee*next <= r.Cost*100 || p.Finances.Passive > p.Finances.Expenses-r.Cost
	}
	return Action{Type: "checkout"}, leave
}
