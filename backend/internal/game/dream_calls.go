package game

import (
	"slices"
	"strings"
)

// Dreams that have something to ask or to offer. It comes as an ordinary card, in place of whatever their owner would have landed on or of
// the press, and never in place of a problem, so that nobody can put one of those off.
const (
	dreamBuyer = "buyer"
	dreamDeal  = "deal"
	dreamAsks  = "asks"
	dreamTrip  = "trip"

	favourDo    = 0
	favourLeave = 1

	favourDone = "done"
	favourLeft = "left"
)

// dreamQuestion is something a dream asks of its owner: to see to it, or not.
type dreamQuestion struct {
	Title   string     `json:"title"`
	Answers []string   `json:"answers"`
	Notes   []string   `json:"notes"` // what each would mean. {cost} is what the first one costs
	Results []string   `json:"results"`
	Done    dreamTwist `json:"done"`
	Left    dreamTwist `json:"left"`
}

// dreamCalls puts the oldest thing that a dream is waiting to bring on the table. It reports false if there is none.
func (g *Game) dreamCalls(p *Player) bool {
	l := p.life()
	if l == nil {
		return false
	}
	for len(l.calls) > 0 {
		i := l.calls[0]
		l.calls = l.calls[1:]
		bring := map[string]func(*Player, int) bool{dreamBuyer: g.dreamBuyer, dreamDeal: g.dreamDeal, dreamAsks: g.dreamAsks, dreamTrip: g.dreamTrip}
		if bring[l.effects[i].Kind](p, i) {
			l.told[i]++
			l.acts++
			return true
		}
	}
	return false
}

func (l *DreamLife) line(i int) string {
	lines := l.effects[i].Lines
	return lines[l.told[i]%len(lines)]
}

// dreamBuyer brings somebody who will pay over the odds. Where there is nothing they could buy, they pay for something smaller.
func (g *Game) dreamBuyer(p *Player, i int) bool {
	e := p.DreamLife.effects[i]
	mult := 100 + int(e.Percent)
	own := slices.DeleteFunc(slices.Clone(p.Holdings), func(h Holding) bool {
		return h.Kind == kindShares || h.Works != nil || h.value()*mult/100 <= h.Mortgage
	})
	if len(own) == 0 {
		g.dreamTurns(p, i, e.Else)
		return false
	}
	h := pick(g, own)
	g.show(p, Card{Kind: kindMarket, Title: e.Title, Body: p.DreamLife.line(i), Class: h.Class, HoldingID: h.ID, Mult: mult})
	return true
}

// dreamDeal is a big deal from somebody who means well. It has been looked over, and has no snag.
func (g *Game) dreamDeal(p *Player, i int) bool {
	e := p.DreamLife.effects[i]
	d := pickFresh(g, slices.DeleteFunc(slices.Clone(content().goodDeals), func(d bigDeal) bool { return d.Price > e.Most }), bigDeal.name)
	g.dealt = dealTruth{}
	card := d.card(p.DreamLife.line(i))
	card.reprice(tens(card.Price * (100 - int(e.Percent)) / 100))
	card.Approach.Check = &Finding{Clean: true, Title: "It has been looked over", Body: "Somebody you trust has been through it from top to bottom. There is no snag."}
	card.Quarters = g.quartersFrom(p)
	g.show(p, card)
	return true
}

// dreamTrip is a visit to somewhere that is not on the board, at the price of any other, which the Ferry halves too.
func (g *Game) dreamTrip(p *Player, i int) bool {
	place, ok := g.somewhereNew(p)
	if ok {
		g.show(p, Card{Kind: kindVisit, Title: place.Name, Body: p.DreamLife.line(i), Place: &place, Cost: g.visitCost(visitCost(place))})
	}
	return ok
}

func (g *Game) dreamAsks(p *Player, i int) bool {
	e := p.DreamLife.effects[i]
	cost := p.ofBest(e.Percent)
	notes := slices.Clone(e.Notes)
	notes[favourDo] = strings.ReplaceAll(notes[favourDo], "{cost}", pounds(cost))
	g.show(p, Card{Kind: kindFavour, Title: e.Title, Body: p.DreamLife.line(i), Favour: &Mending{Answers: e.Answers, Costs: []int{cost, 0}, Notes: notes}})
	return true
}

// settleFavour carries out an answer to something a dream has asked. Saying nothing is saying no.
func (g *Game) settleFavour(p *Player, chosen, does int) {
	card, l := g.state.Card, p.DreamLife
	e, i := p.perk(dreamAsks)
	card.Taken = true
	out := &MendingOutcome{Chosen: chosen, Paid: card.Favour.Costs[does], Result: favourDone, Text: e.Results[does]}
	card.Favour.Outcome = out
	p.pay(-out.Paid, card.Title)
	t := e.Done
	if does == favourLeave {
		out.Result, t = favourLeft, e.Left
	}
	l.halved = l.halved || t.Halves
	l.told[i]-- // it has already been counted as the card
	g.dreamActs(p, i, dreamDeed{points: t.Points, line: out.Text, onCard: true})
	p.refresh()
}
