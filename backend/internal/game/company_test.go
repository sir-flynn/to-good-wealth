package game

import "testing"

// companyTable seats a player who owns one business, with the next company card fixed.
func companyTable(t *testing.T, stage int, event companyEvent) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Class: "cafe", Name: "Station cafe", Price: 90_000, Mortgage: 73_000, Cashflow: 1_500, Qty: 1, Stage: stage}}
	p.refresh()
	event.Stage = stage
	g.decks.company[stage] = newDeck([]companyEvent{event}, g.rng)
	g.landCompany(p)
	return g, p
}

func TestCompanySpaceOffersAFirstBusiness(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.landCompany(p)
	equal(t, "kind", g.state.Card.Kind, kindBusiness)
	if g.state.Card.Cost > 5_000 {
		t.Errorf("a first business should be within reach, not %d", g.state.Card.Cost)
	}
}

func TestGrowing(t *testing.T) {
	g, p := companyTable(t, stageStartUp, companyEvent{Effect: effectGrow})
	refused(t, g.Apply(p.ID, Action{Type: "buy"})) // 22,500 is more than they have
	p.Cash = 30_000
	do(t, g, p, Action{Type: "buy"})
	h := p.Holdings[0]
	equal(t, "cash", p.Cash, 7_500)
	equal(t, "stage", h.Stage, stageGrowing)
	equal(t, "income", h.Cashflow, 2_400)
	equal(t, "price", h.Price, 135_000)
	equal(t, "passive", p.Finances.Passive, 2_400)
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
}

func TestRingingTheBell(t *testing.T) {
	g, p := companyTable(t, stageGrowing, companyEvent{Effect: effectFloat})
	do(t, g, p, Action{Type: "buy"})
	equal(t, "cash", p.Cash, 185_000)
	equal(t, "stage", p.Holdings[0].Stage, stageListed)
	equal(t, "still earns", p.Holdings[0].Cashflow, 1_500)
	equal(t, "stamp", p.hasStamp(stampBell), true)
}

func TestAHomeOutlastsItsMortgage(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.takeJob(profession{Name: "Vet", Salary: 9_000, Savings: 200_000, Loans: []Loan{{ID: homeLoanID, Name: "Mortgage", Balance: 160_000, Payment: 800}}})
	equal(t, "home", p.Home, 200_000)
	do(t, g, p, Action{Type: "repay", LoanID: homeLoanID, Amount: 160_000})
	equal(t, "home once paid off", p.Home, 200_000)
	equal(t, "passive", p.Finances.Passive, 0)
}

func TestNotFloatingChangesNothing(t *testing.T) {
	g, p := companyTable(t, stageGrowing, companyEvent{Effect: effectFloat})
	do(t, g, p, Action{Type: "done"})
	equal(t, "cash", p.Cash, 5_000)
	equal(t, "stage", p.Holdings[0].Stage, stageGrowing)
}

func TestThingsThatJustHappen(t *testing.T) {
	for _, tc := range []struct {
		effect               string
		percent              int
		cash, income, owning int
	}{
		{effectWindfall, 10, 14_000, 1_500, 1},
		{effectCost, 5, 500, 1_500, 1},
		{effectShrink, 20, 5_000, 1_200, 1},
		{effectClose, 0, 5_000, 0, 0},
	} {
		t.Run(tc.effect, func(t *testing.T) {
			g, p := companyTable(t, stageStartUp, companyEvent{Effect: tc.effect, Percent: tc.percent})
			equal(t, "cash", p.Cash, tc.cash)
			equal(t, "passive", p.Finances.Passive, tc.income)
			equal(t, "holdings", len(p.Holdings), tc.owning)
			refused(t, g.Apply(p.ID, Action{Type: "buy"}))
			do(t, g, p, Action{Type: "done"})
		})
	}
}

func TestEveryStageHasGoodAndBadNews(t *testing.T) {
	good, bad := map[int]int{}, map[int]int{}
	for _, e := range content().company {
		switch e.Effect {
		case effectGrow, effectFloat, effectWindfall:
			good[e.Stage]++
		case effectCost, effectShrink, effectClose:
			bad[e.Stage]++
		default:
			t.Errorf("%s has unknown effect %q", e.Title, e.Effect)
		}
		if needs := e.Effect == effectWindfall || e.Effect == effectCost || e.Effect == effectShrink; needs != (e.Percent > 0) {
			t.Errorf("%s has percent %d", e.Title, e.Percent)
		}
	}
	for stage := stageStartUp; stage <= stageListed; stage++ {
		if good[stage] == 0 || bad[stage] == 0 {
			t.Errorf("stage %d has %d good and %d bad events", stage, good[stage], bad[stage])
		}
	}
}

// Floating should be a real prospect, not a rumour, and not a certainty either.
func TestSomeCompaniesFloat(t *testing.T) {
	t.Parallel()
	const games = 200
	floated := 0
	for seed := range uint64(games) {
		g := newBotGame(t, seed, 4)
		must(t, g.Start("p0"))
		for g.inPlay() && g.state.TurnNo <= 4*simTurnsPerPlayer {
			id := g.Pending()[0]
			must(t, g.Apply(id, g.BotAction(id)))
		}
		for _, p := range g.state.Players {
			if p.hasStamp(stampBell) {
				floated++
				break
			}
		}
	}
	t.Logf("somebody rang the bell in %d of %d games", floated, games)
	if floated < games/10 || floated > games*9/10 {
		t.Errorf("somebody rang the bell in %d of %d games", floated, games)
	}
}
