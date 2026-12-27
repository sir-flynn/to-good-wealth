package game

import (
	"fmt"
	"slices"
)

// refresh recalculates the derived figures. Call it after anything that changes income or outgoings.
func (p *Player) refresh() {
	if p.Partner != nil {
		p.Partner.Wedding, p.Partner.Monthly = p.weddingCost(), p.partnerCosts()
	}
	if p.Ring == ringOuter {
		bill := p.hotelBill()
		p.Remortgages = nil
		p.Finances = Finances{Passive: p.OuterIncome, Income: p.OuterIncome, Expenses: bill, Cashflow: p.OuterIncome - bill}
		return
	}
	f := Finances{Expenses: p.Tax + p.Living + p.Children*p.PerChild + p.partnerCosts()}
	for _, h := range p.Holdings {
		f.Passive += h.Cashflow
	}
	for i, l := range p.Loans {
		p.Loans[i].Payment, _ = p.repriced(l, p.Rate)
		f.Expenses += p.Loans[i].Payment
	}
	f.Expenses += p.premiums() + p.hotelBill()
	f.Income = p.Salary + f.Passive
	f.Cashflow = f.Income - f.Expenses
	p.savePension(&f)
	p.Finances = f
	p.Remortgages = p.remortgages()
}

func (p *Player) loan(id string) *Loan {
	i := slices.IndexFunc(p.Loans, func(l Loan) bool { return l.ID == id })
	if i < 0 {
		return nil
	}
	return &p.Loans[i]
}

func (p *Player) dropLoan(id string) {
	p.Loans = slices.DeleteFunc(p.Loans, func(l Loan) bool { return l.ID == id })
}

func (p *Player) addBankLoan(amount int) { p.bankLoanToward(amount, "") }

func (p *Player) bankLoanToward(amount int, source string) {
	bank := p.loan(bankLoanID)
	if bank == nil {
		p.Loans = append(p.Loans, Loan{ID: bankLoanID, Name: "Bank loan"})
		bank = &p.Loans[len(p.Loans)-1]
	}
	bank.Balance += amount
	p.payToward(amount, "Bank loan", source)
	p.refresh()
}

func (g *Game) borrow(p *Player, amount int) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only borrow on your own turn, before rolling or with a card in front of you")
	case p.Ring != ringInner:
		return refuse("there are no loans in The Good Life")
	case amount <= 0 || amount > maxLoan || amount%loanStep != 0:
		return refuse("the bank lends in steps of %s", pounds(loanStep))
	case !p.canCarry(amount):
		return refuse("your monthly cashflow could not carry that loan if it got dearer")
	}
	p.addBankLoan(amount)
	p.habits.asked = true
	p.deeds.risks++
	g.log(p.ID, fmt.Sprintf("%s borrowed %s from the bank.", p.Name, pounds(amount)))
	return nil
}

func (g *Game) repay(p *Player, loanID string, amount int) error {
	if p.ID != g.state.TurnID || g.state.Phase == phaseChoose {
		return refuse("you can only repay on your own turn, before rolling or with a card in front of you")
	}
	loan := p.loan(loanID)
	switch {
	case loan == nil:
		return refuse("you do not have that loan")
	case loanID == bankLoanID && (amount <= 0 || amount > loan.Balance || amount%loanStep != 0):
		return refuse("repay the bank in steps of %s, up to what you owe", pounds(loanStep))
	case loanID != bankLoanID && amount != loan.Balance:
		return refuse("this loan can only be cleared in full: %s", pounds(loan.Balance))
	case amount > p.Cash:
		return refuse("you do not have enough cash")
	}
	name := loan.Name
	p.pay(-amount, "Repaid "+name)
	loan.Balance -= amount
	if loan.Balance == 0 {
		p.dropLoan(loanID)
		p.noteCleared(loanID)
	}
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s paid %s off: %s.", p.Name, pounds(amount), name))
	return nil
}

// charge takes a compulsory cost, borrowing whatever cash cannot cover.
func (g *Game) charge(p *Player, cost int, why string) {
	if short := cost - p.Cash; short > 0 {
		loan := (short + loanStep - 1) / loanStep * loanStep
		p.bankLoanToward(loan, moneyLoan)
		p.habits.forced = true
		if throw := g.throwBy(p); throw != nil {
			throw.Borrowed += loan
		}
		g.log(p.ID, fmt.Sprintf("%s had to borrow %s.", p.Name, pounds(loan)))
	}
	p.pay(-cost, why)
	g.freshStartIfSunk(p)
}

// freshStartIfSunk is the kinder alternative to elimination.
func (g *Game) freshStartIfSunk(p *Player) {
	sunk := func() bool { return p.Finances.Cashflow < 0 && p.Cash < -p.Finances.Cashflow }
	if sunk() && p.Residency != nil {
		g.endStay(p, stayBroke) // the hotel goes before everything else does
	}
	if !sunk() {
		return
	}
	fresh := &FreshStart{Sold: make([]string, 0, len(p.Holdings)), Cash: content().profession(p.Profession).Savings}
	for _, h := range p.Holdings {
		fresh.Sold = append(fresh.Sold, h.Name)
	}
	if bank := p.loan(bankLoanID); bank != nil {
		fresh.Cleared = bank.Balance
	}
	p.Holdings = []Holding{}
	g.endCover(p)
	p.dropLoan(bankLoanID)
	p.pay(fresh.Cash-p.Cash, "Fresh start")
	p.Pension.Rate = 0 // the pot itself is locked, so it is safe
	p.SkipTurns = turnsMissed
	p.habits = habits{freshStart: true}
	p.refresh()
	if throw := g.throwBy(p); throw != nil {
		throw.Borrowed, throw.FreshStart = 0, fresh
	}
	g.log(p.ID, fmt.Sprintf("%s takes a fresh start: assets sold, bank loan cleared, two turns to regroup.", p.Name))
}

// throwBy is the latest roll, if this player made it. Compulsory costs only ever follow from one's own roll.
func (g *Game) throwBy(p *Player) *Roll {
	if throw := g.state.LastRoll; throw != nil && throw.PlayerID == p.ID {
		return throw
	}
	return nil
}
