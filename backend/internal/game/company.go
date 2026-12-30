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
	// In The Good Life it raises what the business is worth, less what is owed on it, within limits of its own.
	minOuterFloat = 150_000
	maxOuterFloat = 1_000_000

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

// period is what a player is paid by.
func (p *Player) period() string {
	if p.Ring == ringOuter {
		return "payday"
	}
	return "month"
}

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
	for event.Effect == effectFloat && h.Snag != "" || event.Effect == effectGrow && (p.till.small > 0 || h.raised) { // nobody would buy in until it is mended, and somebody staying small has said no
		event = g.decks.company[h.Stage].draw()
	}
	card := Card{Kind: kindCompany, Title: event.Title, Body: event.Body, About: h.Name, HoldingID: h.ID, Effect: event.Effect, Stage: h.Stage}
	switch event.Effect {
	case effectGrow:
		card.Cost, card.Cashflow, card.Stage = tens(h.Price*growCostPercent/100), share(h.Cashflow, growIncomeExtra), stageGrowing
	case effectFloat:
		card.Gain, card.Stage = floatRaises(p, h), stageListed
	default:
		g.happen(p, h, event, &card)
	}
	g.show(p, card)
}

// floatRaises is the cash a business brings in when it is floated.
func floatRaises(p *Player, h *Holding) int {
	if p.Ring == ringOuter {
		return min(maxOuterFloat, max(minOuterFloat, h.value()-h.Mortgage)) // what is owed on it is not the owner's to sell
	}
	return min(maxFloat, max(minFloat, h.value()*floatMultiple))
}

// happen carries out an event nobody gets to refuse, and notes what it did on the card.
func (g *Game) happen(p *Player, h *Holding, event companyEvent, card *Card) {
	card.Taken = true
	was, name := *h, h.Name
	switch event.Effect {
	case effectWindfall:
		card.Gain = tens(h.Price * event.Percent / 100)
		p.pay(card.Gain, event.Title)
		p.brought(h, card.Gain)
		g.log(p.ID, fmt.Sprintf("%s made an extra %s from %s.", p.Name, pounds(card.Gain), name))
	case effectCost:
		card.Cost = tens(h.Price * event.Percent / 100)
		if p.Ring == ringOuter {
			card.Cost = min(card.Cost, p.Cash) // there are no loans out here, and nobody goes into debt
		}
		g.log(p.ID, fmt.Sprintf("%s paid %s to put things right at %s.", p.Name, pounds(card.Cost), name))
		card.Covered = g.claim(p, event.Title, card.Cost)
		p.brought(h, card.Covered-card.Cost)
		g.charge(p, card.Cost, event.Title)
	case effectShrink:
		lost := share(h.Cashflow, event.Percent)
		card.Cashflow = -lost
		h.Cashflow -= lost
		p.refresh()
		g.log(p.ID, fmt.Sprintf("%s now earns %s less a %s from %s.", p.Name, pounds(lost), p.period(), name))
		g.freshStartIfSunk(p)
	case effectClose:
		before := p.thingsPay()
		card.Cashflow = -h.Cashflow
		p.parted(h, h.Qty, 0)
		g.takeGains(p, h, h.Mortgage, h.counted(), 0) // a loss, since its debts end with it
		p.Holdings = slices.DeleteFunc(p.Holdings, func(o Holding) bool { return o.ID == card.HoldingID })
		p.replant(was)
		p.refresh()
		g.lostBusiness(p, was, before)
		g.log(p.ID, fmt.Sprintf("%s had to close %s.", p.Name, name))
		g.tellOf(p, was, Happening{Kind: saysClosed})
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
		tax := 0
		if p.Ring == ringOuter {
			sold := h.floatShare(card.Gain)
			tax = g.takeGains(p, h, card.Gain, sold, card.Gain)
			h.Base = max(1, h.counted()-sold)
		}
		p.stamp(Stamp{Name: stampBell})
		g.log(p.ID, fmt.Sprintf("%s rang the bell: %s is on the stock market and raised %s%s.", p.Name, h.Name, pounds(card.Gain), lessTax(tax)))
		g.tellOf(p, *h, Happening{Kind: saysFloated, Amount: card.Gain})
		return
	}
	if p.Ring == ringOuter {
		h.spentOn(card.Cost)
	}
	h.Worth = tens(h.value() * growPricePercent / 100)
	h.Price = tens(h.Price * growPricePercent / 100)
	h.Cashflow += card.Cashflow
	h.raised = g.lastLap()
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s grew %s.", p.Name, h.Name))
	g.tellOf(p, *h, Happening{Kind: saysGrown, Amount: card.Cost})
}
