package game

import (
	"slices"
	"strings"
	"testing"
)

// moved is somebody whose best payday is 400,000, a day after moving away. Their flat and their cafe came first.
func moved(t *testing.T, stays bool) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	comfortable(p, 1_000_000)
	g.becomeKnown(p)
	if stays {
		p.Children = 1
		g.rng = freshDice(luck(t, func(g *Game) bool { return g.chance(staysHome) }))
	}
	g.advise(p, adviceAbroad, content().advice.Abroad.offer)
	do(t, g, p, Action{Type: "answer", Option: adviceYes})
	return g, p
}

// luck finds dice that make something happen first of all.
func luck(t *testing.T, happens func(*Game) bool) uint64 {
	t.Helper()
	for seed := range uint64(100) {
		if happens(&Game{rng: freshDice(seed)}) {
			return seed
		}
	}
	t.Fatal("it never happens")
	return 0
}

func visitTo(british bool) *Place {
	all := content().places
	return &all[slices.IndexFunc(all, func(p Place) bool { return p.inBritain() == british && p.Category != categoryHotel })]
}

// goesTo has a player say yes to a visit.
func goesTo(t *testing.T, g *Game, p *Player, british bool) {
	t.Helper()
	place := visitTo(british)
	g.show(p, Card{Kind: kindVisit, Title: place.Name, Place: place})
	do(t, g, p, Action{Type: "buy"})
}

func TestBritainIsWhereItShouldBe(t *testing.T) {
	for _, place := range []Place{{Lat: 51.5, Lng: -0.1}, {Lat: 57.1, Lng: -2.1}, {Lat: 50.1, Lng: -5.5}, {Lat: 55.2, Lng: -6.5}} {
		equal(t, "in Britain", place.inBritain(), true)
	}
	for _, place := range []Place{{Lat: 48.9, Lng: 2.3}, {Lat: 53.5, Lng: -9.3}, {Lat: 52.4, Lng: 4.9}, {Lat: 25.2, Lng: 55.3}, {}} {
		equal(t, "elsewhere", place.inBritain(), false)
	}
}

func TestMovingAbroad(t *testing.T) {
	g, p := moved(t, false)
	equal(t, "a large sum once", p.Cash, 1_000_000-120_000)
	equal(t, "people notice", p.Fame.Reputation, startReputation+abroadPoints)
	equal(t, "a stamp", p.hasStamp(content().advice.Abroad.Place), true)
	equal(t, "what things pay has not changed", p.OuterIncome, 400_000)
	equal(t, "less tax on the cafe, and the cost of living there", p.Finances.Cashflow, 400_000+20_000-20_000)
	equal(t, "told", latest(t, g).Kind, saysMovedAbroad)
	checkGoodLife(t, g, p)

	p.taxWait = 0
	for range 300 {
		if len(g.adviceFor(p)[adviceAbroad]) > 0 {
			t.Fatal("offered twice")
		}
	}
	g.affairs(p)
	equal(t, "one question from the press", g.state.Card.Kind, kindPublicity)
	do(t, g, p, Action{Type: "answer", Option: 0})
	equal(t, "and only one", g.askAboutMoving(p), false)
}

func TestOnlySomeThingsSellFreeOfTaxAbroad(t *testing.T) {
	g, p := moved(t, false)
	equal(t, "property in Britain is taxed as before", callFor(g, p, "flat", 200).Sale.Tax, (500_000-3_000)*24/100)
	sale := *callFor(g, p, "cafe", 200).Sale
	equal(t, "a business is not", sale, SaleTax{Gain: 1_000_000, Free: 3_000, Net: 2_000_000, Away: 239_280})
	do(t, g, p, Action{Type: "sell", HoldingID: "cafe"})
	refused(t, g.Apply(p.ID, Action{Type: "comeHome"})) // not with a card on the table
	equal(t, "what they would owe if they came home", p.Taxes.Abroad.Due, 239_280)
	beforeRoll(g)
	cash := p.Cash
	do(t, g, p, Action{Type: "comeHome"})
	equal(t, "too soon", p.Cash, cash-239_280)
	equal(t, "home", p.livesAbroad(), false)
	refused(t, g.Apply(p.ID, Action{Type: "comeHome"}))
}

