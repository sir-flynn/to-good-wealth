package game

import "fmt"

// Everything a player owned in The Grind comes with them. A payday out here is worth a hundred of the old ones, and a thing is worth
// five paydays of what it brings in. So everything earns the same share of what it is worth, whatever it is.
const (
	outerIncomeMultiple = 100
	paydaysOfWorth      = 5
	outerShares         = 20 // for each share, at most. A dividend grows a hundred times, so this keeps the price of a share the same in both rings

	leastScale = 100_000
)

// escapeIfFree moves a player to The Good Life once their assets cover every outgoing.
func (g *Game) escapeIfFree(p *Player) {
	p.Carried, p.mine.Arrival = nil, "" // by now they have had a whole turn to read it
	if p.Ring == ringInner && p.Finances.Passive > p.Finances.Expenses {
		g.crossOver(p, 0)
	}
}

// crossOver takes a player and all they own out of The Grind. Nothing is sold or paid out: the first payday is an ordinary one, and what
// they borrowed comes out of it. Somebody who walks out by the open door gets at least so much that day, whatever their things pay.
func (g *Game) crossOver(p *Player, atLeast int) {
	p.deeds.kinds = p.kindsOwned()
	vat := p.leaveVAT()
	p.Cover = p.paidUpCover()
	g.endCover(p)
	g.endStay(p, stayEscaped)
	g.endPension(p)
	p.indoors()
	p.tight.help = 0
	p.stopFollowing()
	become := g.sharesBecome(p, 0)
	g.carrySales(p)
	for i := range p.Holdings {
		p.Holdings[i].carry(g.priceToday(&p.Holdings[i]), become)
	}
	p.dropLoan(homeLoanID) // the years at the gate paid it off
	p.Ring, p.Pos, p.EscapedTurn = ringOuter, 0, g.state.TurnNo
	p.refresh()
	first := max(p.OuterIncome, atLeast)
	p.pay(first, "First payday in The Good Life")
	g.settleLoans(p, first)
	g.settleTax(p, vat.owed)
	if vat.hidden == 0 {
		p.Carried.VAT = vat.line
	} else {
		p.mine.Arrival = vat.line
		p.taxes().secrets = append(p.Taxes.secrets, secret{title: content().vat.Hidden, tax: vat.hidden, concealed: true})
	}
	p.leaveCar()
	p.leaveHobby()
	p.refresh()
	if p.kept != nil {
		p.fixKept() // they came out in the last round, after everybody else had been counted
	}
	if !p.walked { // which has been said
		g.log(p.ID, fmt.Sprintf("%s has escaped The Grind.", p.Name))
	}
	g.becomeKnown(p)
	g.tell(Happening{Kind: saysArrived, PlayerID: p.ID, Amount: first})
	for _, h := range p.Holdings {
		g.tellOf(p, h, Happening{Kind: saysCarried})
	}
}

// sharesBecome tells how many shares any number of them turn into, for shares that pay nothing. All that a player brings may be worth one
// payday, or stays as it is if that is more. Otherwise the best thing to do with every last pound in The Grind would be to buy shares on the
// way out. Shares that pay a dividend are worth five paydays of it, like everything else, and need no limit. Sold is the worth of any that
// are to be counted as if they had been kept.
func (g *Game) sharesBecome(p *Player, sold int) func(int) int {
	payday, worth := p.Pension.Pot*pensionScale, sold
	for i := range p.Holdings {
		h := &p.Holdings[i]
		payday += h.Cashflow * outerIncomeMultiple
		if h.Kind == kindShares && h.Cashflow == 0 {
			worth += h.Qty * max(g.priceToday(h), dearest(h.Class))
		}
	}
	return func(qty int) int {
		if worth*outerShares <= payday {
			return qty * outerShares
		}
		return max(qty, qty*payday/worth)
	}
}

// dearest is the most that any card ever gives for a share, or nothing for one of the open companies. Shares from cards swing between a few
// known prices, so they are counted at their best: a player has only to wait for it.
func dearest(class string) int {
	most := 0
	for _, d := range content().small {
		if d.Kind == kindShares && d.Class == class {
			most = max(most, d.High)
		}
	}
	return most
}

