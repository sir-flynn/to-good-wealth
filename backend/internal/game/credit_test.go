package game

import "testing"

// meetPayday takes a player past a payday and on to their next turn.
func meetPayday(g *Game, p *Player) {
	g.innerPayday(p)
	g.state.TurnNo++
	g.reviewCredit(p)
}

func nextTurn(g *Game, p *Player) {
	g.state.TurnNo++
	g.reviewCredit(p)
}

func lastWhy(p *Player) string { return p.Credit.Marks[len(p.Credit.Marks)-1].Why }

func TestPayingOnTimeMakesBorrowingCheaper(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, Action{Type: "borrow", Amount: 2_000})
	equal(t, "the price holds until the bank looks again", p.Credit.Score, startScore)
	nextTurn(g, p)
	equal(t, "asking costs a little", p.Credit.Score, startScore+askedPoints)
	for range 6 {
		meetPayday(g, p)
	}
	equal(t, "score", p.Credit.Score, 610)
	equal(t, "payment", p.loan(bankLoanID).Payment, 160)
	equal(t, "cashflow", p.Finances.Cashflow, 840)
	equal(t, "nothing saved yet", p.Credit.Saved, 0)
	meetPayday(g, p)
	equal(t, "saved", p.Credit.Saved, 40)
}

func TestABankThatHasNeverLentKnowsLittle(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Loans = []Loan{{ID: "car", Balance: 4_000, Payment: 100}}
	p.refresh()
	for range 40 {
		meetPayday(g, p)
	}
	equal(t, "score", p.Credit.Score, thinScore)
	equal(t, "band", bandOf(p.Credit.Score).name, "Fair")
	p.Loans = []Loan{}
	meetPayday(g, p)
	equal(t, "no debts, no news", p.Credit.Score, thinScore)
}

func TestBorrowingAndRepayingOnOneTurnGainsNothing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for range 20 {
		do(t, g, p, Action{Type: "borrow", Amount: 1_000})
		do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: 1_000})
	}
	nextTurn(g, p)
	equal(t, "one request, however many forms", p.Credit.Score, startScore+askedPoints)
	equal(t, "says so", lastWhy(p), content().credit[markClearedEarly])

	// A loan that has done its work counts once, and only if it has really gone.
	p.addBankLoan(1_000)
	meetPayday(g, p)
	meetPayday(g, p)
	before := p.Credit.Score
	do(t, g, p, Action{Type: "repay", LoanID: bankLoanID, Amount: 1_000})
	do(t, g, p, Action{Type: "borrow", Amount: 1_000})
	nextTurn(g, p)
	if p.Credit.Score >= before {
		t.Errorf("swapping one loan for another raised the score from %d to %d", before, p.Credit.Score)
	}
}

func TestLoansCloseTogetherLookWorrying(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	ask := func() int {
		before := p.Credit.Score
		do(t, g, p, Action{Type: "borrow", Amount: 1_000})
		nextTurn(g, p)
		return p.Credit.Score - before
	}
	equal(t, "first", ask(), askedPoints)
	equal(t, "at once", ask(), askedAgainPoints)
	for range coolingTurns {
		nextTurn(g, p)
	}
	equal(t, "after a wait", ask(), askedPoints)
	do(t, g, p, Action{Type: "borrow", Amount: 4_000})
	nextTurn(g, p)
	equal(t, "close to the limit", lastWhy(p), content().credit[markStretched])
}

func TestTroubleHurtsAndTimeHeals(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 0
	g.charge(p, 1_400, "A bill")
	g.charge(p, 1_400, "A bill")
	nextTurn(g, p)
	equal(t, "forced, counted once a turn", p.Credit.Score, startScore+forcedPoints)

	for range 10 {
		p.Cash = 0
		g.charge(p, 40_000, "A bill")
		equal(t, "bank loan written off", p.loan(bankLoanID) == nil, true)
		nextTurn(g, p)
	}
	equal(t, "never worse than this", p.Credit.Score, minScore)
	paydays := 0
	for ; bandOf(p.Credit.Score).name != "Fair"; paydays++ {
		meetPayday(g, p) // owing nobody anything
	}
	equal(t, "paydays back from the very bottom", paydays, 8)
	equal(t, "says so", lastWhy(p), content().credit[markRecovering])
}

func TestMissedTurnsWaitForTheNews(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash, p.SkipTurns = 0, 2
	g.charge(p, 1_000, "A bill")
	g.show(p, Card{Kind: kindRedundancy})
	do(t, g, p, Action{Type: "done"})
	for g.state.TurnID != p.ID {
		equal(t, "no news yet", len(p.Credit.Marks), 0)
		q := g.player(g.state.TurnID)
		g.show(q, Card{Kind: kindBill})
		do(t, g, q, Action{Type: "done"})
	}
	equal(t, "told on the turn they can act", p.Credit.Marks[0].Turn, g.state.TurnNo)
}

func TestARematchForgetsTheScore(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Credit.Score, p.habits.forced = 200, true
	g.state.Phase = phaseOver
	must(t, g.Rematch("p0"))
	for _, p := range g.state.Players {
		equal(t, "score", p.Credit.Score, startScore)
		equal(t, "habits", p.habits, habits{})
	}
}

// A borrower is one way of using the bank. Everything else about how they play is the ordinary bot, except that all of them buy
// any property or business that pays and is not overpriced, so that only their borrowing differs.
type bankUser struct {
	name   string
	borrow func(p *Player, card *Card, loan int) bool
	keep   func(p *Player) int // how much of the bank loan to leave alone when there is cash to clear it
}

