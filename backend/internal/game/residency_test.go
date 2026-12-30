package game

import (
	"encoding/json"
	"strings"
	"testing"
)

// offeredRoom puts a residency at The Grove on the table for the current player.
func offeredRoom(t *testing.T, g *Game, p *Player, useful bool) *Card {
	t.Helper()
	place := Place{ID: "the-grove", Name: "The Grove", Category: categoryHotel}
	room, _ := roomRate(place)
	r := &Residency{Place: place, Nightly: room, Nights: 4, Cost: room * 4, Fee: 3_000, Longest: residencyMonths, Months: []StayMonth{}, useful: useful, lesson: "A lesson."}
	g.show(p, Card{Kind: kindResidency, Title: place.Name, Place: &place, Cost: r.Cost, Residency: r})
	return g.state.Card
}

func TestTheGroveChargesWhatItCharges(t *testing.T) {
	for _, p := range content().places {
		if p.Category != categoryHotel {
			continue
		}
		room, suite := roomRate(p)
		if room < 400 || room > 650 || suite < 1_200 || suite > 2_000 {
			t.Errorf("%s: %d to %d a night", p.Name, room, suite)
		}
		if p.ID == "the-grove" {
			equal(t, "room", room, 400)
			equal(t, "suite", suite, 2_000)
		}
	}
}

func TestResidencyBillsEveryPaydayAfterTheFirst(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	offeredRoom(t, g, p, false)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "first month paid on arrival", p.Cash, 3_400)
	equal(t, "stamped", p.hasStamp("The Grove"), true)
	equal(t, "nothing on the books yet", p.Finances.Expenses, 2_000)

	cash := p.Cash
	g.innerPayday(p)
	equal(t, "first payday carries no bill", p.Cash-p.Residency.Brought, cash+1_000)
	equal(t, "from now on it is an expense", p.Finances.Expenses, 3_600)

	cash, brought := p.Cash, p.Residency.Brought
	g.innerPayday(p)
	equal(t, "second payday pays the hotel", p.Cash-(p.Residency.Brought-brought), cash-600)
	equal(t, "spent", p.Residency.Spent, 3_200)

	refused(t, g.Apply(p.ID, Action{Type: "checkout"})) // there is a card on the table
	g.state.Phase, g.state.Waiting = phaseRoll, []string{}
	do(t, g, p, Action{Type: "checkout"})
	equal(t, "back to normal", p.Finances.Expenses, 2_000)
	equal(t, "how it ended", p.PastStay.Ended, stayLeft)
	equal(t, "lesson", p.PastStay.Lesson, "A lesson.")
	refused(t, g.Apply(p.ID, Action{Type: "checkout"}))
}

func TestResidencyEndsByItself(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Cash = 100_000
	offeredRoom(t, g, p, true)
	do(t, g, p, Action{Type: "buy"})
	for range residencyMonths {
		g.monthInHotel(p)
	}
	equal(t, "gone", p.Residency == nil, true)
	equal(t, "ended", p.PastStay.Ended, stayFull)
	equal(t, "months", len(p.PastStay.Months), residencyMonths)
	equal(t, "spent", p.PastStay.Spent, residencyMonths*1_600)
}

func TestTheHotelGoesBeforeEverythingElse(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Holdings = []Holding{{ID: "h", Kind: kindProperty, Name: "Flat", Qty: 1, Cashflow: 100}}
	offeredRoom(t, g, p, false)
	do(t, g, p, Action{Type: "buy"})
	p.Residency.Months = append(p.Residency.Months, StayMonth{})
	p.refresh()
	p.Cash = 100
	g.freshStartIfSunk(p)
	equal(t, "asked to leave", p.PastStay.Ended, stayBroke)
	equal(t, "kept the flat", len(p.Holdings), 1)
	equal(t, "no fresh start", p.SkipTurns, 0)
}

func TestLeavingTheGrindEndsAStay(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	offeredRoom(t, g, p, false)
	do(t, g, p, Action{Type: "buy"})
	p.Residency.Months = append(p.Residency.Months, StayMonth{})
	p.Holdings = []Holding{{ID: "h", Kind: kindBusiness, Name: "Mine", Qty: 1, Cashflow: 2_500}}
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "the bill keeps them in", p.Ring, ringInner)
	g.endStay(p, stayLeft)
	g.escapeIfFree(p)
	equal(t, "and leaving lets them out", p.Ring, ringOuter)
}

func TestSuitePaysInStamps(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 500_000)
	stamps := func(useful bool) int {
		total := 0
		for range 300 {
			p.Stamps, p.Cash = []Stamp{}, 500_000
			p.Residency = &Residency{Place: Place{Name: "The Grove"}, Cost: 60_000, Spent: 60_000, Months: []StayMonth{}, useful: useful}
			g.monthInHotel(p)
			equal(t, "no cash changes hands", p.Cash, 500_000)
			equal(t, "the next payday is smaller", p.Finances.Cashflow, 40_000)
			total += len(p.Stamps)
		}
		return total
	}
	if good, vain := stamps(true), stamps(false); good < 220 || vain > 100 {
		t.Errorf("of 300 first months, a good reason led to %d stamps and a vain one to %d", good, vain)
	}
}

// A suite is worth nothing to somebody who has all the stamps they need, so it is not offered to them.
func TestSuitesAreForThoseShortOfStamps(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 500_000)
	offers := func() int {
		n := 0
		for range 1_000 {
			if g.offerResidency(p, 0) {
				n++
			}
		}
		return n
	}
	if n := offers(); n < 250 || n > 350 {
		t.Errorf("a suite was offered on %d paydays in 1,000", n)
	}
	fillPassport(p, g.dream(p.DreamID).Stamps)
	equal(t, "with all their stamps", offers(), 0)
}

// The reasons must be tellable apart by reading, so the card may not say which is which.
func TestOfferDoesNotGiveItselfAway(t *testing.T) {
	for _, useful := range []bool{true, false} {
		g := table(t, 2)
		offeredRoom(t, g, current(g), useful)
		raw, err := json.Marshal(g.state.Card)
		must(t, err)
		if s := string(raw); strings.Contains(s, "useful") || strings.Contains(strings.ToLower(s), "lesson") {
			t.Errorf("the card says too much: %s", s)
		}
	}
	for _, reasons := range [][]stayReason{content().residency.Grind, content().residency.GoodLife} {
		good := 0
		for _, r := range reasons {
			if r.Useful {
				good++
			}
		}
		equal(t, "half are worth it", good*2, len(reasons))
	}
}

// One month for a good reason should usually pay, a third should not, and a vain reason never does on average.
func TestStayingOnStopsPaying(t *testing.T) {
	const averageFee = 175 // percent of a month's bill
	worth := func(odds int) int { return odds * averageFee / 100 }
	if worth(usefulOdds[0]) <= 100 || worth(usefulOdds[2]) >= 100 || worth(vainOdds[0]) >= 100 {
		t.Error("the odds no longer teach what they should")
	}
}
