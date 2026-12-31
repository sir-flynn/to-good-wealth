package game

import (
	"fmt"
	"iter"
	"slices"
)

// How a loan from One Question Loans ended.
const (
	dearRepaid     = "repaid"
	dearLeft       = "left"
	dearFreshStart = "freshStart"

	maxDearPast = 4
)

// purchase is what a loan helped to buy, or as much of it as is still owned. Shares join any the player already had, so they are counted
// rather than taken to be the whole holding.
type purchase struct {
	holdingID string
	qty       int
	paid      int
}

// refreshDear keeps what One Question Loans would lend up to date. In The Good Life only the memory of it is left, if there is any.
func (p *Player) refreshDear() {
	if p.Dear == nil {
		p.Dear = &Dear{Past: []DearLoan{}}
	}
	if p.Ring == ringOuter {
		p.Dear.Limit, p.Dear.Room = 0, 0
		if len(p.Dear.Past) == 0 && p.Dear.Now == nil {
			p.Dear = nil
		}
		return
	}
	p.Dear.Price, p.Dear.Limit = dearPrice, p.dearLimit()
	p.Dear.Room = max(0, p.Dear.Limit-p.dearOwed())
}

// noteDear starts or adds to the record of a loan, with the card in front of the player, since that is what the money is for.
func (g *Game) noteDear(p *Player, amount int) {
	d := p.Dear
	if d.Now == nil {
		d.Now = &DearLoan{ID: fmt.Sprintf("dear-%d", g.nextID()), Turn: g.state.TurnNo, Bought: []string{}}
	}
	d.Now.Lent += amount
	g.shareWithBank(p)
	if card := g.inFront(); card != "" {
		d.Now.card = card
	}
}

// followPurchase remembers something bought from the card that a loan was taken out for.
func (p *Player) followPurchase(card *Card, holdingID string, qty, paid int) {
	if card.ID == "" || p.Dear == nil || p.Dear.Now == nil || p.Dear.Now.card != card.ID {
		return // a listed company has no card, and its own hindsight
	}
	now := p.Dear.Now
	now.Bought = append(now.Bought, card.Title)
	now.Sold = false
	now.purchases = append(now.purchases, purchase{holdingID, qty, paid})
}

// dearLoans are the loans remembered, oldest first, with any still owed last.
func (p *Player) dearLoans() iter.Seq[*DearLoan] {
	return func(yield func(*DearLoan) bool) {
		if p.Dear == nil {
			return
		}
		for i := range p.Dear.Past {
			if !yield(&p.Dear.Past[i]) {
				return
			}
		}
		if p.Dear.Now != nil {
			yield(p.Dear.Now)
		}
	}
}

func (l *DearLoan) owns() bool {
	return slices.ContainsFunc(l.purchases, func(b purchase) bool { return b.qty > 0 })
}

// eachPurchase visits whatever is still owned that a loan helped to buy, long after that loan has gone.
func (p *Player) eachPurchase(holdingID string, visit func(*DearLoan, *purchase)) {
	for l := range p.dearLoans() {
		for i := range l.purchases {
			if b := &l.purchases[i]; b.holdingID == holdingID && b.qty > 0 {
				visit(l, b)
			}
		}
	}
}

// brought counts money that something owned has made or, below zero, cost.
func (p *Player) brought(h *Holding, amount int) {
	p.chose.brought(h.ID, amount)
	p.eachPurchase(h.ID, func(l *DearLoan, b *purchase) { l.Brought += amount * b.qty / h.Qty })
}

// tookOut counts cash released from a property as part of what it cost coming back, since the bigger mortgage is paid when it is sold.
func (p *Player) tookOut(h *Holding, cash int) {
	p.chose.brought(h.ID, cash)
	p.eachPurchase(h.ID, func(_ *DearLoan, b *purchase) { b.paid -= cash })
}

// parted counts what some or all of a holding was sold for, less what it had cost. Call it before the holding shrinks.
func (p *Player) parted(h *Holding, qty, proceeds int) {
	p.chose.settled(h.ID, proceeds)
	left := qty
	p.eachPurchase(h.ID, func(l *DearLoan, b *purchase) {
		sold := min(left, b.qty)
		cost := b.paid * sold / b.qty
		l.Brought += proceeds*sold/qty - cost
		left, b.qty, b.paid = left-sold, b.qty-sold, b.paid-cost
		l.Sold = !l.owns()
	})
}

// lose counts something taken by a fresh start: it brings in nothing, and whatever was put into it has gone.
func (p *Player) lose(h *Holding) {
	p.eachPurchase(h.ID, func(l *DearLoan, b *purchase) { l.Lost += max(0, b.paid) })
	p.parted(h, h.Qty, 0)
}

// tallyDear notes at each payday what the loan cost and what the things it bought brought in.
func (p *Player) tallyDear() {
	p.tallyBank()
	if owed := p.dearOwed(); owed > 0 {
		p.Dear.Now.Paydays++
		p.Dear.Now.Cost += dearPayment(owed)
	}
	for i := range p.Holdings {
		p.brought(&p.Holdings[i], p.Holdings[i].Cashflow)
	}
	p.chose.try(func() { p.chose.monthOf(p) })
}

// stopFollowing lets go of what the loans bought, on leaving The Grind. Sums out there are too big to set against a loan in here.
func (p *Player) stopFollowing() {
	p.chose.gotOut()
	p.chose.settleAll(p)
	for l := range p.dearLoans() {
		l.purchases = nil
	}
}

// closeDear ends the loan, however it ended, and keeps the sums on it.
func (g *Game) closeDear(p *Player, how string) {
	p.dropLoan(dearLoanID)
	d := p.Dear
	if d == nil || d.Now == nil {
		return
	}
	d.Now.Ended, d.Now.Turn = how, g.state.TurnNo
	d.Past = append(d.Past, *d.Now)
	d.Now = nil
	if extra := len(d.Past) - maxDearPast; extra > 0 {
		d.Past = slices.Delete(d.Past, 0, extra)
	}
}
