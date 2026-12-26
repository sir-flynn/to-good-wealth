package game

import (
	"fmt"
	"slices"
)

// escapeIfFree moves a player to The Good Life once their assets cover every outgoing.
func (g *Game) escapeIfFree(p *Player) {
	if p.Ring != ringInner || p.Finances.Passive <= p.Finances.Expenses {
		return
	}
	g.cashOut(p)
	g.endCover(p)
	g.endStay(p, stayEscaped)
	g.payPension(p)
	p.OuterIncome = p.Finances.Passive * outerIncomeMultiple
	p.Cash += p.OuterIncome
	p.Ring, p.Pos, p.EscapedTurn = ringOuter, 0, g.state.TurnNo
	p.Holdings, p.Loans = []Holding{}, []Loan{}
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s has escaped The Grind.", p.Name))
}

func (g *Game) moveOuter(p *Player, steps int) {
	paid := 0
	for range steps {
		p.Pos = (p.Pos + 1) % outerSize
		space := g.state.Outer[p.Pos]
		if space.Kind == kindPayday {
			paid = p.Finances.Cashflow
			p.Cash += paid
			g.log(p.ID, fmt.Sprintf("Payday for %s: %s.", p.Name, pounds(paid)))
			g.monthInHotel(p)
		}
		if space.DreamID == p.DreamID && g.canBuyDream(p) {
			break
		}
	}
	g.landOuter(p, paid)
}

func (g *Game) canBuyDream(p *Player) bool {
	d := g.dream(p.DreamID)
	return p.Cash >= d.Price && len(p.Stamps) >= d.Stamps
}

// landOuter acts on the space the player stopped at; paid is the latest payday, for a landing on one.
func (g *Game) landOuter(p *Player, paid int) {
	space := &g.state.Outer[p.Pos]
	switch space.Kind {
	case kindPayday:
		if g.offerResidency(p, paid) {
			return
		}
		card := momentCard(kindPayday, "goodPayday")
		card.Cashflow = paid
		g.show(p, card)
	case kindVisit:
		g.show(p, Card{
			Kind: kindVisit, Title: space.Label, Body: outingBody(*space.Place), Place: space.Place, Cost: space.Price,
		})
	case kindVenture:
		g.landVenture(p, space)
	case kindGiving:
		card := momentCard(kindGiving, "founding")
		card.Cost = max(minFounding, p.Cash/10)
		g.show(p, card)
	case kindSetback:
		s := g.decks.setbacks.draw()
		lost := p.Cash * s.Percent / 100
		p.Cash -= lost
		g.log(p.ID, fmt.Sprintf("%s lost %s to a setback.", p.Name, pounds(lost)))
		g.show(p, Card{Kind: kindSetback, Title: s.Title, Body: s.Body, Cost: lost})
	case kindDream:
		g.landDream(p, space)
	}
}

func (g *Game) landDream(p *Player, space *Space) {
	name := "dreamOther"
	if space.DreamID == p.DreamID {
		name = "dreamWaiting"
		if g.canBuyDream(p) {
			name = "dreamReady"
		}
	}
	card := momentCard(kindDream, name)
	card.Title, card.Cost = space.Label, space.Price
	g.show(p, card)
}

func (g *Game) win(p *Player) {
	s := &g.state
	s.Phase, s.WinnerID, s.Waiting = phaseOver, p.ID, []string{}
	s.Winner = &Winner{Name: p.Name, DreamID: p.DreamID, Stamps: slices.Clone(p.Stamps)}
	g.log(p.ID, fmt.Sprintf("%s bought %s and wins.", p.Name, s.Card.Title))
}
