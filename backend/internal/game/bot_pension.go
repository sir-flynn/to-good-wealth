package game

// botPensionCash is the cushion a bot wants before it locks anything away.
const botPensionCash = 8_000

// botPensionRate takes the employer's money once there is a cushion, and stops while there is a bank loan to clear, which costs more
// than a pot grows. It never goes beyond what the employer adds to: the rest does more good buying things that pay.
func botPensionRate(p *Player) int {
	own, _ := p.contribution(pensionMatched)
	comfortable := p.Pension.Rate > 0 || p.Cash >= botPensionCash
	if p.loan(bankLoanID) != nil || !comfortable || own > p.Finances.Cashflow+p.Finances.Pension {
		return 0
	}
	return pensionMatched
}

func botPension(p *Player) (Action, bool) {
	rate := botPensionRate(p)
	return Action{Type: "pension", Amount: rate}, p.Ring == ringInner && rate != p.Pension.Rate
}
