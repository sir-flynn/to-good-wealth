package game

import (
	"fmt"
	"strings"
)

// One Question Loans lends what the bank will not, so borrowing is never closed to a player. It asks what they earn and nothing else,
// which is also where it stops. The price is the same for everybody and never moves. A whole deposit borrowed here costs more than any
// deal pays, while the last thousand or two of one can be worth it.
const (
	dearLoanID = "dear"
	dearLender = "One Question Loans"
	dearPrice  = 200 // a month for each loanStep
	dearMonths = 3   // of salary, the most it lends in all
)

func dearPayment(balance int) int { return balance / loanStep * dearPrice }

func (p *Player) dearOwed() int {
	if l := p.loan(dearLoanID); l != nil {
		return l.Balance
	}
	return 0
}

func (p *Player) dearLimit() int { return p.Salary * dearMonths / loanStep * loanStep }

// splitLoan shares a loan out: the bank lends as much of it as it will, and One Question Loans the rest.
func (p *Player) splitLoan(amount int) (bank, dear int) {
	bank = min(amount, p.bankLimit())
	return bank, amount - bank
}

// borrowing is the move that borrows this much. It names what would then be owed to One Question Loans, as borrow requires.
func (p *Player) borrowing(amount int) Action {
	a := Action{Type: "borrow", Amount: amount}
	if _, dear := p.splitLoan(amount); dear > 0 {
		a.Owed = p.dearOwed() + dear
	}
	return a
}

func (g *Game) lendDear(p *Player, amount int) {
	if p.loan(dearLoanID) == nil {
		p.Loans = append(p.Loans, Loan{ID: dearLoanID, Name: dearLender})
	}
	p.loan(dearLoanID).Balance += amount
	p.pay(amount, dearLender)
	p.refresh()
	g.noteDear(p, amount)
}

// lentBy says who a loan came from, for the log.
func lentBy(bank, dear int) string {
	var parts []string
	if bank > 0 {
		parts = append(parts, pounds(bank)+" from the bank")
	}
	if dear > 0 {
		parts = append(parts, pounds(dear)+" from "+dearLender)
	}
	return strings.Join(parts, " and ")
}

// settleDear takes what is owed out of the first payday in The Good Life. That always covers it: to leave, a player's passive income
// has to beat expenses that hold a fifth of the balance, and the first payday is a hundred times that income.
func (g *Game) settleDear(p *Player) {
	owed := p.dearOwed()
	if owed == 0 {
		return
	}
	p.pay(-owed, "Repaid "+dearLender)
	g.closeDear(p, dearLeft)
	g.log(p.ID, fmt.Sprintf("%s took %s from %s's first payday in The Good Life.", dearLender, pounds(owed), p.Name))
}
