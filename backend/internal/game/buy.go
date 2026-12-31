package game

import "slices"

// buy accepts the card on the table, whatever kind of yes it is asking for. Option is where a big deal is to stand, and nothing to any other card.
func (g *Game) buy(p *Player, qty, option int) error {
	card := g.state.Card
	switch {
	case g.state.Phase != phaseCard:
		return refuse("there is nothing to buy yet")
	case p.ID != g.state.TurnID:
		return refuse("this one is not offered to you")
	case card.Taken:
		return refuse("you have already done that")
	}
	if card.Kind == kindShares {
		if err := g.buyShares(p, card, qty); err != nil {
			return err
		}
		card.Taken = true
		return nil
	}
	if err := g.mayAccept(p, card, qty); err != nil {
		return err
	}
	if card.Sayso && option != standsHere && option != standsNext {
		return refuse("it can stand in this quarter or the next one round")
	}
	if card.Reserve > 0 {
		g.reserve(p, card)
		return nil
	}
	p.pay(-card.Cost, card.Title)
	card.Taken = true
	p.saidYes(card)
	defer g.spendDays(p, card.Days)
	switch card.Kind {
	case kindProperty, kindBusiness:
		g.buyAsset(p, card, option)
	case kindSplurge, kindVisit:
		g.goOut(p, card)
	case kindGiving:
		g.give(p)
	case kindCompany:
		g.advance(p, card)
	case kindVenture:
		g.buyStake(p, card)
	case kindDream:
		g.dreamCome(p, card.Cost)
		g.beginDream(p)
	case kindApproach:
		g.unmask(p, true)
	case kindResidency:
		g.moveIn(p, card)
	case kindMeeting:
		g.startSeeing(p, card)
	}
	return nil
}

var acceptable = []string{kindProperty, kindBusiness, kindSplurge, kindVisit, kindGiving, kindCompany, kindVenture, kindDream, kindApproach, kindResidency, kindMeeting}

func (g *Game) mayAccept(p *Player, card *Card, qty int) error {
	switch {
	case !slices.Contains(acceptable, card.Kind):
		return refuse("there is nothing to buy here")
	case card.gone():
		return refuse("the seller has sold it to somebody else")
	case card.Kind == kindApproach && !card.undecided():
		return refuse("you have already turned this down")
	case qty != 0 && qty != 1:
		return refuse("there is only one of these")
	case card.Kind == kindDream && g.state.Outer[p.Pos].DreamID != p.DreamID:
		return refuse("this is somebody else's dream")
	case card.Kind == kindDream && p.hasDream():
		return refuse("you already have your dream")
	case card.Reserve > 0 && card.Reserve <= p.Cash:
		return nil // the rest of the money and the stamps can come later
	case card.Kind == kindDream && g.stampsShort(p) > 0 && card.Reserve == 0:
		return refuse("you need more stamps in your passport first")
	case card.Cost > p.Cash:
		return refuse("you do not have enough cash")
	}
	return nil
}
