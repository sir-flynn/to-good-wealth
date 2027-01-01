package game

import (
	"regexp"
	"testing"
)

func (m *Month) comesTo() int {
	sum := 0
	for _, in := range m.In {
		sum += in.Amount
	}
	for _, out := range m.Out {
		sum -= out.Amount
	}
	return sum
}

func checkMonth(t *testing.T, name string, card Card) {
	t.Helper()
	if card.Month == nil {
		t.Fatalf("%s does not say what its month is made of", name)
	}
	equal(t, name+" comes to", card.Month.comesTo(), card.Cashflow)
	for _, part := range append(append([]MonthPart{}, card.Month.In...), card.Month.Out...) {
		if part.Amount <= 0 || part.Name == "" {
			t.Errorf("%s has a part that is nothing: %+v", name, *card.Month)
		}
	}
}

func TestWhatADealIsMadeOfComesToWhatItPays(t *testing.T) {
	for _, d := range grindDeals() {
		if d.Kind == kindShares {
			continue
		}
		for _, way := range d.ways() {
			told := d
			told.Title, told.Body = way.Title, way.Body
			checkMonth(t, way.Title, told.card())
		}
	}
	for _, d := range content().goodDeals {
		checkMonth(t, d.Title, d.card(""))
	}
	g := newBotGame(t, 1, 2)
	for _, space := range g.state.Outer {
		if space.Kind == kindVenture {
			checkMonth(t, space.Label, Card{Cashflow: space.Income, Month: roomsOf(space.Income)})
		}
	}
}

// A good deal and a bad one of the same class have the same parts in the same order, or their names would tell them apart.
func TestNothingButTheFiguresTellsDealsApart(t *testing.T) {
	named := map[string]string{}
	for _, d := range grindDeals() {
		if d.Kind == kindShares {
			continue
		}
		names := ""
		month := d.card().Month
		for _, part := range append(append([]MonthPart{}, month.In...), month.Out...) {
			names += part.Name + ", "
		}
		if named[d.Class] == "" {
			named[d.Class] = names
		}
		equal(t, d.Title, names, named[d.Class])
	}
}

// What a discount takes off the mortgage changes nothing each month, so the parts stay as they were too.
func TestADiscountLeavesTheMonthAlone(t *testing.T) {
	for _, d := range grindDeals() {
		if d.Kind == kindShares {
			continue
		}
		card := d.card()
		card.reprice(card.Price * 85 / 100)
		equal(t, d.Title, card.Month.comesTo(), card.Cashflow)
	}
}

// tellsTheSum is what would do the player's sum for them in a story, whichever way it comes out.
var tellsTheSum = regexp.MustCompile(`(?i)\b(barely|hardly|never|always) pays?\b|pays? for itself|rent (does not (cover|pay|run)|would|will)|(makes|loses|costs you) (you )?money|every payday gets`)

func TestNoStorySaysWhatADealComesTo(t *testing.T) {
	for _, d := range grindDeals() {
		for _, way := range d.ways() {
			if said := tellsTheSum.FindString(way.Body); said != "" {
				t.Errorf("%s says %q", way.Title, said)
			}
		}
	}
	for _, d := range content().goodDeals {
		for _, body := range d.Sound {
			if said := tellsTheSum.FindString(body); said != "" {
				t.Errorf("%s says %q", d.Title, said)
			}
		}
		for _, s := range d.Snag {
			if said := tellsTheSum.FindString(s.Says); said != "" {
				t.Errorf("%s says %q", d.Title, said)
			}
		}
	}
	if said := tellsTheSum.FindString(content().moments["venture"].Body); said != "" {
		t.Errorf("a stake says %q", said)
	}
}
