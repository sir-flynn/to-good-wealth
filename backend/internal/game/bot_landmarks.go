package game

// botPart buys a part of a landmark, before a roll, with what is left over once there is nothing better to do up. Whatever it owns earns the
// money back and a landmark never does.
func (g *Game) botPart(p *Player) (Action, bool) {
	a, cost, ok := g.partFor(p)
	if !ok || g.partDelaysDream(p, cost) {
		return Action{}, false
	}
	if _, busy := g.botWorks(p); busy {
		return Action{}, false // on the last turn this is the whole of its plan
	}
	return a, true
}

// partInPlan is the part that a bot could buy on its last turn, to weigh up with everything else its cash could do.
func (g *Game) partInPlan(p *Player) (a Action, cost int, ok bool) {
	if !g.lastLap() {
		return Action{}, 0, false
	}
	return g.partFor(p)
}

// partFor is the part that a bot would choose if it can spare the money: of whichever landmark is nearest to being finished, so that
// everybody has the use of it soonest.
func (g *Game) partFor(p *Player) (Action, int, bool) {
	if p.unaware {
		return Action{}, 0, false
	}
	best, most, cost := "", -1, g.partCost(p)
	for _, l := range g.state.Landmarks {
		if len(l.Parts) > most && g.mayBuild(p, l.ID) == nil {
			best, most = l.ID, len(l.Parts)
		}
	}
	if best == "" || cost > g.botSpare(p) {
		return Action{}, 0, false
	}
	return Action{Type: "buildPart", Ref: best}, cost, true
}

// partDelaysDream tells whether paying this much would have a bot wait for the money for its dream once it has the stamps. Until then the
// money would only lie there.
func (g *Game) partDelaysDream(p *Player, cost int) bool {
	if p.hasDream() || p.deeds.without || g.lastLap() { // on the last turn, botSpare keeps back what a dream within reach needs
		return false
	}
	short := g.stampsShort(p)
	if g.closing() && short > 0 {
		return false // it is too late for the dream
	}
	return p.Cash-cost+short*botPaydaysAStamp*p.Finances.Cashflow < g.dreamToPay(p)
}
