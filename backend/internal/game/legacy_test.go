package game

import (
	"strings"
	"testing"
)

func given(t *testing.T, g *Game) *Player {
	t.Helper()
	p := famous(t, g, 3, 3, 0)
	reply(t, g, 2)
	return p
}

func TestEveryBillIsHalved(t *testing.T) {
	g := table(t, 2)
	p, total := given(t, g), 0
	for _, b := range content().bills {
		stack(t, g.decks.bills, func(o bill) bool { return o.Title == b.Title })
		p.Pos, p.Cash = spaceOf(g.state.Inner, kindBill), 5_000
		g.landInner(p, 0)
		card := g.state.Card
		equal(t, b.Title, card.Cost, b.Cost-b.Cost/2)
		equal(t, "saved", card.Saved, b.Cost/2)
		equal(t, "cash", p.Cash, 5_000-card.Cost)
		total += card.Saved
	}
	equal(t, "total", g.state.Legacy.Saved, total)
	if last := g.state.Log[len(g.state.Log)-1].Text; !strings.HasSuffix(last, " off "+p.Name+"'s bill.") {
		t.Errorf("log: %s", last)
	}
}

func TestEverySetbackIsHalved(t *testing.T) {
	g := table(t, 2)
	p, total := given(t, g), 0
	for _, s := range content().setbacks {
		stack(t, g.decks.setbacks, func(o setback) bool { return o.Title == s.Title })
		sendOut(p, 100_000)
		p.Pos = spaceOf(g.state.Outer, kindSetback)
		g.landOuter(p, 0)
		equal(t, s.Title, g.state.Card.Cost, 500*s.Percent)
		equal(t, "cash", p.Cash, 100_000-500*s.Percent)
		total += g.state.Card.Saved
	}
	equal(t, "total", g.state.Legacy.Saved, total)
	sendOut(p, 0)
	p.Pos = spaceOf(g.state.Outer, kindSetback)
	g.landOuter(p, 0)
	equal(t, "nothing to lose, nothing to save", g.state.Legacy.Saved, total)
}

func TestInsuranceAfterTheGift(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	home := content().plan("the-full-house")
	before := g.price(p, home)
	p.Insurance.Policies = append(p.Insurance.Policies, g.policyFrom(before))
	given(t, g)
	equal(t, "cover already bought", p.Insurance.Policies[0].Limit, before.Limit)
	equal(t, "worst loss on a new quote", g.price(p, home).Loss, before.Loss-before.Loss/2)

	p.Insurance.Policies[0].Live = true
	title := home.Covers[0]
	stack(t, g.decks.bills, func(o bill) bool { return o.Title == title })
	p.Pos = spaceOf(g.state.Inner, kindBill)
	g.landInner(p, 0)
	equal(t, "a claim is for what was really charged", g.state.Card.Covered, payout(g.state.Card.Cost, before.Excess, before.Limit))
}

func TestOtherCostsAreNotHalved(t *testing.T) {
	g := table(t, 2)
	p := given(t, g)
	saved := g.state.Legacy.Saved
	p.Cash = 5_000
	g.landRedundancy(p)
	equal(t, "redundancy", p.Cash, 3_000)
	withBusiness(p)
	event := companyEvent{Effect: effectCost, Percent: 50, Title: "A new oven"}
	g.happen(p, p.holding("cafe"), event, &Card{})
	equal(t, "company costs", p.Cash, 2_500)
	equal(t, "saved", g.state.Legacy.Saved, saved)
}

func TestTheGiftChangesTheBoardUntilARematch(t *testing.T) {
	g := table(t, 2)
	p := given(t, g)
	labels := map[string]int{}
	for _, spaces := range [][]Space{g.state.Inner, g.state.Outer} {
		for _, s := range spaces {
			labels[s.Label]++
		}
	}
	if labels[labelPlainBill] != 3 || labels[labelHalfSetback] != 2 || labels["Bill"]+labels["Setback"] != 0 {
		t.Fatalf("labels: %v", labels)
	}
	g.state.Closing = &Closing{Least: 1, Most: 1}
	equal(t, "points for it", p.score(g).Lasting, 20)
	equal(t, "in the total", p.score(g).Total, 20+len(p.Stamps)*stampPoints)
	equal(t, "nobody else has them", after(g, p).score(g).Lasting, 0)

	other := after(g, p)
	g.RemovePlayer(p.ID)
	if l := g.state.Legacy; l == nil || l.By != p.Name {
		t.Fatal("it should outlast its maker leaving")
	}
	g.state.HostID = other.ID
	g.finish()
	if g.state.Legacy == nil {
		t.Fatal("the final screen needs it")
	}
	must(t, g.Rematch(other.ID))
	if g.state.Legacy != nil || g.craze.used || g.player(other.ID).Craze != nil || g.state.Inner[spaceOf(g.state.Inner, kindBill)].Label != "Bill" {
		t.Fatal("a rematch starts afresh")
	}
}
