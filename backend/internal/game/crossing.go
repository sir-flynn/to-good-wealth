package game

import "fmt"

// Everything a player owned in The Grind comes with them. A payday out here is worth a hundred of the old ones, and a thing is worth
// five paydays of what it brings in. So everything earns the same share of what it is worth, whatever it is.
const (
	outerIncomeMultiple = 100
	paydaysOfWorth      = 5
	outerShares         = 20 // for each share. A dividend grows a hundred times, so this keeps the price of a share the same in both rings

	leastScale = 100_000
)

// escapeIfFree moves a player to The Good Life once their assets cover every outgoing.
func (g *Game) escapeIfFree(p *Player) {
	p.Carried = nil // by now they have had a whole turn to read it
	if p.Ring == ringInner && p.Finances.Passive > p.Finances.Expenses {
		g.crossOver(p)
	}
}

// crossOver takes a player and all they own out of The Grind. Nothing is sold or paid out: the first payday is an ordinary one, and what
// they borrowed comes out of it.
func (g *Game) crossOver(p *Player) {
	p.deeds.kinds = p.kindsOwned()
	p.Cover = p.paidUpCover()
	g.endCover(p)
	g.endStay(p, stayEscaped)
	g.endPension(p)
	p.stopFollowing()
	for i := range p.Holdings {
		p.Holdings[i].carry(g.priceToday(&p.Holdings[i]))
	}
	g.carrySales(p)
	p.dropLoan(homeLoanID) // the years at the gate paid it off
	p.Ring, p.Pos, p.EscapedTurn = ringOuter, 0, g.state.TurnNo
	p.refresh()
	p.pay(p.OuterIncome, "First payday in The Good Life")
	g.settleLoans(p)
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s has escaped The Grind.", p.Name))
	g.tell(Happening{Kind: saysArrived, PlayerID: p.ID, Amount: p.OuterIncome})
	for _, h := range p.Holdings {
		g.tellOf(p, h, Happening{Kind: saysCarried})
	}
}

// carry turns something from The Grind into what it is in The Good Life. Its price becomes what it is worth on the day, so that any later
// gain is counted from there. Today is the price of a share.
func (h *Holding) carry(today int) {
	h.Cashflow *= outerIncomeMultiple
	if h.Kind == kindShares {
		h.Paid = h.cost()
		h.Qty *= outerShares
		h.Worth, h.Price = today, today
		return
	}
	h.Worth = max(h.value(), h.Cashflow*paydaysOfWorth)
	h.Price, h.Mortgage = h.Worth, 0
}

// carrySales counts what shares a player sold in The Grind would have become by now, so that what waiting was worth is told truly.
func (g *Game) carrySales(p *Player) {
	for _, o := range g.outlooks {
		if sold := o.sales[p.ID]; sold != nil {
			sold.Extra = sold.Sold * (outerShares - 1)
		}
	}
}

// settleLoans pays off everything still owed out of the first payday, pound for pound. That always covers it: to leave, a player's passive
// income has to beat their tax, living costs and payments, and the first payday is a hundred times that income.
func (g *Game) settleLoans(p *Player) {
	p.Carried = &Carried{Paid: p.OuterIncome, Loans: []string{}}
	for _, l := range p.Loans {
		p.pay(-l.Balance, "Repaid "+l.Name)
		p.Carried.Cleared += l.Balance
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
		h.Quick = h.quickSale(h.Qty)
	}
	p.Scale = max(leastScale, p.Scale, p.OuterIncome)
	bill := p.hotelBill()
	p.Finances = Finances{Passive: p.OuterIncome, Income: p.OuterIncome, Expenses: bill, Cashflow: p.OuterIncome - bill}
	p.Remortgages = nil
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
	g.log(p.ID, fmt.Sprintf("Payday for %s: %s.", p.Name, pounds(flow-cut)))
	g.monthInHotel(p)
	g.monthTogether(p)
	return flow - cut
}
