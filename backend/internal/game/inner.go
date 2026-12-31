package game

import "fmt"

func (g *Game) moveInner(p *Player, steps int) {
	paid := 0
	for range steps {
		p.Pos = (p.Pos + 1) % innerSize
		if g.state.Inner[p.Pos].Kind == kindPayday {
			paid = g.innerPayday(p)
		}
	}
	if g.crazeTurn(p) || g.driveOn(p) {
		return
	}
	g.landInner(p, paid)
}

// What a payday is called beside the money, by whether there is anything left of it.
const (
	fullPayday  = "Payday"
	shortPayday = "Short payday"
)

// innerPayday returns what came in or went out, because settling a negative payday can change the monthly figures.
func (g *Game) innerPayday(p *Player) int {
	g.monthOfHobby(p)
	p.shaken = max(0, p.shaken-1)
	month := g.monthOfCover(p)
	flow, till := month.Cashflow, p.vatInTill()
	defer g.agePension(p, true, month.Pension)
	p.haveHeldOn()
	g.tallyDeal(p)
	p.notePayday()
	p.tallyDear()
	g.monthInHotel(p) // first, so that anything it brings in helps to pay the bill
	g.monthTogether(p)
	g.log(p.ID, fmt.Sprintf("Payday for %s: %s.", p.Name, pounds(flow+till)))
	all := flow + p.saveOnHome()
	p.pay(till, "VAT you have yet to pay") // first, or somebody would borrow for what it covers
	if flow >= 0 {
		p.pay(all, fullPayday)
	} else if all >= 0 {
		g.charge(p, -all, fullPayday)
	} else {
		g.charge(p, -all, shortPayday)
	}
	g.monthOfTax(p, flow)
	g.monthOfVAT(p)
	g.afterHobby(p)
	g.nightsInCar(p)
	return flow + till
}

// landInner acts on the space the player stopped at; paid is the latest payday, for a landing on one.
func (g *Game) landInner(p *Player, paid int) {
	switch kind := g.state.Inner[p.Pos].Kind; kind {
	case kindOpportunity:
		g.state.Phase = phaseChoose
	case kindPayday:
		if paid >= 0 && (g.meet(p, paid) || g.treat(p, paid)) {
			return
		}
		card := momentCard(kind, "payday")
		if paid < 0 {
			card = momentCard(kind, "shortPayday")
		}
		card.Cashflow = paid
		g.show(p, card)
	case kindMarket:
		offer := g.decks.market.draw()
		buyer := Card{Kind: kind, Title: offer.Title, Body: offer.Body, Class: offer.Class, Mult: offer.Mult}
		if !g.approached(p, buyer) && !(g.unwanted(buyer) && g.treat(p, 0)) {
			g.show(p, buyer)
		}
	case kindCompany:
		g.landCompany(p)
	case kindSplurge:
		if g.offerResidency(p, 0) || g.offerHobby(p) {
			return
		}
		g.offerOuting(p, 0)
	case kindGiving:
		g.offerGiving(p, "giving")
	case kindBill:
		b := g.drawBill(p)
		if !insurable(b) && (g.hardTimes(p) || g.carTrouble(p) || g.letterAtBill(p)) { // in place of one that no quote was priced on
			return
		}
		due, saved := g.billCost(b.Cost)
		body := b.Body
		if b.Car {
			mended := ""
			due, saved, mended = g.garageBill(p, b.Cost)
			body += mended
		}
		g.log(p.ID, fmt.Sprintf("%s paid a bill of %s.", p.Name, pounds(due)))
		g.noteSaving(p, saved, "bill")
		covered := g.claim(p, b.Title, due)
		g.charge(p, due, b.Title)
		g.show(p, Card{Kind: kind, Title: b.Title, Body: body, Cost: due, Covered: covered, Saved: saved})
	case kindBaby:
		g.landBaby(p)
	case kindRedundancy:
		g.landRedundancy(p)
	}
}

func momentCard(kind, name string) Card {
	m := content().moments[name]
	return Card{Kind: kind, Title: m.Title, Body: m.Body}
}

// drawSplurge looks for somewhere the player has not been, so going always earns a stamp while any place is left.
func (g *Game) drawSplurge(p *Player) Place {
	place := g.decks.splurges.draw()
	for range g.decks.splurges.items {
		if !p.hasStamp(place.Name) {
			break
		}
		place = g.decks.splurges.draw()
	}
	return place
}

func (g *Game) landBaby(p *Player) {
	if p.Children >= maxChildren {
		g.show(p, momentCard(kindBaby, "fullHouse"))
		return
	}
	p.indoors()
	p.Children++
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s welcomed a baby.", p.Name))
	g.freshStartIfSunk(p)
	card := momentCard(kindBaby, "baby")
	card.Cashflow = -p.PerChild
	g.show(p, card)
}

// redundancyCost is a month of expenses without the hotel, a hobby or tax in instalments, which are only ever paid on a payday.
func (p *Player) redundancyCost() int {
	cost := p.Finances.Expenses - p.hotelBill() - max(0, p.hobbyBill())
	if l := p.loan(taxLoanID); l != nil {
		cost -= l.Payment
	}
	return cost
}

func (g *Game) landRedundancy(p *Player) {
	card, turns, cost := momentCard(kindRedundancy, "redundancy"), turnsMissed, p.redundancyCost()
	switch {
	case p.shaken > 0: // which is one turn already, so friends keep for another time
		card, turns, cost = momentCard(kindRedundancy, "redundancyAgain"), turnsMissedAgain, cost/2
	case p.use(learntFriends):
		card, turns = momentCard(kindRedundancy, "redundancyWithFriends"), turnsMissed-1
	}
	p.shaken = shakenPaydays
	p.tight.redundant = g.turnsTaken()
	card.Cost = cost
	p.SkipTurns, p.SkipWhy = turns, missesRedundancy
	g.log(p.ID, fmt.Sprintf("%s was made redundant.", p.Name))
	card.Covered = g.claim(p, kindRedundancy, card.Cost)
	g.charge(p, card.Cost, "Redundancy")
	g.agePension(p, false, 0) // no salary, but the pot has its year all the same
	g.show(p, card)
}
