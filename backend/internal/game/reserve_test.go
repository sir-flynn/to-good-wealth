package game

import (
	"slices"
	"testing"
)

// atTheGate is a player who has just landed on their own dream, with this much cash and this many stamps too few.
func atTheGate(t *testing.T, cash, stampsShort int) (*Game, *Player, *Dream) {
	t.Helper()
	g := dreamTable(t, 2, "starbonne")
	p := current(g)
	d := g.dream(p.DreamID)
	sendOut(p, cash)
	g.becomeKnown(p)
	fillPassport(p, d.Stamps-stampsShort)
	p.Pos = g.plotOf(p.DreamID)
	g.landOuter(p, 0)
	return g, p, d
}

func TestReservingADream(t *testing.T) {
	g, p, d := atTheGate(t, 1_000_000, 1)
	card := g.state.Card
	equal(t, "a tenth", card.Reserve, d.Price/10)
	equal(t, "the price", card.Cost, d.Price)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "put down", p.Reserved, d.Price/10)
	equal(t, "paid", p.Cash, 1_000_000-d.Price/10)
	equal(t, "what is left", card.Cost, d.Price-d.Price/10)
	equal(t, "nothing more to put down", card.Reserve, 0)
	equal(t, "not bought", card.Taken || p.hasDream(), false)
	h := lastOf(t, g, saysDreamReserved)
	equal(t, "where", *h.Space, g.plotOf(p.DreamID))
	equal(t, "how much", h.Amount, d.Price/10)
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))

	g.landOuter(p, 0)
	equal(t, "once only", g.state.Card.Reserve, 0)
	p.Cash = 90_000_000
	refused(t, g.Apply(p.ID, Action{Type: "buy"})) // still a stamp short
}

func TestReservingNeedsTheMoney(t *testing.T) {
	g, p, d := atTheGate(t, 0, 0)
	p.Cash = d.Price/10 - 1
	refused(t, g.Apply(p.ID, Action{Type: "buy"}))
	equal(t, "nothing put down", p.Reserved, 0)
	p.Cash++
	do(t, g, p, Action{Type: "buy"})
	equal(t, "to the last pound", p.Cash, 0)
}

func TestBuyingAReservedDreamFromAnywhere(t *testing.T) {
	g, p, d := atTheGate(t, d10(t), 0)
	do(t, g, p, Action{Type: "buy"})
	rest := d.Price - p.Reserved
	refused(t, g.Apply(p.ID, Action{Type: "buyDream"})) // the turn has been taken
	ready(g, p)
	p.Pos, p.Cash = 1, rest-1
	refused(t, g.Apply(p.ID, Action{Type: "buyDream"}))
	p.Cash = rest
	refused(t, g.Apply(after(g, p).ID, Action{Type: "buyDream"}))
	stamps := p.Stamps
	p.Stamps = stamps[1:]
	refused(t, g.Apply(p.ID, Action{Type: "buyDream"}))
	p.Stamps = stamps
	do(t, g, p, Action{Type: "buyDream"})
	equal(t, "theirs", p.hasDream(), true)
	equal(t, "cash", p.Cash, 0)
	equal(t, "they have not moved", p.Pos, 1)
	equal(t, "and can still roll", g.state.Phase, phaseRoll)
	equal(t, "and nothing ends for it", g.state.Closing == nil, true)
	h := lastOf(t, g, saysDreamBought)
	equal(t, "where it stands", *h.Space, g.plotOf(p.DreamID))
	equal(t, "what was paid", h.Amount, rest)
	refused(t, g.Apply(p.ID, Action{Type: "buyDream"}))
	do(t, g, p, Action{Type: "roll", Dice: 2})
}

// d10 is a tenth of what the dream in atTheGate costs.
func d10(t *testing.T) int { return dreamTable(t, 2, "starbonne").dream("starbonne").Price / 10 }

func TestBuyingFromAnywhereNeedsAReservation(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	refused(t, g.Apply(p.ID, Action{Type: "buyDream"}))
	sendOut(p, 90_000_000)
	fillPassport(p, g.dream(p.DreamID).Stamps)
	refused(t, g.Apply(p.ID, Action{Type: "buyDream"}))
	p.Reserved = 1
	do(t, g, p, Action{Type: "buyDream"})
}

func TestABotReservesAndBuys(t *testing.T) {
	g, p, d := atTheGate(t, d10(t), 0)
	p.Bot = true
	equal(t, "puts it down", g.BotAction(p.ID).Type, "buy")
	do(t, g, p, Action{Type: "buy"})
	equal(t, "and goes", g.BotAction(p.ID).Type, "done")
	ready(g, p)
	p.Pos, p.Cash = 1, d.Price-p.Reserved
	equal(t, "buys it from anywhere", g.BotAction(p.ID).Type, "buyDream")
}

// The first landings after the dream are like anybody else's, so a venue can still be bought and another payday still counts.
func TestTheGoodLifeGoesOnAfterTheDream(t *testing.T) {
	g := table(t, 2)
	p := known(t, g, styleBuilder)
	p.Cash, p.Pos = 50_000_000, spaceOf(g.state.Outer, kindVenture)
	g.landOuter(p, 0)
	equal(t, "a venue", g.state.Card.Kind, kindVenture)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "theirs", g.state.Outer[p.Pos].OwnerID, p.ID)
	for range publicEvery - 1 {
		g.landOuter(p, 0)
	}
	equal(t, "then the press", g.state.Card.Kind, kindPublicity)
}

