package game

import (
	"slices"
	"testing"
)

// latest is the last thing the board was told, without its number.
func latest(t *testing.T, g *Game) Happening {
	t.Helper()
	all := besidesQuarters(g)
	if len(all) == 0 {
		t.Fatal("the board has been told nothing")
	}
	h := all[len(all)-1]
	h.Seq = 0
	return h
}

// besidesQuarters is what the board was told, without who runs which quarter now. That may follow anything that changes what somebody's things
// pay, and quarters_test.go sees to it.
func besidesQuarters(g *Game) []Happening {
	return slices.DeleteFunc(slices.Clone(g.state.Happenings), func(h Happening) bool { return h.Kind == saysQuarterTaken })
}

// lastOf finds the latest of one kind, for something that more was told after.
func lastOf(t *testing.T, g *Game, kind string) Happening {
	t.Helper()
	for i := len(g.state.Happenings) - 1; i >= 0; i-- {
		if h := g.state.Happenings[i]; h.Kind == kind {
			return h
		}
	}
	t.Fatalf("nobody was told of any %q", kind)
	return Happening{}
}

func told(t *testing.T, g *Game, want Happening) {
	t.Helper()
	got := latest(t, g)
	equal(t, "space", number(got.Space), number(want.Space))
	equal(t, "plot", number(got.Plot), number(want.Plot))
	got.Space, want.Space, got.Plot, want.Plot = nil, nil, nil, nil
	equal(t, "told", got, want)
}

// number reads one that may be missing, which is -1.
func number(n *int) int {
	if n == nil {
		return -1
	}
	return *n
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
	told(t, g, Happening{Kind: saysDealBought, PlayerID: p.ID, HoldingID: id, Plot: at(0), Class: "flat", Amount: 100_000, Shot: shotAll})

	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 120})
	do(t, g, p, Action{Type: "sell", HoldingID: id})
	told(t, g, Happening{Kind: saysSold, PlayerID: p.ID, HoldingID: id, Plot: at(0), Class: "flat", Amount: 21_000, Result: "buyer", Shot: shotFree})
}

func TestTheBoardIsToldOfABusiness(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 100_000
	g.addAsset(p, &Card{Kind: kindBusiness, Class: "cafe", Title: "A cafe", Price: 10_000, Cashflow: 100})
	id := p.Holdings[0].ID
	g.show(p, Card{Kind: kindCompany, HoldingID: id, Effect: effectGrow, Stage: stageGrowing, Cost: 2_500, Cashflow: 60})
	do(t, g, p, Action{Type: "buy"})
	told(t, g, Happening{Kind: saysGrown, PlayerID: p.ID, HoldingID: id, Plot: at(0), Class: "cafe", Amount: 2_500, Shot: shotAll})
	g.show(p, Card{Kind: kindCompany, HoldingID: id, Effect: effectFloat, Stage: stageListed, Gain: 60_000})
	do(t, g, p, Action{Type: "buy"})
	told(t, g, Happening{Kind: saysFloated, PlayerID: p.ID, HoldingID: id, Plot: at(0), Class: "cafe", Amount: 60_000, Shot: shotAll})
	g.told.newMove()
	g.happen(p, p.holding(id), companyEvent{Effect: effectClose}, &Card{HoldingID: id})
	told(t, g, Happening{Kind: saysClosed, PlayerID: p.ID, HoldingID: id, Plot: at(0), Class: "cafe", Shot: shotAll})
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
	told(t, g, Happening{Kind: saysStakeBought, PlayerID: p.ID, HoldingID: stakeID(at), PlaceID: space.Place.ID, Space: &at, Amount: space.Price, Shot: shotAll})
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
	g.state.Happenings = []Happening{}
	g.escapeIfFree(p)
	told(t, g, Happening{Kind: saysCarried, PlayerID: p.ID, HoldingID: p.Holdings[0].ID, Plot: at(0), Shot: shotNone})
	g.state.Happenings = g.state.Happenings[:1]
	told(t, g, Happening{Kind: saysArrived, PlayerID: p.ID, Amount: 900_000, Shot: shotAll})
}

