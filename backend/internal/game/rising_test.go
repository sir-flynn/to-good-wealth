package game

import "testing"

func business(id string, stage int) Holding {
	return Holding{ID: id, Kind: kindBusiness, Class: "cafe", Name: id, Price: 90_000, Cashflow: 1_500, Qty: 1, Stage: stage}
}

func dueNames(p *Player) (names string, rising bool) {
	due, rising := p.nextInBusiness()
	for _, h := range due {
		names += h.ID + " "
	}
	return names, rising
}

func TestNewsGoesToTheBusinessNearestTheStockMarket(t *testing.T) {
	p := current(table(t, 2))
	p.Holdings = []Holding{business("listed", stageListed), business("start-up", stageStartUp), business("growing", stageGrowing), business("other", stageGrowing)}
	due := func(what, want string, wantRising bool) {
		t.Helper()
		names, rising := dueNames(p)
		equal(t, what, names, want)
		equal(t, what+", rising", rising, wantRising)
	}
	due("not yet listed, and furthest on", "growing other ", true)
	p.Holdings[2].Snag, p.Holdings[3].Snag = "damp", "damp"
	due("nobody buys into those", "start-up ", true)
	p.till.small = 1
	due("and this one stays small", "listed start-up growing other ", false)
	p.Holdings = p.Holdings[:1]
	due("everything is listed", "listed ", false)
}

// Whatever the cards, of two landings with a business that could move up, one must offer it. The other never does, so that bad news still comes.
func TestAnOfferToMoveUpComesWithinTwoLandings(t *testing.T) {
	for _, stage := range []int{stageStartUp, stageGrowing} {
		g := table(t, 2)
		p := current(g)
		waited, landings, made := false, 0, 0
		for range 300 {
			p.Cash = 1_000_000
			p.Holdings = []Holding{business("cafe", stage)}
			g.landCompany(p)
			e := g.state.Card.Effect
			offered := e == effectGrow || e == effectFloat
			if waited && !offered {
				t.Fatalf("stage %d: two landings without an offer", stage)
			}
			waited = !offered
			landings++
			if offered {
				made++
			}
		}
		if made < landings/2-1 || made > landings/2+1 {
			t.Errorf("stage %d: %d offers in %d landings, want half", stage, made, landings)
		}
	}
}

func TestABusinessThatCannotMoveUpIsNeverAskedTo(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for range 300 {
		p.Cash = 1_000_000
		p.Holdings = []Holding{business("cafe", stageGrowing)}
		p.Holdings[0].Snag = "damp"
		g.landCompany(p)
		equal(t, "an offer", g.state.Card.Effect == effectFloat, false)
	}
}

// A quote says how likely a loss is, so it has to go by the same rule as the news.
func TestQuotesKnowHowOftenBadNewsComes(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	owned := func() {
		p.Cash, p.Holdings = 1_000_000, []Holding{business("cafe", stageGrowing), business("new", stageStartUp)}
	}
	owned()
	due, _ := g.hazards(p, content().plan("open-all-hours"))
	want := 0.0
	covered := map[string]bool{}
	for _, h := range due {
		want += h.chance
	}
	for _, title := range content().plan("open-all-hours").Covers {
		covered[title] = true
	}
	const landings = 20_000
	got := 0
	for range landings {
		owned()
		g.landCompany(p)
		if g.state.Card.Effect == effectCost && covered[g.state.Card.Title] {
			got++
		}
	}
	if rate := float64(got) / landings; rate < want*0.9 || rate > want*1.1 {
		t.Errorf("covered costs came in %.3f of landings, and quotes say %.3f", rate, want)
	}
}

func TestABusinessThatHasGoneUpInTheLastLapIsNotAskedToAgain(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{business("cafe", stageStartUp)}
	p.Holdings[0].raised = true
	_, rising := dueNames(p)
	equal(t, "rising", rising, false)
	for range 50 {
		g.landCompany(p)
		if e := g.state.Card.Effect; e == effectGrow {
			t.Fatal("it may go up one level at most")
		} else if e == effectClose {
			p.Holdings = []Holding{business("cafe", stageStartUp)}
			p.Holdings[0].raised = true
		}
	}
}
