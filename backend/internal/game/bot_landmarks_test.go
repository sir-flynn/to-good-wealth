package game

import "testing"

// idleBot is a bot on its own turn with its dream, nothing left to do up and nobody about to bring it a problem.
func idleBot(t *testing.T) (*Game, *Player) {
	t.Helper()
	g, p := builders(t, 2)
	p.Bot = true
	winDream(g, p)
	for i := range p.Holdings {
		p.Holdings[i].Level = topLevel
	}
	g.takeStock(p.ID)
	p.Next = nil
	return g, p
}

func TestBotsBuildWithWhatTheyCanSpare(t *testing.T) {
	g, p := idleBot(t)
	a, ok := g.botPart(p)
	equal(t, "builds", ok, true)
	equal(t, "the first on offer", a, build(landmarkFerry))
	other := after(g, p)
	g.landmark(landmarkTram).Parts = []Part{{PlayerID: other.ID}}
	a, _ = g.botPart(p)
	equal(t, "or whichever is nearest to being finished", a, build(landmarkTram))
	do(t, g, p, a)
	_, ok = g.botPart(p)
	equal(t, "and then it waits like anybody", ok, false)
}

func TestBotsKeepTheirMoneyForWhatMattersMore(t *testing.T) {
	for _, tc := range []struct {
		name    string
		prepare func(*Game, *Player)
		builds  bool
	}{
		{"nothing in the way", func(*Game, *Player) {}, true},
		{"too dear", func(g *Game, p *Player) { p.Cash = g.partCost(p) - 1 }, false},
		{"a problem on its way", func(g *Game, p *Player) { p.Next = &Next{Cost: p.Cash, In: 1} }, false},
		{"something to do up", func(g *Game, p *Player) { p.own("cafe").Level = 0 }, false},
		{"one that does not know what brings points", func(g *Game, p *Player) { p.unaware = true }, false},
		{"a dream within reach", func(g *Game, p *Player) {
			p.DreamTurn = 0
			fillPassport(p, g.dream(p.DreamID).Stamps)
			p.Cash = g.dreamToPay(p) + g.partCost(p) - 1
		}, false},
		{"enough for both", func(g *Game, p *Player) {
			p.DreamTurn = 0
			fillPassport(p, g.dream(p.DreamID).Stamps)
			p.Cash = g.dreamToPay(p) + g.partCost(p)
		}, true},
		{"a dream given up", func(g *Game, p *Player) {
			p.DreamTurn, p.deeds.without = 0, true
			p.Cash = g.partCost(p)
		}, true},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := idleBot(t)
			tc.prepare(g, p)
			_, ok := g.botPart(p)
			equal(t, "builds", ok, tc.builds)
		})
	}
}

func TestAPartForTheLastTurn(t *testing.T) {
	g, p := idleBot(t)
	_, _, ok := g.partInPlan(p)
	equal(t, "before the last turn there is no plan", ok, false)
	g.startClosing(closingLate, "")
	g.state.Closing.Left = 1
	a, cost, ok := g.partInPlan(p)
	equal(t, "on it there is", ok, true)
	equal(t, "what", a, build(landmarkFerry))
	equal(t, "for", cost, g.partCost(p))
	do(t, g, p, a)
	_, _, ok = g.partInPlan(p)
	equal(t, "only one", ok, false)
}

func TestWhenABotIsFarFromItsDream(t *testing.T) {
	for _, tc := range []struct {
		name    string
		prepare func(*Game, *Player)
		without bool
	}{
		{"ten stamps short", func(*Game, *Player) {}, true},
		{"nine", func(g *Game, p *Player) { fillPassport(p, 1) }, false},
		{"a short game", func(g *Game, p *Player) { g.state.Race.Length = raceShort }, false},
		{"money put down already", func(g *Game, p *Player) { p.Reserved = 1 }, false},
		{"a person", func(g *Game, p *Player) { p.Bot = false }, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g := table(t, 2)
			p := current(g)
			p.Bot, p.Stamps = true, []Stamp{}
			g.dream(p.DreamID).Stamps = botGivesUpFrom
			tc.prepare(g, p)
			wellOff(p)
			g.crossOver(p)
			equal(t, "far", g.farFromDream(p), tc.without)
			if p.deeds.without = tc.without; tc.without {
				equal(t, "stamps it is after", g.stampsWanted(p), 0)
				equal(t, "it still counts on a few paydays", g.botHorizon(p), botLooksAhead)
			}
		})
	}
}

func TestABotWithoutADreamPutsNothingDownOnIt(t *testing.T) {
	g, p := builders(t, 2)
	p.deeds.without, p.Stamps = true, []Stamp{}
	pos := g.plotOf(p.DreamID)
	p.Pos = pos
	g.landDream(p, &g.state.Outer[pos])
	equal(t, "something could be put down", g.state.Card.Reserve > 0, true)
	equal(t, "answer", g.botPurchase(p, g.state.Card).Type, "done")
	p.deeds.without = false
	equal(t, "one that still wants it", g.botPurchase(p, g.state.Card).Type, "buy")
}

func TestBotsAlwaysTakeALookThatIsFree(t *testing.T) {
	g, p := builders(t, 2)
	g.finishFor(landmarkLookout)
	for range 20 {
		g.offerBigDeal(p)
		if a := g.botBigDeal(p, g.state.Card); a.Type == "buy" {
			t.Fatal("it bought without looking")
		}
	}
	g.offerBigDeal(p)
	g.state.Card.Offers = nil
	equal(t, "looks", g.botBigDeal(p, g.state.Card).Type, "check")
}

// With the stamps after all it would sell shares to pay for its dream, and with the money left over buy them back, over and over.
func TestABotWithoutADreamBuysNoShares(t *testing.T) {
	g, p := builders(t, 2)
	p.DreamTurn = 0
	for i := range g.state.Companies {
		g.state.Companies[i].Reports = []Report{{Bosses: 1, Sales: 20, Runway: 20}, {Bosses: 1, Sales: 20, Runway: 20}}
	}
	a, _ := g.botTrade(p)
	equal(t, "one that is saving", a.Type, "invest")
	p.deeds.without = true
	_, ok := g.botTrade(p)
	equal(t, "one that is not", ok, false)
}
