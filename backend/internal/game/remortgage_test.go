package game

import (
	"fmt"
	"reflect"
	"slices"
	"testing"
)

func checkMortgages(t *testing.T, p *Player) {
	t.Helper()
	before := p.Remortgages
	p.refresh()
	if !reflect.DeepEqual(before, p.Remortgages) {
		t.Fatalf("%s has stale quotes: %+v, want %+v", p.ID, before, p.Remortgages)
	}
	if p.Ring == ringOuter && before != nil {
		t.Fatalf("%s can remortgage in The Good Life", p.ID)
	}
	if home := p.loan(homeLoanID); home != nil && home.Balance*100 > p.Home*creditBands[len(creditBands)-1].lends {
		t.Fatalf("%s owes %d on a home worth %d", p.ID, home.Balance, p.Home)
	}
	for _, r := range before {
		if r.Quotes == nil || (len(r.Quotes) == 0) != (r.Why != "") {
			t.Fatalf("no amounts and no reason, or both: %+v", r)
		}
		for _, q := range r.Quotes {
			if q.Amount <= 0 || q.Amount%loanStep != 0 || q.Cash+q.Fee != q.Amount || q.Cash < leastRelease || q.Owed != r.Owed+q.Amount || q.Owed*100 > r.Worth*r.Limit || q.Monthly <= 0 {
				t.Fatalf("bad quote %+v for %+v", q, r)
			}
		}
	}
}

// owner is a table whose current player owes 80,000 on a home worth 100,000, with this credit score.
func owner(t *testing.T, score int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Home, p.Credit.Score = 100_000, score
	p.Loans = []Loan{{ID: homeLoanID, Name: "Mortgage", Balance: 80_000}}
	p.refresh()
	return g, p
}

// landlord is a table whose current player owns a flat, with a buyer in front of them who offers half as much again as it is worth.
func landlord(t *testing.T) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "flat", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 80_000, Worth: 80_000, Mortgage: 75_000, Cashflow: 300, Qty: 1}}
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 150})
	return g, p
}

func most(r Remortgage) RemortgageQuote { return r.Quotes[len(r.Quotes)-1] }

func remortgageMost(p *Player, r Remortgage) Action {
	return Action{Type: "remortgage", HoldingID: r.ID, Owed: most(r).Owed}
}

func TestRemortgagingAHome(t *testing.T) {
	g, p := owner(t, 760)
	r := p.Remortgages[0]
	equal(t, "half", r.Quotes[0], RemortgageQuote{Amount: 5_000, Fee: 3_400, Cash: 1_600, Monthly: 25, Owed: 85_000})
	equal(t, "most", most(r), RemortgageQuote{Amount: 10_000, Fee: 3_600, Cash: 6_400, Monthly: 50, Owed: 90_000})
	flow := p.Finances.Cashflow
	do(t, g, p, remortgageMost(p, r))
	equal(t, "cash", p.Cash, 5_000+6_400)
	equal(t, "what the player is told", p.CashMoves[len(p.CashMoves)-1].Why, "Remortgaged your home")
	equal(t, "cashflow", p.Finances.Cashflow, flow-50)
	equal(t, "nothing left to take", len(p.Remortgages[0].Quotes), 0)
	rateBecomes(g, topRate)
	equal(t, "it follows the rate", p.loan(homeLoanID).Payment, homePayment(90_000, topRate))
}

func TestAFixedRateCoversABiggerMortgage(t *testing.T) {
	g, p := owner(t, 760)
	g.offerDeals()
	do(t, g, p, Action{Type: "fix"})
	do(t, g, p, remortgageMost(p, p.Remortgages[0]))
	rateBecomes(g, topRate)
	equal(t, "payment", p.loan(homeLoanID).Payment, homePayment(90_000, startRate+fixExtra))
}

