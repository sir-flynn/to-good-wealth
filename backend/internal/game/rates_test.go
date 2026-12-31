package game

import (
	"encoding/json"
	"math/rand/v2"
	"strings"
	"testing"
)

func checkRates(t *testing.T, g *Game) {
	t.Helper()
	r := g.state.Rates
	if g.state.Phase == phaseLobby {
		equal(t, "rates in the lobby", r == nil, true)
		return
	}
	if r.Base < lowestRate || r.Base > topRate || r.DecisionIn <= 0 || r.DealsIn <= 0 || (r.Offer && r.Forecast == nil) {
		t.Fatalf("impossible rates: %+v", *r)
	}
	for _, p := range g.state.Players {
		want := r.Base
		if p.Fixed {
			want = r.Fix
		}
		equal(t, "rate paid by "+p.ID, p.Rate, want)
	}
}

// borrower is a table whose current player has a mortgage costing 440 a month at the opening rate, with fixed deals open.
func borrower(t *testing.T) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Loans = []Loan{{ID: homeLoanID, Name: "Mortgage", Balance: 88_000}, {ID: "car", Name: "Car finance", Balance: 4_000, Payment: 100}}
	p.refresh()
	for range quietRounds {
		g.bankRound()
	}
	return g, p
}

// rateBecomes has the bank announce a rate, as if it had decided on it.
func rateBecomes(g *Game, rate int) {
	g.state.Rates.Base = rate
	g.passOnRate()
}

func TestRatesMoveOnlyWhatTheyShould(t *testing.T) {
	g, p := borrower(t)
	p.addBankLoan(3_000)
	equal(t, "mortgage", p.loan(homeLoanID).Payment, 440)
	equal(t, "bank", p.loan(bankLoanID).Payment, 300)
	rateBecomes(g, 50)
	equal(t, "mortgage", p.loan(homeLoanID).Payment, 513)
	equal(t, "bank", p.loan(bankLoanID).Payment, 330)
	equal(t, "car", p.loan("car").Payment, 100)
	equal(t, "cash is untouched", p.Cash, 8_000)
	equal(t, "expenses", p.Finances.Expenses, 2_000+513+330+100)
}

func TestFixing(t *testing.T) {
	g, p := borrower(t)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "fix"}))
	do(t, g, p, Action{Type: "fix"})
	equal(t, "certainty costs extra", p.loan(homeLoanID).Payment, 476)
	refused(t, g.Apply(p.ID, Action{Type: "fix"}))
	rateBecomes(g, topRate)
	equal(t, "a rise passes by", p.loan(homeLoanID).Payment, 476)
	p.addBankLoan(1_000)
	equal(t, "new borrowing is covered", p.loan(bankLoanID).Payment, 105)
	g.state.Rates.DealsIn = 1
	g.bankRound()
	equal(t, "the deal ends", p.Fixed, false)
	equal(t, "back to the going rate", p.loan(homeLoanID).Payment, 586)
}

func TestFixingIsRefused(t *testing.T) {
	for name, spoil := range map[string]func(*Game, *Player){
		"too late":         func(g *Game, _ *Player) { g.decideRate() },
		"nothing to fix":   func(_ *Game, p *Player) { p.dropLoan(homeLoanID) },
		"choosing a deal":  func(g *Game, _ *Player) { g.state.Phase = phaseChoose },
		"in The Good Life": func(_ *Game, p *Player) { sendOut(p, 0) },
	} {
		t.Run(name, func(t *testing.T) {
			g, p := borrower(t)
			spoil(g, p)
			refused(t, g.Apply(p.ID, Action{Type: "fix"}))
		})
	}
	g := table(t, 2)
	refused(t, g.Apply(current(g).ID, Action{Type: "fix"})) // before the first deals
}

// Both choices should be told what they were worth, and one is the mirror of the other.
func TestHindsight(t *testing.T) {
	for _, fixed := range []bool{true, false} {
		for _, rate := range []int{30, 50} {
			g, p := borrower(t)
			if fixed {
				do(t, g, p, Action{Type: "fix"})
			}
			g.decideRate()
			rateBecomes(g, rate)
			for range 2 {
				g.innerPayday(p)
			}
			equal(t, "kept back until the end", p.LastDeal == nil, true)
			g.settleDeals()
			equal(t, "result", *p.LastDeal, DealResult{Fixed: fixed, Rate: 45, Saved: 2 * (homePayment(88_000, rate) - 476), Paydays: 2})
			equal(t, "a bystander with no loans", after(g, p).LastDeal == nil, true)
			g.settleDeals()
			equal(t, "said once", p.LastDeal == nil, true)
		}
	}
}

func TestTheBankKeepsItsTimetable(t *testing.T) {
	g := table(t, 2)
	var opened, decided []int
	last := ""
	for round := 1; round <= 30; round++ {
		before := g.state.Rates.DealsIn
		g.bankRound()
		if r := g.state.Rates; r.DealsIn > before {
			opened = append(opened, round)
		}
		if d := g.state.Rates.Last; d != nil && d.ID != last {
			decided, last = append(decided, round), d.ID
		}
		checkRates(t, g)
	}
	raw, err := json.Marshal([][]int{opened, decided})
	must(t, err)
	equal(t, "timetable", string(raw), "[[3,15,27],[5,9,13,17,21,25,29]]")
	for _, p := range g.state.Players {
		sendOut(p, 0)
	}
	before := *g.state.Rates
	g.bankRound()
	equal(t, "nobody left to lend to", *g.state.Rates, before)
}

