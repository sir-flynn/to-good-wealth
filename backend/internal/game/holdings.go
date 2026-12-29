package game

import (
	"fmt"
	"slices"
)

func (p *Player) holding(id string) *Holding {
	i := slices.IndexFunc(p.Holdings, func(h Holding) bool { return h.ID == id })
	if i < 0 {
		return nil
	}
	return &p.Holdings[i]
}

// addShares keeps one holding per company, at the average price paid, and returns its id.
func (g *Game) addShares(p *Player, card *Card, qty int) string {
	i := slices.IndexFunc(p.Holdings, func(h Holding) bool { return h.Kind == kindShares && h.Class == card.Class })
	if i >= 0 {
		h := &p.Holdings[i]
		h.Price = roundTo(h.Price*h.Qty+card.Price*qty, h.Qty+qty) / (h.Qty + qty)
		h.Qty += qty
		h.Cashflow += card.Cashflow * qty
		return h.ID
	}
	id := g.holdingID()
	p.Holdings = append(p.Holdings, Holding{
		ID: id, Kind: kindShares, Class: card.Class, Name: card.Title,
		Price: card.Price, Cashflow: card.Cashflow * qty, Qty: qty,
	})
	return id
}

func (g *Game) addAsset(p *Player, card *Card) string {
	id := g.holdingID()
	p.Holdings = append(p.Holdings, Holding{
		ID: id, Kind: card.Kind, Class: card.Class, Name: card.Title,
		Price: card.Price, Worth: card.Worth, Mortgage: card.Mortgage, Cashflow: card.Cashflow, Qty: 1, Plot: p.freePlot(),
	})
	return id
}

func (g *Game) holdingID() string { return fmt.Sprintf("holding-%d", g.nextID()) }

// value is what similar ones sell for, which may be less than the owner paid.
func (h Holding) value() int {
	if h.Worth > 0 {
		return h.Worth
	}
	return h.Price
}

// wants reports whether this card lets the owner of h sell it.
func (c *Card) wants(h Holding) bool {
	switch c.Kind {
	case kindShares:
		return h.Kind == kindShares && h.Class == c.Class
	case kindMarket:
		return h.Kind != kindShares && h.Class == c.Class
	}
	return false
}

// proceeds is what selling qty of h into this card pays, after the mortgage.
func (c *Card) proceeds(h Holding, qty int) int {
	if c.Kind == kindShares {
		return c.Price * qty
	}
	return max(0, c.offer(h)-h.Mortgage)
}

// offer is what a market buyer pays for h, before the mortgage.
func (c *Card) offer(h Holding) int { return h.value() * c.Mult / 100 }

func (g *Game) sell(p *Player, holdingID string, qty int) error {
	if g.state.Phase != phaseCard {
		return refuse("there is nobody to sell to right now")
	}
	h := p.holding(holdingID)
	if h == nil {
		return refuse("you do not own that")
	}
	if !g.state.Card.wants(*h) {
		return refuse("nobody is buying that today")
	}
	if h.Kind != kindShares && qty == 0 {
		qty = 1
	}
	if qty <= 0 || qty > h.Qty {
		return refuse("you can sell between 1 and %d", h.Qty)
	}
	paid := g.state.Card.proceeds(*h, qty)
	name, built := h.Name, h.stands()
	p.pay(paid, "Sold "+name)
	p.parted(h, qty, paid)
	h.Cashflow -= h.Cashflow / h.Qty * qty
	h.Qty -= qty
	if h.Qty == 0 {
		p.Holdings = slices.DeleteFunc(p.Holdings, func(o Holding) bool { return o.ID == holdingID })
	}
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s sold %s for %s.", p.Name, name, pounds(paid)))
	if built {
		g.tell(Happening{Kind: saysSold, PlayerID: p.ID, HoldingID: holdingID, Amount: paid, Result: "buyer"})
	}
	return nil
}
