package game

import (
	"math/rand/v2"
	"slices"
	"testing"
)

// checkCover is part of the invariants every random game is held to.
func checkCover(t *testing.T, p *Player) {
	t.Helper()
	in := p.Insurance
	if in.Policies == nil || in.Past == nil || len(in.Past) > maxPast {
		t.Fatalf("%s has a nil or overlong list of cover", p.ID)
	}
	if p.Ring == ringOuter && (in.Quote != nil || len(in.Policies) > 0) {
		t.Fatalf("%s took cover to The Good Life", p.ID)
	}
	kinds := map[string]bool{}
	for _, c := range in.Policies {
		kind := content().plan(c.Plan).Kind
		if kinds[kind] || c.Premium <= 0 || c.Limit <= 0 || c.Months < 1 || c.Months > coverMonths || c.Left < 0 || c.Left > c.Months {
			t.Fatalf("bad cover: %+v", c)
		}
		kinds[kind] = true
	}
}

// quoted offers the current player one plan at a set price.
func quoted(t *testing.T, g *Game, planID string, premium int) *Player {
	t.Helper()
	p := current(g)
	q := g.price(p, content().plan(planID))
	if q == nil {
		t.Fatalf("no quote for %s", planID)
	}
	q.Premium = premium
	p.Insurance.Quote = q
	return p
}

func TestTakingCover(t *testing.T) {
	g := table(t, 2)
	refused(t, g.Apply(current(g).ID, Action{Type: "insure"}))
	p := quoted(t, g, "payslip-protector", 100)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "insure"}))
	do(t, g, p, Action{Type: "insure"})
	refused(t, g.Apply(p.ID, Action{Type: "insure"}))
	equal(t, "expenses", p.Finances.Expenses, 2_100)
	equal(t, "cash", p.Cash, 5_000)

	equal(t, "nothing before the first payday", g.claim(p, kindRedundancy, 2_000), 0)
	g.innerPayday(p)
	equal(t, "after a premium", p.Cash, 5_900)
	g.landRedundancy(p)
	equal(t, "most of a month's costs", g.state.Card.Covered, 1_800)
	equal(t, "cash", p.Cash, 5_900-2_100+1_800)
	equal(t, "a bill is not a redundancy", g.claim(p, "Locked out", 130), 0)
}

func TestIncomeCoverLeavesOutTheHotel(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Residency = &Residency{Cost: 2_000, Months: []StayMonth{{}}}
	p.refresh()
	equal(t, "expenses", p.Finances.Expenses, 4_000)
	q := g.price(p, content().plan("payslip-protector"))
	g.landRedundancy(p)
	equal(t, "worst loss", q.Loss, g.state.Card.Cost)
	equal(t, "worst loss, in pounds", q.Loss, 2_000)
}

func TestAPremiumNobodyCanAffordIsRefused(t *testing.T) {
	g := table(t, 2)
	p := quoted(t, g, "the-full-house", 1_001)
	refused(t, g.Apply(p.ID, Action{Type: "insure"}))
	p.Insurance.Quote.Premium = 1_000
	do(t, g, p, Action{Type: "insure"})
}

func TestCoverLastsSixMonths(t *testing.T) {
	g := table(t, 2)
	p := quoted(t, g, "the-full-house", 50)
	do(t, g, p, Action{Type: "insure"})
	for month := range coverMonths {
		equal(t, "policies", len(p.Insurance.Policies), 1)
		equal(t, "payday", g.innerPayday(p), 950)
		equal(t, "paid", p.Insurance.Policies[0].Paid, 50*(month+1))
		equal(t, "covered", g.claim(p, "Broken fence", 260), 160)
	}
	equal(t, "nothing left to pay", p.Finances.Expenses, 2_000)
	equal(t, "payday", g.innerPayday(p), 1_000)
	equal(t, "over", len(p.Insurance.Policies), 0)
	past := p.Insurance.Past[0]
	equal(t, "hindsight", past, PastCover{ID: past.ID, Name: "The Full House", For: "a repair at home", Taken: true, Paid: 300, Claimed: 960, Turn: 1})
}

func TestTurningCoverDownIsFollowedToo(t *testing.T) {
	g := table(t, 2)
	p := quoted(t, g, "the-full-house", 50)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	equal(t, "gone", p.Insurance.Quote == nil, true)
	cash := p.Cash
	for range coverMonths {
		equal(t, "payday", g.innerPayday(p), 1_000)
	}
	equal(t, "pays nothing", g.claim(p, "A leak from upstairs", 720), 0)
	g.innerPayday(p)
	equal(t, "cash", p.Cash, cash+7_000)
	past := p.Insurance.Past[0]
	equal(t, "hindsight", past, PastCover{ID: past.ID, Name: "The Full House", For: "a repair at home", Paid: 300, Claimed: 620, Turn: g.state.TurnNo})
}

