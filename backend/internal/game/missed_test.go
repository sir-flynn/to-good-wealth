package game

import (
	"slices"
	"testing"
)

func TestAPlayerWhoWasAwayHearsWhatTheyMissed(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	g.SetConnected(p.ID, false)
	g.show(p, Card{Kind: kindSplurge, Title: "Somewhere nice", Cost: 100, Place: &Place{Name: "Somewhere nice"}})
	must(t, g.PlayFor(p.ID))
	p.Holdings = []Holding{{ID: "h", Kind: kindShares, Class: "wob", Name: "Wobbly Shelf Co", Price: 5, Qty: 10}}
	g.show(other, Card{Kind: kindShares, Class: "wob", Title: "Wobbly Shelf Co", Price: 15})
	must(t, g.PlayFor(p.ID))
	do(t, g, other, Action{Type: "done"})
	must(t, g.PlayFor(p.ID))
	p.pay(-200, "A bill")
	g.SetConnected(p.ID, true)

	m := p.Missed
	if m == nil || m.Turns != 1 || len(m.Offers) != 2 || m.Offers[0] != "Somewhere nice" || m.Offers[1] != "Wobbly Shelf Co" {
		t.Fatalf("missed: %+v", m)
	}
	equal(t, "before", m.Before, 5_000)
	equal(t, "after", m.After, p.Cash)

	// It outlasts another automatic move, and goes once they roll for themselves.
	g.state.Card, g.state.Waiting, g.state.Phase, g.state.TurnID, p.SkipTurns = nil, []string{}, phaseRoll, p.ID, 0
	must(t, g.PlayFor(p.ID))
	if p.Missed != m || m.Turns != 1 {
		t.Fatalf("an idle turn changed what they missed: %+v", p.Missed)
	}
	g.state.Card, g.state.Waiting, g.state.Phase, g.state.TurnID, p.SkipTurns = nil, []string{}, phaseRoll, p.ID, 0
	equal(t, "never rolled for themselves", p.Rolled, 0)
	turn := g.state.TurnNo
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "rolled for themselves", p.Rolled, turn)
	if p.Missed != nil {
		t.Fatal("still told after rolling")
	}
}

// A table may play on after the end for as long as it likes, and what somebody missed goes to every browser each time.
func TestWhatIsKeptForSomebodyWhoNeverComesBackStaysShort(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetConnected(p.ID, false)
	for range offersNamed + 4 {
		g.show(p, Card{Kind: kindSplurge, Title: "Somewhere nice", Cost: 100, Place: &Place{Name: "Somewhere nice"}})
		g.state.TurnID = p.ID
		must(t, g.PlayFor(p.ID))
	}
	equal(t, "named", len(p.Missed.Offers), offersNamed)
	equal(t, "and counted", p.Missed.More, 4)
}

func TestGoingToBedAndGettingUpDoesNotFillTheLog(t *testing.T) {
	g := table(t, 2)
	p := after(g, current(g))
	upAndDown := func() int {
		before := g.state.Log[len(g.state.Log)-1].Seq
		for range 10 {
			must(t, g.GoToBed(p.ID))
			equal(t, "asleep", p.Asleep, true)
			g.SetConnected(p.ID, true)
		}
		return g.state.Log[len(g.state.Log)-1].Seq - before
	}
	equal(t, "one line", upAndDown(), 1)
	g.state.TurnNo++
	equal(t, "and one on another turn", upAndDown(), 1)
}

func TestABriefDropIsNotNews(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetConnected(p.ID, false)
	g.SetConnected(p.ID, true)
	if p.Missed != nil {
		t.Fatalf("missed nothing, but told: %+v", p.Missed)
	}
}

func TestSomebodyBackAfterTheEndIsToldTheirCashAsItIs(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetConnected(p.ID, false)
	p.Missed.Turns = 1
	p.pay(-200, "A bill")
	g.state.Phase = phaseOver
	g.SetConnected(p.ID, true)
	equal(t, "after", p.Missed.After, p.Cash)
}

func TestSittingStillIsNotedLikeTimeAway(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetStill(p.ID, true)
	equal(t, "still", p.Still, true)
	must(t, g.PlayFor(p.ID))
	equal(t, "turns", p.Missed.Turns, 1)
	p.pay(500, "A present")
	g.SetStill(p.ID, false)
	equal(t, "after", p.Missed.After, p.Cash)
	equal(t, "why", slices.ContainsFunc(p.Missed.reasons, func(c CashMove) bool { return c.Why == "A present" }), true)
	before := p.Missed.changes["A present"]
	p.pay(500, "A present")
	equal(t, "and nothing since", p.Missed.changes["A present"], before)
}

func TestSittingStillWithNothingMissedSaysNothing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetStill(p.ID, true)
	g.SetStill(p.ID, false)
	equal(t, "nothing to tell", p.Missed == nil, true)
	g.SetStill("nobody", true) // somebody who has left
}

func TestLosingTheConnectionWhileStillLosesNothing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetStill(p.ID, true)
	must(t, g.PlayFor(p.ID))
	g.SetConnected(p.ID, false)
	g.SetStill(p.ID, false)
	equal(t, "kept until they are back", p.Missed.Turns, 1)
	g.SetConnected(p.ID, true)
	equal(t, "and then told", p.Missed.After, p.Cash)
}
