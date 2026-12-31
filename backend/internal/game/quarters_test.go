package game

import (
	"fmt"
	"slices"
	"strings"
	"testing"
)

// checkQuarters is part of checkInvariants. Everything in The Good Life but shares stands in one of the quarters once there are any, and
// nothing in The Grind does.
func checkQuarters(t *testing.T, g *Game) {
	t.Helper()
	if g.state.Quarters == nil {
		return
	}
	equal(t, "quarters", len(g.state.Quarters), quarterCount)
	for _, p := range g.state.Players {
		for _, h := range p.Holdings {
			stands := p.Ring == ringOuter && h.Kind != kindShares
			if stands != (h.Quarter >= 1 && h.Quarter <= quarterCount) || !stands && h.Quarter != 0 {
				t.Fatalf("%s in %s stands in quarter %d", h.Name, p.Ring, h.Quarter)
			}
		}
	}
	for _, q := range g.state.Quarters {
		if q.RunnerID != "" && g.player(q.RunnerID) == nil {
			t.Fatalf("%s is run by somebody who has gone", q.Name)
		}
	}
}

func TestEveryQuarterBeginsWithAPayday(t *testing.T) {
	g := newBotGame(t, 1, 2)
	seen := map[int]int{}
	for space, s := range g.state.Outer {
		q := quarterOf(space)
		if seen[q]++; seen[q] == 1 && s.Kind != kindPayday {
			t.Errorf("quarter %d begins with %s", q, s.Kind)
		}
	}
	equal(t, "quarters with a name", len(content().quarters), quarterCount)
	for q := 1; q <= quarterCount; q++ {
		equal(t, "spaces", seen[q], quarterSpaces)
	}
}

// thingIn gives a player one more thing that stands in a quarter and pays this much.
func thingIn(p *Player, quarter, cashflow int) *Holding {
	id := fmt.Sprintf("q%d-%d-%s", quarter, len(p.Holdings), p.ID)
	p.Holdings = append(p.Holdings, Holding{ID: id, Kind: kindProperty, Name: "A terrace", Cashflow: cashflow, Worth: cashflow * paydaysOfWorth, Qty: 1, Quarter: quarter, Plot: p.freePlot()})
	p.refresh()
	return p.holding(id)
}

// quartered is a table in The Good Life where nobody owns anything yet.
func quartered(t *testing.T, players int) (*Game, []*Player) {
	t.Helper()
	g, _ := outThere(t, players)
	for _, p := range g.state.Players {
		p.Holdings = []Holding{}
		p.refresh()
	}
	g.countQuarters()
	g.state.Happenings = []Happening{}
	return g, g.state.Players
}

func TestTheFourQuartersAreLaidOut(t *testing.T) {
	g := newBotGame(t, 1, 2)
	equal(t, "in the lobby", len(g.state.Quarters), 0)
	must(t, g.Start("p0"))
	var names []string
	for i, q := range g.state.Quarters {
		equal(t, "number", q.ID, i+1)
		equal(t, "run by", q.RunnerID, "")
		if q.Strengths == nil || len(q.Strengths) > 0 {
			t.Errorf("%s begins with %v", q.Name, q.Strengths)
		}
		names = append(names, q.Name)
	}
	equal(t, "names", strings.Join(names, ", "), "The Harbour, The Market, The Gardens, The Old Town")
	g.openLobby()
	equal(t, "after a rematch", len(g.state.Quarters), 0)
}

func TestWhatComesFromTheGrindIsSpreadRound(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{
		{ID: "small", Kind: kindProperty, Cashflow: 100, Qty: 1, Plot: at(0)},
		{ID: "shares", Kind: kindShares, Cashflow: 9_000, Qty: 10},
		{ID: "biggest", Kind: kindBusiness, Cashflow: 9_000, Qty: 1, Plot: at(1)},
		{ID: "first of two", Kind: kindProperty, Cashflow: 200, Qty: 1, Plot: at(2)},
		{ID: "second of two", Kind: kindProperty, Cashflow: 200, Qty: 1, Plot: at(3)},
		{ID: "loses", Kind: kindProperty, Cashflow: -50, Qty: 1, Plot: at(4)},
	}
	p.refresh()
	for _, h := range p.Holdings {
		equal(t, h.ID+" in The Grind", h.Quarter, 0)
	}
	home := quarterOf(g.plotOf(p.DreamID))
	g.crossOver(p)
	for i, id := range []string{"biggest", "first of two", "second of two", "small", "loses"} {
		equal(t, id, p.holding(id).Quarter, quarterAfter(home, i))
	}
	equal(t, "shares", p.holding("shares").Quarter, 0)
	equal(t, "the fifth is back where the first is", p.holding("loses").Quarter, home)
	g.takeStock(p.ID)
	checkQuarters(t, g)
	equal(t, "run by nobody yet", g.runnerOf(quarterAfter(home, 1)), "")
}