func (b bankUser) move(g *Game, p *Player) Action {
	card := g.state.Card
	if g.state.Phase == phaseRoll {
		a, ok := botRepayment(p)
		if ok && a.LoanID == bankLoanID && escapeLoan(p) == nil {
			a.Amount = min(a.Amount, p.loan(bankLoanID).Balance-b.keep(p))
			ok = a.Amount > 0
		}
		if ok {
			return a
		}
		return Action{Type: "roll", Dice: g.botDice(p)}
	}
	deal := card != nil && (card.Kind == kindProperty || card.Kind == kindBusiness)
	if g.state.Phase != phaseCard || g.state.TurnID != p.ID || !deal || card.Taken || card.Cashflow <= 0 || card.Worth < card.Price {
		return g.BotAction(p.ID)
	}
	if p.Cash >= card.Cost {
		return Action{Type: "buy"}
	}
	loan := (card.Cost - p.Cash + loanStep - 1) / loanStep * loanStep
	if loan <= p.bankLimit() && b.borrow(p, card, loan) {
		return Action{Type: "borrow", Amount: loan}
	}
	return Action{Type: "done"}
}

func pays(p *Player, card *Card, loan int) bool { return card.Cashflow > bankPayment(p, loan, p.Rate) }

func calm(p *Player, loan int) bool {
	owed := bankPayment(p, loan, p.Rate)
	if bank := p.loan(bankLoanID); bank != nil {
		owed += bank.Payment
	}
	return p.Credit.Cooling == 0 && owed*100 < (p.Finances.Cashflow+owed-bankPayment(p, loan, p.Rate))*stretchedPercent
}

func nothing(*Player) int { return 0 }
func aLittle(p *Player) int {
	if p.Credit.Score < 760 {
		return loanStep
	}
	return 0
}

var borrowers = []bankUser{
	{"never borrows", func(*Player, *Card, int) bool { return false }, nothing},
	{"always, repays fast", func(*Player, *Card, int) bool { return true }, nothing},
	{"always, keeps a little", func(*Player, *Card, int) bool { return true }, aLittle},
	{"calm, keeps a little", func(p *Player, c *Card, l int) bool { return pays(p, c, l) && calm(p, l) }, aLittle},
}

type borrowing struct {
	escape, saved, forced, fresh, score int
}

// live plays one game in which only the host uses the bank this way, up to the point they leave The Grind.
func live(t *testing.T, seed uint64, use bankUser) borrowing {
	t.Helper()
	g := newBotGame(t, seed, 4)
	g.state.Race.HeadStart = false // it shortens The Grind so much that no way of borrowing makes a difference to speed
	must(t, g.Start("p0"))
	p, out := g.player("p0"), borrowing{}
	for g.inPlay() && p.Ring == ringInner && g.state.TurnNo < 4*simTurnsPerPlayer {
		id := g.Pending()[0]
		a := g.BotAction(id)
		if id == p.ID {
			a = ifLent(g, p, use.move(g, p))
		}
		forced, fresh := p.habits.forced, p.habits.freshStart
		if err := g.Apply(id, a); err != nil {
			t.Fatalf("seed %d: %+v refused: %v", seed, a, err)
		}
		if p.habits.forced && !forced {
			out.forced++
		}
		if p.habits.freshStart && !fresh {
			out.fresh++
		}
	}
	out.escape, out.saved, out.score = g.state.TurnNo/4, p.Credit.Saved, p.Credit.Score
	return out
}

// Keeping a small loan through a few paydays has to beat clearing it at once, and care over when to borrow has to make borrowing
// cheaper than always saying yes. Being seen to be careful is not worth more than a good deal, though, and the figures say so.
func TestUsingTheBankWellPays(t *testing.T) {
	manyGames(t)
	const games = 2_000
	totals := make([]borrowing, len(borrowers))
	t.Run("borrowers", func(t *testing.T) { // the group waits for all of them
		for i, use := range borrowers {
			t.Run(use.name, func(t *testing.T) {
				t.Parallel()
				total := borrowing{}
				for seed := range uint64(games) {
					b := live(t, seed, use)
					total.escape += b.escape
					total.saved += b.saved
					total.forced += b.forced
					total.fresh += b.fresh
					total.score += b.score
				}
				totals[i] = total
				t.Logf("left The Grind on turn %.2f with a score of %d, which had saved £%.0f; forced to borrow %.2f times, %.3f fresh starts",
					float64(total.escape)/games, total.score/games, float64(total.saved)/games, float64(total.forced)/games, float64(total.fresh)/games)
			})
		}
	})
	escape, saved := map[string]float64{}, map[string]float64{}
	for i, use := range borrowers {
		escape[use.name], saved[use.name] = float64(totals[i].escape)/games, float64(totals[i].saved)/games
	}
	if escape["always, keeps a little"] >= escape["always, repays fast"] || saved["always, keeps a little"] <= saved["always, repays fast"] {
		t.Error("building a record with the bank does not pay")
	}
	if saved["calm, keeps a little"] <= saved["always, keeps a little"] || saved["calm, keeps a little"] < 2*saved["always, repays fast"] {
		t.Error("choosing when to borrow does not make borrowing cheaper")
	}
	if escape["never borrows"] <= escape["calm, keeps a little"] {
		t.Error("never borrowing beats using the bank with care")
	}
}