func TestTheBoardIsToldOfAFreshStart(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	flat, cafe := aFlat(), Card{Kind: kindBusiness, Class: "cafe", Title: "A cafe", Price: 10_000}
	g.addAsset(p, &flat)
	g.addShares(p, &Card{Kind: kindShares, Class: "THRP", Price: 1}, 5)
	g.addAsset(p, &cafe)
	gone := slices.Clone(p.Holdings)
	broke := func() []Happening {
		t.Helper()
		g.state.Happenings = []Happening{}
		g.told.newMove()
		p.Living, p.Cash = 100_000, 0
		p.refresh()
		g.freshStartIfSunk(p)
		return g.state.Happenings
	}
	list := broke()
	if len(list) != 3 || list[0].Kind != saysFreshStart || list[0].PlayerID != p.ID || list[0].Shot != shotAll {
		t.Fatalf("told %+v", list)
	}
	for i, was := range []Holding{gone[0], gone[2]} {
		sold := list[i+1]
		equal(t, "sold", sold.Kind+" "+sold.Result, saysSold+" freshStart")
		equal(t, "which", sold.HoldingID+" "+sold.Class, was.ID+" "+was.Class)
		equal(t, "where", number(sold.Plot), i)
	}
	if list = broke(); len(list) != 1 || list[0].Kind != saysFreshStart {
		t.Fatalf("with nothing to sell, told %+v", list)
	}
}

func TestAStreetIsDealtInTurnOrderAndKept(t *testing.T) {
	g := lobby(t, 4)
	streets := func() (out []int) {
		for _, p := range g.state.Players {
			out = append(out, number(p.Street))
		}
		return out
	}
	if got := streets(); !slices.Equal(got, []int{-1, -1, -1, -1}) || g.State().Streets != 0 {
		t.Fatalf("in the lobby %v, of %d", got, g.State().Streets)
	}
	must(t, g.Start("p0"))
	if got := streets(); !slices.Equal(got, []int{0, 1, 2, 3}) {
		t.Fatalf("at the start %v", got)
	}
	g.RemovePlayer(g.state.Players[1].ID)
	if got := streets(); !slices.Equal(got, []int{0, 2, 3}) || g.State().Streets != 4 {
		t.Fatalf("somebody moved: %v, of %d", got, g.State().Streets)
	}
	// the last street of all may go too, and a page that is opened now still has to know that there were four
	g.RemovePlayer(g.state.Players[2].ID)
	if g.State().Streets != 4 {
		t.Fatalf("%d streets once the last of them has left", g.State().Streets)
	}
	g.openLobby()
	if got := streets(); !slices.Equal(got, []int{-1, -1}) || g.State().Streets != 0 {
		t.Fatalf("before a rematch %v, of %d", got, g.State().Streets)
	}
	for _, p := range g.state.Players {
		p.Ready = true
	}
	must(t, g.Start(g.state.HostID))
	if got := streets(); !slices.Equal(got, []int{0, 1}) || g.State().Streets != 2 {
		t.Fatalf("in a rematch %v, of %d", got, g.State().Streets)
	}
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
			out = append(out, number(h.Plot))
		}
		return out
	}
	if got := plots(); !slices.Equal(got, []int{0, 1, 2, -1}) {
		t.Fatalf("plots %v", got)
	}
	p.Holdings = slices.Delete(p.Holdings, 1, 2)
	if got := plots(); !slices.Equal(got, []int{0, 2, -1}) {
		t.Fatalf("something moved: %v", got)
	}
	g.addAsset(p, &card)
	equal(t, "the gap", number(p.Holdings[3].Plot), 1)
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
	for g.inPlay() && g.state.TurnNo <= 6*simTurnsPerPlayer {
		id := g.Pending()[0]
		must(t, g.Apply(id, g.BotAction(id)))
		check()
	}
	if last < maxHappenings {
		t.Fatalf("only %d happenings in a whole game", last)
	}
	g.StopWatching()
	must(t, g.Rematch("p0"))
	equal(t, "cleared", len(g.state.Happenings), 0)
	must(t, g.SetHeadStart("p0", false)) // or the first turn begins with a letter about tax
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
		plot := number(h.Plot)
		if h.stands() != (plot >= 0) || seen[plot] && plot >= 0 {
			t.Fatalf("%s has something out of place: %+v", p.ID, p.Holdings)
		}
		seen[plot] = true
	}
}
