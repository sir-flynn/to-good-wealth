package game

import (
	"fmt"
	"slices"
	"testing"
)

func TestAQuickSale(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	wellOff(p)
	refused(t, g.Apply(p.ID, Action{Type: "quickSale", HoldingID: "flat"}))
	g.crossOver(p)
	cash := p.Cash
	for _, a := range []Action{{HoldingID: "yacht"}, {HoldingID: "flat", Qty: 2}, {HoldingID: "flat", Qty: -1}, {HoldingID: "energy"}, {HoldingID: "energy", Qty: 2_001}} {
		a.Type = "quickSale"
		refused(t, g.Apply(p.ID, a))
	}
	do(t, g, p, Action{Type: "quickSale", HoldingID: "flat"})
	told(t, g, Happening{Kind: saysSold, PlayerID: p.ID, HoldingID: "flat", Plot: at(0), Class: "flat", Amount: 91_000, Result: "quick", Shot: shotFree})
	equal(t, "seven tenths of its worth", p.Cash, cash+91_000)
	equal(t, "and it pays no more", p.OuterIncome, 305_000)
	do(t, g, p, Action{Type: "quickSale", HoldingID: "energy", Qty: 500})
	equal(t, "shares at today's price", p.Cash, cash+91_000+10_000)
	equal(t, "and a quarter of the dividend", p.OuterIncome, 302_500)
	p.holding("cafe").Mortgage = 800_000
	p.refresh()
	do(t, g, p, Action{Type: "quickSale", HoldingID: "cafe", Qty: 1})
	equal(t, "after the mortgage", p.Cash, cash+101_000+22_500)

	g.show(p, Card{Kind: kindPayday})
	refused(t, g.Apply(p.ID, Action{Type: "quickSale", HoldingID: "energy", Qty: 1}))
}

func TestSellingAHotelFreesIt(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000_000)
	g.becomeKnown(p)
	pos := spaceOf(g.state.Outer, kindVenture)
	p.Pos = pos
	space := &g.state.Outer[pos]
	g.landVenture(p, space)
	do(t, g, p, Action{Type: "buy"})
	h := p.Holdings[0]
	equal(t, "a hotel", h.Kind+h.Name+h.PlaceID, kindHotel+space.Label+space.Place.ID)
	equal(t, "worth", h.Worth, 5*space.Income)
	if h.Quick >= space.Price {
		t.Fatalf("bought for %d and sold at once for %d", space.Price, h.Quick)
	}
	checkGoodLife(t, g, p)
	g.state.Phase, g.state.Card, g.state.Waiting = phaseRoll, nil, []string{}
	do(t, g, p, Action{Type: "quickSale", HoldingID: h.ID})
	equal(t, "nobody owns it", space.OwnerID, "")
	equal(t, "told where", *latest(t, g).Space, pos)
	checkGoodLife(t, g, p)
}

// No hotel may be bought and sold again at a profit.
func TestNoStakePaysToFlip(t *testing.T) {
	for _, p := range content().places {
		if quick := ventureIncome(p) * paydaysOfWorth * quickPercent / 100; p.Category == categoryHotel && quick >= venturePrice(p) {
			t.Errorf("%s costs %d and sells for %d", p.Name, venturePrice(p), quick)
		}
	}
}

func TestABuyerInTheGoodLife(t *testing.T) {
	for mult, want := range map[int]int{300: 200, 155: 127, 135: 117, 100: 100, 85: 93} {
		equal(t, fmt.Sprint(mult), goodLifeMult(mult), want)
	}
	g := table(t, 2)
	p := current(g)
	sendOut(p, 0)
	equal(t, "nothing to buy", g.buyerCalls(p), false)
	wellOff(p)
	wellOff(after(g, p)) // who has the same things in The Grind
	after(g, p).Holdings[0].ID = "their flat"
	p.Holdings = append(p.Holdings, p.Holdings[0])
	p.Holdings[3].ID = "another flat"
	p.Holdings = slices.Delete(p.Holdings, 1, 2)
	equal(t, "somebody calls", g.buyerCalls(p), true)
	card := g.state.Card
	equal(t, "about one of theirs", card.Class, "flat")
	equal(t, "and nobody else is asked", len(g.state.Waiting), 1)
	for _, h := range p.Holdings {
		if h.ID != card.HoldingID {
			refused(t, g.Apply(p.ID, Action{Type: "sell", HoldingID: h.ID}))
		}
	}
	h := *p.holding(card.HoldingID)
	do(t, g, p, Action{Type: "sell", HoldingID: h.ID})
	equal(t, "paid, after the tax that the card had shown", p.Cash, h.Worth*card.Mult/100-h.Mortgage-card.Sale.Tax)
	equal(t, "which is what it had said", p.Cash, card.Sale.Net)
}

