package game

import (
	"fmt"
	"slices"
)

// The stages a business goes through, kept in Holding.Stage.
const (
	stageStartUp = iota
	stageGrowing
	stageListed
)

// What a company card does. Growing and floating are offers; everything else has already happened.
const (
	effectGrow     = "grow"
	effectFloat    = "float"
	effectWindfall = "windfall"
	effectCost     = "cost"
	effectShrink   = "shrink"
	effectClose    = "close"
)

const (
	growCostPercent  = 25  // of the price paid, to move up from a start-up
	growPricePercent = 150 // what the business is worth afterwards
	growIncomeExtra  = 60  // percent more each month

	// A flotation raises a multiple of what the business is worth, within limits that keep small ones worth floating
	// and big ones from buying the dream outright.
	floatMultiple = 2
	minFloat      = 60_000
	maxFloat      = 300_000

	stampBell = "Rang the bell"
)

// companyEvent is something that happens to a business at one stage. Percent is of its price, or of its income for "shrink".
type companyEvent struct {
	Stage   int    `json:"stage"`
	Effect  string `json:"effect"`
	Percent int    `json:"percent"`
	Title   string `json:"title"`
	Body    string `json:"body"`
}

func tens(n int) int { return n / 10 * 10 }

// share is a percentage of what a business makes, or loses, each month.
func share(cashflow, percent int) int { return tens(max(cashflow, -cashflow) * percent / 100) }

// landCompany tells the next part of the story of one of the player's businesses, or offers a first one.
func (g *Game) landCompany(p *Player) {
	var owned []int
	for i, h := range p.Holdings {
		if h.Kind == kindBusiness {
			owned = append(owned, i)
		}
	}
	if len(owned) == 0 {
		g.show(p, g.decks.startUps.draw().card())
		return
	}
	h := &p.Holdings[owned[g.rng.IntN(len(owned))]]
	event := g.decks.company[h.Stage].draw()
	card := Card{Kind: kindCompany, Title: event.Title, Body: event.Body, About: h.Name, HoldingID: h.ID, Effect: event.Effect, Stage: h.Stage}
	switch event.Effect {
	case effectGrow:
		card.Cost, card.Cashflow, card.Stage = tens(h.Price*growCostPercent/100), share(h.Cashflow, growIncomeExtra), stageGrowing
	case effectFloat:
		card.Gain, card.Stage = min(maxFloat, max(minFloat, h.value()*floatMultiple)), stageListed
	default:
		g.happen(p, h, event, &card)
	}
	g.show(p, card)
}

// happen carries out an event nobody gets to refuse, and notes what it did on the card.
func (g *Game) happen(p *Player, h *Holding, event companyEvent, card *Card) {
	card.Taken = true
	name := h.Name
	switch event.Effect {
	case effectWindfall:
		card.Gain = tens(h.Price * event.Percent / 100)
		p.pay(card.Gain, event.Title)
		p.brought(h, card.Gain)
		g.log(p.ID, fmt.Sprintf("%s made an extra %s from %s.", p.Name, pounds(card.Gain), name))
	case effectCost:
		card.Cost = tens(h.Price * event.Percent / 100)
		g.log(p.ID, fmt.Sprintf("%s paid %s to put things right at %s.", p.Name, pounds(card.Cost), name))
		card.Covered = g.claim(p, event.Title, card.Cost)
		p.brought(h, card.Covered-card.Cost)
		g.charge(p, card.Cost, event.Title)
	case effectShrink:
		lost := share(h.Cashflow, event.Percent)
		card.Cashflow = -lost
		h.Cashflow -= lost
		p.refresh()
		g.log(p.ID, fmt.Sprintf("%s now earns %s less a month from %s.", p.Name, pounds(lost), name))
		g.freshStartIfSunk(p)
	case effectClose:
		card.Cashflow = -h.Cashflow
		p.parted(h, h.Qty, 0)
		p.Holdings = slices.DeleteFunc(p.Holdings, func(o Holding) bool { return o.ID == card.HoldingID })
		p.refresh()
		g.log(p.ID, fmt.Sprintf("%s had to close %s.", p.Name, name))
		g.tell(Happening{Kind: saysClosed, PlayerID: p.ID, HoldingID: card.HoldingID})
		g.freshStartIfSunk(p)
	}
}

// advance takes a business to its next stage once its owner has said yes. The cost is already paid.
func (g *Game) advance(p *Player, card *Card) {
	h := p.holding(card.HoldingID)
	h.Stage = card.Stage
	p.brought(h, card.Gain-card.Cost)
	if card.Effect == effectFloat {
		p.pay(card.Gain, "Shares sold in "+h.Name)
		p.stamp(Stamp{Name: stampBell})
		g.log(p.ID, fmt.Sprintf("%s rang the bell: %s is on the stock market and raised %s.", p.Name, h.Name, pounds(card.Gain)))
		g.tell(Happening{Kind: saysFloated, PlayerID: p.ID, HoldingID: h.ID, Amount: card.Gain})
		return
	}
	h.Worth = tens(h.value() * growPricePercent / 100)
	h.Price = tens(h.Price * growPricePercent / 100)
	h.Cashflow += card.Cashflow
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s grew %s.", p.Name, h.Name))
	g.tell(Happening{Kind: saysGrown, PlayerID: p.ID, HoldingID: h.ID, Amount: card.Cost})
}
