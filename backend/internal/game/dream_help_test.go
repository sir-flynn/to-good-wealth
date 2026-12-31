package game

import (
	"slices"
	"strings"
	"testing"
)

func TestSellersGoByWhoseDreamItIs(t *testing.T) {
	floor := func(dream string, reputation int) (int, *Card) {
		g, p := dreamOwner(t, 2, dream)
		p.Fame.Reputation = reputation
		g.nameThem(p)
		card := &Card{Kind: kindProperty, Price: 1_000_000, Offers: []int{950_000}}
		g.seller = &seller{floor: 900_000}
		g.sellerHasHeard(p, card)
		return g.seller.floor, card
	}
	low, card := floor("fairway-tour", 40)
	equal(t, "8% lower for a friend", low, 828_000)
	equal(t, "and says to ask", card.Help != "", true)
	low, card = floor("fairway-tour", 10)
	equal(t, "whatever their name", low, 828_000)
	equal(t, "so there is something to ask for", len(card.Offers) == 1 && card.Seller == "", true)
	low, card = floor("grandvenor-house", 10)
	equal(t, "trusted, whatever their name", low, 855_000)
	equal(t, "and they still haggle", len(card.Offers), 1)
	low, _ = floor("namesake-park", 40)
	equal(t, "nothing for anybody else", low, 900_000)
}

func TestTwelvePairsOfHands(t *testing.T) {
	g, p := dreamOwner(t, 2, "race-crew")
	usual, other := outThere(t, 2)
	ways, plain := g.waysFor(p, p.own("flat")), usual.waysFor(other, other.own("flat"))
	for i := range ways {
		equal(t, "a tenth less", ways[i].Cost, plain[i].Cost*9/10)
		equal(t, "and no overrun", ways[i].Risk, 0)
	}
	equal(t, "nothing off a business", g.waysFor(p, p.own("cafe"))[0].Cost, usual.waysFor(other, other.own("cafe"))[0].Cost)
	do(t, g, p, Action{Type: "improve", HoldingID: p.own("flat").ID})
	equal(t, "what they saved", p.DreamLife.Money, plain[0].Cost-ways[0].Cost)
}

func TestEveryBigDealIsSurveyedForAMayor(t *testing.T) {
	g, p := dreamOwner(t, 2, "town-hall")
	right := 0
	for range 200 {
		g.offerBigDeal(p)
		if g.state.Card.Approach.Check.Clean == (g.dealt.snag == "") {
			right++
		}
	}
	if right < 160 || right > 190 {
		t.Errorf("right %d times in 200, want what any survey is", right)
	}
}

func TestTheRoofersReturnTheFavour(t *testing.T) {
	g, p := dreamOwner(t, 2, "raise-the-roof")
	flat := p.own("flat")
	g.runDown(p, flat)
	cash := p.Cash
	equal(t, "there is nothing left to ask about", g.repair(p), false)
	equal(t, "mended", flat.RunDown || flat.Cashflow != 26_000, false)
	equal(t, "for nothing", p.Cash, cash)
	g.dealt.snag = "There is no roof."
	card := &Card{Approach: &Approach{}}
	g.turnOut(p, flat, card)
	equal(t, "a snag", card.Snag+flat.Snag, "")
	equal(t, "and says so", card.Help != "", true)
	g.turnOut(p, flat, card)
	equal(t, "twice, and no more", flat.Snag, "There is no roof.")

	g, p = dreamOwner(t, 2, "raise-the-roof")
	daysGoBy(g, p, 3)
	equal(t, "they do not wait to be asked", p.own("flat").Cashflow, 26_000+7_800)
	equal(t, "one level", p.own("flat").Level, 1)
	checkInvariants(t, g)

	g, p = dreamOwner(t, 2, "raise-the-roof")
	p.Holdings = slices.DeleteFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindProperty })
	p.refresh()
	daysGoBy(g, p, 3)
	equal(t, "or they sing", better(p), 1)
}

func TestAGoodAddressHalvesOneBill(t *testing.T) {
	g, p := dreamOwner(t, 2, "grandvenor-house")
	p.Cover = true
	equal(t, "what was paid for goes first", g.takeCover(p) && !p.Cover && p.covered(), true)
	equal(t, "in court too", award(p, 100_000, 10_000, 1_000_000), 155_000)
	restore := p.hideCover()
	equal(t, "without it", award(p, 100_000, 10_000, 1_000_000), 310_000)
	restore()
	equal(t, "then the address", g.takeCover(p), true)
	equal(t, "once", g.takeCover(p) || p.covered(), false)
}

