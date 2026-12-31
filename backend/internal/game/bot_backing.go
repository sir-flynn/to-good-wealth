package game

// botBacking is where a bot has its last money stand, going only by what everybody can see.
func (g *Game) botBacking(p *Player) Action { return Action{Type: "done"} }
