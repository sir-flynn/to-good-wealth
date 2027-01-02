package game

import "testing"

func TestHowFarUpTheLadder(t *testing.T) {
	for _, tc := range [][2]int{{0, 0}, {90_000, 50}, {180_000, 100}, {215_000, 150}, {2_800_000, 900}, {9_000_000, 900}} {
		equal(t, "hundredths of a rung", climbed(tc[0]), tc[1])
	}
}

func TestTheCheapestWayToTheMostRungs(t *testing.T) {
	jobs := []job{{cost: 50, adds: 40_000}, {cost: 60, adds: 40_000}, {cost: 500, adds: 90_000}}
	for _, tc := range []struct{ has, cash, jobs, cost int }{
		{100_000, 1_000, 3, 610}, // 270,000, which is two rungs
		{100_000, 200, 2, 110},   // two small ones together make a rung
		{100_000, 100, 0, 0},     // and one alone does not
		{170_000, 100, 1, 50},
	} {
		plan := cheapestClimb(jobs, tc.has, tc.cash, quarterNeeds{}, quarterPoints[0])
		cost := 0
		for _, j := range plan {
			cost += j.cost
		}
		equal(t, "jobs", len(plan), tc.jobs)
		equal(t, "for", cost, tc.cost)
	}
}

func TestABotBuysPoints(t *testing.T) {
	g, p := outThere(t, 2)
	winDream(g, p)
	p.Scale, p.Next = 200_000, nil
	ownsOne(p, 200_000) // two sevenths of the way to the next rung, 50,000 away
	equal(t, "a payday for a rung", g.worthPoints(p, 200_000, 70_000, 0), true)
	equal(t, "not two", g.worthPoints(p, 400_000, 70_000, 0), false)
	equal(t, "part of a rung for part of the price", g.worthPoints(p, 70_000, 25_000, 0), true)
	equal(t, "nothing it cannot pay for", g.worthPoints(p, p.Cash+1, 9_000_000, 0), false)
	g.state.Closing = &Closing{Left: 1}
	equal(t, "only whole rungs at the end", g.worthPoints(p, 1_000, 25_000, 0), false)
	equal(t, "at any price", g.worthPoints(p, p.Cash, 50_000, 0), true)
	p.unaware = true
	equal(t, "unless it does not know", g.worthPoints(p, 1_000, 50_000, 0), false)
}

func TestABotOnItsLastTurnKeepsWhatItsDreamCosts(t *testing.T) {
	g, p := outThere(t, 2)
	fillPassport(p, g.dream(p.DreamID).Stamps)
	p.Pos = g.plotOf(p.DreamID) - 3
	p.Cash = g.dreamToPay(p) + 500
	g.state.Closing = &Closing{Left: 1}
	equal(t, "within reach", g.botSpare(p), 500)
	p.Pos = g.plotOf(p.DreamID) + 1
	equal(t, "too far to go", g.botSpare(p), p.Cash)
}

func TestAStampIsNothingToABotWithItsDream(t *testing.T) {
	g, p := outThere(t, 2)
	card := Card{Kind: kindVisit, Title: "Somewhere new", Cost: 10}
	equal(t, "before", g.botPurchase(p, &card).Type, "buy")
	winDream(g, p)
	equal(t, "after", g.botPurchase(p, &card).Type, "done")
}

func TestABotThatDoesNotKnowThePointsStillInvests(t *testing.T) {
	g, p := outThere(t, 2)
	winDream(g, p)
	p.unaware = true
	equal(t, "ten paydays ahead", g.paydaysLeft(p), botLooksAhead)
}

func TestABotLooksPastItsDream(t *testing.T) {
	g, p := outThere(t, 2)
	fillPassport(p, g.dream(p.DreamID).Stamps)
	p.Cash = g.dreamToPay(p)
	equal(t, "nothing left to save for", g.botHorizon(p), 0)
	equal(t, "but the race goes on", g.paydaysLeft(p), botLooksAhead)
	p.unaware = true
	equal(t, "for whoever knows that", g.paydaysLeft(p), 0)
}
