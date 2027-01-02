package game

import (
	"cmp"
	"fmt"
	"slices"
	"strconv"
)

// The four quarters of The Good Life, one after each payday. Whoever's things in one pay the most runs it.

const (
	quarterCount  = 4
	quarterSpaces = outerSize / quarterCount

	// Where a big deal is to stand, by the option of "buy".
	standsHere = 0
	standsNext = 1
)

// quarterOf is the quarter that a space of the outer ring lies in, from 1.
func quarterOf(space int) int { return space/quarterSpaces + 1 }

// quarterAfter is the one so many further round from another. After the Old Town comes the Harbour.
func quarterAfter(quarter, further int) int { return (quarter-1+further)%quarterCount + 1 }

// layQuarters puts the four on the table as the game starts, with nobody running any of them.
func (g *Game) layQuarters() {
	g.state.Quarters = make([]Quarter, quarterCount)
	for i, name := range content().quarters {
		g.state.Quarters[i] = Quarter{ID: i + 1, Name: name, Strengths: []Strength{}}
	}
}

// settleIn gives something new in The Good Life the quarter it stands in for good: a hotel's own, and otherwise the one its owner stands in or
// the next. It does nothing in The Grind, nor for shares.
func (g *Game) settleIn(p *Player, h *Holding, option int) {
	switch {
	case p.Ring != ringOuter || h.Kind == kindShares:
	case h.Kind == kindHotel:
		h.Quarter = quarterOf(*h.Space)
	default:
		h.Quarter = g.quartersFrom(p)[option]
	}
}

// settleCarried does the same for everything that somebody brings out of The Grind: what pays most goes to the quarter of their dream, and the
// rest one after another round the ring. Things that pay the same go in the order they were bought. What they pay by then is not counted there,
// or whoever had the best job would run them all: only what becomes of them out here is.
func (g *Game) settleCarried(p *Player) {
	var things []*Holding
	for i := range p.Holdings {
		if p.Holdings[i].Kind != kindShares {
			things = append(things, &p.Holdings[i])
		}
	}
	slices.SortStableFunc(things, func(a, b *Holding) int { return cmp.Compare(b.Cashflow, a.Cashflow) })
	home := quarterOf(g.plotOf(p.DreamID))
	for i, h := range things {
		h.Quarter, h.Arrived = quarterAfter(home, i), max(0, h.Cashflow)
	}
}

// quartersFrom is where a big deal could stand: the quarter the player is in, and the next.
func (g *Game) quartersFrom(p *Player) []int {
	here := quarterOf(p.Pos)
	return []int{standsHere: here, standsNext: quarterAfter(here, 1)}
}

// standsIn is the quarter that this option of "buy" would have a big deal stand in, or none for any other card.
func (c *Card) standsIn(option int) int {
	if option < 0 || option >= len(c.Quarters) {
		return 0
	}
	return c.Quarters[option]
}

// countQuarters works out who runs what, after every move and every departure until the final count. Whoever ran one keeps it if they are level.
func (g *Game) countQuarters() {
	if !g.inPlay() || g.state.Encore != nil {
		return
	}
	var changes []change
	for i := range g.state.Quarters {
		q := &g.state.Quarters[i]
		q.Strengths = g.strengthsIn(q.ID)
		was := q.RunnerID
		if q.RunnerID = runs(q.Strengths, was); q.RunnerID != was {
			changes = append(changes, change{q, was})
		}
	}
	g.sayWhoRuns(changes)
}

// strengthsIn is what everybody's things in a quarter pay, strongest first, without those whose things pay nothing.
func (g *Game) strengthsIn(quarter int) []Strength {
	all := []Strength{}
	for _, p := range g.state.Players {
		if pays := g.strengthIn(p, quarter); pays > 0 {
			all = append(all, Strength{PlayerID: p.ID, Pays: pays})
		}
	}
	slices.SortStableFunc(all, func(a, b Strength) int { return cmp.Compare(b.Pays, a.Pays) })
	return all
}

// runs is who runs a quarter with these in it, strongest first. Somebody level with the strongest keeps what they had, and otherwise nobody
// gets it.
func runs(all []Strength, was string) string {
	if len(all) == 0 {
		return ""
	}
	most := all[0].Pays
	if slices.ContainsFunc(all, func(s Strength) bool { return s.PlayerID == was && s.Pays == most }) {
		return was
	}
	if len(all) > 1 && all[1].Pays == most {
		return ""
	}
	return all[0].PlayerID
}

