package game

import (
	"fmt"
	"strings"
	"testing"
)

func TestSomebodyBackIsToldWhatMovedTheirCashMost(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.pay(-50, "Before they left")
	g.SetConnected(p.ID, false)
	p.Missed.Turns = 1
	p.pay(900, "Payday")
	p.pay(-4_200, "The boiler")
	p.pay(900, "Payday")
	p.pay(300, "In")
	p.pay(-300, "In") // which came to nothing
	p.pay(-100, "A small bill")
	p.pay(-200, "A bill")
	equal(t, "nothing while they are away", len(p.Missed.reasons), 0)
	g.SetConnected(p.ID, true)
	got := fmt.Sprint(g.Mine(p.ID).Reasons)
	equal(t, "reasons", got, fmt.Sprint([]CashMove{{Change: -4_200, Why: "The boiler"}, {Change: 1_800, Why: "Payday"}, {Change: -200, Why: "A bill"}}))
	equal(t, "after", p.Missed.After, p.Cash)
	if strings.Contains(snapshot(t, g), `"reasons"`) {
		t.Error("the whole table is told why")
	}
	p.Missed = nil // as their next roll does
	equal(t, "and once they have rolled, no longer", g.Mine(p.ID) == nil, true)
}

func TestWhatSomebodyDoesOnceBackIsNotWhatTheyMissed(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.SetConnected(p.ID, false)
	p.Missed.Turns = 1
	p.pay(900, "Payday")
	g.SetConnected(p.ID, true)
	after := p.Cash
	p.pay(-5_000, "Shares")
	g.SetConnected(p.ID, false)
	g.SetConnected(p.ID, true)
	equal(t, "a moment's drop changes nothing", p.Missed.After, after)
	equal(t, "nor does what they bought", fmt.Sprint(g.Mine(p.ID).Reasons), fmt.Sprint([]CashMove{{Change: 900, Why: "Payday"}}))

	g.SetConnected(p.ID, false)
	p.Missed.Turns++
	p.pay(-300, "The boiler")
	g.SetConnected(p.ID, true)
	equal(t, "but a turn missed since is told", fmt.Sprint(g.Mine(p.ID).Reasons), fmt.Sprint([]CashMove{{Change: 900, Why: "Payday"}, {Change: -300, Why: "The boiler"}}))
}

func TestMakingAnOfferIsRemembered(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 50_000
	g.show(p, Card{Kind: kindProperty, Title: "Garage", Price: 40_000, Cost: 4_000, Mortgage: 36_000, Worth: 40_000})
	equal(t, "before", p.Haggled, false)
	do(t, g, p, Action{Type: "haggle", Amount: g.state.Card.Offers[0]})
	equal(t, "after", p.Haggled, true)
}
