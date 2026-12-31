package game

import (
	"slices"
	"testing"
)

func TestWhatMadeEverybodysGame(t *testing.T) {
	order := []placed{
		{Score: Score{PlayerID: "a", Freedom: 10, Dream: 30, Empire: 20}},
		{Score: Score{PlayerID: "b", Freedom: 10, Dream: 30, Empire: 5, Reputation: 10}},
		{Score: Score{PlayerID: "c", Freedom: 10}},
	}
	equal(t, "furthest above the others", madeTheirGame(order[0].Score, order), "kept")
	equal(t, "not simply the biggest", madeTheirGame(order[1].Score, order), "dream")
	equal(t, "above them in nothing", madeTheirGame(order[2].Score, order), "freedom")
}

func TestSecretsComeOutOneAtATime(t *testing.T) {
	g, a := outThere(t, 2)
	b := after(g, a)
	for _, p := range g.state.Players {
		p.Holdings = []Holding{}
		p.Fame.Reputation = 60
		p.refresh()
	}
	a.Cash++ // which is all that puts them first
	a.Fame.due = []owed{{-2, "A small one", "It was nothing."}, {-20, "The slide", "Somebody has found it."}}
	g.state.Closing = &Closing{Left: 1}
	g.finish()
	r := g.state.Result
	equal(t, "before any of it", slices.Equal(r.Before, []string{a.ID, b.ID}), true)
	equal(t, "one line each", len(r.Loose), 2)
	small, big := r.Loose[0], r.Loose[1]
	equal(t, "what the first cost", small.Points, -1)
	equal(t, "and the second", big.Points, -9)
	equal(t, "the first changed places", slices.Equal(small.Order, []string{b.ID, a.ID}), true)
	equal(t, "the second did not", len(big.Order), 0)
	equal(t, "who won", g.state.WinnerID, b.ID)
	equal(t, "places", r.Places[0].PlayerID+string(rune('0'+r.Places[1].Place)), b.ID+"2")
}

func TestWorkThatIsPaidForCountsAsDone(t *testing.T) {
	g, p := outThere(t, 2)
	flat, cafe := p.own("flat"), p.own("cafe")
	was, still := flat.Cashflow, cafe.Cashflow
	flat.Works = &Works{Level: 1, Left: 2, adds: 7_800, paid: 31_200}
	cafe.Works = &Works{Level: 1, Left: 1, adds: 9_000, paid: 40_000, Stopped: true, Cost: 10_000}
	g.state.Closing = &Closing{Left: 1}
	g.finish()
	equal(t, "done", p.own("flat").Cashflow, was+7_800)
	equal(t, "stopped for want of money", p.own("cafe").Cashflow, still)
}

func TestBuildersForEverythingOnTheLastTurn(t *testing.T) {
	g, p := outThere(t, 2)
	p.Cash = 90_000_000
	g.startClosing(closingFlag, p.ID)
	ready(g, p)
	do(t, g, p, Action{Type: "improve", HoldingID: p.own("flat").ID})
	refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: p.own("cafe").ID}))

	g, p = outThere(t, 2)
	p.Cash = 90_000_000
	g.startClosing(closingFlag, p.ID)
	g.closeRound()
	ready(g, p)
	for _, what := range []string{"flat", "cafe"} {
		do(t, g, p, Action{Type: "improve", HoldingID: p.own(what).ID})
		equal(t, "one level each", len(p.own(what).Ways), 0)
		refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: p.own(what).ID}))
	}
}

// Leaving happens as a turn begins, and after the last one there is no other.
func TestSomebodyFreeByTheirLastTurnLeavesTheGrind(t *testing.T) {
	g := table(t, 3)
	free, short := g.state.Players[0], g.state.Players[1]
	for _, p := range []*Player{free, short} {
		wellOff(p)
		p.Holdings[1].Cashflow += p.Finances.Expenses - p.Finances.Passive
		p.refresh()
	}
	free.Holdings[1].Cashflow++
	free.refresh()
	g.state.Closing = &Closing{Left: 1}
	g.finish()
	equal(t, "out", free.Ring, ringOuter)
	equal(t, "ten for it", free.score(g).Freedom, freedomPoints)
	equal(t, "and what they own counts", free.score(g).Empire > 0, true)
	equal(t, "covering it exactly is not enough", short.Ring, ringInner)
	equal(t, "who won", g.state.WinnerID, free.ID)
	free.deeds.homes, free.Relying = 2, []Relying{}
	g.takeStock(short.ID)
	equal(t, "somebody counts on them out there", len(free.Relying) > 0 && slices.Equal(free.Relying, g.relying(free)), true)
}
