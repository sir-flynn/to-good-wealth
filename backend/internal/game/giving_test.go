package game

import "testing"

func TestBotsGiveWhenItSuitsThem(t *testing.T) {
	const wealthy = 1_000_000
	price := func(g *Game, p *Player) int { return g.dream(p.DreamID).Price }
	for _, tc := range []struct {
		what  string
		outer bool
		setUp func(*Game, *Player)
		gives bool
	}{
		{"cash to spare", false, func(_ *Game, p *Player) { p.Cash = wealthy }, true},
		{"would eat into the reserve", false, func(g *Game, p *Player) { p.Cash = g.state.Card.Cost + botReserve(p) - 1 }, false},
		{"owes the bank", false, func(_ *Game, p *Player) {
			p.Cash = wealthy
			p.Loans = append(p.Loans, Loan{ID: bankLoanID, Balance: 1_000})
		}, false},
		{"has given already", false, func(_ *Game, p *Player) { p.Cash, p.Goodwill = wealthy, 1 }, false},
		{"needs the stamp", true, func(_ *Game, p *Player) { p.Stamps = nil }, true},
		{"far from the dream", true, func(g *Game, p *Player) { p.Cash = price(g, p) - p.OuterIncome - 1 }, false},
		{"within a payday of the dream", true, func(g *Game, p *Player) { p.Cash = price(g, p) - p.OuterIncome }, true},
		{"within a payday, one gift saved", true, func(g *Game, p *Player) { p.Cash, p.Goodwill = price(g, p), botGoodwill-1 }, true},
		{"within a payday, enough gifts saved", true, func(g *Game, p *Player) { p.Cash, p.Goodwill = price(g, p), botGoodwill }, false},
	} {
		g := table(t, 2)
		p := current(g)
		if tc.outer {
			sendOut(p, wealthy)
			fillPassport(p, g.dream(p.DreamID).Stamps)
		}
		g.offerGiving(p, "giving")
		tc.setUp(g, p)
		equal(t, tc.what, g.botPurchase(p, g.state.Card).Type == "buy", tc.gives)
	}
}