func TestOnlyWhatBecomesOfThingsOutHereCounts(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	g.crossOver(p)
	cafe := p.holding("cafe")
	equal(t, "it paid", cafe.Arrived, cafe.Cashflow)
	for q := 1; q <= quarterCount; q++ {
		equal(t, "counts as it arrives", p.paysIn(q), 0)
	}
	cafe.Cashflow += 40_000
	equal(t, "what it has gained since", g.strengthIn(p, cafe.Quarter), 40_000)
	cafe.Cashflow -= 70_000
	equal(t, "one that pays less than it did still takes nothing away", p.paysIn(cafe.Quarter), 0)
	thingIn(p, cafe.Quarter, 25_000)
	cafe = p.holding("cafe")
	equal(t, "nor from what stands beside it", p.paysIn(cafe.Quarter), 25_000)
	before := g.strengthIn(p, cafe.Quarter)
	kept := p.Holdings
	p.Holdings = slices.DeleteFunc(slices.Clone(kept), func(h Holding) bool { return h.ID == "cafe" })
	equal(t, "so selling it wins nothing", g.strengthIn(p, cafe.Quarter), before)
	p.Holdings = kept
	cafe.Cashflow = -10_000
	equal(t, "but one that loses money does", p.paysIn(cafe.Quarter), 15_000)
}

func TestPuttingRightWhatCameFromTheGrindCountsOnlyAboveWhatItPaid(t *testing.T) {
	g, ps := quartered(t, 2)
	bot, rival := ps[0], ps[1]
	thingIn(rival, 1, 50_000)
	h := thingIn(bot, 1, 400_000)
	h.Arrived = 400_000
	h.spoil(100_000, 0)
	g.takeStock(bot.ID)
	equal(t, "as it is", h.counts(), 0)
	equal(t, "put right", h.countsMore(100_000), 0)
	equal(t, "and done up", h.countsMore(140_000), 40_000)
	equal(t, "which wins nothing", g.winsWith(bot, h, 140_000), false)
	equal(t, "until it is enough", g.winsWith(bot, h, 160_000), true)
	equal(t, "for something nobody owns", g.winsWith(bot, nil, 160_000), false)
	needs := quarterNeeds{g.needsToWin(bot, 1)}
	equal(t, "nor on a last turn", needs.won([quarterCount]int{h.countsMore(140_000)}), 0)
}

func TestQuartersAreWorthLessAtACrowdedTable(t *testing.T) {
	for players, want := range map[int]int{2: 15, 3: 15, 4: 15, 5: 10, 6: 10} {
		g := lobby(t, players)
		equal(t, "a quarter", g.state.Race.Worth.Quarter, want)
		must(t, g.Start(g.state.HostID))
		g.RemovePlayer(g.state.Players[0].ID)
		equal(t, "whoever leaves", g.state.Race.Worth.Quarter, want)
	}
}

func TestLeavingAtTheFinalCountPlacesThings(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	equal(t, "ring", p.Ring, ringInner)
	g.letOutTheFree()
	equal(t, "ring", p.Ring, ringOuter)
	for _, h := range p.Holdings {
		if h.Kind != kindShares && h.Quarter == 0 {
			t.Errorf("%s stands nowhere", h.Name)
		}
	}
}

func TestABigDealStandsWhereItsBuyerSays(t *testing.T) {
	for _, tc := range []struct{ pos, option, quarter int }{
		{7, standsHere, 1}, {7, standsNext, 2}, {17, standsHere, 3}, {27, standsHere, 4}, {27, standsNext, 1},
	} {
		g, p := dealt(t, offices, false, 1_000_000)
		p.Pos = tc.pos
		g.state.Card.Quarters = g.quartersFrom(p)
		here, next := g.state.Card.Quarters[standsHere], g.state.Card.Quarters[standsNext]
		equal(t, "the one after", next, here%quarterCount+1)
		do(t, g, p, Action{Type: "buy", Option: tc.option})
		equal(t, "stands in", p.Holdings[0].Quarter, tc.quarter)
		equal(t, "run by its owner", g.runnerOf(tc.quarter), p.ID)
	}
}

func TestABigDealSaysWhereItCouldStand(t *testing.T) {
	g, p := dealt(t, offices, false, 1_000_000)
	p.Pos = 27
	g.offerBigDeal(p)
	if !slices.Equal(g.state.Card.Quarters, []int{4, 1}) {
		t.Errorf("offered %v", g.state.Card.Quarters)
	}
}

func TestAHotelStandsWhereItIs(t *testing.T) {
	g, ps := quartered(t, 2)
	ps[0].Pos = 1
	for _, pos := range []int{1, 11, 19, 31} {
		g.holdStake(ps[0], pos)
		equal(t, "quarter", ps[0].holding(stakeID(pos)).Quarter, quarterOf(pos))
	}
}

