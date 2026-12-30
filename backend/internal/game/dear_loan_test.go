package game

import (
	"slices"
	"strings"
	"testing"
)

// The table's players earn 3,000 and spend 2,000, so the bank stops at 7,000 and One Question Loans at 9,000 more.
const (
	testBankLimit = 7_000
	testDearLimit = 9_000
)

func checkDear(t *testing.T, p *Player) {
	t.Helper()
	owed := p.dearOwed()
	if p.Dear == nil {
		if owed > 0 || p.Ring == ringInner {
			t.Fatalf("%s has no record with One Question Loans", p.ID)
		}
		return
	}
	d := *p.Dear
	if d.Past == nil || len(d.Past) > maxDearPast || (d.Now != nil) != (owed > 0) || d.Room != max(0, d.Limit-owed) || p.Ring == ringOuter && d.Limit > 0 {
		t.Fatalf("%s owes %d and has an impossible record: %+v", p.ID, owed, d)
	}
	if d.Now != nil && (d.Now.Bought == nil || d.Now.Lent < owed || d.Now.Ended != "") {
		t.Fatalf("impossible loan: %+v", *d.Now)
	}
}

func TestTheBankLendsFirstAndOneQuestionLoansTheRest(t *testing.T) {
	for _, c := range []struct{ amount, bank, dear int }{
		{1_000, 1_000, 0},
		{testBankLimit, testBankLimit, 0},
		{testBankLimit + 1_000, testBankLimit, 1_000},
		{testBankLimit + testDearLimit, testBankLimit, testDearLimit},
	} {
		g := table(t, 2)
		p := current(g)
		do(t, g, p, p.borrowing(c.amount))
		equal(t, "bank", p.loan(bankLoanID).Balance, c.bank)
		equal(t, "dear", p.dearOwed(), c.dear)
		equal(t, "cash", p.Cash, 5_000+c.amount)
		equal(t, "cashflow", p.Finances.Cashflow, 1_000-c.bank/10-c.dear/5)
		equal(t, "room", p.Dear.Room, testDearLimit-c.dear)
		checkPlayer(t, p)
	}
	g := table(t, 2)
	p := current(g)
	do(t, g, p, p.borrowing(testBankLimit+3_000))
	equal(t, "log", g.state.Log[len(g.state.Log)-1].Text, p.Name+" borrowed £7,000 from the bank and £3,000 from One Question Loans.")
	do(t, g, p, p.borrowing(2_000)) // the bank has stopped
	equal(t, "log", g.state.Log[len(g.state.Log)-1].Text, p.Name+" borrowed £2,000 from One Question Loans.")
	equal(t, "dear", p.dearOwed(), 5_000)
}

// The bank's limit is exactly where its own check begins to fail, whatever somebody earns, owes and scores.
func TestTheBankLendsAllItSafelyCan(t *testing.T) {
	for _, job := range content().professions {
		for _, band := range creditBands {
			for _, rate := range []int{lowestRate, startRate, topRate, topRate + fixExtra} {
				p := current(table(t, 2))
				p.takeJob(job)
				p.Credit.Score, p.Rate = band.from, rate
				p.refresh()
				limit, spare := p.bankLimit(), p.worstCashflow()
				cost := func(loan int) int { return bankPayment(p.markedDown(), loan, max(rate, topRate)) }
				if limit > 0 && cost(limit) > spare || cost(limit+loanStep) <= spare {
					t.Errorf("%s, %s, at %s: the bank stops at %d with %d to spare", job.Name, band.name, percent(rate), limit, spare)
				}
			}
		}
	}
}

func TestOneQuestionLoansStopsAtThreeMonthsSalary(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	refused(t, g.Apply(p.ID, p.borrowing(testBankLimit+testDearLimit+loanStep)))
	do(t, g, p, p.borrowing(testBankLimit+testDearLimit))
	err := g.Apply(p.ID, p.borrowing(loanStep))
	refused(t, err)
	if !strings.Contains(err.Error(), "three months' salary") {
		t.Errorf("the ceiling is not explained: %v", err)
	}
	for _, job := range content().professions {
		p.takeJob(job)
		if limit := p.Dear.Limit; limit < 3*loanStep || limit > 3*job.Salary || limit <= 3*job.Salary-loanStep || limit%loanStep != 0 {
			t.Errorf("%s could borrow %d", job.Name, limit)
		}
	}
}

