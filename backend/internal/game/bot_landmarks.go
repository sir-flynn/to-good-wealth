package game

// botPart buys a part of a landmark, before a roll.
func (g *Game) botPart(p *Player) (Action, bool) { return Action{}, false }

// partInPlan is the part that a bot could buy on its last turn, to weigh up with everything else its cash could do.
func (g *Game) partInPlan(p *Player) (a Action, cost int, ok bool) { return Action{}, 0, false }
