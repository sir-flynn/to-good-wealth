package game

import "slices"

// botRemortgage finds the smallest quote that brings in enough cash and costs less a month than it is worth to the bot.
func botRemortgage(offers []Remortgage, need, worth int) (Action, bool) {
	for _, r := range offers {
		for _, q := range r.Quotes {
			if q.Cash >= need && q.Monthly < worth {
				return Action{Type: "remortgage", HoldingID: r.ID, Owed: q.Owed}, true
			}
		}
	}
	return Action{}, false
}

// botRefinance swaps a dear bank loan for a cheap mortgage, once that clears the loan or a good part of it.
func botRefinance(p *Player) (Action, bool) {
	bank := p.loan(bankLoanID)
	if p.Ring != ringInner || bank == nil {
		return Action{}, false
	}
	return botRemortgage(p.Remortgages, (bank.Balance+1)/2, bank.Payment/2)
}

// botRelease borrows against a property a buyer has just shown to be worth more, when the bot is short of the deposit on a big deal.
// Nothing about the buyer makes it a better time to borrow against the home.
func botRelease(p *Player) (Action, bool) {
	if p.buyer == nil || p.Cash >= botBigDealCash {
		return Action{}, false
	}
	properties := slices.DeleteFunc(slices.Clone(p.Remortgages), func(r Remortgage) bool { return r.ID == homeLoanID })
	return botRemortgage(properties, botBigDealCash-p.Cash, p.Finances.Passive/2)
}
