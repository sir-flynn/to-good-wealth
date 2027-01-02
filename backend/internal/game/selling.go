package game

import "slices"

// quickPercent is what somebody in a hurry gets of what a thing is worth. There are no loans in The Good Life, so this is how to raise money.
const quickPercent = 70

// quickSale is what some or all of a holding would bring in now, after its mortgage. Shares have a price every day, and get it.
// Growth has to last until a payday to count, or everybody would grow a business just to sell it.
func (h *Holding) quickSale(qty int) int {
	if h.Kind == kindShares {
		return h.Worth * qty
	}
	return max(0, (h.value()-h.fresh)*quickPercent/100-h.Mortgage)
}

// quickSale sells something at once, for less than a buyer would pay.
func (g *Game) quickSale(p *Player, holdingID string, qty int) error {
	h := p.holding(holdingID)
	switch {
	case p.Ring != ringOuter:
		return refuse("in The Grind you have to wait for a buyer")
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only sell in a hurry on your own turn, before rolling")
	case h == nil:
		return refuse("you do not own that")
	case h.Tied:
		return refuse("you cannot sell what you began with in the first %d rounds", headStartRounds)
	}
	qty, err := h.quantity(qty)
	if err != nil {
		return err
	}
	if i := slices.IndexFunc(g.state.Companies, func(l Listing) bool { return h.Kind == kindShares && l.ID == h.Class }); i >= 0 {
		g.sellStake(p, i, qty) // which remembers it, for when the company's story ends
		return nil
	}
	g.partWith(p, h, qty, h.quickSale(qty), "quick")
	return nil
}

// goodLifeMult softens what a buyer pays for a thing in The Good Life, where it is worth so many more paydays than it was.
func goodLifeMult(mult int) int { return 100 + (mult-100)/2 }

// buyerCalls brings a buyer for one thing a player owns in The Good Life. It reports false if there is nothing anybody would
// want, or nothing that would leave its owner a pound after the mortgage.
func (g *Game) buyerCalls(p *Player) bool {
	wanted := func(h Holding) []marketOffer {
		return slices.DeleteFunc(slices.Clone(content().market), func(o marketOffer) bool {
			return h.Kind == kindShares || o.Class != h.Class || h.value()*p.buyerPays(o.Mult)/100 <= h.Mortgage
		})
	}
	own := slices.DeleteFunc(slices.Clone(p.Holdings), func(h Holding) bool { return len(wanted(h)) == 0 })
	if len(own) == 0 {
		return false
	}
	h := pick(g, own)
	offer := pick(g, wanted(h))
	card := Card{Kind: kindMarket, Title: offer.Title, Body: offer.Body, Class: h.Class, HoldingID: h.ID, Mult: p.buyerPays(offer.Mult)}
	if p.called(nameDoubted) {
		card.Body += " " + content().standing[nameDoubted].Buyer
	}
	g.show(p, card)
	return true
}