func TestPayingPremiumsEarlyOpensTheGate(t *testing.T) {
	g := table(t, 2)
	p := quoted(t, g, "payslip-protector", 100)
	do(t, g, p, Action{Type: "insure"})
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Price: 9_000, Qty: 1, Cashflow: 2_050}}
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "held back by the premium", p.Ring, ringInner)
	id := p.Insurance.Policies[0].ID
	refused(t, g.Apply(p.ID, Action{Type: "settle", PolicyID: "nobody"}))
	p.Cash = 599
	refused(t, g.Apply(p.ID, Action{Type: "settle", PolicyID: id}))
	p.Cash = 1_000
	equal(t, "a bot sees it", g.BotAction(p.ID), Action{Type: "settle", PolicyID: id})
	do(t, g, p, Action{Type: "settle", PolicyID: id})
	refused(t, g.Apply(p.ID, Action{Type: "settle", PolicyID: id}))
	equal(t, "cash", p.Cash, 400)
	equal(t, "still covered", len(p.Insurance.Policies), 1)
	g.escapeIfFree(p)
	equal(t, "out", p.Ring, ringOuter)
	equal(t, "cover stays behind", len(p.Insurance.Policies), 0)
	equal(t, "remembered", p.Insurance.Past[0].Paid, 600)
}

func TestBusinessCover(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	equal(t, "nothing to cover", g.price(p, content().plan("open-all-hours")) == nil, true)
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Name: "Station cafe", Price: 90_000, Qty: 1, Stage: stageStartUp}}
	equal(t, "the small print rules it out", g.price(p, content().plan("shutter-and-daughters")) == nil, true)
	quoted(t, g, "open-all-hours", 100)
	do(t, g, p, Action{Type: "insure"})
	g.innerPayday(p)
	g.decks.company[stageStartUp] = newDeck([]companyEvent{{Effect: effectCost, Percent: 10, Title: "Paid late, again"}}, g.rng)
	g.landCompany(p)
	equal(t, "covered", g.state.Card.Covered, 8_100)
	equal(t, "no loan", len(p.Loans), 0)
	p.Holdings = []Holding{}
	p.refresh()
	equal(t, "no premium for a business that is gone", g.innerPayday(p), 1_000)
	equal(t, "over", len(p.Insurance.Policies), 0)
}

func TestAFreshStartEndsCover(t *testing.T) {
	g := table(t, 2)
	p := quoted(t, g, "the-full-house", 50)
	do(t, g, p, Action{Type: "insure"})
	p.Cash = 0
	g.charge(p, 12_000, "A bill")
	equal(t, "policies", len(p.Insurance.Policies), 0)
	equal(t, "expenses", p.Finances.Expenses, 2_000)
}

func TestPlansMakeSense(t *testing.T) {
	c := content()
	real := map[string]bool{kindRedundancy: true}
	for _, b := range c.bills {
		real[b.Title] = true
	}
	for _, e := range c.company {
		if e.Effect == effectCost {
			real[e.Title] = true
		}
	}
	for _, pl := range c.insurance {
		if pl.About == "" || pl.Print == "" || len(pl.Covers) == 0 || pl.Low <= 0 || pl.High < pl.Low || pl.Share <= 0 {
			t.Errorf("%s is incomplete", pl.ID)
		}
		for _, title := range pl.Covers {
			if !real[title] {
				t.Errorf("%s covers %q, which never happens", pl.ID, title)
			}
		}
	}
}

// grindOn plays one life in The Grind that never invests, so the only thing that differs is what it does with quotes. It returns
// the cash left after repaying what the bank is owed, and whether money ran out along the way.
func grindOn(t *testing.T, g *Game, seed uint64, months float64, take func(*Player) bool) (worth int, sunk bool) {
	t.Helper()
	*g.rng = *rand.New(rand.NewPCG(seed, 7)) // the decks share it
	g.shuffleDecks()
	p := g.state.Players[0]
	*p = *freshPlayer(*p)
	delete(g.declined, p.ID)
	p.takeJob(g.decks.professions.draw())
	p.Cash = int(months * float64(p.Finances.Expenses))
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Price: 40_000, Cashflow: 400, Qty: 1, Stage: stageGrowing}}
	p.refresh()
	for range 60 {
		g.state.TurnID, g.state.Phase, g.state.Card, p.SkipTurns = p.ID, phaseRoll, nil, 0
		if a, ok := botRepayment(p); ok && a.LoanID == bankLoanID {
			must(t, g.Apply(p.ID, a))
		}
		if p.Insurance.Quote != nil && p.Insurance.Quote.Premium <= p.Finances.Cashflow && take(p) {
			must(t, g.Apply(p.ID, Action{Type: "insure"}))
		}
		must(t, g.Apply(p.ID, Action{Type: "roll", Dice: 1}))
		sunk = sunk || g.state.LastRoll.FreshStart != nil
	}
	worth = p.Cash
	if bank := p.loan(bankLoanID); bank != nil {
		worth -= bank.Balance
	}
	return worth, sunk
}

