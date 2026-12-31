package game

// botHobbyAnswer joins whatever a month's spare money would pay for, and borrows the kit.
func botHobbyAnswer(p *Player, h *HobbyCard) int {
	if h.All <= p.Finances.Cashflow && p.Cash-h.Join >= botReserve(p) {
		return hobbyJoin
	}
	return hobbyNo
}

// botHobby gives up a hobby that has given all it has to give, unless it pays for itself, or one that is all that keeps the bot in The
// Grind. With wings, it flies for a stamp that its dream needs.
func (g *Game) botHobby(p *Player) (Action, bool) {
	if p.Ring == ringOuter {
		return g.botFlight(p)
	}
	h := p.Hobby
	if h == nil {
		return Action{}, false
	}
	f := p.Finances
	stuck := f.Passive <= f.Expenses && f.Passive > f.Expenses-p.hobbyBill()
	return Action{Type: "giveUp"}, stuck || h.Done && p.hobbyDrain() > 0
}

func (g *Game) botFlight(p *Player) (Action, bool) {
	if !p.knows(learntWings) || p.livesAbroad() || g.stampsWanted(p) == 0 {
		return Action{}, false
	}
	for pos := range g.state.Outer {
		s := &g.state.Outer[pos]
		if s.Kind == kindVisit && g.visitCost(s.Price) <= p.Cash && !p.hasStamp(s.Label) {
			return Action{Type: "fly", Option: pos}, true
		}
	}
	return Action{}, false
}