func TestStayingAwayLongEnough(t *testing.T) {
	g, p := moved(t, false)
	callFor(g, p, "cafe", 200)
	do(t, g, p, Action{Type: "sell", HoldingID: "cafe"})
	for left := 5; left > 0; left-- {
		equal(t, "paydays left", p.Taxes.Abroad.Left, left)
		equal(t, "still owed", p.Taxes.Abroad.Due, 239_280)
		g.yearOfTax(p)
	}
	beforeRoll(g)
	cash := p.Cash
	do(t, g, p, Action{Type: "comeHome"})
	equal(t, "nothing is owed", p.Cash, cash)
}

func TestWhatIsBoughtThereIsNeverTaxedHere(t *testing.T) {
	g, p := moved(t, false)
	g.yearOfTax(p)
	p.Holdings = append(p.Holdings, Holding{ID: "new", Kind: kindBusiness, Class: "cafe", Name: "New", Price: 100_000, Worth: 900_000, Qty: 1})
	p.refresh()
	do(t, g, p, Action{Type: "done"})
	g.state.TurnID = p.ID
	beforeRoll(g)
	do(t, g, p, Action{Type: "quickSale", HoldingID: "new"})
	equal(t, "nothing would be owed", p.Taxes.Abroad.Due, 0)
}

func TestDaysInBritainAreCounted(t *testing.T) {
	g, p := moved(t, false)
	callFor(g, p, "cafe", 200)
	do(t, g, p, Action{Type: "sell", HoldingID: "cafe"})
	goesTo(t, g, p, false)
	equal(t, "elsewhere is free", p.Taxes.Abroad.Days, 0)
	goesTo(t, g, p, true)
	equal(t, "one visit", p.Taxes.Abroad.Days, 45)
	equal(t, "the card said so", g.state.Card.Days, 45)
	goesTo(t, g, p, true)
	equal(t, "two are allowed", p.Taxes.Abroad.Days, 90)
	cash := p.Cash
	goesTo(t, g, p, true)
	equal(t, "the third is too many", p.livesAbroad(), false)
	equal(t, "and the tax is owed", p.Cash, cash-239_280)
	equal(t, "they are told", p.Taxes.News.Title, content().advice.Abroad.Counted.Title)

	g, p = moved(t, false)
	goesTo(t, g, p, true)
	for range taxYear {
		g.yearOfTax(p)
	}
	equal(t, "a new year", p.Taxes.Abroad.Days, 0)
}

func TestSomebodyWhoStaysBehindIsATie(t *testing.T) {
	g, p := moved(t, true)
	equal(t, "fewer days", p.Taxes.Abroad.Limit, 45)
	equal(t, "a quiet line", strings.Contains(g.state.Card.Tax.Outcome.Text, content().advice.Abroad.ChildStays), true)
	goesTo(t, g, p, true)
	equal(t, "one visit", p.livesAbroad(), true)
	goesTo(t, g, p, true)
	equal(t, "and no more", p.livesAbroad(), false)
}

func TestMovingIsNotOfferedAtOnce(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	comfortable(p, 1_000_000)
	equal(t, "not on arrival", len(g.adviceFor(p)[adviceAbroad]), 0)
	for range abroadAfter {
		g.yearOfTax(p)
	}
	equal(t, "after a year", len(g.adviceFor(p)[adviceAbroad]), 1)
	equal(t, "and a rematch starts at home", freshPlayer(*p).livesAbroad(), false)
}

// A stay in a British hotel is days in Britain too.
func TestLivingInABritishHotelIsLivingInBritain(t *testing.T) {
	g, p := moved(t, false)
	p.Residency = &Residency{Place: Place{Lat: 51.5, Lng: -0.1}, Months: []StayMonth{{}}, Cost: 1_000}
	for range 3 {
		g.yearOfTax(p)
	}
	equal(t, "after three paydays", p.livesAbroad(), false)
}