// change is a quarter that is not run by whoever ran it before the move.
type change struct {
	quarter *Quarter
	was     string
}

// sayWhoRuns tells the table about every quarter that changed hands in one move, with a line for each person who gained any from the same one.
func (g *Game) sayWhoRuns(changes []change) {
	for len(changes) > 0 {
		now, was := changes[0].quarter.RunnerID, changes[0].was
		var names []string
		changes = slices.DeleteFunc(changes, func(c change) bool {
			same := c.quarter.RunnerID == now && c.was == was
			if same {
				names = append(names, lowerFirst(c.quarter.Name))
				if now != "" {
					g.tell(Happening{Kind: saysQuarterTaken, PlayerID: now, OtherID: was, Ref: strconv.Itoa(c.quarter.ID)})
				}
			}
			return same
		})
		loser, called := g.player(was), inAList(names)
		switch {
		case now == "":
			g.log("", fmt.Sprintf("Nobody runs %s now.", called))
		case loser != nil:
			g.log(now, fmt.Sprintf("%s took %s from %s.", g.player(now).Name, called, loser.Name))
		default:
			g.log(now, fmt.Sprintf("%s now runs %s.", g.player(now).Name, called))
		}
	}
}

// countsAt is what something would count for in its quarter if it paid this much each payday. What it already paid as it came out of The Grind
// is left out, but never makes it count against its owner while it still pays, or they would do better to sell it. Only something that loses
// money takes away.
func (h *Holding) countsAt(pays int) int { return pays - min(h.Arrived, max(0, pays)) }

// counts is the same as things are, with work that has been paid for and has not stopped.
func (h *Holding) counts() int { return h.countsAt(h.toCome()) }

// countsMore is what paying so much more, or less, would change of that.
func (h *Holding) countsMore(adds int) int { return h.countsAt(h.toCome()+adds) - h.counts() }

// paysIn is what a player's things in a quarter count for there together. It may be below nought.
func (p *Player) paysIn(quarter int) int {
	pays := 0
	for _, h := range p.Holdings {
		if h.Quarter == quarter {
			pays += h.counts()
		}
	}
	return pays
}

// strengthIn is the same as it counts for the quarter, where it is never below nought.
func (g *Game) strengthIn(p *Player, quarter int) int { return max(0, p.paysIn(quarter)) }

// strongestBut is what the strongest of everybody else has in a quarter.
func (g *Game) strongestBut(p *Player, quarter int) int {
	most := 0
	for _, o := range g.state.Players {
		if o.ID != p.ID {
			most = max(most, g.strengthIn(o, quarter))
		}
	}
	return most
}

// runnerOf is who runs a quarter, by id, or nobody.
func (g *Game) runnerOf(quarter int) string {
	if quarter < 1 || quarter > len(g.state.Quarters) {
		return ""
	}
	return g.state.Quarters[quarter-1].RunnerID
}

// needsToWin is how much more a player's things in a quarter would have to pay for them to run it, or nothing if they do or there is no such
// quarter to run.
func (g *Game) needsToWin(p *Player, quarter int) int {
	if quarter < 1 || quarter > len(g.state.Quarters) || g.runnerOf(quarter) == p.ID {
		return 0
	}
	return max(1, g.strongestBut(p, quarter)+1-p.paysIn(quarter))
}

// wouldWin reports whether a player who does not run a quarter would, if their things there paid this much more.
func (g *Game) wouldWin(p *Player, quarter, adds int) bool {
	need := g.needsToWin(p, quarter)
	return need > 0 && adds >= need
}

// wouldLose reports whether a player who runs a quarter would not, if their things there paid this much less.
func (g *Game) wouldLose(p *Player, quarter, less int) bool {
	left := p.paysIn(quarter) - less
	return g.runnerOf(quarter) == p.ID && (left <= 0 || left < g.strongestBut(p, quarter))
}

// inHand is what the quarters somebody runs would bring them today. It is nothing once they have been counted.
func (g *Game) inHand(p *Player) int {
	points := 0
	if !g.inPlay() || g.state.Encore != nil || g.after.opened != nil {
		return 0
	}
	for _, q := range g.state.Quarters {
		if q.RunnerID == p.ID {
			points += g.state.Race.Worth.Quarter
		}
	}
	return points
}