func TestTheScoreDecidesHowMuch(t *testing.T) {
	for score, want := range map[int]int{250: 0, 500: 0, 600: 5_000, 760: 10_000} {
		_, p := owner(t, score)
		amount := 0
		if r := p.Remortgages[0]; len(r.Quotes) > 0 {
			amount = most(r).Amount
		}
		equal(t, "most on offer", amount, want)
	}
}

// The advice has to be worth following: the score it names must bring in money, and be within reach.
func TestTheReasonNamesAScoreThatWouldHelp(t *testing.T) {
	const (
		reason = "The bank lends you up to %d%% of what it is worth, and what you owe already leaves too little room once its 4%% fee is taken."
		good   = " With a credit score of 600 it would lend up to 85%."
		thin   = " Yours cannot pass 599 until you meet a payday while owing the bank a loan."
	)
	for _, c := range []struct {
		score, owed int
		proven      bool
		want        string
	}{
		{250, 80_000, true, fmt.Sprintf(reason, 70) + good},
		{350, 80_000, true, fmt.Sprintf(reason, 75) + good},
		{599, 80_000, false, fmt.Sprintf(reason, 80) + good + thin},
		{250, 72_000, false, fmt.Sprintf(reason, 70) + " With a credit score of 420 it would lend up to 80%."},
		{600, 84_000, true, fmt.Sprintf(reason, 85) + " With a credit score of 760 it would lend up to 90%."},
		{500, 89_000, true, fmt.Sprintf(reason, 80)},
		{760, 90_000, true, fmt.Sprintf(reason, 90)},
	} {
		_, p := owner(t, c.score)
		p.Credit.Proven = c.proven
		p.loan(homeLoanID).Balance = c.owed
		p.refresh()
		equal(t, "reason", p.Remortgages[0].Why, c.want)
	}
}

func TestNobodyCanRemortgageOnTheirFirstTurn(t *testing.T) {
	for _, job := range content().professions {
		p := current(table(t, 2))
		p.takeJob(job)
		for _, r := range p.Remortgages {
			equal(t, job.Name, len(r.Quotes), 0)
		}
	}
}

func TestRemortgagingAProperty(t *testing.T) {
	g, p := landlord(t)
	r := p.Remortgages[0]
	equal(t, "valued at the offer", r.Worth, 120_000)
	equal(t, "most", most(r), RemortgageQuote{Amount: 21_000, Fee: 3_840, Cash: 17_160, Monthly: 140, Owed: 96_000})
	do(t, g, p, remortgageMost(p, r))
	equal(t, "cash", p.Cash, 5_000+17_160)
	equal(t, "passive income", p.Finances.Passive, 160)
	equal(t, "a sale pays less", g.state.Card.proceeds(p.Holdings[0], 1), 24_000)
	rateBecomes(g, topRate)
	equal(t, "the payment is set on the day", p.Finances.Passive, 160)
}

func TestAPropertyNeedsABuyerOfYourOwn(t *testing.T) {
	g, p := landlord(t)
	other := after(g, p)
	other.Holdings = []Holding{p.Holdings[0]}
	g.show(p, *g.state.Card)
	other.refresh()
	equal(t, "somebody else's buyer", len(other.Remortgages[0].Quotes), 0)
	do(t, g, p, Action{Type: "done"})
	do(t, g, other, Action{Type: "done"})
	equal(t, "once the buyer has gone", len(p.Remortgages[0].Quotes), 0)
}

