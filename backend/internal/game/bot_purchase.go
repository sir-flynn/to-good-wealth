package game

// botGoodwill is how many gifts a bot likes to have behind it before it is well known.
const botGoodwill = 2

// botPurchase decides whether to say yes to the card on the table.
func (g *Game) botPurchase(p *Player, card *Card) Action {
	pass, accept := Action{Type: "done"}, Action{Type: "buy"}
	switch card.Kind {
	case kindShares:
		return botShares(p, card)
	case kindProperty, kindBusiness:
		return g.botDeal(p, card)
	case kindApproach:
		return botApproach(p, card)
	}
	if g.mayAccept(p, card, 0) != nil {
		return pass
	}
	worthIt := false
	switch card.Kind {
	case kindSplurge:
		worthIt = p.Cash-card.Cost >= botReserve(p)/2 && !p.hasStamp(card.Title)
	case kindVisit:
		worthIt = !p.hasStamp(card.Title) && (g.stampsWanted(p) > 0 && !p.hasDream() || g.botSeesPlace(p, card))
	case kindGiving:
		worthIt = g.botGives(p, card)
	case kindCompany:
		worthIt = p.Cash-card.Cost >= botReserve(p)
	case kindVenture:
		worthIt = g.paysBack(p, card.Cost, card.Cashflow) || g.worthPoints(p, card.Cost, card.Cashflow, quarterOf(p.Pos))
	case kindResidency:
		worthIt = g.botResidency(p, card)
	case kindDream:
		worthIt = !p.deeds.without || card.Reserve == 0
	case kindMeeting:
		worthIt = botMeeting(card)
	}
	if p.livesAbroad() && card.Days > 0 {
		a := p.Taxes.Abroad
		days := a.Days + card.Days
		if days > a.Limit || card.Kind == kindResidency && a.overstays(days) {
			worthIt = false // they would live here again, now or at the first payday of a stay
		}
	}
	if worthIt {
		return accept
	}
	return pass
}

// botGives clears what it has borrowed first. In The Good Life it gives for a stamp it needs, or once its dream is in sight.
func (g *Game) botGives(p *Player, card *Card) bool {
	if p.Ring == ringInner {
		return p.Goodwill == 0 && p.loan(bankLoanID) == nil && p.dearOwed() == 0 && p.Cash-card.Cost >= botReserve(p)
	}
	needed := !p.hasStamp(stampFounded) && g.stampsWanted(p) > 0
	nearlyThere := p.hasDream() || p.Cash+p.OuterIncome >= g.dreamToPay(p)
	return needed || nearlyThere && p.Goodwill < botGoodwill && card.Cost <= g.botSpare(p)
}

func (g *Game) stampsShort(p *Player) int {
	return max(0, g.dream(p.DreamID).Stamps-len(p.Stamps))
}

// botHorizon estimates how many more paydays the bot will see before it can buy its dream.
func (g *Game) botHorizon(p *Player) int {
	if p.deeds.without && !p.hasDream() {
		return botLooksAhead
	}
	saving := max(0, g.dreamToPay(p)-p.Cash) / max(1, p.OuterIncome)
	return max(saving, g.stampsShort(p)*botPaydaysAStamp)
}
