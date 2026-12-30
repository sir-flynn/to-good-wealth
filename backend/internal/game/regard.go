package game

// regard moves what people think of a player for something they did. What somebody does before they are known is kept, and counts on the
// day that they are.
func (g *Game) regard(p *Player, change int) {
	if p.Fame == nil {
		p.jobs.goodName += change
		return
	}
	if change > 0 && p.Fame.Reputation >= hardToImprove {
		change = (change + 1) / 2
	}
	p.Fame.adjust(change)
}