// Judging each quote should beat both taking them all and taking none, for rich and poor alike.
func TestJudgingCoverPays(t *testing.T) {
	manyGames(t)
	const lives = 10_000
	habits := []struct {
		name string
		take func(*Player) bool
	}{
		{"never", func(*Player) bool { return false }},
		{"always", func(*Player) bool { return true }},
		{"judged", func(p *Player) bool { _, ok := botCover(p); return ok }},
	}
	people := []struct {
		name   string
		months float64
		worth  [3]int
	}{{name: "poor", months: 0.2}, {name: "rich", months: 6}}
	t.Run("lives", func(t *testing.T) { // the group waits for all of them
		for w := range people {
			who := &people[w]
			for i, habit := range habits {
				t.Run(who.name+" "+habit.name, func(t *testing.T) {
					t.Parallel()
					g := newBotGame(t, 1, 2)
					must(t, g.Start("p0"))
					total, sunk := 0, 0
					for seed := range uint64(lives) {
						worth, broke := grindOn(t, g, seed, who.months, habit.take)
						total += worth
						if broke {
							sunk++
						}
					}
					who.worth[i] = total / lives
					t.Logf("worth %d; fresh starts %d of %d", who.worth[i], sunk, lives)
				})
			}
		}
	})
	for _, who := range people {
		if judged := who.worth[2]; judged <= who.worth[0] || judged <= who.worth[1] {
			t.Errorf("%s: judging quotes does not pay", who.name)
		}
	}
}

// The figures on a quote are honest: priced and sampled from what really happens on the board.
func TestQuotesAreHonest(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Price: 40_000, Qty: 1, Stage: stageGrowing}}
	for _, pl := range content().insurance {
		honest(t, g, p, pl)
	}
}

// The same for somebody who lost their job on the last lap, or the one before it, for whom losing it again soon costs half.
func TestQuotesAreHonestSoonAfterLosingAJob(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Price: 40_000, Qty: 1, Stage: stageGrowing}}
	for _, p.shaken = range []int{5, 2} { // what is left at the quote, a lap apart
		honest(t, g, p, content().plan("payslip-protector"))
	}
}

func honest(t *testing.T, g *Game, p *Player, pl plan) {
	t.Helper()
	cost, back, paid := 0, 0, 0
	const tries = 4_000
	for i := range tries {
		q := g.price(p, pl)
		cost += q.Premium * q.Months
		back += q.back()
		// Follow two laps of real landings with this cover in place.
		if i%2 == 0 {
			paid += 2 * lapsWith(p, pl, q, uint64(i))
		}
	}
	t.Logf("%s: costs %d, its figures promise %d, it really pays %d", pl.Name, cost/tries, back/tries, paid/tries)
	if off := float64(paid) / float64(back); off < 0.85 || off > 1.15 {
		t.Errorf("%s promises %d and pays %d", pl.Name, back/tries, paid/tries)
	}
}

func lapsWith(p *Player, pl plan, q *Quote, seed uint64) (paid int) {
	rng, papers := rand.New(rand.NewPCG(seed, 5)), rand.New(rand.NewPCG(seed, 6))
	c := content()
	offered, lost := false, -5*innerSize // whether the last news of the business was an offer, and where they last lost their job
	board := buildInner()
	job := slices.IndexFunc(board, func(s Space) bool { return s.Kind == kindRedundancy })
	switch p.shaken { // paydays left at the quote, two laps into the walk
	case 5:
		lost = innerSize + job
	case 2:
		lost = job
	}
	events := slices.DeleteFunc(slices.Clone(c.company), func(e companyEvent) bool { return e.Stage != stageGrowing })
	pos := 0
	for pos < 5*innerSize { // let the start of the walk wear off, then count two laps
		pos += rng.IntN(6) + 1
		again := board[pos%innerSize].Kind == kindRedundancy && pos-lost <= 2*innerSize
		if board[pos%innerSize].Kind == kindRedundancy && pos > 2*innerSize {
			lost = pos // what came before the quote is set above
		}
		news := companyEvent{}
		if board[pos%innerSize].Kind == kindCompany { // from the start, since what came last decides what may come next
			news = events[papers.IntN(len(events))]
			for news.offers() == offered {
				news = events[papers.IntN(len(events))]
			}
			offered = !offered
		}
		if pos <= 2*innerSize || pos > 4*innerSize {
			continue
		}
		cause, loss := "", 0
		switch board[pos%innerSize].Kind {
		case kindBill:
			bills := billsFor(p)
			b := bills[rng.IntN(len(bills))]
			cause, loss = b.Title, b.Cost
		case kindCompany:
			if news.Effect == effectCost {
				cause, loss = news.Title, tens(p.Holdings[0].Price*news.Percent/100)
			}
		case kindRedundancy:
			cause, loss = kindRedundancy, p.Finances.Expenses
			if again {
				loss /= 2
			}
		}
		if slices.Contains(pl.Covers, cause) {
			paid += payout(loss, q.Excess, q.Limit)
		}
	}
	return paid
}
