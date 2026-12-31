package game

import (
	"slices"
	"testing"
)

// comfortable is somebody in The Good Life with a flat, a cafe and a payday of 400,000.
func comfortable(p *Player, cash int) {
	sendOut(p, cash)
	p.Holdings = []Holding{
		{ID: "flat", Kind: kindProperty, Class: "flat", Name: "A flat", Price: 500_000, Worth: 500_000, Cashflow: 100_000, Qty: 1, Plot: at(0), Quarter: 1},
		{ID: "cafe", Kind: kindBusiness, Class: "cafe", Name: "A cafe", Price: 1_000_000, Worth: 1_000_000, Cashflow: 200_000, Qty: 1, Plot: at(1), Quarter: 2},
	}
	p.refresh()
}

func TestTheRingHasThreeBigDeals(t *testing.T) {
	g := table(t, 2)
	count := map[string]int{}
	for _, s := range g.state.Outer {
		count[s.Kind]++
	}
	for kind, want := range map[string]int{kindVenture: 7, kindDeal: 3, kindVisit: 8, kindDream: 6, kindPayday: 4, kindSetback: 2, kindGiving: 2} {
		equal(t, kind, count[kind], want)
	}
	p := current(g)
	sendOut(p, 1_000_000)
	p.Pos = 6
	g.moveOuter(p, 1)
	equal(t, "a big deal", g.state.Card.Sayso, true)
}

// No landing may leave the turn without a card, or with one that cannot be finished.
func TestEveryLandingInTheGoodLifeEndsTheTurn(t *testing.T) {
	t.Parallel()
	for pos := range outerSize {
		for try := range 40 {
			g := table(t, 2)
			g.rng = freshDice(uint64(pos*100 + try))
			p := current(g)
			comfortable(p, 700_000)
			if g.chance(30) {
				sendOut(p, 0)
			}
			g.becomeKnown(p)
			g.landOuterAt(p, pos)
			if g.state.Phase != phaseCard || g.state.Card == nil || !slices.Contains(g.state.Waiting, p.ID) {
				t.Fatalf("space %d left no card", pos)
			}
			checkInvariants(t, g)
			for range 3 {
				if g.state.TurnID == p.ID {
					must(t, g.PlayFor(p.ID))
				}
			}
			equal(t, "the next turn", g.state.TurnID != p.ID && g.state.Phase == phaseRoll, true)
		}
	}
}

// landOuterAt sets a player down on a space, with the turn's bookkeeping done.
func (g *Game) landOuterAt(p *Player, pos int) {
	p.Pos = pos
	g.landOuter(p, 100_000)
	g.takeStock(p.ID)
}

func TestWhatAffairsBring(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	comfortable(p, 1_000_000)
	const calls = 6_000
	count := map[string]int{}
	for range calls {
		p.casinoWait = 0
		comfortable(p, 1_000_000) // or a business may have closed
		g.affairs(p)
		if kind := g.state.Card.Kind; kind == kindRepair {
			equal(t, "something to mend", p.holding(g.state.Card.HoldingID) != nil, true)
		}
		card := g.state.Card
		kind := card.Kind
		if card.Sayso {
			kind = kindDeal
		}
		count[kind]++
		if kind == kindMarket {
			equal(t, "a buyer for something of theirs", p.holding(card.HoldingID) != nil, true)
		}
	}
	for kind, want := range map[string]int{kindDeal: 36, kindCompany: 18, kindRepair: 18, kindMarket: 18, kindCasino: 10} {
		if got := count[kind] * 100 / calls; got < want-3 || got > want+3 {
			t.Errorf("%s came %d%% of the time, want about %d", kind, got, want)
		}
	}
}

func TestSomebodyWhoOwnsNothingIsOfferedABigDeal(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000_000)
	p.Holdings = []Holding{{ID: "shares", Kind: kindShares, Class: "THRP", Name: "Shares", Price: 25, Worth: 25, Qty: 40}}
	for range 200 {
		g.affairs(p)
		equal(t, "a big deal", g.state.Card.Sayso, true)
	}
	ownHotels(p, 2) // which nobody makes an offer for
	for i := range p.Holdings {
		if h := &p.Holdings[i]; h.Kind == kindHotel {
			h.Cashflow = 20_000
		}
	}
	seen := map[string]bool{}
	for range 200 {
		p.casinoWait = 1
		g.affairs(p)
		seen[g.state.Card.Kind] = true
	}
	equal(t, "or repairs", seen[kindRepair], true)
	equal(t, "and nothing else", seen[kindMarket] || seen[kindCompany] || seen[kindCasino], false)
}

// There are no loans and no fresh starts in The Good Life, so bad news about a business stops at what its owner has.
func TestBadNewsNeverLeavesADebtInTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	comfortable(p, 30_000)
	stack(t, g.decks.company[stageStartUp], func(e companyEvent) bool { return e.Effect == effectCost })
	g.landCompany(p)
	equal(t, "takes what there is", p.Cash, 0)
	equal(t, "and says so", g.state.Card.Cost, 30_000)
	equal(t, "without a loan", len(p.Loans), 0)

	p.Holdings = p.Holdings[1:]
	p.holding("cafe").Cashflow = -300_000
	p.refresh()
	stack(t, g.decks.company[stageStartUp], func(e companyEvent) bool { return e.Effect == effectShrink })
	g.landCompany(p)
	equal(t, "still in business", len(p.Holdings), 1)
	equal(t, "and in The Good Life", p.Ring, ringOuter)
	equal(t, "with no turns to miss", p.SkipTurns, 0)
}

func TestBotsKeepTheMoneyForADreamThatIsNear(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	price := g.dreamPrice(g.dream(p.DreamID))
	sendOut(p, price-100_000)
	fillPassport(p, g.dream(p.DreamID).Stamps)
	equal(t, "one payday away", g.putsOffDream(p, 1), true)
	p.Cash += 50_000
	equal(t, "with a little to spare", g.putsOffDream(p, 50_000), false)
	p.Cash = 0
	equal(t, "too far off to matter", g.putsOffDream(p, 1), false)
	p.DreamTurn = 1
	p.Cash = price
	equal(t, "already theirs", g.putsOffDream(p, 900_000), false)
}

// A big deal has most of its price in a mortgage, and one with a snag may owe more than anybody would pay.
func TestNoBuyerCallsToOfferNothing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	comfortable(p, 0)
	p.Holdings = p.Holdings[:1]
	flat := p.holding("flat")
	flat.Mortgage = 1_000_000
	equal(t, "a buyer", g.buyerCalls(p), false)
	flat.Mortgage = 560_000 // more than the least that anybody pays for a flat, and less than the most
	for range 50 {
		equal(t, "a buyer", g.buyerCalls(p), true)
		if g.state.Card.proceeds(*flat, 1) <= 0 {
			t.Fatal("an offer that brings in nothing")
		}
	}
}
