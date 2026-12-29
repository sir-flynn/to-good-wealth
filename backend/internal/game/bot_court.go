package game

// botCourt answers a case, or decides about grounds for one. It comes before anything else, because a case has to be answered first.
func (g *Game) botCourt(_ *Player) (Action, bool) { return Action{}, false }
