package game

import "testing"

func TestABotHasABigDealStandWhereItWins(t *testing.T) {
	g, ps := quartered(t, 2)
	bot, rival := ps[0], ps[1]
	card := &Card{Quarters: []int{1, 2}}
	thingIn(rival, 1, 90_000)
	thingIn(rival, 2, 50_000)
	g.takeStock(rival.ID)
	for _, tc := range []struct {
		what         string
		pays, stands int
	}{
		{"neither", 40_000, standsHere}, {"only the next", 60_000, standsNext}, {"both", 100_000, standsHere},
	} {
		equal(t, tc.what, g.botStands(bot, card, tc.pays), tc.stands)
	}
	bot.unaware = true
	equal(t, "one that does not know the points", g.botStands(bot, card, 60_000), standsHere)
}

func TestABotSaysWhereItsBigDealStands(t *testing.T) {
	g, p := dealt(t, offices, false, 5_000_000)
	g.dealt.misread, g.seller.clue = false, moodFirm
	p.Pos = 7
	g.state.Card.Quarters = g.quartersFrom(p)
	rival := after(g, p)
	sendOut(rival, 0)
	thingIn(rival, 1, 5_000_000)
	g.takeStock(rival.ID)
	a := g.BotAction(p.ID)
	equal(t, "says", a.Type, "buy")
	do(t, g, p, a)
	equal(t, "stands in", p.Holdings[0].Quarter, 2)
}

func TestAQuarterIsWorthTwoRungsToABot(t *testing.T) {
	g, ps := quartered(t, 2)
	bot, rival := ps[0], ps[1]
	winDream(g, bot)
	bot.Scale, bot.Next, bot.Cash = 200_000, nil, 10_000_000
	thingIn(bot, 1, 3_000_000) // the top of the ladder
	thingIn(bot, 2, 40_000)
	thingIn(rival, 2, 50_000)
	g.takeStock(bot.ID)
	bot.Scale, bot.Next = 200_000, nil
	equal(t, "three paydays to win one", g.worthPoints(bot, 600_000, 10_001, 2), true)
	equal(t, "and no more", g.worthPoints(bot, 600_001, 10_001, 2), false)
	equal(t, "nothing for being level", g.worthPoints(bot, 1_000, 10_000, 2), false)
	equal(t, "nor for one it runs", g.worthPoints(bot, 1_000, 10_001, 1), false)
	g.state.Closing = &Closing{Left: 1}
	equal(t, "at any price at the end", g.worthPoints(bot, bot.Cash, 10_001, 2), true)
	equal(t, "though not for nothing", g.worthPoints(bot, 1_000, 10_000, 2), false)
}

func TestTheLastTurnWeighsUpQuartersRungsAndAPart(t *testing.T) {
	open := []job{
		{cost: 100, adds: 40_000},             // a rung
		{cost: 300, adds: 6_000, quarter: 2},  // half a quarter
		{cost: 300, adds: 6_000, quarter: 2},  // and the other half
		{cost: 500, adds: 12_000, quarter: 3}, // a dearer one
		{cost: 400, points: partPoints},       // a part of a landmark
	}
	const aQuarter = 10
	needs := quarterNeeds{0, 12_000, 12_000, 1}
	for _, tc := range []struct{ cash, points, cost int }{
		{99, 0, 0}, {100, 5, 100}, {500, 10, 500}, {700, 15, 600}, {1_100, 20, 1_000}, {1_200, 25, 1_200}, {5_000, 30, 1_600},
	} {
		plan := cheapestClimb(open, 140_000, tc.cash, needs, aQuarter)
		cost, pays, points, adds := 0, 140_000, 0, [quarterCount]int{}
		for _, j := range plan {
			cost, pays, points = cost+j.cost, pays+j.adds, points+j.points
			if j.quarter > 0 {
				adds[j.quarter-1] += j.adds
			}
		}
		points += rungsAt(pays)*rungPoints + needs.won(adds)*aQuarter
		equal(t, "points", points, tc.points)
		equal(t, "for", cost, tc.cost)
	}
	plan := cheapestClimb([]job{{cost: 50, adds: 1_000, quarter: 1}}, 140_000, 50, needs, aQuarter)
	equal(t, "nothing for one that they run already", len(plan), 0)
}

func TestABotTakesAQuarterOnItsLastTurn(t *testing.T) {
	g, ps := quartered(t, 2)
	p, rival := ps[0], ps[1]
	winDream(g, p)
	h := thingIn(p, 1, 100_000)
	thingIn(rival, 1, 110_000)
	p.Cash = 1_000_000
	g.state.Closing = &Closing{Left: 1}
	ready(g, p)
	equal(t, "run by", g.runnerOf(1), rival.ID)
	a, ok := g.botWorks(p)
	equal(t, "does something", ok, true)
	equal(t, "to", a.HoldingID, h.ID)
	do(t, g, p, a)
	equal(t, "now run by", g.runnerOf(1), p.ID)
	if _, ok = g.botWorks(p); ok {
		t.Error("it paid for more, which brings nothing")
	}
}

func TestABotWinsAQuarterBeforeItEarnsALittleMore(t *testing.T) {
	g, ps := quartered(t, 2)
	p, rival := ps[0], ps[1]
	winDream(g, p)
	bigger := thingIn(p, 1, 150_000).ID // which it runs already
	smaller := thingIn(p, 2, 100_000).ID
	thingIn(rival, 2, 110_000)
	p.Cash = 1_000_000
	ready(g, p)
	p.Next = nil
	a, _ := g.botWorks(p)
	equal(t, "works on", a.HoldingID, smaller)
	p.unaware = true
	a, _ = g.botWorks(p)
	equal(t, "one that does not know the points", a.HoldingID, bigger)
}

func TestABotMendsWhatKeepsItsQuarter(t *testing.T) {
	for _, rivalPays := range []int{10_000, 95_000} {
		g, ps := quartered(t, 2)
		p, rival := ps[0], ps[1]
		winDream(g, p)
		h := thingIn(p, 1, 100_000) // with or without a quarter of that it stands on no rung
		h.Class = "flat"
		thingIn(rival, 1, rivalPays)
		ready(g, p)
		broken(t, g, p, false)
		p.Next, p.Cash = nil, 1_000_000
		g.state.Closing = &Closing{Left: 1}
		a := g.botMend(p)
		equal(t, "leaves it", a.Option == mendLeave, rivalPays < 75_000)
	}
}
