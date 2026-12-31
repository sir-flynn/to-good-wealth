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
		if h.Paid > 0 {
			h.Paid += card.Price * qty
		}
		if p.Ring == ringOuter {
			h.spentOn(card.Price * qty)
		}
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
	stage := stageStartUp
	if card.Sayso && card.Kind == kindBusiness {
		stage = stageGrowing // a big deal has been trading for years
	}
	p.Holdings = append(p.Holdings, Holding{
		ID: id, Kind: card.Kind, Class: card.Class, Name: card.Title,
		Price: card.Price, Worth: card.Worth, Mortgage: card.Mortgage, Cashflow: card.Cashflow, Qty: 1, Stage: stage, Plot: p.freePlot(),
	})
	return id
}

func (g *Game) holdingID() string { return fmt.Sprintf("holding-%d", g.nextID()) }

// haveHeldOn counts another payday, in either ring, for which a player has had what they own.
func (p *Player) haveHeldOn() {
	for i := range p.Holdings {
		p.Holdings[i].paydays++
	}
}

// cost is what an owner paid for all of it.
func (h *Holding) cost() int {
	if h.Paid > 0 {
		return h.Paid
	}
	return h.Price * h.Qty
}

// letGo takes some away, with their share of what was paid. It rounds up, so that what is left never seems to have been free.
func (h *Holding) letGo(qty int) {
	if h.Base > 0 {
		h.Base -= h.countedFor(qty)
	}
	h.Paid = (h.Paid*(h.Qty-qty) + h.Qty - 1) / h.Qty
	h.Qty -= qty
}

// value is what similar ones sell for, which may be less than the owner paid.
func (h Holding) value() int {
	if h.Worth > 0 {
		return h.Worth
	}
	return h.Price
}

// waitsFor reports whether a card waits for a player who does not have the turn, because they could sell into it. That is only in The Grind,
// so nobody in The Good Life is held up by its cards.
func (c *Card) waitsFor(p *Player) bool {
	return p.Ring == ringInner && slices.ContainsFunc(p.Holdings, c.wants)
}

// wants reports whether this card lets the owner of h sell it.
func (c *Card) wants(h Holding) bool {
	if h.Tied {
		return false
	}
	switch c.Kind {
	case kindShares:
		return h.Kind == kindShares && h.Class == c.Class
	case kindMarket:
		if c.HoldingID != "" { // in The Good Life, a buyer has one thing in mind
			return h.ID == c.HoldingID
		}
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
	qty, err := h.quantity(qty)
	if err != nil {
		return err
	}
	g.partWith(p, h, qty, g.state.Card.proceeds(*h, qty), "buyer")
	return nil
}

// quantity is how many somebody means to sell. There is only one of anything but shares, so they need not say.
func (h *Holding) quantity(asked int) (int, error) {
	if h.Kind != kindShares && asked == 0 {
		return 1, nil
	}
	if asked <= 0 || asked > h.Qty {
		return 0, refuse("you can sell between 1 and %d", h.Qty)
	}
	return asked, nil
}

// lessTax says in the log what the Ministry had of a sale.
func lessTax(tax int) string {
	if tax == 0 {
		return ""
	}
	return ", and paid " + pounds(tax) + " of it in tax"
}

// partWith lets go of some or all of a holding, for what it has fetched. How it went is for the board.
func (g *Game) partWith(p *Player, h *Holding, qty, paid int, how string) {
	was, id, name := *h, h.ID, h.Name
	p.pay(paid, "Sold "+name)
	tax := g.takeGains(p, h, paid+h.Mortgage, h.countedFor(qty), paid)
	p.parted(h, qty, paid)
	h.Cashflow = h.Cashflow * (h.Qty - qty) / h.Qty
	h.letGo(qty)
	if h.Qty == 0 {
		p.Holdings = slices.DeleteFunc(p.Holdings, func(o Holding) bool { return o.ID == id })
	}
	if was.Space != nil {
		g.state.Outer[*was.Space].OwnerID = ""
	}
	if p.holding(id) == nil {
		p.replant(was)
	}
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s sold %s for %s%s.", p.Name, name, pounds(paid), lessTax(tax)))
	if was.Kind != kindShares {
		g.tellOf(p, was, Happening{Kind: saysSold, Space: was.Space, Amount: paid, Result: how})
	}
}
