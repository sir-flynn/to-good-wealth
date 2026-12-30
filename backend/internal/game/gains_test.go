package game

import (
	"testing"
)

// gainer is somebody in The Good Life with a flat and a mill that came with them, worth this much more than on the day.
func gainer(t *testing.T, gain int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000_000)
	g.becomeKnown(p)
	p.Holdings = []Holding{
		{ID: "flat", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 1_000_000, Worth: 1_000_000 + gain, Cashflow: 100_000, Qty: 1, brought: true},
		{ID: "mill", Kind: kindBusiness, Class: "cafe", Name: "A mill", Price: 1_000_000, Worth: 1_000_000 + gain, Cashflow: 100_000, Qty: 1, Stage: stageGrowing, brought: true},
	}
	p.refresh()
	return g, p
}

// callFor brings a buyer who pays this percentage of what a thing is worth.
func callFor(g *Game, p *Player, id string, mult int) *Card {
	g.show(p, Card{Kind: kindMarket, HoldingID: id, Class: p.holding(id).Class, Mult: mult})
	return g.state.Card
}

func TestTaxOnAGain(t *testing.T) {
	g, p := gainer(t, 0)
	card := callFor(g, p, "flat", 140)
	equal(t, "shown first", *card.Sale, SaleTax{Gain: 400_000, Free: 3_000, Tax: 95_280, Net: 1_304_720})
	cash := p.Cash
	do(t, g, p, Action{Type: "sell", HoldingID: "flat"})
	equal(t, "and then so", p.Cash, cash+1_304_720)
	equal(t, "one allowance a year", callFor(g, p, "mill", 140).Sale.Tax, 96_000)
	for range taxYear {
		g.yearOfTax(p)
	}
	equal(t, "and another the next", callFor(g, p, "mill", 140).Sale.Tax, 95_280)
	p.Taxes.Lower = 1_000_000
	equal(t, "a business, once they have claimed the lower rate", callFor(g, p, "mill", 140).Sale.Tax, 71_460)
	p.Taxes.Lower = 97_000
	equal(t, "for only so much", callFor(g, p, "mill", 140).Sale.Tax, 17_460+72_000)
	p.holding("mill").brought = false
	p.holding("mill").held = ownedLong - 1
	equal(t, "and only if it has been theirs for long enough", callFor(g, p, "mill", 140).Sale.Tax, 95_280)
}

func TestALossIsKeptForLater(t *testing.T) {
	g, p := gainer(t, 0)
	do(t, g, p, Action{Type: "quickSale", HoldingID: "flat"})
	equal(t, "nothing to pay", p.Cash, 1_700_000)
	equal(t, "kept", p.Taxes.Losses, 300_000)
	card := callFor(g, p, "mill", 140)
	equal(t, "set against the next gain", card.Sale.Tax, (400_000-303_000)*24/100)
	do(t, g, p, Action{Type: "sell", HoldingID: "mill"})
	equal(t, "and used up", p.Taxes.Losses, 0)
}

// Selling in pieces, or floating a thing before it is sold, must not save anybody tax.
func TestTaxCannotBeCutUp(t *testing.T) {
	shares := func() (*Game, *Player) {
		g, p := gainer(t, 0)
		g.quote(&Card{Kind: kindShares, Class: thruppenny, Price: 300})
		p.Holdings = []Holding{{ID: "s", Kind: kindShares, Class: thruppenny, Name: "Shares", Price: 100, Worth: 300, Base: 100_000, Qty: 1_000}}
		p.refresh()
		return g, p
	}
	g, whole := shares()
	do(t, g, whole, Action{Type: "quickSale", HoldingID: "s", Qty: 1_000})
	g, bits := shares()
	for range 10 {
		do(t, g, bits, Action{Type: "quickSale", HoldingID: "s", Qty: 100})
	}
	equal(t, "ten sales or one", bits.Cash, whole.Cash)

	g, sold := gainer(t, 1_000_000)
	h := sold.holding("mill")
	g.show(sold, Card{Kind: kindCompany, HoldingID: "mill", Effect: effectFloat, Gain: floatRaises(sold, h), Stage: stageListed})
	shown := *g.state.Card.Sale
	equal(t, "part of what it cost goes with the part that is sold", shown.Gain, 1_000_000-1_000_000/3)
	do(t, g, sold, Action{Type: "buy"})
	equal(t, "floated", sold.Cash, 1_000_000+shown.Net)
	card := callFor(g, sold, "mill", 100)
	equal(t, "in the end, all of the gain is taxed", shown.Gain+card.Sale.Gain, 1_000_000+2_000_000-1_000_000)
}