// Nobody who borrowed as much as the bank allowed may be left losing money by rates alone.
func TestARiseNeverSinksSomebodyWhoBorrowedByChoice(t *testing.T) {
	for _, job := range content().professions {
		for _, rate := range []int{lowestRate, startRate, topRate, topRate + fixExtra} {
			g := table(t, 2)
			p := current(g)
			p.takeJob(job)
			p.Rate = rate
			p.refresh()
			for g.Apply(p.ID, Action{Type: "borrow", Amount: loanStep}) == nil {
			}
			if p.loan(bankLoanID) == nil {
				t.Errorf("%s cannot borrow at all at %s", job.Name, percent(rate))
			}
			p.Rate = max(rate, topRate)
			p.refresh()
			if p.Finances.Cashflow < 0 {
				t.Errorf("%s borrowed at %s and is left with %d a month", job.Name, percent(rate), p.Finances.Cashflow)
			}
		}
	}
}

func TestTheDirectionStaysSecret(t *testing.T) {
	g, p := borrower(t)
	p.tally = DealResult{Saved: 12_345}
	raw, err := json.Marshal(g.State())
	must(t, err)
	if strings.Contains(string(raw), "heating") || strings.Contains(string(raw), "12345") {
		t.Error("clients can see where rates are heading, or a result before its time")
	}
}

func TestRematchForgetsTheBank(t *testing.T) {
	g, p := borrower(t)
	do(t, g, p, Action{Type: "fix"})
	rateBecomes(g, topRate)
	g.state.Phase = phaseOver
	must(t, g.Rematch("p0"))
	everybodyReady(t, g)
	must(t, g.Start("p0"))
	equal(t, "rate", g.state.Rates.Base, startRate)
	checkRates(t, g)
	for _, p := range g.state.Players {
		equal(t, "fixed", p.Fixed, false)
	}
}

// Weighing up the forecast has to beat never fixing and always fixing, without ever being certain.
func TestReadingTheForecastPays(t *testing.T) {
	g := table(t, 2)
	g.rng = rand.New(rand.NewPCG(4, 2))
	const deals = 20_000
	never, always, judged, fixes, regretted := 0, 0, 0, 0, 0
	r := g.state.Rates
	r.DealsIn, r.DecisionIn = 1, 3
	for range deals {
		g.bankRound()
		fix, judge := r.Fix, r.worthFixing()
		variable, fixed := 0, 0
		for range dealRounds { // a mortgage of 120,000 costs 100 a month for each point, and every round counts the same
			variable += homePayment(120_000, r.Base)
			fixed += homePayment(120_000, fix)
			if r.DealsIn > 1 {
				g.bankRound()
			}
		}
		never += variable
		always += fixed
		if !judge {
			judged += variable
			continue
		}
		judged += fixed
		if fixes++; fixed > variable {
			regretted++
		}
	}
	months := float64(deals * dealRounds)
	a, b, c := float64(never)/months, float64(always)/months, float64(judged)/months
	t.Logf("average payment: £%.1f never fixing, £%.1f always fixing, £%.1f by reading the forecast", a, b, c)
	t.Logf("fixed %d of %d times and regretted %d%% of those", fixes, deals, regretted*100/fixes)
	if c >= a-3 || c >= b-3 {
		t.Error("judgement does not pay")
	}
	if regretted*100 < fixes*10 || regretted*100 > fixes*45 {
		t.Error("a well judged fix should usually pay, and sometimes not")
	}
	if a > b {
		t.Error("certainty should cost extra on average")
	}
}

// freshStarts plays a game in which the host borrows all the bank allows every turn, and counts everybody's fresh starts.
func freshStarts(t *testing.T, seed uint64, frozen bool) (host, bots int) {
	t.Helper()
	g := newBotGame(t, seed, 4)
	must(t, g.Start("p0"))
	if frozen {
		g.state.Rates.DealsIn, g.state.Rates.DecisionIn = 1<<30, 1<<30
	}
	roll := 0
	for g.inPlay() && g.state.TurnNo < 800 {
		id := g.Pending()[0]
		a := g.BotAction(id)
		if id == "p0" && g.state.Phase == phaseRoll && g.player(id).Ring == ringInner {
			for g.Apply(id, Action{Type: "borrow", Amount: loanStep}) == nil {
			}
			a = g.IdleAction(id)
		}
		must(t, g.Apply(id, a))
		if throw := g.state.LastRoll; throw != nil && throw.Seq != roll {
			if roll = throw.Seq; throw.FreshStart != nil && throw.PlayerID == "p0" {
				host++
			} else if throw.FreshStart != nil {
				bots++
			}
		}
	}
	return host, bots
}

func TestMovingRatesDoNotTrapAnybody(t *testing.T) {
	t.Parallel()
	const games = 200
	counts := map[bool][2]int{}
	for _, frozen := range []bool{true, false} {
		var n [2]int
		for seed := range uint64(games) {
			host, bots := freshStarts(t, seed, frozen)
			n[0], n[1] = n[0]+host, n[1]+bots
		}
		counts[frozen] = n
	}
	still, moving := counts[true], counts[false]
	t.Logf("fresh starts in %d games, reckless host and three bots: %v with a still rate, %v with a moving one", games, still, moving)
	if moving[0] > still[0]*5/4+games/10 || moving[1] > still[1]*5/4+games/10 {
		t.Error("moving rates cause too many fresh starts")
	}
}
