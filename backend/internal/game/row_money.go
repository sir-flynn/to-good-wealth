package game

func (p *Player) earnFromRow(sum int) {
	p.pay(sum, p.Contract.Title)
	p.Contract.Had += sum
}

// oweForRow spreads a cost over the next paydays, on top of whatever is still owed.
func (p *Player) oweForRow(why string, sum int) {
	if sum == 0 {
		return
	}
	if p.RowBill == nil {
		p.RowBill = &RowBill{}
	}
	b := p.RowBill
	b.Title = why
	for len(b.Dues) < rowDues {
		b.Dues = append(b.Dues, 0)
	}
	each := tens(sum / rowDues)
	for i := range rowDues - 1 {
		b.Dues[i] += each
	}
	b.Dues[rowDues-1] += sum - each*(rowDues-1)
}

// rowPayday pays a contract while nothing has come of it, and then takes what is due for an earlier row. That is never more than the payday
// has brought in, and what it cannot cover waits for the next.
func (g *Game) rowPayday(p *Player, brought int) {
	if c := p.Contract; c != nil {
		c.paydays++
		if g.state.Row.Phase == rowOpen {
			p.earnFromRow(c.Each)
			brought += c.Each
		}
	}
	b := p.RowBill
	if b == nil {
		return
	}
	due := b.Dues[0]
	paid := max(0, min(due, brought, p.Cash))
	p.pay(-paid, b.Title)
	b.Dues = b.Dues[1:]
	p.stillOwe(due - paid)
}

// stillOwe adds what could not be paid to the next payday, and closes a bill that has nothing left on it.
func (p *Player) stillOwe(short int) {
	b := p.RowBill
	if short > 0 {
		if len(b.Dues) == 0 {
			b.Dues = []int{0}
		}
		b.Dues[0] += short
	}
	if len(b.Dues) == 0 {
		p.RowBill = nil
	}
}

// payRowsToday has everybody pay all that they still owe at once. What their cash does not cover comes out of the next payday, if there is one.
func (g *Game) payRowsToday() {
	for _, p := range g.state.Players {
		if p.RowBill == nil {
			continue
		}
		sum := 0
		for _, due := range p.RowBill.Dues {
			sum += due
		}
		paid := max(0, min(sum, p.Cash))
		p.pay(-paid, p.RowBill.Title)
		p.RowBill.Dues = nil
		p.stillOwe(sum - paid)
	}
}
