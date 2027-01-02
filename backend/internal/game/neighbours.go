package game

import "fmt"

// Doing something for less lands on somebody else. The engine picks who, so nobody can aim, and nobody is picked on twice running.

// wouldHarm reports whether this would cost the other player anything today. Somebody with nothing to lose is not named as hurt.
func (g *Game) wouldHarm(kind string, by, victim *Player) bool {
	return g.mayHarm(kind, by, victim) && harmTo(kind, by, victim) > 0
}

// neighbour is who cheap building work would hurt: the owner of the nearest hotel round the ring or, failing that, the next player
// with a property.
func (g *Game) neighbour(p *Player, h *Holding) *Harm {
	from := p.Pos
	if h.Space != nil {
		from = *h.Space
	}
	for steps := range outerSize/2 + 1 {
		for _, pos := range []int{(from + steps) % outerSize, (from - steps + outerSize) % outerSize} {
			owner := g.player(g.state.Outer[pos].OwnerID)
			if !g.wouldHarm(groundWorks, p, owner) {
				continue
			}
			if hotel := owner.holding(stakeID(pos)); hotel != nil {
				return &Harm{PlayerID: owner.ID, HoldingID: hotel.ID, What: fmt.Sprintf("%s has a stake in %s, just next door, and it loses bookings.", owner.Name, hotel.Name)}
			}
		}
	}
	return g.newest(p, groundWorks, kindProperty, "%s owns %s, just next door, and it gets the noise and the dust.")
}

// employer is whose people a business would hire away.
func (g *Game) employer(p *Player) *Harm {
	return g.newest(p, groundStaff, kindBusiness, "%s owns %s, and it loses its best people.")
}

// newest looks round the table from a player for the first who owns one of these, and takes the last they came by.
func (g *Game) newest(p *Player, ground, kind, what string) *Harm {
	at := g.indexOf(p.ID)
	for i := 1; i < len(g.state.Players); i++ {
		other := g.state.Players[(at+i)%len(g.state.Players)]
		if !g.wouldHarm(ground, p, other) {
			continue
		}
		for j := len(other.Holdings) - 1; j >= 0; j-- {
			if h := other.Holdings[j]; h.Kind == kind {
				return &Harm{PlayerID: other.ID, HoldingID: h.ID, What: fmt.Sprintf(what, other.Name, h.Name)}
			}
		}
	}
	return nil
}

// harm carries out what a player was told their way of doing something would do to somebody else.
func (g *Game) harm(p *Player, harm *Harm) {
	if harm == nil {
		return
	}
	victim := g.player(harm.PlayerID)
	if p.Bot && g.rng.IntN(botAmends) == 0 {
		p.jobs.amends = victim.ID
	}
	h, kind := victim.holding(harm.HoldingID), groundWorks
	if h.Kind == kindBusiness {
		kind = groundStaff
	}
	g.wrong(kind, p, victim, h)
}
