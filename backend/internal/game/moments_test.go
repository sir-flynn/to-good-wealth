package game

import "testing"

// kinds are what the moments tell of, in order.
func kindsOf(moments []Moment) string {
	out := ""
	for _, m := range moments {
		out += m.Kind + " "
	}
	return out
}

func TestTheBestOfAGameIsToldInTheOrderItCame(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	flat := aFlat()
	g.state.Race.Round = 3
	g.tellOf(p, *p.holding(g.addAsset(p, &flat)), Happening{Kind: saysDealBought, Amount: flat.Price})
	g.state.Race.Round = 20
	p.Holdings[0].Cashflow = 50_000
	p.refresh()
	g.crossOver(p)
	g.state.Race.Round = 30
	g.dreamCome(p, 5_000_000)
	g.tell(Happening{Kind: saysSuitHeard, PlayerID: p.ID, OtherID: other.ID, Result: endWon, Amount: 90_000})
	g.state.Race.Round = 40
	g.startClosing(closingFlag, p.ID)

	told := p.bestMoments(1)
	equal(t, "the four that matter most", kindsOf(told), "out dream court flag ")
	equal(t, "when", told[0].Round, 20)
	equal(t, "which dream", told[1].What, g.dream(p.DreamID).Name)
	equal(t, "against whom", told[2].What, other.Name)
	equal(t, "nothing of the other's", len(other.bestMoments(2)), 0)
}

func TestOnlyTheBiggestOfAKindIsKept(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for _, amount := range []int{40_000, 90_000, 60_000} {
		p.remember(Moment{Kind: momentDeal, Amount: amount})
	}
	equal(t, "one", len(p.past.moments), 1)
	equal(t, "the dearest", p.past.moments[0].Amount, 90_000)
	p.remember(Moment{Kind: momentBack, What: lossCase, Amount: 5})
	p.remember(Moment{Kind: momentBack, What: lossBroke, Amount: 10})
	equal(t, "every comeback", len(p.past.moments), 3)
	_ = g
}

func TestCatchingUpIsAStory(t *testing.T) {
	for _, tc := range []struct {
		was   low
		place int
		told  bool
	}{
		{low{12, 2, 20}, 1, true},
		{low{12, 2, 10}, 1, false}, // hardly behind at all
		{low{12, 2, 20}, 2, false}, // and never got past anybody
		{low{12, 5, 30}, 3, true},
		{low{12, 1, 20}, 1, false},
	} {
		p := &Player{past: past{low: tc.was}}
		told := p.bestMoments(tc.place)
		equal(t, "told", len(told) == 1, tc.told)
		if tc.told {
			equal(t, "from where", told[0], Moment{Kind: momentClimbed, Round: 12, Amount: tc.was.behind, From: tc.was.place})
		}
	}
}

func TestHowFarBehindIsSeenAsEachRoundBegins(t *testing.T) {
	g, p := outThere(t, 2)
	other := after(g, p)
	other.Ring, other.Fame, other.Holdings = ringInner, nil, []Holding{}
	other.refresh()
	g.state.Race.Round = 9
	g.noteStandings()
	equal(t, "behind", other.past.low, low{9, 2, p.score(g).Total})
	equal(t, "best payday", p.past.moments[len(p.past.moments)-1], Moment{Kind: momentPayday, Round: 9, Amount: p.OuterIncome})
	g.state.Encore = &Encore{}
	g.state.Race.Round = 10
	g.noteStandings()
	equal(t, "nothing after the end", other.past.low.round, 9)
}
