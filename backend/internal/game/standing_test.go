package game

import (
	"slices"
	"strings"
	"testing"
)

// named is a player in The Good Life with this reputation, and nothing else that could matter.
func named(t *testing.T, reputation int) (*Game, *Player) {
	t.Helper()
	g := table(t, 2)
	p := current(g)
	sendOut(p, 1_000_000)
	g.becomeKnown(p)
	p.Fame.Reputation = reputation
	g.nameThem(p)
	g.told.newMove()
	return g, p
}

func TestANameComesWithTheGoodLife(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	equal(t, "nobody in The Grind has one", p.Fame == nil && p.Standing == nil, true)
	wellOff(p)
	g.crossOver(p, 0)
	equal(t, "reputation", p.Fame.Reputation, startReputation)
	equal(t, "name", p.Standing.Name, nameKnown)
	equal(t, "without a dream", p.hasDream(), false)
	equal(t, "arriving is not a change", timesTold(g, saysNameChanged), 0)
}

func TestABadFameOfferIsRemembered(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	g.becomeFamous(p)
	p.Craze.Mark, p.Craze.Ended = silenceMark, crazeSilent
	wellOff(p)
	g.crossOver(p, 0)
	equal(t, "reputation", p.Fame.Reputation, 30)
	equal(t, "still known", p.Standing.Name, nameKnown)
}

func TestSayingNothingInTheGoodLifeCountsAtOnce(t *testing.T) {
	g, p := named(t, 40)
	g.becomeFamous(p)
	p.Craze.Spoiled = true
	g.endCraze(p, p.Craze.lastChoices()[1])
	equal(t, "reputation", p.Fame.Reputation, 30)
	winDream(g, p)
	equal(t, "and only once", p.Fame.Reputation, 30)
}

func TestTheDreamKeepsAName(t *testing.T) {
	g, p := named(t, 57)
	winDream(g, p)
	equal(t, "reputation", p.Fame.Reputation, 57)
	equal(t, "known for as long as they have had it", p.Fame.Since, g.state.TurnNo)
}

func TestWhatANameIsCalled(t *testing.T) {
	for reputation, want := range map[int]string{0: nameDoubted, 29: nameDoubted, 30: nameKnown, 59: nameKnown, 60: nameTrusted, 100: nameTrusted} {
		equal(t, want, nameFor(reputation), want)
	}
	g, p := named(t, 59)
	g.changeName(p, 1)
	equal(t, "at once", p.Standing.Name, nameTrusted)
	equal(t, "and the board is told", lastOf(t, g, saysNameChanged).Result, nameTrusted)
	g.changeName(p, 1)
	equal(t, "once", timesTold(g, saysNameChanged), 1)
	if !slices.Equal(p.Standing.Lines, content().standing[nameTrusted].Lines) {
		t.Errorf("says %v", p.Standing.Lines)
	}
}

func timesTold(g *Game, kind string) int {
	n := 0
	for _, h := range g.state.Happenings {
		if h.Kind == kind {
			n++
		}
	}
	return n
}

func TestASellerGoesByAName(t *testing.T) {
	flat := deal{Kind: kindProperty, Class: "flat", Title: "Flat", Price: 600_000, Down: 60_000, Cashflow: 2_000}
	g, p := named(t, 10)
	g.show(p, flat.card())
	card := g.state.Card
	equal(t, "nothing to offer", len(card.Offers), 0)
	equal(t, "and the seller says why", strings.Contains(card.Seller, "heard about you"), true)
	refused(t, g.Apply(p.ID, Action{Type: "haggle", Amount: 570_000}))
	do(t, g, p, Action{Type: "buy"})
	equal(t, "no secret bargain", card.Floor == 0 || card.Floor == 600_000, true)

	least := func(reputation int) int {
		g, p := named(t, reputation)
		sum := 0
		for seed := range uint64(200) {
			g.rng = freshDice(seed)
			g.show(p, flat.card())
			sum += g.seller.floor
		}
		return sum
	}
	usual, trusted := least(45), least(70)
	if share := trusted * 1000 / usual; share < 945 || share > 955 {
		t.Errorf("somebody trusted can get down to %d thousandths of what others can", share)
	}
}

func TestABuyerGoesByAName(t *testing.T) {
	g, p := named(t, 45)
	usual := p.buyerPays(100)
	equal(t, "trusted", (&Player{Standing: &Standing{Name: nameTrusted}}).buyerPays(100), usual)
	p.Fame.Reputation = 10
	g.nameThem(p)
	equal(t, "a tenth less", p.buyerPays(100), usual*90/100)
	p.Holdings = []Holding{{ID: "flat", Kind: kindProperty, Class: "flat", Name: "Flat", Price: 500_000, Worth: 500_000, Qty: 1}}
	for !g.buyerCalls(p) {
	}
	equal(t, "and says so", strings.Contains(g.state.Card.Body, "asked around about you"), true)
}

func TestSomebodyTrustedIsGivenTime(t *testing.T) {
	g, p := named(t, 70)
	winDream(g, p)
	at := troubleCalled(t, g, p, "damp", 0, 2)
	costs := g.state.Card.Publicity.Costs
	equal(t, "15% off, to the nearest five thousand", costs[at[0]], roundTo(350_000*85/100, costStep))
	equal(t, "free is still free", costs[at[2]], 0)
	answerable(p)
	equal(t, "and foretold so", g.next(p, g.relying(p)).Cost < inFull(g.next(p, g.relying(p)).Size, p.Scale), true)

	g, p = named(t, 70)
	writeFrom(t, g, p, groupTenants, true)
	equal(t, "a letter too", g.state.Card.Publicity.Costs[answerRight], roundTo(70_000*85/100, costStep))
}

func TestWhatMovesANameBeforeTheDream(t *testing.T) {
	for _, tc := range []struct {
		name         string
		real         bool
		option, want int
	}{{"put right", true, answerRight, 3}, {"left", true, answerLeave, -2}, {"empty, paid", false, answerRight, 0}, {"empty, left", false, answerLeave, 0}} {
		g, p := named(t, 40)
		writeFrom(t, g, p, groupTenants, tc.real)
		do(t, g, p, Action{Type: "answer", Option: tc.option})
		equal(t, tc.name, better(p), tc.want)
		equal(t, "and the letter says so", g.state.Card.Publicity.Outcome.Change, tc.want)
		equal(t, "and where that leaves them", g.state.Card.Publicity.Outcome.Reputation, 40+tc.want)
	}
	g, p := named(t, 40)
	g.offerGiving(p, "founding")
	do(t, g, p, Action{Type: "buy"})
	equal(t, "giving", better(p), 3)
}