func TestABusinessMadeFromFameStandsWhereItsOwnerIs(t *testing.T) {
	g, ps := quartered(t, 2)
	p := ps[0]
	p.Pos, p.Craze = 20, &Craze{Name: "The hat"}
	g.keepCraze(p, 1_000)
	equal(t, "out here", p.Holdings[0].Quarter, 3)

	g = table(t, 2)
	p = current(g)
	p.Craze = &Craze{Name: "The hat"}
	g.keepCraze(p, 1_000)
	equal(t, "in The Grind", p.Holdings[0].Quarter, 0)
}

func TestSharesStandNowhere(t *testing.T) {
	g, ps := quartered(t, 2)
	h := Holding{Kind: kindShares, Cashflow: 1_000_000}
	g.settleIn(ps[0], &h, standsHere)
	equal(t, "quarter", h.Quarter, 0)
}

func TestWhoRunsAQuarter(t *testing.T) {
	ann, bob, cat := Strength{PlayerID: "ann", Pays: 90}, Strength{PlayerID: "bob", Pays: 90}, Strength{PlayerID: "cat", Pays: 50}
	for _, tc := range []struct {
		what string
		all  []Strength
		was  string
		runs string
	}{
		{"nobody there", nil, "ann", ""},
		{"alone", []Strength{cat}, "", "cat"},
		{"strongest", []Strength{ann, cat}, "cat", "ann"},
		{"level, and nobody ran it", []Strength{ann, bob}, "", ""},
		{"level, and the second ran it", []Strength{ann, bob}, "bob", "bob"},
		{"level, and somebody weaker ran it", []Strength{ann, bob, cat}, "cat", ""},
		{"level, and it was run by somebody who left", []Strength{ann, bob}, "dan", ""},
	} {
		equal(t, tc.what, runs(tc.all, tc.was), tc.runs)
	}
}

func TestStrengthIsWhatThingsPay(t *testing.T) {
	g, ps := quartered(t, 2)
	p := ps[0]
	thingIn(p, 2, 70_000)
	thingIn(p, 3, 400_000)
	h := thingIn(p, 2, 50_000)
	equal(t, "both of them", g.strengthIn(p, 2), 120_000)
	h.Works = &Works{Level: 1, Left: 2, Adds: 15_000}
	equal(t, "with work that has been paid for", g.strengthIn(p, 2), 135_000)
	h.Works.Stopped = true
	equal(t, "but not once it has stopped", g.strengthIn(p, 2), 120_000)
	h.Works = nil
	h.spoil(20_000, 0)
	equal(t, "less for what is run down", g.strengthIn(p, 2), 100_000)
	h.putRight() // before anything else is bought, or h would be out of date
	thingIn(p, 2, -30_000)
	equal(t, "less for what loses money", g.strengthIn(p, 2), 90_000)
	thingIn(p, 2, -300_000)
	equal(t, "and never below nought", g.strengthIn(p, 2), 0)
	g.countQuarters()
	equal(t, "which nobody can run", g.runnerOf(2), "")
	equal(t, "nor is it in the list", len(g.state.Quarters[1].Strengths), 0)
}

func TestQuartersChangeHands(t *testing.T) {
	g, ps := quartered(t, 3)
	ann, bob, cat := ps[0], ps[1], ps[2]
	thingIn(ann, 1, 90_000)
	g.takeStock(ann.ID)
	equal(t, "run by", g.runnerOf(1), ann.ID)
	taken := lastOf(t, g, saysQuarterTaken)
	equal(t, "told of", taken.PlayerID+taken.OtherID+taken.Ref, ann.ID+"1")
	equal(t, "in the log", linesOf(g, ann.Name+" now runs the Harbour."), 1)

	thingIn(bob, 1, 90_000)
	g.takeStock(bob.ID)
	equal(t, "level", g.runnerOf(1), ann.ID)

	told := len(g.state.Happenings)
	thingIn(bob, 1, 10)
	thingIn(bob, 2, 10)
	g.takeStock(bob.ID)
	equal(t, "ten pounds more", g.runnerOf(1), bob.ID)
	equal(t, "told of both", len(g.state.Happenings), told+2)
	first := g.state.Happenings[told]
	equal(t, "from whom", first.PlayerID+first.OtherID, bob.ID+ann.ID)
	equal(t, "in the log", linesOf(g, bob.Name+" took the Harbour from "+ann.Name+"."), 1)
	strongest := g.state.Quarters[0].Strengths
	if want := []Strength{{PlayerID: bob.ID, Pays: 90_010}, {PlayerID: ann.ID, Pays: 90_000}}; !slices.Equal(strongest, want) {
		t.Errorf("got %v, want %v", strongest, want)
	}

	thingIn(cat, 1, 90_000)
	bob.Holdings = bob.Holdings[1:] // it is sold, or closes
	bob.refresh()
	g.takeStock(bob.ID)
	equal(t, "the other two are level", g.runnerOf(1), "")
	equal(t, "in the log", linesOf(g, "Nobody runs the Harbour now."), 1)
	told = len(g.state.Happenings)
	g.takeStock(bob.ID)
	equal(t, "nothing new", len(g.state.Happenings), told)
}