// Naming what would be owed stops a double press, and an older page, from borrowing at this price unawares.
func TestOneQuestionLoansIsNeverUsedUnawares(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	move := p.borrowing(testBankLimit + 2_000)
	equal(t, "names what is owed", move.Owed, 2_000)
	for _, owed := range []int{0, 1_000, 3_000, -2_000} {
		wrong := move
		wrong.Owed = owed
		before := snapshot(t, g)
		refused(t, g.Apply(p.ID, wrong))
		equal(t, "nothing changed", snapshot(t, g), before)
	}
	do(t, g, p, move)
	refused(t, g.Apply(p.ID, move))
	equal(t, "one loan", p.dearOwed(), 2_000)
}

func TestItsPriceNeverMoves(t *testing.T) {
	g, p := borrower(t)
	p.dropLoan(homeLoanID)
	p.dropLoan("car")
	g.lendDear(p, 3_000)
	refused(t, g.Apply(p.ID, Action{Type: "fix"})) // there is nothing to fix
	for _, score := range []int{minScore, startScore, maxScore} {
		for _, rate := range []int{lowestRate, topRate} {
			p.Credit.Score = score
			rateBecomes(g, rate)
			equal(t, "payment", p.loan(dearLoanID).Payment, 600)
		}
	}
}

func TestItHasToBeRepaidFirst(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Loans = []Loan{{ID: "car", Name: "Car finance", Balance: 4_000, Payment: 100}}
	p.addBankLoan(2_000)
	g.lendDear(p, 3_000)
	refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: bankLoanID, Amount: 1_000}))
	refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: "car", Amount: 4_000}))
	for _, amount := range []int{0, 500, -1_000, 4_000} {
		refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: dearLoanID, Amount: amount}))
	}
	do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 1_000})
	equal(t, "payment", p.loan(dearLoanID).Payment, 400)
	refused(t, g.Apply(p.ID, Action{Type: "repay", LoanID: "car", Amount: 4_000}))
	do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 2_000})
	do(t, g, p, Action{Type: "repay", LoanID: "car", Amount: 4_000})
	do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: 2_000})
	equal(t, "loans left", len(p.Loans), 0)
}

// The player is told how many paydays their savings would last. With nothing else happening, that has to be when the fresh start comes.
func TestSavingsLastAsLongAsThePlayerIsTold(t *testing.T) {
	for _, job := range content().professions {
		for _, spend := range []int{0, 1_000, 5_000} {
			g := table(t, 2)
			p := current(g)
			p.takeJob(job)
			p.Partner = &Partner{Status: partnerSeeing, Clues: make([]string, mostClues)}
			do(t, g, p, p.borrowing(p.bankLimit()+p.Dear.Room))
			p.Cash -= min(spend, p.Cash)
			loses := -p.Finances.Cashflow
			if loses <= 0 {
				t.Fatalf("%s borrowed all they could and still has %d a month", job.Name, -loses)
			}
			last := p.Cash / loses
			for payday := 1; payday <= last; payday++ {
				g.innerPayday(p)
				if fresh := p.habits.freshStart; fresh != (payday == last) {
					t.Fatalf("%s: savings for %d paydays, and a fresh start on payday %d was %v", job.Name, last, payday, fresh)
				}
			}
		}
	}
}

// Savings that do not cover the next payday bring a loan from the bank first, and a fresh start only if that does not cover the one after.
func TestSavingsForNoPaydaysBringAForcedLoan(t *testing.T) {
	for _, c := range []struct {
		dear, cash, due int
		fresh           bool
	}{
		{dear: 6_000, cash: 100, due: 200},
		{dear: 6_000, cash: 0, due: 200},
		{dear: 9_000, cash: 700, due: 800},
		{dear: 9_000, cash: 500, due: 800, fresh: true}, // 700 would be left, and the bank's loan makes it 900 a month
	} {
		g := table(t, 2)
		p := current(g)
		g.lendDear(p, c.dear)
		p.Cash = c.cash
		equal(t, "due", -p.Finances.Cashflow, c.due)
		g.innerPayday(p)
		equal(t, "a fresh start", p.habits.freshStart, c.fresh)
		if c.fresh {
			continue
		}
		equal(t, "made to borrow", p.habits.forced, true)
		equal(t, "cash", p.Cash, c.cash+loanStep-c.due)
		equal(t, "due next", -p.Finances.Cashflow, c.due+100)
	}
}

func TestLeavingTheGrindRepaysIt(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.lendDear(p, 9_000)
	p.addBankLoan(1_000)
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Name: "Flats", Qty: 1, Cashflow: p.Finances.Expenses + 1, Plot: at(0)}}
	p.refresh()
	cash := p.Cash
	g.escapeIfFree(p)
	equal(t, "ring", p.Ring, ringOuter)
	equal(t, "cash", p.Cash, cash+p.OuterIncome-9_000-1_000)
	equal(t, "how it ended", p.Dear.Past[0].Ended, dearLeft)
	equal(t, "nothing more on offer", p.Dear.Limit+p.Dear.Room, 0)
	checkPlayer(t, p)

	other := after(g, p)
	sendOut(other, 0)
	equal(t, "no memory, nothing sent", other.Dear == nil, true)
}

