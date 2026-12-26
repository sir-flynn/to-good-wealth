package game

const (
	botBuyScore  = 3
	botSellScore = -2
	botMinStake  = 500
)

// score adds up what a company's figures have hinted so far. It ignores the headlines.
func (l *Listing) score() int {
	total := 0
	for _, r := range l.Reports {
		total += r.Bosses
		if r.Sales > 4 {
			total++
		} else {
			total--
		}
		if r.Runway > 8 {
			total++
		} else {
			total--
		}
	}
	return total
}

// botTrade sells what looks shaky and puts a third of any spare cash into what looks sound. A bot holds one stake in a company at
// a time, and the two scores are apart, so it never buys and sells in a loop.
func (g *Game) botTrade(p *Player) (Action, bool) {
	if p.Ring != ringInner {
		return Action{}, false
	}
	for i := range g.state.Companies {
		l := &g.state.Companies[i]
		h := p.stakeIn(l.ID)
		if h != nil && l.score() <= botSellScore {
			return Action{Type: "divest", CompanyID: l.ID, Qty: h.Qty}, true
		}
		stake := (p.Cash - botReserve(p)) / 3
		if h == nil && l.score() >= botBuyScore && stake >= max(botMinStake, l.Price) {
			return Action{Type: "invest", CompanyID: l.ID, Qty: min(stake/l.Price, maxQty)}, true
		}
	}
	return Action{}, false
}
