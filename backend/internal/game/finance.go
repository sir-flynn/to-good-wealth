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
		p.refreshOuter()
		return
	}
	p.refreshVAT()
	f := Finances{Expenses: p.Tax + p.Living + p.Children*p.PerChild + p.partnerCosts()}
	for _, h := range p.Holdings {
		f.Passive += h.Cashflow
	}
	f.Passive -= p.vatInTill()
	for i, l := range p.Loans {
		p.Loans[i].Payment, _ = p.repriced(l, p.Rate)
		f.Expenses += p.Loans[i].Payment
	}
	f.Expenses += p.premiums() + p.hotelBill() + p.hobbyBill()
	f.Income = p.Salary + f.Passive + p.hobbyIncome()
	f.Cashflow = f.Income - f.Expenses
	p.savePension(&f)
	p.Finances = f
	p.Remortgages = p.remortgages()
	p.refreshDear()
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

// borrow never turns a player down for being unable to afford it. Whatever the bank will not lend comes from One Question Loans, and the
// move has to say what they would then be owed, so that nobody borrows there unawares or twice by accident.
func (g *Game) borrow(p *Player, amount, owed int) error {
	bank, dear := p.splitLoan(amount)
	switch {
	case p.ID != g.state.TurnID || g.state.Phase == phaseChoose:
		return refuse("you can only borrow on your own turn, before rolling or with a card in front of you")
	case p.Ring != ringInner:
		return refuse("there are no loans in The Good Life")
	case !g.lending():
		return refuse("nobody lends anything once the last lap has been called")
	case amount <= 0 || amount > maxLoan || amount%loanStep != 0:
		return refuse("loans come in steps of %s", pounds(loanStep))
	case dear > p.Dear.Room:
		return refuse("nobody will lend you that much. %s stops at three months' salary", dearLender)
	case dear > 0 && owed != p.dearOwed()+dear:
		return refuse("look at that loan again. The part from %s has changed", dearLender)
	}
	if bank > 0 {
		p.addBankLoan(bank)
		g.noteBank(p, bank)
	}
	if dear > 0 {
		g.lendDear(p, dear)
	}
	p.habits.asked = true
	p.deeds.risks++
	g.logPrivately(p, fmt.Sprintf("%s borrowed %s.", p.Name, lentBy(bank, dear)), "")
	return nil
}

func (g *Game) repay(p *Player, loanID string, amount int) error {
	if p.ID != g.state.TurnID || g.state.Phase == phaseChoose {
		return refuse("you can only repay on your own turn, before rolling or with a card in front of you")
	}
	loan, inSteps := p.loan(loanID), loanID == bankLoanID || loanID == dearLoanID
	switch {
	case loan == nil:
		return refuse("you do not have that loan")
	case loanID != dearLoanID && p.dearOwed() > 0: // or it would pay to clear the others with it and then go under
		return refuse("you have to clear %s before any other loan", dearLender)
	case inSteps && (amount <= 0 || amount > loan.Balance || amount%loanStep != 0):
		return refuse("repay this loan in steps of %s, up to what you owe", pounds(loanStep))
	case !inSteps && amount != loan.Balance:
		return refuse("this loan can only be cleared in full: %s", pounds(loan.Balance))
	case amount > p.Cash:
		return refuse("you do not have enough cash")
	}
	name := loan.Name
	p.pay(-amount, "Repaid "+name)
	loan.Balance -= amount
	switch {
	case loan.Balance > 0:
	case loanID == dearLoanID:
		g.closeDear(p, dearRepaid)
	default:
		p.dropLoan(loanID)
		p.noteCleared(loanID)
	}
	p.settleBank()
	p.refresh()
	g.logPrivately(p, fmt.Sprintf("%s paid %s off: %s.", p.Name, pounds(amount), name), "")
	return nil
}

