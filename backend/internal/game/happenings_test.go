package game

import (
	"math/rand/v2"
	"slices"
	"testing"
)

// latest is the last thing the board was told, without its number.
func latest(t *testing.T, g *Game) Happening {
	t.Helper()
	if len(g.state.Happenings) == 0 {
		t.Fatal("the board has been told nothing")
	}
	h := g.state.Happenings[len(g.state.Happenings)-1]
	h.Seq = 0
	return h
}

func told(t *testing.T, g *Game, want Happening) {
	t.Helper()
	got := latest(t, g)
	if (got.Space == nil) != (want.Space == nil) || got.Space != nil && *got.Space != *want.Space {
		t.Fatalf("told of another space: %+v, want %+v", got, want)
	}
	got.Space, want.Space = nil, nil
	equal(t, "told", got, want)
}

func aFlat() Card {
	return Card{Kind: kindProperty, Class: "flat", Title: "A flat", Price: 100_000, Worth: 100_000, Mortgage: 99_000, Cost: 1_000, Cashflow: 100}
}

func TestTheBoardIsToldOfADeal(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.show(p, aFlat())
	told(t, g, Happening{Kind: saysDealShown, PlayerID: p.ID, Amount: 100_000, Result: "flat", Shot: shotFree})
	do(t, g, p, Action{Type: "buy"})
	id := p.Holdings[0].ID
	told(t, g, Happening{Kind: saysDealBought, PlayerID: p.ID, HoldingID: id, Amount: 100_000, Shot: shotAll})

	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 120})
	do(t, g, p, Action{Type: "sell", HoldingID: id})
	told(t, g, Happening{Kind: saysSold, PlayerID: p.ID, HoldingID: id, Amount: 21_000, Result: "buyer", Shot: shotFree})
}

func TestTheBoardIsToldOfABusiness(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 100_000
	g.addAsset(p, &Card{Kind: kindBusiness, Class: "cafe", Title: "A cafe", Price: 10_000, Cashflow: 100})
	id := p.Holdings[0].ID
	g.show(p, Card{Kind: kindCompany, HoldingID: id, Effect: effectGrow, Stage: stageGrowing, Cost: 2_500, Cashflow: 60})
	do(t, g, p, Action{Type: "buy"})
	told(t, g, Happening{Kind: saysGrown, PlayerID: p.ID, HoldingID: id, Amount: 2_500, Shot: shotAll})
	g.show(p, Card{Kind: kindCompany, HoldingID: id, Effect: effectFloat, Stage: stageListed, Gain: 60_000})
	do(t, g, p, Action{Type: "buy"})
	told(t, g, Happening{Kind: saysFloated, PlayerID: p.ID, HoldingID: id, Amount: 60_000, Shot: shotAll})
	g.told.newMove()
	g.happen(p, p.holding(id), companyEvent{Effect: effectClose}, &Card{HoldingID: id})
	told(t, g, Happening{Kind: saysClosed, PlayerID: p.ID, HoldingID: id, Shot: shotAll})
}

func TestTheBoardIsToldOfHotelsAndDreams(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	sendOut(p, 1_000_000)
	sendOut(other, 1_000_000)
	at := spaceOf(g.state.Outer, kindVenture)
	space := &g.state.Outer[at]
	p.Pos, other.Pos = at, at
	g.landVenture(p, space)
	do(t, g, p, Action{Type: "buy"})
	told(t, g, Happening{Kind: saysStakeBought, PlayerID: p.ID, HoldingID: stakeID(at), Space: &at, Amount: space.Price, Shot: shotAll})
	g.landVenture(other, space)
	told(t, g, Happening{Kind: saysStayed, PlayerID: other.ID, OtherID: p.ID, HoldingID: stakeID(at), Space: &at, Amount: space.Price / 10, Shot: shotNone})

	plot := g.plotOf(p.DreamID)
	p.Pos, p.Cash = plot, 100_000_000
	fillPassport(p, g.dream(p.DreamID).Stamps)
	g.landDream(p, &g.state.Outer[plot])
	do(t, g, p, Action{Type: "buy"})
	told(t, g, Happening{Kind: saysDreamBought, PlayerID: p.ID, Space: &plot, Amount: g.dream(p.DreamID).Price, Shot: shotAll})
}

func TestTheBoardIsToldOfAnArrival(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.addAsset(p, &Card{Kind: kindBusiness, Title: "A gold mine", Cashflow: 9_000})
	p.refresh()
	g.escapeIfFree(p)
	told(t, g, Happening{Kind: saysArrived, PlayerID: p.ID, Amount: 900_000, Shot: shotAll})
}