func TestRemortgagingIsRefused(t *testing.T) {
	good := Action{Type: "remortgage", HoldingID: homeLoanID, Owed: 90_000}
	for name, spoil := range map[string]func(*Game, *Player, *Action){
		"an amount not on offer": func(_ *Game, _ *Player, a *Action) { a.Owed = 89_000 },
		"nothing":                func(_ *Game, _ *Player, a *Action) { a.Owed = 80_000 },
		"less than nothing":      func(_ *Game, _ *Player, a *Action) { a.Owed = 70_000 },
		"a fortune":              func(_ *Game, _ *Player, a *Action) { a.Owed = 1<<63 - 1 },
		"somebody else's":        func(_ *Game, _ *Player, a *Action) { a.HoldingID = "holding-99" },
		"choosing a deal":        func(g *Game, _ *Player, _ *Action) { g.state.Phase = phaseChoose },
		"in The Good Life":       func(_ *Game, p *Player, _ *Action) { sendOut(p, 0) },
		"a home paid off":        func(_ *Game, p *Player, _ *Action) { p.dropLoan(homeLoanID); p.refresh() },
		"no room in the budget":  func(_ *Game, p *Player, _ *Action) { p.Living += 900; p.refresh() },
		"a business": func(_ *Game, p *Player, a *Action) {
			p.Holdings = []Holding{{ID: "cafe", Kind: kindBusiness, Price: 90_000, Mortgage: 10_000, Qty: 1}}
			a.HoldingID = "cafe"
			p.refresh()
		},
	} {
		t.Run(name, func(t *testing.T) {
			g, p := owner(t, 760)
			a := good
			spoil(g, p, &a)
			refused(t, g.Apply(p.ID, a))
		})
	}
	g, p := owner(t, 760)
	refused(t, g.Apply(after(g, p).ID, good))
	do(t, g, p, good)
	refused(t, g.Apply(p.ID, good))
}

// Somebody weighing up an offer that came on another player's turn is being waited for, but the bank is not open to them.
func TestRemortgagingWaitsForYourOwnTurn(t *testing.T) {
	g, p := owner(t, 760)
	other := after(g, p)
	other.Home, other.Credit.Score, other.Loans = p.Home, p.Credit.Score, slices.Clone(p.Loans)
	other.Holdings = []Holding{{ID: "flat", Kind: kindProperty, Class: "flat", Price: 80_000, Worth: 80_000, Mortgage: 75_000, Cashflow: 300, Qty: 1}}
	other.refresh()
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 150})
	equal(t, "the seller is being waited for", slices.Contains(g.Pending(), other.ID), true)
	a := remortgageMost(other, other.Remortgages[0])
	refused(t, g.Apply(other.ID, a))
	equal(t, "still owed", other.loan(homeLoanID).Balance, 80_000)
	do(t, g, other, Action{Type: "done"})
	do(t, g, p, Action{Type: "done"})
	equal(t, "turn", g.state.TurnID, other.ID)
	do(t, g, other, a)
}

func TestTheSameMoveSentTwiceCountsOnce(t *testing.T) {
	g, p := owner(t, 760)
	p.Home, p.Salary = 200_000, 5_000
	p.loan(homeLoanID).Balance = 160_000
	p.refresh()
	half := p.Remortgages[0].Quotes[0]
	a := Action{Type: "remortgage", HoldingID: homeLoanID, Owed: half.Owed}
	do(t, g, p, a)
	equal(t, "the same amount is on offer again", most(p.Remortgages[0]).Amount, half.Amount)
	refused(t, g.Apply(p.ID, a))
	equal(t, "owed", p.loan(homeLoanID).Balance, 170_000)
}

// Whatever happens to a property afterwards, its owner would have had more from selling to the buyer they borrowed against.
func TestBorrowingAgainstAPropertyNeverBeatsSellingIt(t *testing.T) {
	c := content()
	quotes := 0
	for _, d := range append(append([]deal{}, c.small...), c.big...) {
		for _, m := range c.market {
			if d.Kind != kindProperty || d.Class != m.Class {
				continue
			}
			for _, band := range creditBands {
				g := table(t, 2)
				p := current(g)
				p.Salary, p.Credit.Score = 50_000, band.from
				card := d.card()
				g.addAsset(p, &card)
				g.show(p, Card{Kind: kindMarket, Class: m.Class, Mult: m.Mult})
				if len(p.Remortgages[0].Quotes) == 0 {
					continue
				}
				quotes++
				q, sale := most(p.Remortgages[0]), g.state.Card.proceeds(p.Holdings[0], 1)
				if q.Cash >= sale {
					t.Errorf("%s: borrowing brings %d and selling %d", d.Title, q.Cash, sale)
				}
				cash := p.Cash
				do(t, g, p, remortgageMost(p, p.Remortgages[0]))
				do(t, g, p, Action{Type: "sell", HoldingID: p.Holdings[0].ID})
				equal(t, "doing both loses the fee", p.Cash-cash, sale-q.Fee)
			}
		}
	}
	if quotes == 0 {
		t.Error("no property can ever be remortgaged")
	}
}

