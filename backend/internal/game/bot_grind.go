package game

import (
	"cmp"
	"slices"
)

const (
	botBigDealCash = 13_000
	// botReserve is the cash a bot keeps back, as a share of a month's expenses.
	botReservePercent = 40
	// A deal must return this share of its deposit each month, or be cheap leverage on a big asset.
	botMinYieldPercent = 4
	botLeverage        = 15
	botGoodMult        = 130
	// Months of rent a sale must beat.
	botSaleMonths = 24
)

func botReserve(p *Player) int { return p.Finances.Expenses * botReservePercent / 100 }

// botRepayment clears One Question Loans first, as everybody must, then the bank, then any debt that cash easily covers. A debt whose
// removal would open the gate comes before any of those it is free to.
func botRepayment(p *Player) (Action, bool) {
	if p.Ring != ringInner {
		return Action{}, false
	}
	if l := escapeLoan(p); l != nil {
		return Action{Type: "repay", LoanID: l.ID, Amount: l.Balance}, true
	}
	spare := p.Cash - botReserve(p)
	if owed := p.dearOwed(); owed > 0 {
		amount := min(owed, max(0, spare)/loanStep*loanStep)
		return Action{Type: "repay", LoanID: dearLoanID, Amount: amount}, amount > 0
	}
	if bank := p.loan(bankLoanID); bank != nil && spare >= loanStep {
		return Action{Type: "repay", LoanID: bankLoanID, Amount: min(spare/loanStep*loanStep, bank.Balance)}, true
	}
	for _, l := range p.Loans {
		dear := l.Payment*100 >= l.Balance*2
		if dear && l.ID != bankLoanID && spare >= l.Balance*3 {
			return Action{Type: "repay", LoanID: l.ID, Amount: l.Balance}, true
		}
	}
	return Action{}, false
}

// escapeLoan finds the next debt to clear when cash on hand is enough to buy the player's way out of The Grind.
func escapeLoan(p *Player) *Loan {
	gap := p.Finances.Expenses - p.Finances.Passive
	if gap < 0 || p.dearOwed() > p.Cash { // which has to be cleared before any other
		return nil
	}
	loans := slices.Clone(p.Loans)
	slices.SortFunc(loans, func(a, b Loan) int {
		switch dearLoanID { // tax that is nearly paid off costs even more for its size
		case a.ID:
			return -1
		case b.ID:
			return 1
		}
		return cmp.Compare(b.Payment*a.Balance, a.Payment*b.Balance)
	})
	cash := p.Cash
	var first *Loan
	for i, l := range loans {
		if l.Balance > cash {
			continue
		}
		if first == nil {
			first = &loans[i]
		}
		cash -= l.Balance
		gap -= l.Payment
		if gap < 0 {
			return first
		}
	}
	return nil
}

func (g *Game) botSale(p *Player, card *Card) (Action, bool) {
	for _, h := range p.Holdings {
		if !card.wants(h) {
			continue
		}
		sell := card.Mult >= botGoodMult && card.proceeds(h, h.Qty) > h.Cashflow*botSaleMonths
		if card.Kind == kindShares {
			sell = card.Price > h.Price && card.Price*2 >= card.High
		}
		if p.Ring == ringOuter {
			sell = g.botTakesOffer(p, card, h)
		}
		if sell {
			return Action{Type: "sell", HoldingID: h.ID, Qty: h.Qty}, true
		}
	}
	return Action{}, false
}

func botShares(p *Player, card *Card) Action {
	cheap := (card.Price-card.Low)*4 <= card.High-card.Low
	qty := min((p.Cash-botReserve(p))/card.Price, maxQty)
	if !cheap || qty <= 0 {
		return Action{Type: "done"}
	}
	return Action{Type: "buy", Qty: qty}
}

func (g *Game) botAsset(p *Player, card *Card) Action {
	if card.Cashflow <= 0 || card.Worth < card.Price {
		return Action{Type: "done"}
	}
	yield := card.Cashflow * 100 / card.Cost
	if yield < botMinYieldPercent && card.Price/card.Cost < botLeverage {
		return Action{Type: "done"}
	}
	if p.Cash >= card.Cost {
		return Action{Type: "buy"}
	}
	if !g.lending() {
		return Action{Type: "done"}
	}
	if a, ok := botRemortgage(p.Remortgages, card.Cost-p.Cash, card.Cashflow/2); ok {
		return a
	}
	loan := (card.Cost - p.Cash + loanStep - 1) / loanStep * loanStep
	bank, dear := p.splitLoan(loan)
	beatsBank := yield*loanStep/100 > bankPayment(p, loanStep, p.Rate) // even when borrowed for
	keepsUp := p.Finances.Cashflow+card.Cashflow >= bankPayment(p, bank, p.Rate)+dearPayment(dear)
	if dear == 0 && beatsBank || dear > 0 && dear <= p.Dear.Room && keepsUp {
		return p.borrowing(loan)
	}
	return Action{Type: "done"}
}