func TestAFreshStartWritesItOff(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.takeJob(content().profession("Airline pilot"))
	g.state.LastRoll = &Roll{PlayerID: p.ID}
	p.addBankLoan(2_000)
	g.lendDear(p, 20_000)
	p.Cash = 0
	g.charge(p, 1_000, "A bill")
	equal(t, "gone", p.dearOwed(), 0)
	fresh := g.state.LastRoll.FreshStart
	equal(t, "cleared", fresh.Cleared, 23_000)
	equal(t, "of which", fresh.Dear, 20_000)
	equal(t, "ordinary savings, not those of the first day", p.Cash, 4_000)
	equal(t, "how it ended", p.Dear.Past[0].Ended, dearFreshStart)
	equal(t, "mortgage, car and card stay", len(p.Loans), 3)
}

func TestItNeverBuildsAScore(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for range 20 {
		do(t, g, p, p.borrowing(testBankLimit+2_000))
		do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 2_000})
		do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: testBankLimit})
	}
	nextTurn(g, p)
	equal(t, "asking still counts once", p.Credit.Score, startScore+askedPoints)

	p.Credit.Score = startScore
	for range coolingTurns {
		nextTurn(g, p)
	}
	g.lendDear(p, 1_000)
	meetPayday(g, p)
	equal(t, "a payday met", p.Credit.Score, startScore+paidOthersPoints)
	equal(t, "the bank has learned nothing", p.Credit.Proven, false)
	do(t, g, p, Action{Type: "repay", LoanID: dearLoanID, Amount: 1_000})
	nextTurn(g, p)
	equal(t, "clearing it earns nothing", p.Credit.Score, startScore+paidOthersPoints)

}

func TestBothPaymentsCountAsAStretch(t *testing.T) {
	for _, c := range []struct {
		bank, dear int
		why        string
	}{{2_000, 0, markAsked}, {0, 2_000, markAsked}, {2_000, 2_000, markStretched}} { // 200 and 400, of the 1,000 they can spare
		g := table(t, 2)
		p := current(g)
		p.addBankLoan(c.bank)
		g.lendDear(p, c.dear)
		p.habits.asked = true
		nextTurn(g, p)
		equal(t, "why", lastWhy(p), content().credit[c.why])
	}
}

// Or it would be a way out of The Grind for anybody, and not a judgement.
func TestNoDealPaysForAWholeDepositBorrowedThere(t *testing.T) {
	for _, d := range slices.Concat(content().small, content().big) {
		if d.Kind == kindShares {
			continue
		}
		card := d.card()
		if card.Cashflow <= 0 {
			continue
		}
		offers := offersFor(&card)
		card.reprice(offers[len(offers)-1])
		if card.Cashflow*loanStep >= card.Cost*dearPrice {
			t.Errorf("%s pays %d a month for a deposit of %d", d.Title, card.Cashflow, card.Cost)
		}
	}
}

func TestBotsUseItToTopUpADeposit(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	card := deal{Kind: kindProperty, Class: "flat", Title: "Flat", Price: 90_000, Down: testBankLimit + 7_000, Cashflow: 900}.card()
	g.show(p, card)
	g.state.Card.Offers = nil
	move := g.BotAction(p.ID)
	equal(t, "borrows", move, Action{Type: "borrow", Amount: 9_000, Owed: 2_000})
	do(t, g, p, move)
	equal(t, "buys", g.BotAction(p.ID).Type, "buy")

	g.state.Card.Cashflow = 0 // it would lose money every month
	p.Loans = []Loan{}
	p.Cash = 0
	p.refresh()
	equal(t, "leaves it", g.BotAction(p.ID).Type, "done")

	p.Loans = []Loan{{ID: "car", Name: "Car finance", Balance: 1_000, Payment: 30}}
	p.Dear = nil
	p.refresh()
	g.lendDear(p, 5_000)
	p.Cash, g.state.Phase = 4_900, phaseRoll
	move, _ = botRepayment(p)
	equal(t, "repays it first", move, Action{Type: "repay", LoanID: dearLoanID, Amount: 3_000})
	do(t, g, p, move)
	_, more := botRepayment(p)
	equal(t, "leaves the car until it is clear", more, false)
}
