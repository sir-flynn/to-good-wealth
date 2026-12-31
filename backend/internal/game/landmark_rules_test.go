package game

import "testing"

func TestEachLandmarkChangesItsOwnCostAndNoOther(t *testing.T) {
	type costs struct{ visit, survey, mending, paydays int }
	usual := costs{40_000, 60_000, 21_000, 2}
	for id, want := range map[string]costs{
		"":               usual,
		landmarkFerry:    {20_000, 60_000, 21_000, 2},
		landmarkLookout:  {40_000, 0, 21_000, 2},
		landmarkWorkshop: {40_000, 60_000, 10_500, 2},
		landmarkTram:     {40_000, 60_000, 21_000, 1},
	} {
		g, _ := builders(t, 2)
		if id != "" {
			g.finishFor(id)
		}
		equal(t, "with "+id, costs{g.visitCost(40_000), g.surveyFee(60_000), g.mendCost(21_000), g.worksTime()}, want)
	}
}

func TestTheFerryHalvesVisitsButNotHotels(t *testing.T) {
	g, p := builders(t, 2)
	g.finishFor(landmarkFerry)
	pos := spaceOf(g.state.Outer, kindVisit)
	g.visit(p, &g.state.Outer[pos])
	equal(t, "half", g.state.Card.Cost, g.state.Outer[pos].Price/2)
	cash := p.Cash
	do(t, g, p, Action{Type: "buy"})
	equal(t, "and that is what they pay", cash-p.Cash, g.state.Outer[pos].Price/2)

	owner, hotel := after(g, p), spaceOf(g.state.Outer, kindVenture)
	g.holdStake(owner, hotel)
	p.Pos, cash = hotel, p.Cash
	g.landVenture(p, &g.state.Outer[hotel])
	equal(t, "a stay is no visit", cash-p.Cash, g.state.Outer[hotel].Price/10)
}

func TestTheTramHasWorkDoneByTheNextPayday(t *testing.T) {
	g, p := builders(t, 2)
	flat := p.own("flat")
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	g.finishFor(landmarkTram)
	flat.Works.risk = 0
	g.monthOfWorks(p)
	equal(t, "what had begun keeps its time", flat.Works != nil && flat.Works.Left == 1, true)
	g.monthOfWorks(p)
	equal(t, "level", flat.Level, 1)

	ready(g, p)
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	equal(t, "paydays", flat.Works.Left, 1)
	flat.Works.risk = 0
	g.monthOfWorks(p)
	equal(t, "done at the next", flat.Level, 2)
}

// Or everything that keeps work from overrunning would be worth nothing once the Tram is running.
func TestWorkMayStillOverrunWithTheTram(t *testing.T) {
	for _, tc := range []struct {
		name         string
		cash, needed int
	}{{"paid at once", 100_000, 0}, {"stopped", 100, 15_600}} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := builders(t, 2)
			g.finishFor(landmarkTram)
			flat := p.own("flat")
			do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
			p.Cash, flat.Works.risk = tc.cash, 100
			g.monthOfWorks(p)
			if tc.needed == 0 {
				equal(t, "paid", tc.cash-p.Cash, 15_600)
				equal(t, "and done that day", flat.Level, 1)
				return
			}
			equal(t, "still needed", flat.Works.Cost, tc.needed)
			p.Cash = 100_000
			ready(g, p)
			do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
			checkWorks(t, g, p)
			g.monthOfWorks(p)
			equal(t, "done, and never dearer again", flat.Level*1_000_000+p.Cash, 1_000_000+100_000-tc.needed)
		})
	}
}

func TestTheLookoutMakesSurveysFreeAndSparesAnEyeForThem(t *testing.T) {
	g, p := builders(t, 2)
	g.finishFor(landmarkLookout)
	p.Learnt = append(p.Learnt, Learnt{Kind: learntEye})
	g.offerBigDeal(p)
	cash := p.Cash
	do(t, g, p, Action{Type: "check"})
	equal(t, "cost", cash-p.Cash, 0)
	equal(t, "looked at", g.state.Card.Approach.Check != nil, true)
	equal(t, "the eye is still theirs", p.knows(learntEye), true)
}

func TestTheWorkshopHalvesMendingAndNothingElse(t *testing.T) {
	g, p := builders(t, 2)
	flat, cafe := p.own("flat"), p.own("cafe")
	proper, grow := flat.Ways[0].Cost, cafe.Ways[0].Cost
	before := broken(t, g, p, true).Repair.Costs
	ready(g, p)
	g.finishFor(landmarkWorkshop)
	after := broken(t, g, p, true).Repair.Costs
	for i := range before {
		equal(t, "half on a card", after[i], tens(before[i]/2))
	}
	ready(g, p)
	equal(t, "doing up costs the same", flat.Ways[0].Cost, proper)
	equal(t, "and so does growing", cafe.Ways[0].Cost, grow)
	cafe.Snag = "a snag"
	cafe.spoil(100_000, 500_000)
	ready(g, p)
	equal(t, "half for a snag", cafe.Ways[0].Cost, tens(tens(cafe.fullPay()*rightCost/100)/2))
}

func TestADreamTripTakesTheFerryToo(t *testing.T) {
	g, p := builders(t, 2)
	winDream(g, p)
	p.DreamLife = &DreamLife{effects: []dreamEffect{{Lines: []string{"Off you go."}}}, told: []int{0}}
	g.finishFor(landmarkFerry)
	if !g.dreamTrip(p, 0) {
		t.Fatal("nowhere new to go")
	}
	equal(t, "half", g.state.Card.Cost, visitCost(*g.state.Card.Place)/2)
}
