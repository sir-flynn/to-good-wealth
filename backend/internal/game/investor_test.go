package game

import (
	"encoding/json"
	"strings"
	"testing"
)

// story puts a company with a known future first in line for news.
func story(g *Game, price, left int) *Listing {
	l := &g.state.Companies[0]
	l.Price, g.round = price, 0
	g.outlooks[0].left = left
	return l
}

func TestTradingShares(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 3)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "invest", CompanyID: l.ID, Qty: 1}))
	for _, qty := range []int{0, -1, 251, 1 << 62} {
		refused(t, g.Apply(p.ID, Action{Type: "invest", CompanyID: l.ID, Qty: qty}))
	}
	refused(t, g.Apply(p.ID, Action{Type: "invest", CompanyID: "nobody", Qty: 1}))
	refused(t, g.Apply(p.ID, Action{Type: "divest", CompanyID: l.ID, Qty: 1}))
	do(t, g, p, Action{Type: "invest", CompanyID: l.ID, Qty: 100})
	equal(t, "cash", p.Cash, 3_000)
	refused(t, g.Apply(p.ID, Action{Type: "divest", CompanyID: l.ID, Qty: 101}))
	do(t, g, p, Action{Type: "divest", CompanyID: l.ID, Qty: 40})
	equal(t, "cash", p.Cash, 3_800)
	equal(t, "still held", p.stakeIn(l.ID).Qty, 60)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	refused(t, g.Apply(p.ID, Action{Type: "divest", CompanyID: l.ID, Qty: 1}))
}

func TestReportsMoveWhatAStakeIsWorth(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 3)
	do(t, g, p, Action{Type: "invest", CompanyID: l.ID, Qty: 10})
	g.publish()
	equal(t, "worth", p.stakeIn(l.ID).Worth, l.Price)
	equal(t, "paid", p.stakeIn(l.ID).Price, 20)
	if l.Price == 20 {
		t.Error("the news did not move the price")
	}
}

// Both a seller and a holder should learn what their choice was worth, whichever way it ends.
func TestEndingsSettleUp(t *testing.T) {
	seen := map[string]bool{}
	for i := range 60 {
		g := table(t, 2)
		p, q := current(g), after(g, current(g))
		l := story(g, 20, 0)
		// The table always starts from the same seed, so move the generator along to reach every ending.
		for range i {
			g.rng.IntN(100)
		}
		id := l.ID
		do(t, g, p, Action{Type: "invest", CompanyID: id, Qty: 100})
		do(t, g, p, Action{Type: "divest", CompanyID: id, Qty: 30})
		g.publish()
		end := g.state.Endings[0]
		seen[end.Kind] = true
		equal(t, "cash", p.Cash, 5_000-2_000+600+70*end.Price)
		equal(t, "bust means nothing", end.Kind == endingBust, end.Price == 0)
		equal(t, "turn", end.Turn, g.state.TurnNo)
		equal(t, "stakes", len(end.Stakes), 1)
		equal(t, "stake", end.Stakes[0], Stake{PlayerID: p.ID, Kept: 70, Paid: 1_400, Sold: 30, Takings: 600})
		equal(t, "sold up", p.stakeIn(id) == nil, true)
		equal(t, "bystander", q.Cash, 5_000)
		equal(t, "companies", len(g.state.Companies), listingsOpen)
	}
	equal(t, "kinds of ending", len(seen), 3)
}

// The screens tell a holder until they have rolled since, so that must hold however many turns they miss.
func TestAHolderMissingTurnsIsStillToldOfAnEnding(t *testing.T) {
	g := table(t, 2)
	first, holder := g.state.Players[0], g.state.Players[1]
	g.beginTurn(1)
	l := story(g, 20, 0)
	do(t, g, holder, Action{Type: "invest", CompanyID: l.ID, Qty: 100})
	do(t, g, holder, Action{Type: "roll", Dice: 1})
	g.show(holder, Card{Kind: kindRedundancy})
	holder.SkipTurns = turnsMissed
	do(t, g, holder, Action{Type: "done"})
	equal(t, "endings", len(g.state.Endings), 1)
	id := g.state.Endings[0].ID
	for g.state.TurnID == first.ID {
		g.show(first, Card{Kind: kindBill})
		do(t, g, first, Action{Type: "done"})
	}
	end := g.state.Endings[0]
	equal(t, "still listed", end.ID, id)
	equal(t, "longer than a round ago", g.state.TurnNo-end.Turn > len(g.state.Players), true)
	equal(t, "news to them", end.Turn >= holder.Rolled, true)
	do(t, g, holder, Action{Type: "roll", Dice: 1})
	equal(t, "told by now", end.Turn < holder.Rolled, true)
}

func TestLeavingTheGrindCashesOut(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	l := story(g, 20, 3)
	do(t, g, p, Action{Type: "invest", CompanyID: l.ID, Qty: 100})
	p.Holdings = append(p.Holdings, Holding{ID: "mine", Kind: kindBusiness, Qty: 1, Cashflow: 3_000})
	p.refresh()
	g.escapeIfFree(p)
	equal(t, "cash", p.Cash, 5_000+300_000)
	refused(t, g.Apply(p.ID, Action{Type: "invest", CompanyID: l.ID, Qty: 1}))
}

func TestTheFutureStaysSecret(t *testing.T) {
	g := table(t, 2)
	raw, err := json.Marshal(g.State())
	must(t, err)
	if strings.Contains(string(raw), "sound") || strings.Contains(string(raw), "outlook") {
		t.Error("clients can see how a company will turn out")
	}
}

// Reading the figures has to pay better than holding on regardless, without ever being certain.
func TestReadingReportsPays(t *testing.T) {
	g := table(t, 2)
	const stories = 20_000
	hold, read, backed := 0.0, 0.0, 0
	endings := map[bool]map[string]int{true: {}, false: {}}
	for range stories {
		l, o := g.newListing()
		start, bought, sold := l.Price, 0, 0
		for {
			switch score := l.score(); {
			case bought == 0 && score >= botBuyScore:
				bought = l.Price
			case bought > 0 && sold == 0 && score <= botSellScore:
				sold = l.Price
			}
			if o.left <= 0 {
				break
			}
			g.report(&l, &o)
		}
		kind, price := g.outcome(&l, &o)
		endings[o.sound][kind]++
		hold += float64(price) / float64(start)
		if bought > 0 {
			backed++
			if sold == 0 {
				sold = price
			}
			read += float64(sold) / float64(bought)
		}
	}
	hold, read = hold/stories, read/float64(backed)
	t.Logf("£1 became £%.2f by holding everything, £%.2f by reading the figures (%d of %d backed)", hold, read, backed, stories)
	t.Logf("sound: %v, shaky: %v", endings[true], endings[false])
	if read < hold*1.1 || hold < 0.9 || read > 2.2 {
		t.Errorf("holding returned %.2f and reading %.2f", hold, read)
	}
	for sound, kinds := range endings {
		for _, kind := range []string{endingBoom, endingBuyout, endingBust} {
			if kinds[kind]*100 < stories/2*8 {
				t.Errorf("sound=%v almost never ends in %s", sound, kind)
			}
		}
	}
}
