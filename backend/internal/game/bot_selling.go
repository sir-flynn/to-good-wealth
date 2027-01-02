package game

import "slices"

// botSelling is what a bot sells before it rolls in The Good Life: anything that brings in nothing and, to reach its dream this turn, as
// little as will do. It parts with no more than half of its best payday, since the game goes on after the dream.
func (g *Game) botSelling(p *Player) (Action, bool) {
	if p.Ring != ringOuter {
		return Action{}, false
	}
	for _, h := range p.Holdings {
		if h.Cashflow < 0 || h.Cashflow == 0 && h.Quick > 0 && !g.isListed(h) {
			return Action{Type: "quickSale", HoldingID: h.ID, Qty: h.Qty}, true
		}
	}
	if sale := g.saleForDream(p); len(sale) > 0 {
		return Action{Type: "quickSale", HoldingID: sale[0].ID, Qty: sale[0].Qty}, true
	}
	return Action{}, false
}

// isListed reports whether these are shares in one of the companies that publish reports, which a bot judges by those.
func (g *Game) isListed(h Holding) bool {
	return h.Kind == kindShares && slices.ContainsFunc(g.state.Companies, func(l Listing) bool { return l.ID == h.Class })
}

// dreamAtHand is how many spaces away a bot's dream is, if it has the stamps and about an even chance of getting that far on this roll.
func (g *Game) dreamAtHand(p *Player) (steps int, near bool) {
	if p.hasDream() || g.stampsShort(p) > 0 {
		return 0, false
	}
	if p.Reserved > 0 {
		return 0, true // they can buy it from here
	}
	steps = (g.plotOf(p.DreamID)-p.Pos+outerSize-1)%outerSize + 1
	return steps, steps*2 <= g.botDice(p)*7
}

// saleForDream is what would have to go to afford the dream by the time this roll gets there, or nothing if it is not worth trying.
func (g *Game) saleForDream(p *Player) []Holding {
	steps, near := g.dreamAtHand(p)
	if !near {
		return nil
	}
	paydays := 0
	for i := 1; i < steps; i++ {
		if g.state.Outer[(p.Pos+i)%outerSize].Kind == kindPayday {
			paydays++
		}
	}
	short := g.dreamToPay(p) - p.Cash - paydays*(p.Finances.Cashflow-g.worldCut(p))
	raises := func(h Holding) int { return h.Quick - paydays*h.Cashflow } // it is gone before they get there
	// One thing that is enough by itself, and pays the least, is better than several. Otherwise the biggest goes first.
	better := func(a, b Holding) int {
		enoughA, enoughB := raises(a) >= short, raises(b) >= short
		switch {
		case enoughA && enoughB:
			return a.Cashflow - b.Cashflow
		case enoughA:
			return -1
		case enoughB:
			return 1
		}
		return raises(b) - raises(a)
	}
	var sale []Holding
	left := p.OuterIncome
	own := slices.Clone(p.Holdings)
	for short > 0 {
		own = slices.DeleteFunc(own, func(h Holding) bool { return raises(h) <= 0 || (left-h.Cashflow)*2 < p.Scale })
		if len(own) == 0 {
			return nil
		}
		slices.SortStableFunc(own, better)
		sale = append(sale, own[0])
		short, left = short-raises(own[0]), left-own[0].Cashflow
		own = own[1:]
	}
	return sale
}

// botTakesOffer decides on a buyer in The Good Life. Selling pays once money is all that a dream wants, and this is more than the thing
// would bring in by then.
func (g *Game) botTakesOffer(p *Player, card *Card, h Holding) bool {
	if p.hasDream() {
		return g.botSellsWell(p, card, h)
	}
	saving := g.dreamToPay(p) - p.Cash
	return g.stampsShort(p) == 0 && saving > 0 && card.Sale != nil && card.Sale.Net > h.Cashflow*(saving/max(1, p.OuterIncome)+1)
}