// carry turns something from The Grind into what it is in The Good Life. Its price becomes what it is worth on the day, so that any later
// gain is counted from there. Today is the price of a share.
func (h *Holding) carry(today int, become func(int) int) {
	h.Cashflow *= outerIncomeMultiple
	h.brought = true
	if h.Kind == kindShares {
		h.Paid = h.cost()
		if h.Cashflow > 0 {
			h.Qty *= outerShares
		} else {
			h.Qty = become(h.Qty)
		}
		h.Worth, h.Price, h.Base = today, today, today*h.Qty
		return
	}
	h.Worth = max(h.value(), h.Cashflow*paydaysOfWorth)
	h.Price, h.Base, h.Mortgage = h.Worth, h.Worth, 0
}

// carrySales counts what shares a player sold in The Grind would have become by now, so that what waiting was worth is told truly.
func (g *Game) carrySales(p *Player) {
	worth := 0
	for i, o := range g.outlooks {
		if sold := o.sales[p.ID]; sold != nil {
			worth += sold.Sold * g.state.Companies[i].Price
		}
	}
	become := g.sharesBecome(p, worth)
	for _, o := range g.outlooks {
		if sold := o.sales[p.ID]; sold != nil {
			sold.Extra = become(sold.Sold) - sold.Sold
		}
	}
}

// settleLoans pays off everything still owed out of the first payday, pound for pound. That covers it for anybody who earned their way out,
// whose passive income beats their tax, living costs and payments. Whoever took the open door pays what they can, and is let off the rest.
func (g *Game) settleLoans(p *Player, first int) {
	p.Carried = &Carried{Paid: first, Loans: []string{}}
	for _, l := range p.Loans {
		paid := min(l.Balance, max(0, p.Cash))
		p.pay(-paid, "Repaid "+l.Name)
		p.Carried.Cleared += paid
		p.Carried.Loans = append(p.Carried.Loans, l.Name)
	}
	if p.dearOwed() > 0 {
		g.closeDear(p, dearLeft)
	}
	p.Loans = []Loan{}
	if p.Carried.Cleared > 0 {
		g.log(p.ID, fmt.Sprintf("%s paid off %s of loans out of their first payday in The Good Life.", p.Name, pounds(p.Carried.Cleared)))
	}
}

// refreshOuter works out a payday in The Good Life, and what everything would sell for. Nothing else may change either.
func (p *Player) refreshOuter() {
	p.Pension.Paid = p.Pension.Pot * pensionScale
	p.OuterIncome = p.Pension.Paid
	for i := range p.Holdings {
		h := &p.Holdings[i]
		p.OuterIncome += h.Cashflow
		h.Base = h.counted() // so that its owner sees what the tax is worked out from
		b := p.quickTax(h, h.Qty)
		h.Quick, h.QuickTax, h.QuickAway, h.Since = b.Net, b.Tax, b.Away, b.Never
	}
	p.Scale = max(leastScale, p.Scale, p.OuterIncome)
	bill := p.hotelBill()
	p.taxes().Saves = p.Taxes.planned()
	income := p.OuterIncome + p.Taxes.Saves
	if a := p.Taxes.Abroad; a != nil {
		a.Brings, a.Year, a.Suite = p.lighter(), taxYear-p.Taxes.paydays%taxYear, p.suiteDays()
		income, bill = income+a.Brings, bill+a.Costs
	}
	if l := p.life(); l != nil {
		l.Pays = p.dreamPays()
		income, bill = income+max(0, l.Pays), bill+max(0, -l.Pays)
	}
	p.Finances = Finances{Passive: p.OuterIncome, Income: income, Expenses: bill, Cashflow: income - bill}
	p.Remortgages, p.VAT = nil, nil
	p.refreshDear()
}

// outerPayday pays a player as they reach a payday in The Good Life, and returns what they got. There are no loans out here. Somebody who
// cannot cover a bad one leaves any hotel first, and then pays what they have.
func (g *Game) outerPayday(p *Player) int {
	if p.Residency != nil && p.Cash+p.Finances.Cashflow < 0 {
		g.endStay(p, stayBroke)
	}
	flow, why := max(p.Finances.Cashflow, -p.Cash), "Payday"
	if flow < 0 {
		why = "Short payday"
	}
	cut := g.worldCut(p)
	p.pay(flow, why)
	_, because := owesGuests(g, p)
	g.worldTakes(p, cut, because)
	g.log(p.ID, fmt.Sprintf("Payday for %s: %s after tax.", p.Name, pounds(flow-cut)))
	g.collect(p)
	g.monthInHotel(p)
	g.monthTogether(p)
	g.monthOfWorks(p)
	g.yearOfTax(p)
	g.dayOfDream(p)
	return flow - cut
}
