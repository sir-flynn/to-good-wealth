package game

import (
	"math/rand/v2"
	"testing"
)

func TestFinancesAddUp(t *testing.T) {
	p := current(table(t, 2))
	p.Children = 2
	p.Loans = []Loan{{ID: "car", Balance: 4_000, Payment: 100}}
	p.Holdings = []Holding{{Cashflow: 250, Qty: 1}, {Cashflow: 40, Qty: 40}}
	p.refresh()
	equal(t, "finances", p.Finances, Finances{Passive: 290, Income: 3_290, Expenses: 2_300, Cashflow: 990})
}

func TestBorrowAndRepay(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for _, amount := range []int{0, -1_000, 1_500, 8_000, 1 << 62} {
		refused(t, g.Apply(p.ID, Action{Type: "borrow", Amount: amount}))
	}
	refused(t, g.Apply(after(g, p).ID, Action{Type: "borrow", Amount: 1_000}))
	do(t, g, p, Action{Type: "borrow", Amount: 7_000})
	equal(t, "cash", p.Cash, 12_000)
	equal(t, "cashflow", p.Finances.Cashflow, 300)
	refused(t, g.Apply(p.ID, Action{Type: "borrow", Amount: 1_000}))

	for _, amount := range []int{0, -1_000, 500, 11_000} {
		refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: bankLoanID, Amount: amount}))
	}
	do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: 2_000})
	equal(t, "payment", p.loan(bankLoanID).Payment, 500)
	do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: 5_000})
	equal(t, "loans left", len(p.Loans), 0)
	refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: bankLoanID, Amount: 1_000}))

	p.Loans = []Loan{{ID: "car", Balance: 4_000, Payment: 100}, {ID: "home", Balance: 90_000, Payment: 450}}
	refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: "car", Amount: 1_000}))
	refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: "home", Amount: 90_000}))
	do(t, g, p, Action{Type: "repay", LoanID: "car", Amount: 4_000})
	equal(t, "expenses", p.Finances.Expenses, 2_450)
}

func TestNoBankWhileChoosingOrInTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.state.Phase = phaseChoose
	refused(t, g.Apply(p.ID, Action{Type: "borrow", Amount: 1_000}))
	g.state.Phase = phaseRoll
	sendOut(p, 0)
	refused(t, g.Apply(p.ID, Action{Type: "borrow", Amount: 1_000}))
}

func TestPaydayPassingAndLanding(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Partner = &Partner{Status: partnerSeeing, Clues: make([]string, mostClues)} // so that nobody new turns up
	p.Pos = 7
	g.moveInner(p, 2)
	equal(t, "passed", p.Cash, 6_000)
	p.Pos = 7
	g.moveInner(p, 1)
	equal(t, "landed", p.Cash, 7_000)
	equal(t, "card", g.state.Card.Kind, kindPayday)
	p.Pos = 23
	g.moveInner(p, 1)
	equal(t, "wrapped", p.Pos, 0)
	equal(t, "start pays too", p.Cash, 8_000)
	p.Pos = 7
	g.moveInner(p, 12)
	equal(t, "passed two", p.Cash, 10_000)
}

func TestCompulsoryCostBorrowsWhatIsMissing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 300
	g.charge(p, 1_400, "A bill")
	equal(t, "loan", p.loan(bankLoanID).Balance, 2_000)
	equal(t, "cash", p.Cash, 900)
}

func TestNegativePaydayIsCompulsory(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash, p.Living = 5_000, 2_800
	p.refresh()
	g.innerPayday(p)
	equal(t, "cash", p.Cash, 4_700)
	equal(t, "no fresh start", p.SkipTurns, 0)
}

func TestFreshStart(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 0
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Cashflow: 50, Qty: 1}}
	p.Loans = []Loan{{ID: "car", Balance: 4_000, Payment: 100}}
	p.refresh()
	g.charge(p, 12_000, "A bill")
	equal(t, "cash", p.Cash, content().profession("Florist").Savings)
	equal(t, "holdings", len(p.Holdings), 0)
	equal(t, "only the bank is cleared", len(p.Loans), 1)
	equal(t, "turns missed", p.SkipTurns, 2)
	equal(t, "cashflow", p.Finances.Cashflow, 900)
}

