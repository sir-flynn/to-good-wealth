package game

import (
	"math/rand/v2"
	"testing"
)

func TestEverybodyBeginsWithTwoThings(t *testing.T) {
	for seed := range uint64(40) {
		g := newBotGame(t, seed, 4)
		g.rng = rand.New(rand.NewPCG(seed, 9))
		must(t, g.Start("p0"))
		for _, p := range g.state.Players {
			equal(t, "things", len(p.Holdings), 2)
			for _, h := range p.Holdings {
				if h.Kind == kindShares || h.Cashflow <= 0 || !h.Tied {
					t.Fatalf("not a sound start: %+v", h)
				}
			}
			equal(t, "different", p.Holdings[0].Name != p.Holdings[1].Name, true)
			equal(t, "nothing to thank them for", p.deeds.homes+p.deeds.firms, 0)
			goal := headStartGoal(p.Finances.Expenses)
			if pays := p.thingsPay(); pays*100 < goal*85 || pays*100 > goal*115 {
				t.Errorf("a %s with outgoings of %d begins with things that pay %d, want about %d", p.Profession, p.Finances.Expenses, pays, goal)
			}
		}
		checkInvariants(t, g)
	}
}

func TestARunningStartHelpsTheWorstPaidMost(t *testing.T) {
	for _, tc := range []struct{ spends, goal int }{{1_000, 700}, {2_050, 805}, {7_490, 1_349}} {
		equal(t, "a month", headStartGoal(tc.spends), tc.goal)
	}
}

func TestNobodysFirstTurnBringsALetter(t *testing.T) {
	g := newBotGame(t, 3, 4)
	must(t, g.Start("p0"))
	for g.state.Race.Round == 1 {
		p := current(g)
		equal(t, p.Name+" has heard nothing", p.Ministry == nil && len(g.Letters(p.ID).Letters) == 0, true)
		p.SkipTurns = 0
		g.endTurn()
	}
	equal(t, "it comes with the second", current(g).Ministry != nil, true)
}

func TestNobodyNeedBeginWithAnything(t *testing.T) {
	g := newBotGame(t, 1, 3)
	must(t, g.SetHeadStart("p0", false))
	must(t, g.Start("p0"))
	for _, p := range g.state.Players {
		equal(t, "nothing", len(p.Holdings), 0)
	}
}

func TestWhatTheyBeganWithIsTheirsForFiveRounds(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	flat := aFlat()
	id := g.addAsset(p, &flat)
	p.holding(id).Tied = true
	buyer := Card{Kind: kindMarket, Class: flat.Class, Mult: 120}
	equal(t, "no buyer asks", buyer.wants(*p.holding(id)), false)
	refused(t, g.Apply(p.ID, Action{Type: "sell", HoldingID: id}))
	for g.state.Race.Round < headStartRounds {
		turnTo(g, p)
	}
	equal(t, "in the fifth", p.holding(id).Tied, true)
	turnTo(g, p)
	equal(t, "the sixth", g.state.Race.Round, headStartRounds+1)
	equal(t, "free", !p.holding(id).Tied && buyer.wants(*p.holding(id)), true)
}

func TestSomebodyWhoLeavesTheGrindEarlyStillWaitsToSell(t *testing.T) {
	g, p := outThere(t, 2)
	p.own("flat").Tied = true
	refused(t, g.Apply(p.ID, Action{Type: "quickSale", HoldingID: p.own("flat").ID, Qty: 1}))
}

func TestThePairThatComesClosest(t *testing.T) {
	pairs := headStartPairs(10_000_000)
	equal(t, "one, when nothing is near", len(pairs), 1)
	most := headStartPairs(1_000)
	equal(t, "a choice, for most jobs", len(most) > 5, true)
	for _, pair := range most {
		pays := pair[0].Cashflow + pair[1].Cashflow
		equal(t, "near enough", pays >= 950 && pays <= 1_050, true)
	}
}
