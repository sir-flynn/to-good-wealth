package game

import "testing"

func ownsOne(p *Player, cashflow int) {
	p.Holdings = []Holding{{ID: "h-" + p.ID, Kind: kindBusiness, Name: "Corner laundrette", Cashflow: cashflow, Qty: 1, Plot: at(0)}}
	p.refresh()
}

func TestTheEmpireLadder(t *testing.T) {
	for _, tc := range []struct{ pays, points int }{
		{-100_000, 0}, {179_999, 0}, {180_000, 5}, {250_000, 10}, {350_000, 15}, {500_000, 20}, {700_000, 25},
		{999_999, 25}, {1_000_000, 30}, {1_400_000, 35}, {2_000_000, 40}, {2_800_000, 45}, {90_000_000, 45},
	} {
		g, p := outThere(t, 2)
		ownsOne(p, tc.pays)
		equal(t, "points", p.score(g).Empire, tc.points)
		equal(t, "in the total", p.score(g).Total, freedomPoints+tc.points)
		p.Ring = ringInner
		equal(t, "nothing in The Grind", p.score(g).Total, 0)
	}
}

func TestOnlyWhatSomebodyRunsIsTheirEmpire(t *testing.T) {
	g, p := outThere(t, 2)
	p.Cash = 90_000_000
	p.Holdings = []Holding{{ID: "s", Kind: kindShares, Class: thruppenny, Cashflow: 5_000_000, Qty: 100}}
	p.refresh()
	equal(t, "nothing for shares, a pension or cash", p.score(g).Empire, 0)
	p.Holdings = append(p.Holdings, Holding{ID: "f", Kind: kindProperty, Cashflow: 100_000, Qty: 1, Plot: at(0)})
	ownHotels(p, 1)
	hotel := p.Holdings[len(p.Holdings)-1]
	equal(t, "a property and a hotel count", p.empire(), 100_000+hotel.Cashflow)
}

func TestTheEmpireIsLive(t *testing.T) {
	g, p := outThere(t, 2)
	ownsOne(p, 500_000)
	equal(t, "four rungs", p.score(g).Empire, 20)
	ownsOne(p, 200_000)
	equal(t, "and three of them gone", p.score(g).Empire, 5)
}

func TestPointsForAName(t *testing.T) {
	for _, tc := range []struct{ reputation, points int }{{0, -5}, {29, -5}, {30, 0}, {40, 0}, {41, 0}, {42, 1}, {49, 4}, {50, 5}, {69, 14}, {100, 30}} {
		equal(t, "points", pointsForName(tc.reputation), tc.points)
	}
	g := table(t, 2)
	p := current(g)
	equal(t, "none in The Grind", p.score(g).Reputation, 0)
	g.crossOver(p)
	p.Fame.Reputation = 10
	equal(t, "taken from the rest", p.score(g).Total, freedomPoints+doubtedPoints)
}

func TestATotalIsNeverBelowNothing(t *testing.T) {
	g, p := outThere(t, 2)
	p.Holdings = []Holding{}
	p.Fame.Reputation = 0
	p.Ring = ringInner
	equal(t, "nothing", p.score(g).Total, 0)
}

func TestEveryDreamIsWorthTheSame(t *testing.T) {
	g, p := outThere(t, 2)
	for _, d := range g.state.Dreams {
		p.DreamID, p.DreamTurn = d.ID, 0
		equal(t, "what it would bring", p.score(g).DreamWorth, dreamPoints)
		equal(t, "nothing yet", p.score(g).Dream, 0)
		p.DreamTurn = 9
		equal(t, d.ID, p.score(g).Dream, dreamPoints)
	}
}

func TestAStampIsWorthNoPoints(t *testing.T) {
	g, p := outThere(t, 2)
	before := p.score(g)
	fillPassport(p, 9)
	equal(t, "the same", p.score(g), before)
}

func TestPointsAreOnTheTableFromTheFirstTurnToTheLast(t *testing.T) {
	g := table(t, 3)
	g.takeStock("p0")
	equal(t, "everybody's", len(g.state.Scores), 3)
	p := current(g)
	g.crossOver(p)
	for _, left := range []int{2, 1} {
		g.state.Closing = &Closing{Left: left, Total: 2}
		g.takeStock(p.ID)
		equal(t, "and in the last lap", g.state.Scores[0], p.score(g))
	}
}

// Nobody can tell from the points on the table that somebody is hiding something.
func TestNothingHiddenMovesThePublicPoints(t *testing.T) {
	g, p := outThere(t, 2)
	before := p.score(g)
	p.Fame.due = append(p.Fame.due, owed{-60, "The slide", "Somebody has found it."})
	equal(t, "as if nothing were", p.score(g), before)
}

func TestTies(t *testing.T) {
	for _, tc := range []struct {
		name    string
		give    func(a, b *Player)
		decided string
		winners int
	}{
		{"an earlier dream", func(a, _ *Player) { a.DreamTurn += 5 }, "dream", 1},
		{"a dream before as many points without", func(a, _ *Player) { a.DreamTurn = 0; ownsOne(a, 500_000) }, "dream", 1},
		{"more from what they run", func(a, b *Player) { ownsOne(b, 75_000); a.Cash++ }, "kept", 1},
		{"more cash", func(_, b *Player) { b.Cash++ }, "cash", 1},
		{"nothing at all", func(_, _ *Player) {}, scoreShared, 2},
		{"a better name", func(a, b *Player) { b.Fame.Reputation += 10; a.DreamTurn-- }, "reputation", 1},
		{"a comeback", func(a, b *Player) { b.Comebacks = []Comeback{{Kind: lossBroke, Points: 10, Back: true}}; a.DreamTurn-- }, "comebacks", 1},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, a := outThere(t, 2)
			b := after(g, a)
			for _, p := range g.state.Players {
				p.Holdings, p.Stamps = []Holding{}, []Stamp{}
				winDream(g, p)
				p.DreamTurn, p.Fame.Reputation = 40, 50
			}
			g.state.Closing = &Closing{Left: 1}
			tc.give(a, b)
			g.finish()
			r := g.state.Result
			equal(t, "decided by", r.Decided, tc.decided)
			equal(t, "winners", len(r.WinnerIDs), tc.winners)
			if tc.winners == 1 {
				equal(t, "who", r.WinnerIDs[0], b.ID)
				equal(t, "as before", g.state.WinnerID, b.ID)
				equal(t, "second place", r.Places[1].Place, 2)
			} else {
				equal(t, "both first", r.Places[1].Place, 1)
			}
		})
	}
}

func TestSavingsBreakATieWhereverTheyAreKept(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash, p.Reserved, p.Ministry = 900, 300, &Ministry{Pot: 200}
	equal(t, "all of it", p.savings(), 1_400)
	p.DreamTurn = 1
	equal(t, "what was put down has bought the dream", p.savings(), 1_100)
}
