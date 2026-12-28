package game

import (
	"slices"
	"testing"
)

func TestEscapeAtStartOfTurn(t *testing.T) {
	g := table(t, 2)
	p := after(g, current(g))
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Class: "flat", Cashflow: 2_000, Qty: 1}}
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "matching is not enough", p.Ring, ringInner)
	p.Holdings[0].Cashflow = 2_001
	p.refresh()
	p.stamp(Stamp{Name: stampGaveBack})
	g.show(current(g), Card{Kind: kindBill})
	do(t, g, current(g), Action{Type: "done"})
	equal(t, "ring", p.Ring, ringOuter)
	equal(t, "position", p.Pos, 0)
	equal(t, "income", p.OuterIncome, 200_100)
	equal(t, "cash", p.Cash, 205_100)
	equal(t, "holdings", len(p.Holdings), 0)
	equal(t, "stamps carry over", len(p.Stamps), 1)
	equal(t, "escaped this turn", p.EscapedTurn, g.state.TurnNo)
	refused(t, g.Apply(p.ID, Action{Type: "roll", Dice: 1}))
	do(t, g, p, Action{Type: "roll", Dice: 2})
}

func TestVentureStakeAndStay(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	at := spaceOf(g.state.Outer, kindVenture)
	space := &g.state.Outer[at]
	sendOut(p, space.Price-1)
	sendOut(other, 1_000)
	p.Pos, other.Pos = at-1, at-1

	g.moveOuter(p, 1)
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	p.Cash++
	do(t, g, p, Action{Type: "buy"})
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	equal(t, "owner", space.OwnerID, p.ID)
	equal(t, "income", p.OuterIncome, 100_000+space.Income)
	equal(t, "finances follow", p.Finances.Passive, p.OuterIncome)
	equal(t, "a stake comes with a first stay", p.Stamps[0].Name, space.Label)
	do(t, g, p, Action{Type: "done"})

	g.moveOuter(other, 1)
	equal(t, "fee capped at cash", p.Cash, 1_000)
	equal(t, "guest", other.Cash, 0)
	equal(t, "guest stamp", other.Stamps[0].Name, space.Label)
	refused(t, g.Apply(other.ID, Action{Type: "buy"}))

	other.Cash, other.Pos = 1_000_000, at-1
	g.moveOuter(other, 1)
	equal(t, "full fee", other.Cash, 1_000_000-space.Price/10)
	equal(t, "one stamp per place", len(other.Stamps), 1)

	cash := p.Cash
	p.Pos = at - 1
	g.moveOuter(p, 1)
	equal(t, "own stay is free", p.Cash, cash)
	equal(t, "own stamp", len(p.Stamps), 1)
}

func TestVisitGivingAndSetback(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000_000)
	at := spaceOf(g.state.Outer, kindVisit)
	p.Pos = at - 1
	g.moveOuter(p, 1)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "visit", p.Cash, 1_000_000-g.state.Outer[at].Price)

	p.Pos, p.Cash = spaceOf(g.state.Outer, kindGiving)-1, 5_000_000
	g.moveOuter(p, 1)
	equal(t, "half a payday, however much is saved", g.state.Card.Cost, 51_000)
	equal(t, "with the tax back", g.state.Card.Gift, 85_000)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "stamp", p.Stamps[1].Name, stampFounded)
	equal(t, "boost", p.BoostTurns, boostTurnsGiven)

	p.Pos, p.Cash = spaceOf(g.state.Outer, kindSetback)-1, 100_000
	g.moveOuter(p, 1)
	if p.Cash < 50_000 || p.Cash > 75_000 {
		t.Fatalf("setback left %d of 100,000", p.Cash)
	}
}

func TestOuterPayday(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	p.Pos = 6
	g.moveOuter(p, 12)
	equal(t, "passed two", p.Cash, 200_000)
}

func TestDreamStop(t *testing.T) {
	for _, tc := range []struct {
		name         string
		short        int
		stampsShort  int
		stops, legal bool
	}{
		{"ready", 0, 0, true, true},
		{"one pound short", 1, 0, false, false},
		{"one stamp short", 0, 1, false, false},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g := dreamTable(t, 2, "starbonne")
			p := current(g)
			d := g.dream(p.DreamID)
			at := g.plotOf(p.DreamID)
			sendOut(p, d.Price-tc.short)
			fillPassport(p, d.Stamps-tc.stampsShort)
			p.Pos = at - 1
			g.moveOuter(p, 3)
			equal(t, "stops", p.Pos == at, tc.stops)

			p.Pos, p.Cash = at-1, d.Price-tc.short
			p.Stamps = p.Stamps[:d.Stamps-tc.stampsShort]
			g.moveOuter(p, 1)
			equal(t, "card", g.state.Card.Kind, kindDream)
			err := g.Apply(p.ID, Action{Type: "buy"})
			if !tc.legal {
				refused(t, err)
				return
			}
			must(t, err)
			equal(t, "the game goes on", g.state.Phase, phaseCard)
			equal(t, "known", p.Fame != nil, true)
			refused(t, g.Apply(p.ID, Action{Type: "buy"}))
		})
	}
}

func TestOnlyYourOwnDream(t *testing.T) {
	g := dreamTable(t, 2, "aqualot")
	p := current(g)
	sendOut(p, 90_000_000)
	fillPassport(p, 20)
	p.Pos = slices.IndexFunc(g.state.Outer, func(s Space) bool {
		return s.Kind == kindDream && s.DreamID != p.DreamID
	}) - 1
	g.moveOuter(p, 1)
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
}

func TestPaydayOnTheWayCanMakeTheDream(t *testing.T) {
	g := dreamTable(t, 2, "starbonne")
	p := current(g)
	d := g.dream(p.DreamID)
	at := g.plotOf(p.DreamID)
	sendOut(p, d.Price-100_000)
	fillPassport(p, d.Stamps)
	p.Pos = at - 5
	g.moveOuter(p, 11)
	equal(t, "stopped", p.Pos, at)
}
