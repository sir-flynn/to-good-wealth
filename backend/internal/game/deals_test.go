package game

import (
	"slices"
	"testing"
)

func TestOpportunityFlow(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.moveInner(p, 1)
	equal(t, "phase", g.state.Phase, phaseChoose)
	refused(t, g.Apply(p.ID, Action{Type: "choose", Size: "medium"}))
	refused(t, g.Apply(p.ID, Action{Type: "done"}))
	refused(t, g.Apply(p.ID, Action{Type: "buy", Qty: 1}))
	do(t, g, p, Action{Type: "choose", Size: sizeBig})
	equal(t, "phase", g.state.Phase, phaseCard)
	refused(t, g.Apply(p.ID, Action{Type: "choose", Size: sizeBig}))
	refused(t, g.Apply(p.ID, Action{Type: "roll", Dice: 1}))
}

func TestBuyProperty(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	d := deal{Kind: kindProperty, Class: "flat", Title: "Flat", Price: 60_000, Down: 4_000, Cashflow: 200}
	g.show(p, d.card())
	refused(t, g.Apply(p.ID, Action{Type: "buy", Qty: 3}))
	refused(t, g.Apply(after(g, p).ID, Action{Type: "buy"}))
	do(t, g, p, Action{Type: "buy"})
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	equal(t, "cash", p.Cash, 1_000)
	equal(t, "mortgage", p.Holdings[0].Mortgage, 56_000)
	equal(t, "passive", p.Finances.Passive, 200)
	do(t, g, p, Action{Type: "done"})
	refused(t, g.Apply(p.ID, Action{Type: "done"}))

	q := current(g)
	q.Cash = 3_999
	g.show(q, d.card())
	refused(t, g.Apply(q.ID, Action{Type: "buy"}))
}

func TestOverpayingIsNotRewarded(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.show(p, deal{Kind: kindProperty, Class: "flat", Title: "Flat", Price: 60_000, Worth: 50_000, Down: 5_000, Cashflow: -100}.card())
	do(t, g, p, Action{Type: "buy"})
	equal(t, "passive", p.Finances.Passive, -100)
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 120})
	do(t, g, p, Action{Type: "sell", HoldingID: p.Holdings[0].ID, Qty: 1})
	equal(t, "cash", p.Cash, 5_000) // 120% of what it is worth, less the 55,000 mortgage
}

func TestBotsWalkAwayFromBadDeals(t *testing.T) {
	bad := 0
	for _, d := range slices.Concat(content().small, content().big) {
		if d.Kind == kindShares || (d.Worth == 0 && d.Cashflow > 0) {
			continue
		}
		bad++
		card := d.card()
		if a := New("TEST", freshDice(1)).botAsset(&Player{Cash: 1_000_000}, &card); a.Type != "done" {
			t.Errorf("a bot would buy %s", d.Title)
		}
	}
	if bad < 10 {
		t.Errorf("only %d bad deals", bad)
	}
}

func TestSharesSoldByAnyHolder(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	holder := after(g, p)
	bystander := after(g, holder)
	holder.Holdings = []Holding{
		{ID: "mine", Kind: kindShares, Class: "THRP", Price: 25, Cashflow: 100, Qty: 100},
		{ID: "other", Kind: kindShares, Class: "DRZL", Price: 5, Qty: 10},
	}
	holder.refresh()
	card := deal{Kind: kindShares, Class: "THRP", Title: "Thruppenny Energy", Price: 50, Cashflow: 1}.card()
	g.show(p, card)
	if !slices.Equal(g.Pending(), []string{p.ID, holder.ID}) {
		t.Fatalf("waiting on %v", g.Pending())
	}
	for _, qty := range []int{0, -5, 101, 1 << 62} {
		refused(t, g.Apply(p.ID, Action{Type: "buy", Qty: qty}))
		refused(t, g.Apply(holder.ID, Action{Type: "sell", HoldingID: "mine", Qty: qty}))
	}
	refused(t, g.Apply(holder.ID, Action{Type: "sell", HoldingID: "other", Qty: 1}))
	refused(t, g.Apply(p.ID, Action{Type: "sell", HoldingID: "mine", Qty: 1}))
	refused(t, g.Apply(holder.ID, Action{Type: "buy", Qty: 1}))
	refused(t, g.Apply(holder.ID, Action{Type: "borrow", Amount: 1_000}))
	refused(t, g.Apply(bystander.ID, Action{Type: "done"}))

	do(t, g, p, Action{Type: "buy", Qty: 20})
	refused(t, g.Apply(p.ID, Action{Type: "buy", Qty: 20}))
	equal(t, "dividends", p.Finances.Passive, 20)
	do(t, g, p, Action{Type: "done"})
	equal(t, "turn waits", g.state.TurnID, p.ID)
	do(t, g, holder, Action{Type: "sell", HoldingID: "mine", Qty: 40})
	equal(t, "cash", holder.Cash, 7_000)
	equal(t, "passive", holder.Finances.Passive, 60)
	do(t, g, holder, Action{Type: "sell", HoldingID: "mine", Qty: 60})
	equal(t, "holdings left", len(holder.Holdings), 1)
	do(t, g, holder, Action{Type: "done"})
	equal(t, "turn passes", g.state.TurnID, holder.ID)
}

