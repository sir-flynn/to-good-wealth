package game

import "slices"

// quote makes the price on a shares card today's price of that company, until its next card. Whoever took such shares to The Good Life can
// sell at that price on any turn of theirs.
func (g *Game) quote(card *Card) {
	if card.Kind != kindShares {
		return
	}
	s := &g.state
	i := slices.IndexFunc(s.Tickers, func(t Ticker) bool { return t.Class == card.Class })
	if i < 0 {
		i = len(s.Tickers)
		s.Tickers = append(s.Tickers, Ticker{Class: card.Class, Name: card.Title})
	}
	s.Tickers[i].Price = card.Price
	for _, p := range s.Players {
		if h := p.stakeIn(card.Class); h != nil && p.Ring == ringOuter {
			h.Worth = card.Price
			p.refresh()
		}
	}
}

// priceToday is what one of these shares would sell for, or what was paid for it if nobody has named a price since.
func (g *Game) priceToday(h *Holding) int {
	if i := slices.IndexFunc(g.state.Companies, func(l Listing) bool { return l.ID == h.Class }); i >= 0 {
		return g.state.Companies[i].Price
	}
	if i := slices.IndexFunc(g.state.Tickers, func(t Ticker) bool { return t.Class == h.Class }); i >= 0 {
		return g.state.Tickers[i].Price
	}
	return h.Price
}
