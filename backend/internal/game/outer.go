package game

import (
	"fmt"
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
	p.pay(p.OuterIncome, "First payday in The Good Life")
	g.settleDear(p)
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
			p.pay(paid, "Payday")
			g.log(p.ID, fmt.Sprintf("Payday for %s: %s.", p.Name, pounds(paid)))
			g.monthInHotel(p)
			g.monthTogether(p)
		}
		if g.dreamInReach(p) {
			break
		}
	}
	if !g.dreamInReach(p) && g.crazeTurn(p) {
		return
	}
	g.landOuter(p, paid)
}

// dreamInReach is standing in front of one's own dream with enough to buy it, which comes before everything else.
func (g *Game) dreamInReach(p *Player) bool {
	return p.Fame == nil && g.state.Outer[p.Pos].DreamID == p.DreamID && g.canBuyDream(p)
}

func (g *Game) canBuyDream(p *Player) bool {
	d := g.dream(p.DreamID)
	return p.Cash >= d.Price && len(p.Stamps) >= d.Stamps
}

// landOuter acts on the space the player stopped at; paid is the latest payday, for a landing on one.
func (g *Game) landOuter(p *Player, paid int) {
	space := &g.state.Outer[p.Pos]
	if p.Fame != nil {
		g.invite(p, space)
		return
	}
	switch space.Kind {
	case kindPayday:
		if g.offerResidency(p, paid) || g.meet(p, paid) {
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
		g.offerGiving(p, "founding")
	case kindSetback:
		s := g.decks.setbacks.draw()
		lost, saved := g.setbackLoss(p.Cash, s.Percent)
		p.pay(-lost, s.Title)
		g.log(p.ID, fmt.Sprintf("%s lost %s to a setback.", p.Name, pounds(lost)))
		g.noteSaving(p, saved, "setback")
		g.show(p, Card{Kind: kindSetback, Title: s.Title, Body: s.Body, Cost: lost, Saved: saved})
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
