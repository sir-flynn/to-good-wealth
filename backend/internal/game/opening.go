package game

// openTheQuarters opens them one by one at the final count, from the Harbour round, with everybody's last money. From then on they are points.
func (g *Game) openTheQuarters() []Opened { return nil }

// quartersWon is how many of the opened quarters a player runs. There are none before the final count.
func (g *Game) quartersWon(p *Player) int { return 0 }