func TestRemortgagingAgainAndAgainGainsNothing(t *testing.T) {
	for _, first := range []int{0, 1} { // starting with half, or with the most
		g, p := owner(t, 760)
		taken, times := 0, 0
		for ; len(p.Remortgages[0].Quotes) > 0; times++ {
			quotes := p.Remortgages[0].Quotes
			q := quotes[min(first, len(quotes)-1)]
			do(t, g, p, Action{Type: "remortgage", HoldingID: homeLoanID, Owed: q.Owed})
			taken += q.Cash
		}
		if taken > 6_400 || times > 3 {
			t.Errorf("took %d in %d goes", taken, times)
		}
		g.reviewCredit(p)
		equal(t, "it counts as asking for a loan", p.Credit.Score, 760+askedPoints)
	}
}

func TestAFreshStartLeavesTheHomeMortgage(t *testing.T) {
	g, p := owner(t, 760)
	do(t, g, p, remortgageMost(p, p.Remortgages[0]))
	g.charge(p, 60_000, "A bill")
	equal(t, "cash", p.Cash, content().profession("Florist").Savings)
	equal(t, "still owed", p.loan(homeLoanID).Balance, 90_000)
}

func TestARiseNeverSinksSomebodyWhoRemortgaged(t *testing.T) {
	for _, job := range content().professions {
		for _, spare := range []int{100, 400, 5_000} {
			g := table(t, 2)
			p := current(g)
			p.takeJob(job)
			p.Credit.Score = 760
			p.refresh()
			p.Living += p.Finances.Cashflow - spare
			p.refresh()
			if len(p.Remortgages) == 0 || len(p.Remortgages[0].Quotes) == 0 {
				continue
			}
			do(t, g, p, remortgageMost(p, p.Remortgages[0]))
			rateBecomes(g, topRate)
			if p.Finances.Cashflow < 0 {
				t.Errorf("%s is left with %d a month", job.Name, p.Finances.Cashflow)
			}
		}
	}
}

func TestABotSwapsADearLoanForACheapOne(t *testing.T) {
	g, p := owner(t, 760)
	p.Cash = 500
	p.addBankLoan(3_000)
	p.Cash = 500
	a := g.BotAction(p.ID)
	equal(t, "move", a, Action{Type: "remortgage", HoldingID: homeLoanID, Owed: 85_000})
	do(t, g, p, a)
	do(t, g, p, g.BotAction(p.ID))
	equal(t, "owes the bank", p.loan(bankLoanID).Balance, 2_000)
}

func TestABotLeavesItsHomeOutOfAnOfferForSomethingElse(t *testing.T) {
	g, p := owner(t, 760)
	p.Cash = botBigDealCash - 2_000
	p.Holdings = []Holding{{ID: "flat", Kind: kindProperty, Class: "flat", Price: 80_000, Worth: 80_000, Mortgage: 60_000, Cashflow: 3_000, Qty: 1}}
	g.show(p, Card{Kind: kindMarket, Class: "garage", Mult: 150})
	equal(t, "the home has room", len(p.Remortgages[0].Quotes) > 0, true)
	equal(t, "somebody else's sort of place", g.BotAction(p.ID), Action{Type: "done"})
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 110})
	equal(t, "theirs", g.BotAction(p.ID).HoldingID, "flat")
}
