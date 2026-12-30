package game

import (
	"slices"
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

func TestPuttingALetterRightIsHalved(t *testing.T) {
	g := table(t, 2)
	p, total := given(t, g), g.state.Legacy.Saved
	for _, l := range content().letters.Letters {
		writeFrom(t, g, p, l.Group, true)
		full := (3*g.letter.from.Size + 1) * 10_000
		equal(t, l.Title, g.state.Card.Publicity.Costs[answerRight], full/2)
		equal(t, "nothing taken off yet", g.state.Card.Saved, 0)
		equal(t, "nothing saved until it is paid", g.state.Legacy.Saved, total)
		do(t, g, p, Action{Type: "answer", Option: answerRight})
		equal(t, "taken off", g.state.Card.Saved, full/2)
		equal(t, "cash", p.Cash, 1_000_000-full/2)
		total += full / 2
		equal(t, "total", g.state.Legacy.Saved, total)
	}
	if last := g.state.Log[len(g.state.Log)-1].Text; !strings.HasSuffix(last, " off "+p.Name+"'s letter.") {
		t.Errorf("log: %s", last)
	}
	writeFrom(t, g, p, groupTenants, true)
	do(t, g, p, Action{Type: "answer", Option: answerLeave})
	equal(t, "leaving one saves nothing", g.state.Legacy.Saved, total)
}

func TestProblemsAreNotHalved(t *testing.T) {
	g := table(t, 2)
	given(t, g)
	p := known(t, g, styleBuilder)
	p.Cash = 1_000_000
	g.bringProblem(p, find(g.relying(p), groupTown))
	equal(t, "the whole price", slices.Max(g.state.Card.Publicity.Costs), 350_000)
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
	if labels[labelPlainBill] != 3 || labels[labelHalfLetter] != 2 || labels["Bill"]+labels["Letter"] != 0 {
		t.Fatalf("labels: %v", labels)
	}
	g.state.Closing = &Closing{Left: 1}
	equal(t, "points for it", p.score(g).Lasting, legacyPoints)
	equal(t, "in the total", p.score(g).Total, legacyPoints+len(p.Stamps)*stampPoints)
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
	g.StopWatching()
	must(t, g.Rematch(other.ID))
	if g.state.Legacy != nil || g.craze.used || g.player(other.ID).Craze != nil || g.state.Inner[spaceOf(g.state.Inner, kindBill)].Label != "Bill" {
		t.Fatal("a rematch starts afresh")
	}
}
