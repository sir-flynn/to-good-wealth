package game

import "testing"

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

func TestABriefDropIsNotNews(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetConnected(p.ID, false)
	g.SetConnected(p.ID, true)
	if p.Missed != nil {
		t.Fatalf("missed nothing, but told: %+v", p.Missed)
	}
}
