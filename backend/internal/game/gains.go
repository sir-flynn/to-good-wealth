package game

// Capital gains tax: what somebody in The Good Life pays on what a thing has gained while it was theirs. Every way of selling comes through
// here: a buyer, a quick sale, shares, a company's story ending, and a float. In The Grind nothing that a sale makes is taxed yet.

const (
	taxYear   = 4             // paydays, which is once round the ring
	ownedLong = 2 * taxYear   // before a business counts as long owned
	taxOnSale = "Tax on sale" // for a player's cash
)

// gainsBill is a SaleTax with what it uses up.
type gainsBill struct {
	SaleTax
	allowance, losses, lower int
}

// counted is what a thing counts as having cost: what was paid for it or, if it came from The Grind, what it was worth on the day, and
// whatever has been spent on making it better.
func (h *Holding) counted() int {
	if h.Base > 0 {
		return h.Base
	}
	return h.Price * h.Qty
}

func (h *Holding) countedFor(qty int) int { return h.counted() * qty / h.Qty }

// spentOn adds what making a thing better has cost. Repairs do not count.
func (h *Holding) spentOn(cost int) { h.Base = h.counted() + cost }

// longOwned reports whether a business has been its owner's for two years, which the lower rate asks for. What came from The Grind has.
func (h *Holding) longOwned() bool {
	return h.Kind == kindBusiness && (h.brought || h.held >= ownedLong)
}

// saleTax works out the tax on selling something for this much, before any mortgage. Paid is what reaches its owner, and the tax never
// takes more than that, since nobody goes into debt out here.
func (p *Player) saleTax(h *Holding, gross, cost, paid int) gainsBill {
	b := gainsBill{SaleTax: SaleTax{Gain: gross - cost, Net: paid}}
	if p.Ring != ringOuter || b.Gain <= 0 {
		return b
	}
	t, f := p.taxes(), content().taxFacts
	b.allowance = min(b.Gain, t.Free)
	b.losses = min(b.Gain-b.allowance, t.Losses)
	b.Free = b.allowance + b.losses
	left := b.Gain - b.Free
	if h.longOwned() {
		b.lower = min(left, t.Lower)
	}
	tax := min(paid, (b.lower*f.LowerGains.Value+(left-b.lower)*f.Gains.Value)/100)
	if p.sellsAbroad(h) {
		b.Away = tax
		return b
	}
	b.Tax, b.Net = tax, paid-tax
	return b
}

// takeGains settles the tax on a sale that has just been paid for, and returns it. A loss is kept to set against later gains.
func (g *Game) takeGains(p *Player, h *Holding, gross, cost, paid int) int {
	if p.Ring != ringOuter {
		return 0
	}
	t, b := p.taxes(), p.saleTax(h, gross, cost, paid)
	abroad := p.sellsAbroad(h)
	switch {
	case abroad && h.held < t.Abroad.paydays: // what is bought while living there is never taxed here
		return 0
	case b.Gain < 0:
		t.Losses -= b.Gain
	default:
		t.Free -= b.allowance
		t.Losses -= b.losses
		t.Lower -= b.lower
	}
	if abroad {
		t.Abroad.thisYear += b.Away
		if t.Abroad.Left > 0 {
			t.Abroad.Due += b.Away
		}
	}
	p.pay(-b.Tax, taxOnSale)
	return b.Tax
}

// floatShare is how much of what a business cost goes with the part of it that is sold in a float. The rest stays with what is kept, so
// floating first saves nothing in the end.
func (h *Holding) floatShare(raises int) int {
	return h.counted() * raises / max(1, raises+h.value())
}

// quickTax is what a quick sale of some or all of a holding would come to.
func (p *Player) quickTax(h *Holding, qty int) gainsBill {
	paid := h.quickSale(qty)
	return p.saleTax(h, paid+h.Mortgage, h.countedFor(qty), paid)
}

// saleOn is the tax on saying yes to a card, for the owner of whatever it wants, or nil where there is no gain to speak of. In The Good
// Life a buyer or a float always has one thing in mind.
func (g *Game) saleOn(p *Player, card *Card) *SaleTax {
	h := p.holding(card.HoldingID)
	if p.Ring != ringOuter || h == nil {
		return nil
	}
	var b gainsBill
	switch {
	case card.Kind == kindMarket:
		paid := card.proceeds(*h, h.Qty)
		b = p.saleTax(h, paid+h.Mortgage, h.counted(), paid)
	case card.Kind == kindCompany && card.Effect == effectFloat:
		b = p.saleTax(h, card.Gain, h.floatShare(card.Gain), card.Gain)
	default:
		return nil
	}
	return &b.SaleTax
}
