package game

import "fmt"

func (g *Game) choose(p *Player, size string) error {
	if g.state.Phase != phaseChoose {
		return refuse("there is no deal to choose")
	}
	switch size {
	case sizeSmall:
		g.show(p, g.cardFor(g.decks.small.draw()))
	case sizeBig:
		p.deeds.risks++
		d := g.decks.big.draw()
		g.lately.note(d.name())
		g.show(p, g.cardFor(d))
	default:
		return refuse("choose a small deal or a big one")
	}
	return nil
}

func (d deal) name() string { return d.Title }

func (d deal) card() Card {
	c := Card{Kind: d.Kind, Class: d.Class, Title: d.Title, Body: d.Body, Price: d.Price, Cashflow: d.Cashflow}
	if d.Kind == kindShares {
		c.Low, c.High = d.Low, d.High
	} else {
		c.Cost, c.Mortgage, c.Worth = d.Down, d.Price-d.Down, d.Worth
		if c.Worth == 0 {
			c.Worth = d.Price
		}
		c.Month = c.monthOf(monthsAYear)
	}
	return c
}

func (g *Game) buyShares(p *Player, card *Card, qty int) error {
	if qty <= 0 || qty > maxQty {
		return refuse("choose how many shares to buy")
	}
	cost := card.Price * qty
	if cost > p.Cash {
		return refuse("you do not have enough cash for that many")
	}
	p.pay(-cost, "Shares in "+card.Title)
	p.followPurchase(card, g.addShares(p, card, qty), qty, cost)
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s bought %d shares in %s.", p.Name, qty, card.Title))
	return nil
}

func (g *Game) buyAsset(p *Player, card *Card, option int) {
	id := g.addAsset(p, card)
	g.settleIn(p, p.holding(id), option)
	p.followPurchase(card, id, 1, card.Cost)
	g.revealFloor(card)
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s bought: %s.", p.Name, card.Title))
	g.tellOf(p, *p.holding(id), Happening{Kind: saysDealBought, Amount: card.Price})
	if card.Sayso {
		g.turnOut(p, p.holding(id), card)
		p.refresh()
	}
}
