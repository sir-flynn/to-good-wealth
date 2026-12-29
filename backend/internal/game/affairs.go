package game

// affairs fills a landing that would otherwise ask nothing. Until it does, nothing may call it in place of a card, or the game would stop.
func (g *Game) affairs(_ *Player) {}