func TestSuppliersLeftUnpaidMaySue(t *testing.T) {
	for _, tc := range []struct {
		id              string
		version, option int
		unpaid          bool
	}{
		{"forty-firms", 0, 0, false}, {"forty-firms", 0, 1, true}, {"forty-firms", 0, 2, true},
		{"forty-firms", 1, 1, false}, {"forty-firms", 1, 2, true},
		{"check-in", 0, 1, true}, {"check-in", 0, 2, true}, {"check-in", 1, 1, false}, {"check-in", 1, 2, false},
	} {
		g, p, other := courtTable(t, 2)
		winDream(g, p)
		p.Cash = 10_000_000
		at := troubleCalled(t, g, p, tc.id, tc.version, 1)
		do(t, g, p, Action{Type: "answer", Option: at[tc.option]})
		equal(t, tc.id, len(other.Grounds) == 1, tc.unpaid)
		notes := g.state.Card.Publicity.Outcome.Notes
		equal(t, "the owner is told who", slices.Contains(notes, other.Name+" was one of the suppliers left waiting."), tc.unpaid)
		if tc.unpaid {
			equal(t, "for what", other.Grounds[0].Kind, groundUnpaid)
			turnTo(g, other)
			do(t, g, other, Action{Type: "sue", Ref: other.Grounds[0].ID})
		}
	}
}

func TestIgnoringSuppliersLeavesThemUnpaidToo(t *testing.T) {
	g, p, other := courtTable(t, 2)
	winDream(g, p)
	troubleCalled(t, g, p, "forty-firms", 0, 1)
	do(t, g, p, Action{Type: "done"})
	equal(t, "grounds", len(other.Grounds), 1)
}

func TestSomebodyWithADreamIsNoSupplier(t *testing.T) {
	g, p, other := courtTable(t, 2)
	winDream(g, p)
	winDream(g, other)
	at := troubleCalled(t, g, p, "forty-firms", 0, 1)
	do(t, g, p, Action{Type: "answer", Option: at[2]})
	equal(t, "grounds", len(other.Grounds), 0)
}

// reservedAgain is somebody back on the dream they have put money down on, still short of a stamp, with these things of their own.
func reservedAgain(t *testing.T, holdings ...Holding) (*Game, *Player) {
	t.Helper()
	g, p, _ := atTheGate(t, 1_000_000, 1)
	do(t, g, p, Action{Type: "buy"})
	p.Holdings = holdings
	p.refresh()
	p.letters = map[string]string{}
	for _, r := range g.relying(p) {
		p.letters[r.Group] = letterSettled // so that nobody writes unless a test asks them to
	}
	return g, p
}

func TestLandingAgainOnAReservedDreamBringsALetter(t *testing.T) {
	flat := Holding{ID: "h", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 200_000, Worth: 200_000, Cashflow: 9_000, Qty: 1}
	g, p := reservedAgain(t, flat)
	answerable(p)
	p.letters = map[string]string{}
	equal(t, "somebody has something to say", len(g.relying(p)) > 0, true)
	g.landOuter(p, 0)
	equal(t, "a letter", g.state.Card.Kind, kindLetter)
}

func TestLandingAgainOnAReservedDreamBringsAnAffair(t *testing.T) {
	flat := Holding{ID: "h", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 200_000, Worth: 200_000, Cashflow: 9_000, Qty: 1}
	for range 40 {
		g, p := reservedAgain(t, flat)
		g.landOuter(p, 0)
		equal(t, "not the empty card", g.state.Card.Kind != kindDream, true)
		equal(t, "nor a letter", g.state.Card.Kind != kindLetter, true)
		equal(t, "theirs to answer", slices.Contains(g.state.Waiting, p.ID), true)
	}
}

func TestLandingAgainOnAReservedDreamWithNothingToBringShowsTheDream(t *testing.T) {
	g, p := reservedAgain(t)
	g.landOuter(p, 0)
	card := g.state.Card
	equal(t, "the card", card.Kind, kindDream)
	equal(t, "nothing to put down", card.Reserve, 0)
	equal(t, "in its own words", card.Body, content().moments["dreamReserved"].Body)
	do(t, g, p, Action{Type: "done"})
}

func TestAReservedDreamInReachStillComesFirst(t *testing.T) {
	flat := Holding{ID: "h", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 200_000, Worth: 200_000, Cashflow: 9_000, Qty: 1}
	g, p := reservedAgain(t, flat)
	d := g.dream(p.DreamID)
	p.Cash = g.dreamToPay(p)
	fillPassport(p, d.Stamps)
	p.letters = map[string]string{}
	g.landOuter(p, 0)
	equal(t, "the card", g.state.Card.Kind, kindDream)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "theirs", p.hasDream(), true)
}

func TestTheFirstLandingOnADreamStillOffersToReserveIt(t *testing.T) {
	g, p, d := atTheGate(t, 1_000_000, 1)
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 200_000, Worth: 200_000, Cashflow: 9_000, Qty: 1}}
	p.refresh()
	g.landOuter(p, 0)
	equal(t, "the card", g.state.Card.Kind, kindDream)
	equal(t, "a tenth", g.state.Card.Reserve, d.Price/10)
}