func TestSomethingBoughtOnTheDayAfterMovingIsNeverTaxed(t *testing.T) {
	g, p := moved(t, false)
	p.Holdings = append(p.Holdings, Holding{ID: "new", Kind: kindBusiness, Class: "cafe", Name: "New", Price: 100_000, Worth: 1_100_000, Qty: 1})
	p.refresh()
	equal(t, "said on what they own", p.holding("new").Since, true)
	equal(t, "and not on what they had", p.holding("cafe").Since, false)
	equal(t, "which would be taxed if they came home", callFor(g, p, "cafe", 200).Sale.Away > 0, true)
	equal(t, "nothing to warn of", *callFor(g, p, "new", 100).Sale, SaleTax{Gain: 1_000_000, Net: 1_100_000, Never: true})
	do(t, g, p, Action{Type: "sell", HoldingID: "new"})
	equal(t, "nothing owed", p.Taxes.Abroad.Due, 0)
	equal(t, "and their allowance is whole", p.Taxes.Free, 3_000)
}

func TestTheYearsSalesAreOwedAfterTooManyDays(t *testing.T) {
	g, p := moved(t, false)
	for range 5 {
		g.yearOfTax(p)
	}
	callFor(g, p, "cafe", 200)
	do(t, g, p, Action{Type: "sell", HoldingID: "cafe"})
	equal(t, "coming home costs nothing by now", p.Taxes.Abroad.Due, 0)
	equal(t, "but too many days would", p.Taxes.Abroad.ThisYear, 239_280)
}

// inSuite has somebody live in a British hotel.
func inSuite(p *Player) {
	p.Residency = &Residency{Place: Place{Lat: 51.5, Lng: -0.1}, Months: []StayMonth{}, Cost: 1_000}
	p.refresh()
}

func TestNobodyStaysInASuiteUntilTheyLiveInBritain(t *testing.T) {
	g, p := moved(t, true)
	beforeRoll(g)
	equal(t, "no suite", p.Taxes.Abroad.Suite, 0)
	p.Taxes.Abroad.Days = visitDays
	inSuite(p)
	equal(t, "each payday counts", p.Taxes.Abroad.Suite, visitDays)
	_, leaves := g.botCheckOut(p)
	equal(t, "a bot leaves", leaves, true)
	equal(t, "somebody who is only slow is left to choose", g.IdleAction(p.ID).Type, "roll")
	p.Connected, p.Missed = false, &Missed{Offers: []string{}, Turns: 1}
	equal(t, "somebody who is away is checked out", g.IdleAction(p.ID).Type, "checkout")
	do(t, g, p, g.IdleAction(p.ID))
	equal(t, "and then rolls", g.IdleAction(p.ID).Type, "roll")

	g, p = moved(t, true)
	for p.Taxes.Abroad.Year != 1 {
		g.yearOfTax(p)
	}
	p.Taxes.Abroad.Days = visitDays
	inSuite(p)
	equal(t, "a new year starts from none", p.mustCheckOut(), false)
	g.yearOfTax(p)
	equal(t, "so they still live abroad", p.livesAbroad(), true)
	equal(t, "for one payday", p.mustCheckOut(), true)
}

func TestABotLooksPastTheFirstMonthInASuite(t *testing.T) {
	for _, stays := range []bool{false, true} {
		g, p := moved(t, stays)
		p.Stamps, p.Cash = []Stamp{}, 50_000_000
		p.DreamID = slices.MaxFunc(g.state.Dreams, func(a, b Dream) int { return a.Stamps - b.Stamps }).ID
		place := Place{ID: "x", Name: "X", Category: categoryHotel, Lat: 51.5, Lng: -0.1}
		g.show(p, Card{Kind: kindResidency, Title: "X", Place: &place, Cost: 1_000, Residency: &Residency{Place: place, Cost: 1_000, Months: []StayMonth{}, useful: true}})
		want := "buy"
		if stays {
			want = "done" // 45 days, and 45 more at the next payday
		}
		equal(t, "a suite", g.botPurchase(p, g.state.Card).Type, want)
	}
}

func TestMovingSaysWhatItDoesToAName(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	comfortable(p, 1_000_000)
	g.becomeKnown(p)
	g.advise(p, adviceAbroad, content().advice.Abroad.offer)
	equal(t, "before they choose", strings.Contains(g.state.Card.Body, "takes 4 points off your reputation"), true)
	do(t, g, p, Action{Type: "answer", Option: adviceYes})
	equal(t, "and in the log", strings.Contains(snapshot(t, g), "Discretion. Reputation -4."), true)
}
