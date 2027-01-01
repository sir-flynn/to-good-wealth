package game

import (
	"fmt"
	"strings"
)

const (
	returnPay   = 0
	returnTime  = 1
	returnLater = 2

	returnSent = "sent"
	returnLate = "late"

	latePaydays = 3 // until the Ministry stops waiting
)

var returnAnswers = []string{"Send it and pay", "Send it, and ask for time", "Deal with it later"}

// lateMonths is how late a return is after each payday it is put off. A lap of the board stands for a year here.
var lateMonths = [latePaydays]int{3, 6, 12}

// askForReturn puts a return on the table once the card that came with the payday is done. It reports false if none is due.
func (g *Game) askForReturn(p *Player) bool {
	if p == nil || p.Ministry == nil || p.Ministry.Due == 0 {
		return false
	}
	m, words := p.Ministry, content().tax.Return
	r := &Return{Untaxed: p.post.untaxed, Free: m.Free, Rate: m.Rate, Tax: m.Due, Pot: m.Pot, Monthly: g.instalment(p.spread(m.Due - m.Pot)), Fine: content().taxFacts.LateReturn.Value}
	m.Due = 0
	g.show(p, Card{Kind: kindTax, From: fromMinistry, Title: words.Title, Body: words.Body, Return: r, Tax: &Mending{Answers: returnAnswers, Costs: []int{r.Tax - r.Pot, 0, 0}}})
	return true
}

// returnOf is the tax on a return this player has in front of them, or 0.
func (g *Game) returnOf(p *Player) int {
	if card := g.state.Card; p.ID == g.state.TurnID && card.Return != nil && card.Tax.waits() {
		return card.Return.Tax
	}
	return 0
}

func (g *Game) settleReturn(p *Player, chosen, does int) {
	card, words := g.state.Card, content().tax
	tax := card.Return.Tax
	out := &MendingOutcome{Chosen: chosen}
	card.Taken, card.Tax.Outcome = true, out
	switch does {
	case returnPay:
		out.Result, out.Text, out.Paid = returnSent, pick(g, words.Sent), p.payTax(tax)
		card.Stamp = stampPaid
		g.logTax(p, tax)
	case returnTime:
		out.Result, out.Text = "time", pick(g, words.Time)
		g.payOverTime(p, tax)
	case returnLater:
		fine := content().taxFacts.LateReturn.Value
		out.Result, out.Text = returnLate, strings.ReplaceAll(pick(g, words.Late), "{fine}", pounds(fine))
		card.Stamp = stampLate
		p.Ministry.Late = &LateReturn{Tax: tax, Fines: fine, Left: latePaydays}
		g.priceLate(p)
		g.logLetter(p, fmt.Sprintf("%s has put a tax return in a drawer.", p.Name), "")
		g.tell(Happening{Kind: saysTaxLate, PlayerID: p.ID})
	}
}

func (l *LateReturn) owed() int { return l.Tax + l.Fines + l.Interest }

func (l *LateReturn) figures() *Figures {
	return &Figures{Tax: l.Tax, Fines: l.Fines, Interest: l.Interest, Total: l.owed()}
}

// laterStill is what a late return comes to once this many paydays have gone by.
func (g *Game) laterStill(l LateReturn, gone int) LateReturn {
	f := content().taxFacts
	later := func(percent int) int { return l.Tax * percent / 100 }
	l.Left = latePaydays - gone
	l.Fines = f.LateReturn.Value
	if gone > 0 {
		l.Fines += f.DailyMost.Value + later(f.UnpaidPercent.Value)
		l.Interest = l.Tax * g.taxRate() * lateMonths[gone-1] / 12_000
	}
	for range gone - 1 {
		l.Fines += max(f.LaterLeast.Value, later(f.LaterPercent.Value)) + later(f.UnpaidPercent.Value)
	}
	return l
}

// priceLate works out what a late return would cost today in instalments, and what waiting for another payday would add.
func (g *Game) priceLate(p *Player) {
	l := p.Ministry.Late
	l.Monthly = g.instalment(p.spread(l.owed() - p.Ministry.Pot))
	next := g.laterStill(*l, latePaydays-l.Left+1)
	l.Next = next.owed() - l.owed()
}

// chase adds what another payday costs somebody whose return is late. After the last, the Ministry works the tax out and collects it.
func (g *Game) chase(p *Player) {
	m, words := p.Ministry, content().tax
	if m.Late == nil {
		return
	}
	before := m.Late.Fines
	*m.Late = g.laterStill(*m.Late, latePaydays-m.Late.Left+1)
	l := *m.Late
	fine := pounds(l.Fines - before)
	if l.Left > 0 {
		g.priceLate(p)
		g.taxNews(p, words.Chased[latePaydays-1-l.Left], marks{stampLate, l.figures()}, "{fine}", fine)
		return
	}
	m.Late = nil
	fromPot := min(l.owed(), m.Pot)
	m.Pot -= fromPot
	g.logLetter(p, fmt.Sprintf("The Ministry of Brown Envelopes collected %s from %s.", pounds(l.owed()), p.Name), "")
	g.charge(p, l.owed()-fromPot, "Late tax")
	g.taxNews(p, words.Collected, marks{stampPaid, l.figures()}, "{fine}", fine, "{fines}", pounds(l.Fines), "{tax}", pounds(l.Tax))
	g.tell(Happening{Kind: saysTaxPaid, PlayerID: p.ID, Amount: l.owed()})
}

// sendLate puts a late return right, before any roll.
func (g *Game) sendLate(p *Player, how int) error {
	switch {
	case g.state.Phase != phaseRoll:
		return refuse("you can send a late return on your own turn, before rolling")
	case p.Ministry == nil || p.Ministry.Late == nil:
		return refuse("no return of yours is late")
	case how != returnPay && how != returnTime:
		return refuse("choose to pay it or to ask for time")
	}
	m := p.Ministry
	owed := m.Late.owed()
	switch can := p.canPay(owed); {
	case how == returnPay && !can:
		return refuse("you do not have enough cash")
	case how == returnTime && can:
		return refuse("you can pay it all today, and the Ministry has noticed")
	}
	righted, fines := moment{Title: "The drawer is empty", Body: content().tax.Righted}, pounds(m.Late.Fines)
	figures := m.Late.figures()
	m.Late = nil
	p.post.last = g.turnsTaken()
	if how == returnTime {
		g.payOverTime(p, owed)
		righted.Body = content().tax.InTime
		g.taxNews(p, righted, marks{"", figures}, "{fines}", fines, "{monthly}", pounds(p.loan(taxLoanID).Payment))
		return nil
	}
	g.taxNews(p, righted, marks{stampPaid, figures}, "{fines}", fines)
	p.payTax(owed)
	g.logTax(p, owed)
	return nil
}
