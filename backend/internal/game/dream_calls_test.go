package game

import (
	"slices"
	"testing"
)

// called has the paydays go by until a dream has something to bring, and puts it on the table.
func called(t *testing.T, g *Game, p *Player, days int) *Card {
	t.Helper()
	daysGoBy(g, p, days)
	if !g.dreamCalls(p) {
		t.Fatalf("%s brought nothing after %d paydays", p.DreamID, days)
	}
	return g.state.Card
}

func TestADreamCallsInPlaceOfALandingButNeverOfAProblem(t *testing.T) {
	g, p := dreamOwner(t, 2, "town-hall")
	daysGoBy(g, p, 2)
	p.landings = 2 // so a problem is next
	g.landOuter(p, 0)
	equal(t, "a problem comes first", g.state.Card.Kind, kindProblem)
	g.landOuter(p, 0)
	equal(t, "then the dream", g.state.Card.Kind, kindFavour)
	p.landings = 0
	g.landOuter(p, 0)
	equal(t, "once", g.state.Card.Kind == kindFavour, false)
}

func TestWhatADreamAsks(t *testing.T) {
	for _, tc := range []struct {
		dream                    string
		option, cost             int
		points, pays, wantResult int
	}{
		{"finca-cortesin", favourDo, 33_000, 0, 23_000, favourDo}, {"finca-cortesin", favourLeave, 0, 0, 11_500, favourLeave},
		{"finca-cortesin", -1, 0, 0, 11_500, favourLeave}, // saying nothing
		{"town-hall", favourDo, 33_000, 1, 0, favourDo}, {"town-hall", favourLeave, 0, -1, 0, favourLeave}, {"town-hall", -1, 0, -1, 0, favourLeave},
	} {
		g, p := dreamOwner(t, 2, tc.dream)
		card := called(t, g, p, 2)
		cash := p.Cash
		refused(t, g.Apply(after(g, p).ID, Action{Type: "answer"}))
		if tc.option < 0 {
			do(t, g, p, g.IdleAction(p.ID))
		} else {
			do(t, g, p, Action{Type: "answer", Option: tc.option})
		}
		equal(t, "cost", cash-p.Cash, tc.cost)
		equal(t, "name", better(p), tc.points)
		equal(t, "pays from now on", p.DreamLife.Pays, tc.pays)
		equal(t, "result", card.Favour.Outcome.Result, []string{favourDone, favourLeft}[tc.wantResult])
		equal(t, "stays to be read", g.state.Phase, phaseCard)
		refused(t, g.Apply(p.ID, Action{Type: "answer"}))
		do(t, g, p, Action{Type: "done"})
	}
	g, p := dreamOwner(t, 2, "town-hall")
	called(t, g, p, 2)
	p.Cash = 100
	refused(t, g.Apply(p.ID, Action{Type: "answer", Option: favourDo}))
	equal(t, "a bot does what it can", g.botFavour(p, g.state.Card), favourLeave)
}

func TestABuyerWhoPaysAFifthMore(t *testing.T) {
	g, p := dreamOwner(t, 2, "starbonne")
	card := called(t, g, p, 3)
	h := p.holding(card.HoldingID)
	equal(t, "a buyer", card.Kind, kindMarket)
	equal(t, "for one thing", card.wants(*h), true)
	cash, worth := p.Cash, h.value()
	do(t, g, p, Action{Type: "sell", HoldingID: h.ID, Qty: 1})
	equal(t, "a fifth more, before tax", p.Cash-cash+card.Sale.Tax, worth*120/100)

	g, p = dreamOwner(t, 2, "starbonne")
	p.Holdings = slices.DeleteFunc(p.Holdings, func(h Holding) bool { return h.Kind != kindShares })
	p.refresh()
	daysGoBy(g, p, 3)
	money := p.DreamLife.Money
	equal(t, "nothing to sell", g.dreamCalls(p), false)
	equal(t, "so they hire the terrace", p.DreamLife.Money-money, 66_000)
}

func TestADealFromAFriendHasNoSnag(t *testing.T) {
	for _, tc := range []struct {
		dream string
		under int
	}{{"young-founders", 10}, {"fairway-tour", 0}} {
		g, p := dreamOwner(t, 2, tc.dream)
		card := called(t, g, p, 3)
		i := slices.IndexFunc(content().goodDeals, func(d bigDeal) bool { return d.Title == card.Title })
		usual := content().goodDeals[i]
		equal(t, "price", card.Price, tens(usual.Price*(100-tc.under)/100))
		equal(t, "sums", card.Cost+card.Mortgage, card.Price)
		equal(t, "looked over", card.Approach.Check.Clean, true)
		if tc.under > 0 && usual.Price > 1_500_000 {
			t.Errorf("%s costs %d", card.Title, usual.Price)
		}
		refused(t, g.Apply(p.ID, Action{Type: "check"}))
		p.Cash = 5_000_000
		do(t, g, p, Action{Type: "buy"})
		bought := p.Holdings[len(p.Holdings)-1]
		equal(t, "no snag", bought.Snag+card.Snag, "")
		equal(t, "pays what was said", bought.Cashflow, usual.Cashflow)
	}
}

func TestATripGoesSomewhereNewAndMayBeTurnedDown(t *testing.T) {
	g, p := dreamOwner(t, 2, "seven-wonders")
	card := called(t, g, p, 2)
	equal(t, "a visit", card.Kind, kindVisit)
	equal(t, "somewhere new", p.hasStamp(card.Title), false)
	before := len(p.Stamps)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "a stamp", len(p.Stamps), before+1)
	equal(t, "and a better name", better(p), 1)

	g, p = dreamOwner(t, 2, "seven-wonders")
	called(t, g, p, 2)
	do(t, g, p, Action{Type: "done"})
	equal(t, "or neither", better(p), 0)
}
