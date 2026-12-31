package game

// botWorks does something up or makes a business grow, if that will have paid for itself in time to matter. It takes whatever brings
// in the most over what it costs, with what winning a quarter is worth to it, or else something that is worth it for the points. In the last
// lap only points count.
func (g *Game) botWorks(p *Player) (Action, bool) {
	if p.Ring != ringOuter {
		return Action{}, false
	}
	if g.lastLap() {
		if plan := g.lastJobs(p); len(plan) > 0 && !p.unaware {
			return plan[0].action, true
		}
		return Action{}, false
	}
	if len(g.saleForDream(p)) > 0 {
		return Action{}, false // it is about to sell something to buy its dream on this roll
	}
	var best Action
	most, left := 0, g.paydaysLeft(p)
	for i := range p.Holdings {
		h := &p.Holdings[i]
		ways := g.waysFor(p, h)
		if len(ways) == 0 {
			continue
		}
		option := g.botWay(p, ways)
		way := ways[option]
		if way.Cost > g.botSpare(p) || g.putsOffDream(p, way.Cost) {
			continue
		}
		wait := g.worksTime()
		if h.Kind == kindBusiness {
			wait = 0
		} else if h.Works != nil {
			wait = 1
		}
		cost := way.Cost + way.Cost*overrunExtra/100*way.Risk/100
		gain := way.Adds*(left-wait) - cost
		if !p.unaware && g.winsWith(p, h, way.Adds) {
			gain += g.state.Race.Worth.Quarter / rungPoints * p.Scale * botRungPaydays // or it would do whatever earns a little more first
		}
		if gain <= 0 && g.worthPointsWith(p, h, way.Cost, way.Adds) {
			gain = 1
		}
		if gain > most {
			best, most = Action{Type: "improve", HoldingID: h.ID, Option: option}, gain
		}
	}
	return best, most > 0
}

// botSpare is what a bot may spend. One that people know keeps back enough to put the next problem right, less what it will be paid before
// then. On its last turn it keeps back only the price of a dream that it may still reach.
func (g *Game) botSpare(p *Player) int {
	switch {
	case g.lastLap() && g.hopesForDream(p):
		return p.Cash - g.dreamToPay(p)
	case g.lastLap():
		return p.Cash
	case p.hasDream() && p.Next != nil:
		paydays := (p.Next.In - 1) * 7 / 8 // two dice go 7 spaces, and there are 8 from one payday to the next
		return p.Cash - max(0, p.Next.Cost-paydays*p.Finances.Cashflow)
	}
	return p.Cash
}

// botWay does it properly or for less by what sort of person the bot is and, for most of them, by what it has in the bank.
func (g *Game) botWay(p *Player, ways []Way) int {
	switch {
	case len(ways) == 1:
		return waysProper
	case p.Style == styleBuilder || p.Style == stylePerfectionist:
		return waysProper
	case p.Style == styleProvocateur && g.rng.IntN(3) > 0, ways[waysProper].Cost > g.botSpare(p):
		return waysCheap
	}
	return waysProper
}

// botMend reads a repair rightly two times in three, and pays for what it believes is wrong if the thing will earn that back.
func (g *Game) botMend(p *Player) Action {
	card := g.state.Card
	deep := g.mending.deep == (g.rng.IntN(3) > 0)
	option := mendShows
	if deep {
		option = mendCause
	}
	h := p.holding(card.HoldingID)
	loses := h.lost
	if !h.RunDown {
		loses = h.Cashflow * runDownPercent / 100
	}
	cost := card.Repair.Costs[option]
	has := p.empireToCome()
	savesPoints := g.lastLap() && (rungsAt(has-loses) < rungsAt(has) || g.wouldLose(p, h.Quarter, -h.countsMore(-loses)))
	if cost > g.botSpare(p) || g.putsOffDream(p, cost) || loses*g.paydaysLeft(p) <= cost && !savesPoints {
		option = mendLeave
	}
	return Action{Type: "answer", Option: option}
}
