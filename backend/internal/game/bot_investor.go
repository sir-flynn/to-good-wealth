package game

const (
	botBuyScore  = 3
	botSellScore = -2
	botMinStake  = 500
	// In The Good Life a bot buys only while its dream is this many paydays away: a company takes a few rounds to come good.
	botShareHorizon = 5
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
	if p.trades.turn == g.state.TurnNo && p.trades.made >= tradesEach {
		return Action{}, false // as after somebody who had traded all they may before a bot took over
	}
	buying := p.Ring == ringInner || !p.hasDream() && !p.deeds.without && g.botHorizon(p) >= botShareHorizon
	for i := range g.state.Companies {
		l := &g.state.Companies[i]
		h := p.stakeIn(l.ID)
		if h != nil && l.score() <= botSellScore {
			return g.trading(p, "divest", l.ID, h.Qty), true
		}
		stake := (p.Cash - botReserve(p)) / 3
		if p.Ring == ringOuter {
			stake = min(stake, p.OuterIncome)
		}
		if h == nil && buying && l.score() >= botBuyScore && stake >= max(botMinStake, l.Price) {
			return g.trading(p, "invest", l.ID, min(stake/l.Price, maxQty)), true
		}
	}
	return Action{}, false
}
