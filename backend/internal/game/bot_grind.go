package game

import (
	"cmp"
	"slices"
)

const (
	botBigDealCash = 11_000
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

// botRepayment clears the bank first, then any debt whose removal would open the gate or that cash easily covers.
func botRepayment(p *Player) (Action, bool) {
	if p.Ring != ringInner {
		return Action{}, false
	}
	if l := escapeLoan(p); l != nil {
		return Action{Type: "repay", LoanID: l.ID, Amount: l.Balance}, true
	}
	spare := p.Cash - botReserve(p)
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
	if gap < 0 {
		return nil
	}
	loans := slices.Clone(p.Loans)
	slices.SortFunc(loans, func(a, b Loan) int { return cmp.Compare(b.Payment*a.Balance, a.Payment*b.Balance) })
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

func botSale(p *Player, card *Card) (Action, bool) {
	for _, h := range p.Holdings {
		if !card.wants(h) {
			continue
		}
		sell := card.Mult >= botGoodMult && card.proceeds(h, h.Qty) > h.Cashflow*botSaleMonths
		if card.Kind == kindShares {
			sell = card.Price > h.Price && card.Price*2 >= card.High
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

func botAsset(p *Player, card *Card) Action {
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
	if a, ok := botRemortgage(p.Remortgages, card.Cost-p.Cash, card.Cashflow/2); ok {
		return a
	}
	loan := (card.Cost - p.Cash + loanStep - 1) / loanStep * loanStep
	beatsBank := yield*loanStep/100 > bankPayment(p, loanStep, p.Rate) // even when borrowed for
	if beatsBank && loan <= maxLoan && p.canCarry(loan) {
		return Action{Type: "borrow", Amount: loan}
	}
	return Action{Type: "done"}
}
