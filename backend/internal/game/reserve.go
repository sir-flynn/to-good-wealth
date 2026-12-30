package game

// buyDream buys a dream that was reserved, from anywhere on the board.
func (g *Game) buyDream(_ *Player) error { return notYet() }

// botReserve buys a reserved dream as soon as it can.
func (g *Game) botReserve(_ *Player) (Action, bool) { return Action{}, false }
