package game

import "slices"

// dream looks a dream up in the state: the full catalogue in the lobby, the six on the board after that.
func (g *Game) dream(id string) *Dream {
	i := slices.IndexFunc(g.state.Dreams, func(d Dream) bool { return d.ID == id })
	if i < 0 {
		return nil
	}
	return &g.state.Dreams[i]
}

func (g *Game) dreamChosen(id string) bool {
	return slices.ContainsFunc(g.state.Players, func(p *Player) bool { return p.DreamID == id })
}

// fillPlots seats a dream on every plot. Chosen dreams keep the plot they had before; the rest are drawn at random.
func (g *Game) fillPlots(before []Space) {
	spare := newDeck(slices.DeleteFunc(slices.Clone(g.state.Dreams), func(d Dream) bool { return g.dreamChosen(d.ID) }), g.rng)
	for i := range g.state.Outer {
		space := &g.state.Outer[i]
		switch {
		case space.Kind != kindDream:
		case before != nil && g.dreamChosen(before[i].DreamID):
			space.seat(g.dream(before[i].DreamID))
		default:
			d := spare.draw()
			space.seat(&d)
		}
	}
}

func (s *Space) seat(d *Dream) {
	s.Label, s.DreamID, s.Price = d.Name, d.ID, d.Price
}

// unchosenDream picks one already on the board. There are as many plots as players, so somebody new always finds one.
func (g *Game) unchosenDream() string {
	var free []string
	for _, s := range g.state.Outer {
		if s.Kind == kindDream && !g.dreamChosen(s.DreamID) {
			free = append(free, s.DreamID)
		}
	}
	return free[g.rng.IntN(len(free))]
}

// chooseDream gives a player a dream and makes sure it stands on the board. It takes over the plot of the dream they
// gave up if nobody else wants that one, so trying out several dreams only ever changes one plot.
func (g *Game) chooseDream(p *Player, d *Dream) {
	old := p.DreamID
	p.DreamID = d.ID
	if g.plotOf(d.ID) >= 0 {
		return
	}
	plot := g.plotOf(old)
	if g.dreamChosen(old) {
		plot = slices.IndexFunc(g.state.Outer, func(s Space) bool { return s.Kind == kindDream && !g.dreamChosen(s.DreamID) })
	}
	g.state.Outer[plot].seat(d)
	g.replaceVenue(d.ID)
}

func (g *Game) plotOf(dreamID string) int {
	return slices.IndexFunc(g.state.Outer, func(s Space) bool { return s.Kind == kindDream && s.DreamID == dreamID })
}

// seatedDreams are the dreams on the board, in the order of their plots.
func (g *Game) seatedDreams() []Dream {
	var seated []Dream
	for _, s := range g.state.Outer {
		if s.Kind == kindDream {
			seated = append(seated, *g.dream(s.DreamID))
		}
	}
	return seated
}

// hasDream is having bought it. It is not the same as being known: see Player.Fame.
func (p *Player) hasDream() bool { return p.DreamTurn > 0 }
