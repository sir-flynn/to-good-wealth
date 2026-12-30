package game

import (
	"fmt"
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
	equal(t, "nothing while they are away", len(p.Missed.Reasons), 0)
	g.SetConnected(p.ID, true)
	got := fmt.Sprint(p.Missed.Reasons)
	equal(t, "reasons", got, fmt.Sprint([]CashMove{{Change: -4_200, Why: "The boiler"}, {Change: 1_800, Why: "Payday"}, {Change: -200, Why: "A bill"}}))
	equal(t, "after", p.Missed.After, p.Cash)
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
