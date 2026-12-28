package game

// bankShare is what the bank has just lent, and which card or turn it was for. One press can borrow from both lenders, so the hindsight
// on a loan from One Question Loans counts what the bank charged for its part too.
type bankShare struct {
	card         string
	turn, amount int
}

// inFront is the card that borrowing now would be for, if there is one.
func (g *Game) inFront() string {
	if g.state.Phase == phaseCard {
		return g.state.Card.ID
	}
	return ""
}

func (g *Game) noteBank(p *Player, amount int) {
	now := bankShare{card: g.inFront(), turn: g.state.TurnNo}
	if p.lately.card == now.card && p.lately.turn == now.turn {
		amount += p.lately.amount
	}
	now.amount = amount
	p.lately = now
}

// shareWithBank adds to the record what the bank lent for the same thing.
func (g *Game) shareWithBank(p *Player) {
	if p.lately.card == g.inFront() && p.lately.turn == g.state.TurnNo {
		p.Dear.Now.Bank += p.lately.amount
		p.Dear.Now.bankOwed += p.lately.amount
	}
	p.lately = bankShare{}
}

// tallyBank counts what the bank charged this payday for its share, until the loan has ended and what it bought has gone.
func (p *Player) tallyBank() {
	for l := range p.dearLoans() {
		if l.Ended == "" || l.owns() {
			l.BankCost += bankPayment(p, l.bankOwed, p.Rate)
		}
	}
}

// settleBank keeps the shares within what is still owed to the bank. Repayments count against whatever else was borrowed first.
func (p *Player) settleBank() {
	left := 0
	if bank := p.loan(bankLoanID); bank != nil {
		left = bank.Balance
	}
	for l := range p.dearLoans() {
		l.bankOwed = min(l.bankOwed, left)
		left -= l.bankOwed
	}
	p.lately.amount = min(p.lately.amount, left)
}