func TestSharesAverageTheirPrice(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	for _, buy := range [][2]int{{5, 100}, {15, 100}} {
		g.show(p, deal{Kind: kindShares, Class: "DRZL", Price: buy[0]}.card())
		do(t, g, p, Action{Type: "buy", Qty: buy[1]})
	}
	equal(t, "holdings", len(p.Holdings), 1)
	equal(t, "average", p.Holdings[0].Price, 10)
	equal(t, "quantity", p.Holdings[0].Qty, 200)
}

func TestMarketWaitsForHolders(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	holder := after(g, p)
	holder.Holdings = []Holding{
		{ID: "good", Kind: kindProperty, Class: "flat", Price: 60_000, Mortgage: 56_000, Cashflow: 200, Qty: 1},
		{ID: "under", Kind: kindProperty, Class: "flat", Price: 60_000, Mortgage: 200_000, Cashflow: 200, Qty: 1},
	}
	holder.refresh()
	g.show(p, Card{Kind: kindMarket, Class: "flat", Mult: 150})
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	do(t, g, p, Action{Type: "done"})
	equal(t, "phase", g.state.Phase, phaseCard)
	do(t, g, holder, Action{Type: "sell", HoldingID: "good", Qty: 1})
	equal(t, "cash", holder.Cash, 39_000)
	do(t, g, holder, Action{Type: "sell", HoldingID: "under", Qty: 1})
	equal(t, "never below nothing", holder.Cash, 39_000)
	equal(t, "passive", holder.Finances.Passive, 0)
	do(t, g, holder, Action{Type: "done"})
	equal(t, "turn", g.state.TurnID, holder.ID)
}

func TestSplurgeAndGiving(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.moveInner(p, 2)
	card := g.state.Card
	do(t, g, p, Action{Type: "buy"})
	equal(t, "stamp", p.Stamps[0].Name, card.Place.Name)
	equal(t, "cash", p.Cash, 5_000-card.Cost)

	p.Cash = 5_000
	g.moveInner(p, 2)
	equal(t, "with the tax back", g.state.Card.Gift, 375)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "a tenth of salary", p.Cash, 4_700)
	equal(t, "stamp", p.Stamps[1].Name, stampGaveBack)
	equal(t, "boost", p.BoostTurns, boostTurnsGiven)
	g.give(p)
	equal(t, "stamps are unique", len(p.Stamps), 2)
	equal(t, "each gift is remembered", p.Goodwill, 2)
}

func TestDiceRules(t *testing.T) {
	for _, tc := range []struct {
		outer   bool
		boost   int
		allowed []int
	}{{false, 0, []int{1}}, {false, 1, []int{1, 2}}, {true, 0, []int{2}}, {true, 2, []int{1, 2, 3}}} {
		for count := -1; count <= 5; count++ {
			g := table(t, 2)
			p := current(g)
			if tc.outer {
				sendOut(p, 0)
			}
			p.BoostTurns = tc.boost
			err := g.Apply(p.ID, Action{Type: "roll", Dice: count})
			if !slices.Contains(tc.allowed, count) {
				refused(t, err)
				equal(t, "boost kept", p.BoostTurns, tc.boost)
				continue
			}
			must(t, err)
			equal(t, "dice", len(g.state.LastRoll.Dice), count)
			equal(t, "boost used", p.BoostTurns, max(0, tc.boost-1))
		}
	}
}
