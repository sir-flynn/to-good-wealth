package game

// botAffairs answers a card that only The Good Life has: a big deal, a repair or an evening at the casino.
func (g *Game) botAffairs(_ *Player, _ *Card) (Action, bool) { return Action{}, false }