// charge takes a compulsory cost, borrowing whatever cash cannot cover. In The Good Life there is nobody to borrow it from, so a cost
// there stops at what a player has.
func (g *Game) charge(p *Player, cost int, why string) {
	if p.Ring == ringOuter {
		p.pay(-min(cost, p.Cash), why)
		return
	}
	if short := cost - p.Cash; short > 0 {
		loan := (short + loanStep - 1) / loanStep * loanStep
		p.bankLoanToward(loan, moneyLoan)
		p.habits.forced = true
		if throw := g.throwBy(p); throw != nil {
			throw.Borrowed += loan
		}
		g.logPrivately(p, fmt.Sprintf("%s had to borrow %s.", p.Name, pounds(loan)), "")
	}
	p.pay(-cost, why)
	g.freshStartIfSunk(p)
}

// freshStartIfSunk is the kinder alternative to elimination. It writes off the loans taken in play, not the ones that came with the job.
func (g *Game) freshStartIfSunk(p *Player) {
	if p.Ring == ringOuter { // where there are no loans to write off, and a bad payday takes no more than there is
		return
	}
	sunk := func() bool {
		flow := p.Finances.Cashflow + p.vatInTill() + p.hobbyDrain() // which would only be missed
		return flow < 0 && p.Cash < -flow
	}
	if sunk() && p.Residency != nil {
		g.endStay(p, stayBroke) // the hotel goes before everything else does
	}
	if p.Ring == ringOuter || !sunk() { // there is no fresh start from The Good Life
		return
	}
	p.indoors()
	g.wentBroke(p)
	job := g.jobAfter(p)
	fresh := &FreshStart{Sold: make([]string, 0, len(p.Holdings)), Cash: job.Savings, Dear: p.dearOwed()}
	g.tell(Happening{Kind: saysFreshStart, PlayerID: p.ID})
	for i := range p.Holdings {
		fresh.Sold = append(fresh.Sold, p.Holdings[i].Name)
		p.lose(&p.Holdings[i])
		if p.Holdings[i].stands() {
			g.tellOf(p, p.Holdings[i], Happening{Kind: saysSold, Result: "freshStart"})
		}
	}
	fresh.Cleared = fresh.Dear
	if bank := p.loan(bankLoanID); bank != nil {
		fresh.Cleared += bank.Balance
	}
	p.Holdings = []Holding{}
	g.endCover(p)
	p.dropLoan(bankLoanID)
	g.closeDear(p, dearFreshStart)
	p.settleBank()
	p.pay(fresh.Cash-p.Cash, "Fresh start")
	if p.Hobby != nil {
		p.HobbyNews = p.endHobby(false)
	}
	p.Pension.Rate = 0 // the pot itself is locked, so it is safe
	p.SkipTurns, p.SkipWhy = turnsMissed, missesFreshStart
	p.habits = habits{freshStart: true}
	if m := p.Ministry; m != nil {
		fresh.Pot, fresh.Tax = m.Pot, p.spread(m.owed()+p.till.late.owed())
	}
	p.dropLoan(taxLoanID)
	p.Ministry.startAgain()
	p.till.startAgain()
	if job.Name != p.Profession {
		fresh.Job = job.Name
		p.startOver(job)
	}
	p.refresh()
	if throw := g.throwBy(p); throw != nil {
		throw.Borrowed, throw.FreshStart = 0, fresh
	}
	if fresh.Job != "" {
		g.log(p.ID, fmt.Sprintf("%s starts again from the bottom, as %s: assets sold, debts written off, and no turns to miss.", p.Name, withArticle(job.Name)))
		return
	}
	g.log(p.ID, fmt.Sprintf("%s takes a fresh start: assets sold, what they had borrowed written off, two turns to regroup.", p.Name))
}

// throwBy is the latest roll, if this player made it. Compulsory costs only ever follow from one's own roll.
func (g *Game) throwBy(p *Player) *Roll {
	if throw := g.state.LastRoll; throw != nil && throw.PlayerID == p.ID {
		return throw
	}
	return nil
}