func TestAPlotIsKeptAndTheLowestFreeOneIsNext(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	card := aFlat()
	for range 3 {
		g.addAsset(p, &card)
	}
	g.addShares(p, &Card{Kind: kindShares, Class: "THRP", Price: 1}, 5)
	plots := func() (out []int) {
		for _, h := range p.Holdings {
			out = append(out, h.Plot)
		}
		return out
	}
	if got := plots(); !slices.Equal(got, []int{1, 2, 3, 0}) {
		t.Fatalf("plots %v", got)
	}
	p.Holdings = slices.Delete(p.Holdings, 1, 2)
	if got := plots(); !slices.Equal(got, []int{1, 3, 0}) {
		t.Fatalf("something moved: %v", got)
	}
	g.addAsset(p, &card)
	equal(t, "the gap", p.Holdings[3].Plot, 2)
}

func TestTheCameraIsRationed(t *testing.T) {
	g := table(t, 2)
	g.told.newMove()
	var got []int
	for _, kind := range []string{saysCarried, saysGrown, saysClosed, saysClosed, saysSold} {
		g.tell(Happening{Kind: kind})
		got = append(got, latest(t, g).Shot)
	}
	if !slices.Equal(got, []int{shotNone, shotAll, shotFree, shotNone, shotNone}) {
		t.Fatalf("shots %v", got)
	}
}

// Whatever a page has missed, the numbers tell it what is new, even across a rematch.
func TestHappeningsAreFewAndNumberedForGood(t *testing.T) {
	g := newBotGame(t, 3, 3)
	must(t, g.Start("p0"))
	last := 0
	check := func() {
		list := g.state.Happenings
		if list == nil || len(list) > maxHappenings {
			t.Fatalf("%d happenings", len(list))
		}
		for i, h := range list {
			if i > 0 && h.Seq != list[i-1].Seq+1 || h.Shot < shotAll || h.Shot > shotNone {
				t.Fatalf("out of order: %+v", list)
			}
		}
		if n := len(list); n > 0 {
			if list[n-1].Seq < last {
				t.Fatal("the numbers went back")
			}
			last = list[n-1].Seq
		}
	}
	for g.inPlay() {
		id := g.Pending()[0]
		must(t, g.Apply(id, g.BotAction(id)))
		check()
	}
	if last < maxHappenings {
		t.Fatalf("only %d happenings in a whole game", last)
	}
	must(t, g.Rematch("p0"))
	equal(t, "cleared", len(g.state.Happenings), 0)
	must(t, g.Start("p0"))
	g.tell(Happening{Kind: saysGrown})
	equal(t, "and counting on", latestSeq(g), last+1)
}

func latestSeq(g *Game) int { return g.state.Happenings[len(g.state.Happenings)-1].Seq }

// checkPlots makes sure that nothing stands on top of anything else.
func checkPlots(t *testing.T, p *Player) {
	t.Helper()
	seen := map[int]bool{}
	for _, h := range p.Holdings {
		if h.stands() != (h.Plot > 0) || h.Plot > 0 && seen[h.Plot] {
			t.Fatalf("%s has something out of place: %+v", p.ID, p.Holdings)
		}
		seen[h.Plot] = true
	}
}

func TestMovesStillToComeArePolitelyRefused(t *testing.T) {
	g := newBotGame(t, 1, 2)
	must(t, g.Start("p0"))
	before := snapshot(t, g)
	p := current(g)
	for _, move := range []string{
		"improve", "quickSale", "sue", "forgive", "plead", "gift", "receive", "buyDream", "bet", "callTime", "vote", "goNow", "lastChoice", "carryOn", "stopHere",
	} {
		err := g.Apply(p.ID, Action{Type: move})
		refused(t, err)
		equal(t, move, err.Error(), notYet().Error())
	}
	g.wrong(groundStay, p, after(g, p), nil)
	g.affairs(p)
	g.peace(p, after(g, p))
	equal(t, "anything to mend", g.repair(p), false)
	equal(t, "nothing has changed", snapshot(t, g), before)
}

func TestTheCountdownInOneFigure(t *testing.T) {
	g := table(t, 2)
	g.rng = rand.New(rand.NewPCG(4, 4))
	p := current(g)
	g.state.Closing = &Closing{Why: closingDream, Least: leastRounds, Most: mostRounds}
	g.countDown()
	equal(t, "with somebody in The Grind", g.state.Closing.Left, mostRounds)
	g.closeRound()
	g.countDown()
	equal(t, "a round later", g.state.Closing.Left, mostRounds-1)
	equal(t, "of", g.state.Closing.Total, mostRounds)
	sendOut(p, 0)
	sendOut(after(g, p), 0)
	g.countDown()
	equal(t, "with nobody left there", g.state.Closing.Left, leastRounds-1)
	equal(t, "of", g.state.Closing.Total, leastRounds)
	for g.inPlay() {
		g.closeRound()
	}
	equal(t, "at the end", g.state.Closing.Left, 0)
	equal(t, "after", g.state.Closing.Total, leastRounds)
}
