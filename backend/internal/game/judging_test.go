package game

import (
	"slices"
	"testing"
)

// reading is how somebody decides on the ordinary deals of The Grind. Everything else is left to the bot.
type reading struct {
	takes   func(*Card) bool // by what the card says
	loans   bool             // borrows from the bank for what cash cannot cover, as long as a payday can carry it
	big     bool             // always opens the big pack
	careful bool             // remortgages where that is cheaper, and asks for what similar ones sell for
}

// plays turns that into a way of playing. It uses what stands on the card and in the player's own bank book, and nothing else.
func (j reading) plays(name string) kind {
	return kind{name: name, move: func(g *Game, p *Player, a Action) Action {
		if j.big && g.state.Phase == phaseChoose && p.Ring == ringInner {
			return Action{Type: "choose", Size: sizeBig}
		}
		if c := g.state.Card; deciding(g, p, a) {
			return j.decides(g, p, c, a)
		}
		return a
	}}
}

// deciding is whether a player has an ordinary property or business in front of them that they may still buy. A bot may first want to sell
// something else to whoever is there, or to borrow against it, and that is left alone.
func deciding(g *Game, p *Player, a Action) bool {
	c := g.state.Card
	return g.state.Phase == phaseCard && p.ID == g.state.TurnID && c != nil && !c.Sayso && !c.Taken && !c.gone() &&
		(c.Kind == kindProperty || c.Kind == kindBusiness) && slices.Contains([]string{"buy", "done", "haggle", "borrow", "remortgage"}, a.Type)
}

func (j reading) decides(g *Game, p *Player, c *Card, a Action) Action {
	leave := Action{Type: "done"}
	if !j.takes(c) {
		if j.careful && a.Type == "haggle" { // it asks what similar ones sell for, and leaves it at anything more
			return a
		}
		return leave
	}
	if g.mayAccept(p, c, 0) == nil {
		if offer, ok := offerByMood(c, g.seller.clue); ok {
			return Action{Type: "haggle", Amount: offer}
		}
		return Action{Type: "buy"}
	}
	if j.careful && a.Type != "done" {
		return a // a bot may have found the money somewhere better
	}
	loan := (c.Cost - p.Cash + loanStep - 1) / loanStep * loanStep
	bank, dear := p.splitLoan(loan)
	if j.loans && g.lending() && dear == 0 && p.Finances.Cashflow+c.Cashflow > bankPayment(p, bank, p.Rate) {
		return p.borrowing(loan)
	}
	return leave
}

// offerByMood goes by what the seller is like, and not by what similar ones sell for.
func offerByMood(c *Card, clue string) (int, bool) {
	if len(c.Offers) == 0 || clue == moodFirm {
		return 0, false
	}
	if clue == moodEager && c.Worth >= c.Price {
		return c.Offers[1], true
	}
	return c.Offers[0], true
}

// sound is what anybody can see who compares two figures on the card, and looks at a third.
func sound(c *Card) bool { return c.Cashflow > 0 && c.Worth >= c.Price }

func anything(*Card) bool { return true }

func never(*Card) bool { return false }

var (
	reads      = reading{takes: sound, loans: true, careful: true}
	readsAll   = reading{takes: sound, loans: true, big: true, careful: true}
	buysAll    = reading{takes: anything}
	borrowsAll = reading{takes: anything, loans: true}
)

// TestABadDealShowsOnItsCard holds every deal of The Grind to what somebody who reads it can see.
func TestABadDealShowsOnItsCard(t *testing.T) {
	bad, all := 0, 0
	for _, d := range slices.Concat(content().small, content().big) {
		if d.Kind == kindShares {
			continue
		}
		all++
		c := d.card()
		if sound(&c) {
			continue
		}
		bad++
		if c.Worth*100 > c.Price*70 {
			t.Errorf("%s: similar ones sell for %s, which is too close to %s to notice", c.Title, pounds(c.Worth), pounds(c.Price))
		}
		if c.Worth > c.Mortgage {
			t.Errorf("%s: selling it for what it is worth would leave something after the mortgage", c.Title)
		}
		if c.Cashflow*100 > c.Cost*2 {
			t.Errorf("%s pays %s a month, which is no bad deal", c.Title, pounds(c.Cashflow))
		}
		if -c.Cashflow*100 > c.Cost*7 {
			t.Errorf("%s costs %s a month, which could ruin somebody by itself", c.Title, pounds(-c.Cashflow))
		}
	}
	if bad*100 < all*25 || bad*100 > all*40 {
		t.Errorf("%d of %d deals are bad, and not about a third", bad, all)
	}
}

// TestJudgingADealIsWorthIt has one player of four buy whatever it can pay for, and another game for one who reads the card. Both open the
// packs that a bot would. Over 20,000 games the reader wins about 1.2 times as often.
func TestJudgingADealIsWorthIt(t *testing.T) {
	manyGames(t)
	const games = 4_000
	rate := map[string]float64{}
	for _, k := range []kind{reads.plays("reads"), buysAll.plays("buys all"), borrowsAll.plays("borrows for all")} {
		tables := make([]raceTable, games)
		for i := range tables {
			tables[i] = raceTable{seed: uint64(i), players: 4, length: raceNormal, headStart: true, kinds: map[string]kind{"p1": k}}
		}
		won := map[bool]*winShare{}
		for _, g := range playRaces(t, tables) {
			add(won, true, g, "p1")
		}
		rate[k.name] = won[true].rate()
		t.Logf("%-16s %.2fx its share", k.name, rate[k.name])
	}
	if rate["buys all"] >= 1 {
		t.Errorf("whoever buys everything wins %.2fx their share, which makes reading a waste of time", rate["buys all"])
	}
	if rate["reads"] < 1.1*rate["borrows for all"] {
		t.Errorf("whoever reads wins %.2fx their share and whoever buys everything %.2fx: too close", rate["reads"], rate["borrows for all"])
	}
}