func TestAShipSeesTheEventComing(t *testing.T) {
	g, p := dreamOwner(t, 2, "ocean-watch")
	g.state.World = &World{event: content().world[0], ID: content().world[0].ID}
	equal(t, "half", g.softened(p, 100), 50)
	p.DreamLife = nil
	equal(t, "without it", g.softened(p, 100), 100)
}

func TestASeatIsAPresentThatCostsNothing(t *testing.T) {
	seat := slices.Index(giftKinds, giftSeat)
	g, p := dreamOwner(t, 3, "stadium-box")
	to := after(g, p)
	equal(t, "on offer", offers(p, to, giftSeat), true)
	cash := p.Cash
	do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: seat})
	equal(t, "free", p.Cash, cash)
	equal(t, "and good for a name", better(p), 1)
	ready(g, to)
	do(t, g, to, Action{Type: "receive", Ref: to.Gifts[0].ID, Option: 1})
	equal(t, "even if it comes back", better(p), 1)

	for i := range 2 {
		p.kindness.again = 0
		ready(g, p)
		do(t, g, p, Action{Type: "gift", ToID: to.ID, Option: seat})
		equal(t, "the first two only", better(p), 2)
		ready(g, to)
		do(t, g, to, Action{Type: "receive", Ref: to.Gifts[1+i].ID})
		equal(t, "and nobody is thanked twice", better(p), 2)
	}
	equal(t, "whoever keeps one makes peace", g.mayHarm(groundWorks, p, to), true)

	other := after(g, to)
	other.Ring, p.kindness.again = ringInner, 0
	ready(g, p)
	equal(t, "somebody in The Grind can come too", offers(p, other, giftSeat), true)
	equal(t, "but is sent nothing else", offers(p, other, giftBuilder), false)
	equal(t, "nobody else has a box", offers(other, p, giftSeat), false)
}

func TestABotGivesItsSeatsAway(t *testing.T) {
	g, p := dreamOwner(t, 3, "stadium-box")
	cross := after(g, after(g, p))
	cross.Grounds = []Ground{{ID: "x", ByID: p.ID}}
	a, ok := g.botSeat(p)
	equal(t, "to whoever has something against it", ok && a.ToID == cross.ID, true)
	p.DreamLife.left[0] = 0
	_, ok = g.botSeat(p)
	equal(t, "while it does any good", ok, false)
}

func TestADreamIsAlwaysAmongTheLastWords(t *testing.T) {
	g, p := dreamOwner(t, 2, "stadium-box")
	other := after(g, p)
	p.Gifts, p.LastChoice = []Gift{{FromID: other.ID, Kind: giftSeat, Answered: giftKept}}, lastChoices[0]
	var about []string
	for _, tale := range g.tales(p) {
		about = append(about, tale.about)
	}
	equal(t, "told", slices.Equal(about, []string{tellsSeat, lastChoices[0], tellsDream}), true)
	for _, e := range g.epilogues() {
		if e.PlayerID == p.ID && !slices.ContainsFunc(e.Lines, func(line string) bool { return strings.Contains(line, g.dream(p.DreamID).Name) }) {
			t.Errorf("the dream is not named: %q", e.Lines)
		}
	}
}

func TestTheRoofersLeaveAloneWhatHasGoneUpInTheLastLap(t *testing.T) {
	g, p := dreamOwner(t, 2, "raise-the-roof")
	g.startClosing(closingFlag, p.ID)
	g.state.Closing.Left = 1
	for i := range p.Holdings {
		p.Holdings[i].raised = true
	}
	pays := p.empire()
	daysGoBy(g, p, 3)
	equal(t, "nothing pays more", p.empire(), pays)

	g, p = dreamOwner(t, 2, "raise-the-roof")
	g.startClosing(closingFlag, p.ID)
	g.state.Closing.Left = 1
	pays = p.empire()
	daysGoBy(g, p, 3)
	equal(t, "something does", p.empire() > pays, true)
	equal(t, "and that is its one level", slices.ContainsFunc(p.Holdings, func(h Holding) bool { return h.raised && h.Level == 1 }), true)
}