// clearRun is a dream with no payday in the two spaces before it, wherever the shuffle has put them all.
func clearRun(t *testing.T, g *Game) string {
	t.Helper()
	for i, space := range g.state.Outer {
		before := func(n int) string { return g.state.Outer[(i-n+outerSize)%outerSize].Kind }
		if space.DreamID != "" && before(1) != kindPayday && before(2) != kindPayday {
			return space.DreamID
		}
	}
	t.Fatal("every dream comes just after a payday")
	return ""
}

// nearDream puts a bot this many steps from its dream, with all its stamps and this much too little money.
func nearDream(t *testing.T, steps, short int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	p.DreamID = clearRun(t, g)
	wellOff(p)
	g.crossOver(p)
	d := g.dream(p.DreamID)
	fillPassport(p, d.Stamps)
	p.Pos = (g.plotOf(p.DreamID) - steps + outerSize) % outerSize
	p.Cash = d.Price - short
	return g, p
}

func TestABotSellsOnlyToReachItsDream(t *testing.T) {
	for _, tc := range []struct {
		name  string
		steps int
		short int
		sells string
	}{
		{"nothing is missing", 3, 0, ""},
		{"what pays least and is enough", 3, 30_000, "energy"},
		{"the next", 3, 60_000, "flat"},
		{"not half of what it lives on", 3, 500_000, ""},
		{"too far to get there", 8, 30_000, ""},
	} {
		g, p := nearDream(t, tc.steps, tc.short)
		paydays := 0
		for i := 1; i < tc.steps; i++ {
			if g.state.Outer[(p.Pos+i)%outerSize].Kind == kindPayday {
				paydays++
			}
		}
		p.Cash -= paydays * p.OuterIncome
		a, _ := g.botSelling(p)
		if tc.sells == "energy" && paydays > 0 { // which then costs a dividend too
			t.Fatal("this dream stands in the wrong place for the test")
		}
		equal(t, tc.name, a.HoldingID, tc.sells)
	}
	g, p := nearDream(t, 3, 30_000)
	p.Stamps = p.Stamps[1:]
	_, sells := g.botSelling(p)
	equal(t, "money is not all it needs", sells, false)
	p.holding("flat").Cashflow = -5
	p.refresh()
	a, _ := g.botSelling(p)
	equal(t, "but what loses money goes at once", a.HoldingID, "flat")
}

// A bot's sale has to buy the dream, or it was for nothing.
func TestABotSellsTwoThingsIfItMust(t *testing.T) {
	g, p := nearDream(t, 1, 120_000)
	for range 2 {
		a := g.BotAction(p.ID)
		equal(t, "sells", a.Type, "quickSale")
		do(t, g, p, a)
	}
	equal(t, "enough", g.canBuyDream(p), true)
	equal(t, "and rolls", g.BotAction(p.ID).Type, "roll")
}

// Growing a business only to sell it before anything else happens never makes money, however it is grown and whatever was wrong with it.
func TestGrowthCountsInAQuickSaleAfterAPayday(t *testing.T) {
	for _, option := range []int{0, 1} {
		g, p := outThere(t, 2)
		cafe := p.own("cafe")
		p.Cash = 5_000_000
		equal(t, "before", cafe.Quick, 822_500)
		do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID, Option: option})
		equal(t, "no more for having grown", cafe.Quick, 822_500)
		do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID})
		equal(t, "nor for growing twice", cafe.Quick, 822_500)
		g.outerPayday(p)
		equal(t, "until a payday", cafe.Quick, cafe.Worth*quickPercent/100)
	}

	g, p := outThere(t, 2)
	cafe := p.own("cafe")
	cafe.Snag = "The regulars are all the seller's cousins."
	cafe.spoil(152_750, 411_250)
	p.refresh()
	ready(g, p)
	before, cash := cafe.Quick, p.Cash
	cost := cafe.Ways[0].Cost
	do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID})
	do(t, g, p, Action{Type: "quickSale", HoldingID: cafe.ID})
	equal(t, "nor for having a snag mended", p.Cash, cash-cost+before)
}

// A bot with the price of its dream in hand, and a fair chance of getting there on this roll, spends none of it on anything else first.
func TestABotKeepsThePriceOfADreamWithinReach(t *testing.T) {
	for _, tc := range []struct {
		name  string
		steps int
		off   bool
	}{{"near", 3, true}, {"too far for this roll", 12, false}} {
		g, p := nearDream(t, tc.steps, 0)
		p.Finances.Cashflow = 50_000
		equal(t, tc.name, g.putsOffDream(p, 40_000), tc.off)
	}
}