func TestWhatWasSpentOnAThingCounts(t *testing.T) {
	g, p := gainer(t, 0)
	ready(g, p)
	cost := p.holding("mill").Ways[0].Cost
	do(t, g, p, Action{Type: "improve", HoldingID: "mill"})
	equal(t, "what it cost to grow", p.holding("mill").Base, 1_000_000+cost)
	g.partWith(p, p.holding("mill"), 1, 0, "quick")
	equal(t, "and a loss of all of it", p.Taxes.Losses, 1_000_000+cost)
}

func TestTaxNeverTakesMoreThanASaleBrings(t *testing.T) {
	g, p := gainer(t, 2_000_000)
	p.holding("flat").Mortgage = 2_090_000
	p.refresh()
	h := p.holding("flat")
	equal(t, "all of it, and no more", h.Quick+h.QuickTax, 10_000)
	equal(t, "nothing left", h.Quick, 0)
	cash := p.Cash
	do(t, g, p, Action{Type: "quickSale", HoldingID: "flat"})
	equal(t, "and nothing owed", p.Cash, cash)
}

func TestACompanysStoryEndsWithTax(t *testing.T) {
	g, p := gainer(t, 0)
	l := &g.state.Companies[0]
	l.Price = 100
	p.Holdings = []Holding{{ID: "s", Kind: kindShares, Class: l.ID, Name: l.Name, Price: 1, Worth: 100, Base: 1_000, Qty: 1_000}}
	p.refresh()
	cash := p.Cash
	g.endListing(0)
	fetched := g.state.Endings[0].Price * 1_000
	if fetched == 0 {
		equal(t, "a bust is a loss", p.taxes().Losses, 1_000)
		return
	}
	equal(t, "after tax", p.Cash, cash+fetched-(fetched-4_000)*24/100)
}

func TestSalesInTheGrindAreNotTaxed(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	cash := p.Cash
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 200})
	equal(t, "nothing is said of it", g.state.Card.Sale == nil, true)
	do(t, g, p, Action{Type: "sell", HoldingID: "flat"})
	equal(t, "all of it", p.Cash, cash+170_000-74_000)
	equal(t, "and no file", p.Taxes == nil, true)
}

func TestOnlyWhatIsGainedOutHereIsTaxed(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	g.crossOver(p, 0)
	for _, h := range p.Holdings {
		equal(t, h.Name+" sells for what it was worth on the day", p.saleTax(&h, h.value()*h.Qty, h.counted(), h.value()*h.Qty).Tax, 0)
	}
}

// The browser works out the tax on some of a player's shares from this, so it must never have to guess.
func TestWhatAThingCostIsAlwaysShown(t *testing.T) {
	g, p := gainer(t, 0)
	l := &g.state.Companies[0]
	l.Price = 20
	beforeRoll(g)
	do(t, g, p, Action{Type: "invest", CompanyID: l.ID, Qty: 5_000})
	equal(t, "bought here", p.stakeIn(l.ID).Base, 100_000)
	equal(t, "and what came along", p.holding("flat").Base, 1_000_000)
	l.Price = 30
	do(t, g, p, Action{Type: "invest", CompanyID: l.ID, Qty: 1_000})
	equal(t, "with more of them", p.stakeIn(l.ID).Base, 130_000)
	do(t, g, p, Action{Type: "divest", CompanyID: l.ID, Qty: 3_000})
	equal(t, "and fewer", p.stakeIn(l.ID).Base, 65_000)
	equal(t, "taxed on the gain alone", p.Cash, 1_000_000-130_000+90_000-(25_000-3_000)*24/100)
}