func TestBabyAndRedundancy(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for want := 1; want <= maxChildren; want++ {
		g.landBaby(p)
		equal(t, "children", p.Children, want)
	}
	g.landBaby(p)
	equal(t, "no fourth", p.Children, maxChildren)
	equal(t, "expenses", p.Finances.Expenses, 2_300)
	p.Pos = 19
	g.moveInner(p, 1)
	equal(t, "cash", p.Cash, 2_700)
	other := after(g, p)
	equal(t, "why", p.SkipWhy, missesRedundancy)
	do(t, g, p, Action{Type: "done"})
	equal(t, "nobody passed over yet", len(g.state.Passed), 0)
	for left := range 2 {
		equal(t, "other player goes again", g.state.TurnID, other.ID)
		if left > 0 {
			equal(t, "passed over", g.state.Passed[0], Passed{p.ID, missesRedundancy, 2 - left})
		}
		g.show(other, Card{Kind: kindBill})
		do(t, g, other, Action{Type: "done"})
	}
	equal(t, "then back", g.state.TurnID, other.ID)
	equal(t, "the last one missed", g.state.Passed[0], Passed{p.ID, missesRedundancy, 0})
	equal(t, "nothing left to explain", p.SkipWhy, "")
	equal(t, "the log says why", g.state.Log[len(g.state.Log)-1].Text, p.Name+" misses a turn after being made redundant.")
	g.show(other, Card{Kind: kindBill})
	do(t, g, other, Action{Type: "done"})
	equal(t, "back after two", g.state.TurnID, p.ID)
	equal(t, "nobody passed over any more", len(g.state.Passed), 0)
}

// landOn throws for the current player, trying seeds until the die shows a one and carries them to a space of this kind.
func landOn(t *testing.T, kind string, prepare func(*Player)) (*Game, *Player) {
	t.Helper()
	for seed := range uint64(100) {
		g := table(t, 2)
		g.rng = rand.New(rand.NewPCG(seed, 3))
		p := current(g)
		prepare(p)
		p.refresh()
		p.Pos = spaceOf(g.state.Inner[1:], kind) // one short, since the search skips space 0
		do(t, g, p, Action{Type: "roll", Dice: 1})
		if g.state.LastRoll.Dice[0] == 1 {
			return g, p
		}
	}
	t.Fatal("never threw a one")
	return nil, nil
}

func TestPaydayCardShowsWhatWasPaid(t *testing.T) {
	g, p := landOn(t, kindPayday, func(p *Player) { p.Cash, p.Living = 100, 2_800 })
	equal(t, "cash", p.Cash, 800)
	equal(t, "the loan makes next month worse", p.Finances.Cashflow, -400)
	equal(t, "card", g.state.Card.Cashflow, -300)
	equal(t, "title", g.state.Card.Title, momentCard(kindPayday, "shortPayday").Title)
	equal(t, "borrowed", g.state.LastRoll.Borrowed, 1_000)
	equal(t, "no fresh start", g.state.LastRoll.FreshStart == nil, true)
}

func TestPaydayThatForcesAFreshStartSaysSo(t *testing.T) {
	g, p := landOn(t, kindPayday, func(p *Player) {
		p.Cash, p.Living = 0, 2_300
		p.Loans = []Loan{{ID: bankLoanID, Balance: 10_000, Payment: 1_000}}
		p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Name: "A small flat", Qty: 1}}
	})
	equal(t, "card", g.state.Card.Cashflow, -800)
	equal(t, "title", g.state.Card.Title, momentCard(kindPayday, "shortPayday").Title)
	throw := g.state.LastRoll
	equal(t, "the loan went with the rest", throw.Borrowed, 0)
	equal(t, "sold", throw.FreshStart.Sold[0], "A small flat")
	equal(t, "cleared", throw.FreshStart.Cleared, 11_000)
	equal(t, "cash", throw.FreshStart.Cash, p.Cash)
	equal(t, "turns missed", p.SkipTurns, 2)
}

func TestOrdinaryLandingReportsNoLoan(t *testing.T) {
	g, _ := landOn(t, kindPayday, func(*Player) {})
	equal(t, "card", g.state.Card.Cashflow, 1_000)
	equal(t, "borrowed", g.state.LastRoll.Borrowed, 0)
}
