package game

const (
	// Paydays come about seven times in eight turns: seven steps on two dice, and one every eight spaces.
	paydaysPerRound = 7
	roundsForThose  = 8
)

// botWorks does something up or makes a business grow, if that will have paid for itself in time to matter. It takes whatever brings
// in the most over what it costs.
func (g *Game) botWorks(p *Player) (Action, bool) {
	if p.Ring != ringOuter {
		return Action{}, false
	}
	var best Action
	most, left := 0, g.botPaydays(p)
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
		wait := worksPaydays
		if h.Kind == kindBusiness {
			wait = 0
		} else if h.Works != nil {
			wait = 1
		}
		cost := way.Cost + way.Cost*overrunExtra/100*way.Risk/100
		if gain := way.Adds*(left-wait) - cost; gain > most {
			best, most = Action{Type: "improve", HoldingID: h.ID, Option: option}, gain
		}
	}
	return best, most > 0
}

// botPaydays is how many more a bot has a use for: until its dream or, once it has that, until the end.
func (g *Game) botPaydays(p *Player) int {
	if c := g.state.Closing; c != nil && p.hasDream() {
		return c.Left * paydaysPerRound / roundsForThose
	}
	return g.botHorizon(p)
}

// botSpare is what a bot may spend. One that people know keeps back enough to put the next problem right.
func (g *Game) botSpare(p *Player) int {
	if p.hasDream() && p.Next != nil {
		return p.Cash - p.Next.Cost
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
	if cost > g.botSpare(p) || g.putsOffDream(p, cost) || loses*g.botPaydays(p) <= cost {
		option = mendLeave
	}
	return Action{Type: "answer", Option: option}
}
