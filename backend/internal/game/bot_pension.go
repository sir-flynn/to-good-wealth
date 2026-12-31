package game

// botPensionRate takes the employer's money from the first payday that can carry it. Waiting for a cushion of cash, or for a bank loan to be
// cleared, cost a bot about half a turn. It never goes beyond what the employer adds to: the rest does more good buying things that pay.
func botPensionRate(p *Player) int {
	if own, _ := p.contribution(pensionMatched); own > p.Finances.Cashflow+p.Finances.Pension {
		return 0
	}
	return pensionMatched
}

func botPension(p *Player) (Action, bool) {
	rate := botPensionRate(p)
	return Action{Type: "pension", Amount: rate}, p.Ring == ringInner && rate != p.Pension.Rate
}