// linesOf is how many times the log has a line.
func linesOf(g *Game, line string) int {
	n := 0
	for _, l := range g.state.Log {
		if l.Text == line {
			n++
		}
	}
	return n
}

func TestSeveralQuartersAreOneLine(t *testing.T) {
	g, ps := quartered(t, 2)
	for _, q := range []int{1, 3, 4} {
		thingIn(ps[1], q, 100)
	}
	g.takeStock(ps[1].ID)
	equal(t, "in the log", linesOf(g, ps[1].Name+" now runs the Harbour, the Gardens and the Old Town."), 1)
}

func TestWhoeverLeavesGivesUpTheirQuarters(t *testing.T) {
	g, ps := quartered(t, 3)
	ann, bob := ps[0], ps[1]
	thingIn(ann, 1, 90_000)
	thingIn(ann, 2, 90_000)
	thingIn(bob, 1, 20_000)
	g.takeStock(ann.ID)
	g.RemovePlayer(ann.ID)
	equal(t, "the next strongest", g.runnerOf(1), bob.ID)
	equal(t, "nobody", g.runnerOf(2), "")
	checkQuarters(t, g)
}

func TestQuartersAreOnlyInHand(t *testing.T) {
	g, ps := quartered(t, 2)
	p := ps[0]
	before := p.score(g).Total
	for q := 1; q <= quarterCount; q++ {
		thingIn(p, q, 100)
	}
	p.SkipTurns = 2
	g.takeStock(p.ID)
	s := p.score(g)
	equal(t, "in hand, even while they miss turns", s.InHand, 60)
	equal(t, "for the others", ps[1].score(g).InHand, 0)
	equal(t, "in the total", s.Total, before)
	equal(t, "counted", s.Quarters, 0)

	g.state.Encore = &Encore{}
	equal(t, "playing on", p.score(g).InHand, 0)
	told := len(g.state.Happenings)
	p.Holdings = []Holding{}
	g.countQuarters()
	equal(t, "and nothing is told", len(g.state.Happenings), told)
	g.state.Encore, g.state.Phase = nil, phaseOver
	equal(t, "after the end", p.score(g).InHand, 0)
	g.countQuarters()
	equal(t, "which leaves them as they were", g.runnerOf(1), p.ID)
}

func TestPlayingOnHasNoQuarters(t *testing.T) {
	g, ps := quartered(t, 2)
	thingIn(ps[0], 1, 100)
	g.takeStock(ps[0].ID)
	g.state.Quarters = nil
	equal(t, "run by", g.runnerOf(1), "")
	equal(t, "to win", g.wouldWin(ps[0], 1, 1_000), false)
	g.countQuarters()
}

func TestWhatWouldWinAQuarter(t *testing.T) {
	g, ps := quartered(t, 2)
	ann, bob := ps[0], ps[1]
	thingIn(ann, 1, 90_000)
	thingIn(bob, 1, 60_000)
	g.takeStock(ann.ID)
	equal(t, "needs", g.needsToWin(bob, 1), 30_001)
	equal(t, "level is not enough", g.wouldWin(bob, 1, 30_000), false)
	equal(t, "a pound more is", g.wouldWin(bob, 1, 30_001), true)
	equal(t, "whoever runs it cannot win it", g.wouldWin(ann, 1, 1_000_000), false)
	equal(t, "an empty one takes something", g.wouldWin(bob, 2, 0), false)
	equal(t, "and a pound will do", g.wouldWin(bob, 2, 1), true)
	thingIn(bob, 3, -50_000)
	equal(t, "what loses money has to be made up first", g.wouldWin(bob, 3, 50_000), false)
	equal(t, "no such quarter", g.wouldWin(bob, 0, 1_000_000) || g.wouldWin(bob, 5, 1_000_000), false)

	equal(t, "level is enough to keep it", g.wouldLose(ann, 1, 30_000), false)
	equal(t, "less is not", g.wouldLose(ann, 1, 30_001), true)
	equal(t, "nobody loses what they do not run", g.wouldLose(bob, 1, 60_000), false)
	thingIn(ann, 4, 10)
	g.takeStock(ann.ID)
	equal(t, "nor keeps one with nothing in it", g.wouldLose(ann, 4, 10), true)
}
