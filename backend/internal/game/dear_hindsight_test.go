package game

import "testing"

// boughtDear has a player borrow for a deal and buy it: 14,000 down, 2,000 of it from One Question Loans, for 300 a month.
func boughtDear(t *testing.T) (*Game, *Player, *Holding) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	g.show(p, deal{Kind: kindProperty, Class: "flat", Title: "Two flats", Price: 90_000, Down: 14_000, Cashflow: 300}.card())
	do(t, g, p, p.borrowing(9_000))
	do(t, g, p, Action{Type: "buy"})
	equal(t, "bought", p.Dear.Now.Bought[0], "Two flats")
	p.Cash += 5_000
	return g, p, &p.Holdings[0]
}

func sellTo(t *testing.T, g *Game, p *Player, holding string, percent int) {
	t.Helper()
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: percent})
	do(t, g, p, Action{Type: "sell", HoldingID: holding})
}

func TestWhatALoanCostAndWhatCameOfIt(t *testing.T) {
	g, p, flats := boughtDear(t)
	for range 3 {
		g.innerPayday(p)
	}
	do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 1_000})
	g.innerPayday(p)
	equal(t, "still owed", p.Dear.Now.Ended, "")
	do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 1_000})
	equal(t, "nothing owed", p.Dear.Now == nil, true)

	past := &p.Dear.Past[0]
	equal(t, "ended", past.Ended, dearRepaid)
	equal(t, "lent", past.Lent, 2_000)
	equal(t, "cost", past.Cost, 3*400+200)
	equal(t, "paydays", past.Paydays, 4)
	equal(t, "brought", past.Brought, 4*300)
	equal(t, "still owned", past.Sold, false)

	g.innerPayday(p)
	equal(t, "followed after the loan has gone", past.Brought, 5*300)
	equal(t, "though it costs nothing more", past.Cost, 3*400+200)
	sellTo(t, g, p, flats.ID, 120) // 108,000, less a mortgage of 76,000 and the 14,000 it took
	equal(t, "sold", past.Sold, true)
	equal(t, "counting the sale", past.Brought, 5*300+32_000-14_000)
}

func TestASaleAtALossCountsAgainstTheLoan(t *testing.T) {
	g, p, flats := boughtDear(t)
	sellTo(t, g, p, flats.ID, 90) // 81,000, less the mortgage of 76,000
	equal(t, "lost", p.Dear.Now.Brought, 5_000-14_000)
	equal(t, "sold", p.Dear.Now.Sold, true)
}

func TestARemortgagedPropertyIsNotCountedTwice(t *testing.T) {
	g, p, flats := boughtDear(t)
	flats.Mortgage += 10_000
	p.tookOut(flats, 9_000)
	equal(t, "borrowed money is not a return", p.Dear.Now.Brought, 0)
	sellTo(t, g, p, flats.ID, 120)
	equal(t, "only the fee is lost", p.Dear.Now.Brought, 32_000-14_000-1_000)
}

func TestARepaidLoanThatCostNothingSaysSo(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, p.borrowing(testBankLimit+1_000))
	do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 1_000})
	past := p.Dear.Past[0]
	equal(t, "cost and paydays", past.Cost+past.Paydays, 0)
	equal(t, "nothing bought", len(past.Bought), 0)
	for range maxDearPast + 2 {
		g.lendDear(p, 1_000)
		do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 1_000})
	}
	equal(t, "only the latest are kept", len(p.Dear.Past), maxDearPast)
}

func TestSharesBoughtWithALoanAreCountedApart(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	card := Card{Kind: kindShares, Class: "TEA", Title: "Tea", Price: 10, Cashflow: 1, Low: 5, High: 40}
	g.show(p, card)
	do(t, g, p, Action{Type: "buy", Qty: 100}) // with their own money
	g.show(p, card)
	do(t, g, p, p.borrowing(testBankLimit+1_000))
	do(t, g, p, Action{Type: "buy", Qty: 300})
	g.innerPayday(p)
	equal(t, "dividends on those alone", p.Dear.Now.Brought, 300)
	card.Price = 20
	g.show(p, card)
	do(t, g, p, Action{Type: "sell", HoldingID: p.Holdings[0].ID, Qty: 100})
	equal(t, "sold some at a gain", p.Dear.Now.Brought, 300+1_000)
	equal(t, "some are left", p.Dear.Now.Sold, false)
	do(t, g, p, Action{Type: "sell", HoldingID: p.Holdings[0].ID, Qty: 300})
	equal(t, "sold", p.Dear.Now.Brought, 300+3_000)
	equal(t, "none are left", p.Dear.Now.Sold, true)
}

func TestABusinessBoughtWithALoan(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.show(p, deal{Kind: kindBusiness, Class: "cafe", Title: "Cafe", Price: 20_000, Down: 13_000, Cashflow: 1_000}.card())
	do(t, g, p, p.borrowing(testBankLimit+1_000))
	do(t, g, p, Action{Type: "buy"})
	cafe := &p.Holdings[0]
	g.happen(p, cafe, companyEvent{Effect: effectWindfall, Percent: 10}, &Card{})
	equal(t, "a windfall counts", p.Dear.Now.Brought, 2_000)
	g.happen(p, cafe, companyEvent{Effect: effectCost, Percent: 5}, &Card{})
	equal(t, "and so does a cost", p.Dear.Now.Brought, 1_000)
	g.happen(p, cafe, companyEvent{Effect: effectClose}, &Card{HoldingID: cafe.ID})
	equal(t, "and closing down", p.Dear.Now.Brought, 1_000-13_000)
}
