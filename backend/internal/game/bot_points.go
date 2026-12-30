package game

import (
	"cmp"
	"slices"
)

const (
	botRungPaydays = 1  // the most of its best paydays that a bot gives for five points, before the last lap
	botPlansFor    = 14 // things at most that a bot weighs up together on its last turn. Few ever own as many
)

// climbed is how far up the ladder an empire that pays this much has come, in hundredths of a rung.
func climbed(pays int) int {
	n, from := rungsAt(pays), 0
	if n == len(rungs) {
		return n * 100
	}
	if n > 0 {
		from = rungs[n-1]
	}
	return n*100 + max(0, pays-from)*100/(rungs[n]-from)
}

// empireToCome is what a player's empire pays once the work they have paid for is done, as the final count will take it to be.
func (p *Player) empireToCome() int {
	pays := p.empire()
	for _, h := range p.Holdings {
		if h.Works != nil && !h.Works.Stopped {
			pays += h.Works.adds
		}
	}
	return pays
}

// worthPoints reports whether a bot would buy something for the points it brings, whatever it earns. Before the last lap part of the way
// to a rung counts too. In the last lap only a whole one does, and money is good for nothing else.
func (g *Game) worthPoints(p *Player, cost, adds int) bool {
	if p.unaware || p.Ring != ringOuter || cost > g.botSpare(p) || g.putsOffDream(p, cost) {
		return false
	}
	has := p.empireToCome()
	if g.lastLap() {
		return rungsAt(has+adds) > rungsAt(has)
	}
	return cost*100 <= (climbed(has+adds)-climbed(has))*p.Scale*botRungPaydays
}

// job is one thing that could go up a level today.
type job struct {
	action     Action
	cost, adds int
}

// lastJobs is what a bot does before it rolls for the last time: whatever climbs the most rungs for the cash it has, and of those the
// cheapest. Several small things may make a rung together that none makes alone.
func (g *Game) lastJobs(p *Player) []job {
	var open []job
	for i := range p.Holdings {
		h := &p.Holdings[i]
		ways := g.waysFor(p, h)
		if len(ways) == 0 {
			continue
		}
		option := len(ways) - 1 // the cheapest, which adds as much as any
		open = append(open, job{Action{Type: "improve", HoldingID: h.ID, Option: option}, ways[option].Cost, ways[option].Adds})
	}
	slices.SortStableFunc(open, func(a, b job) int { return cmp.Compare(b.adds*a.cost, a.adds*b.cost) })
	return cheapestClimb(open[:min(len(open), botPlansFor)], p.empireToCome(), g.botSpare(p))
}

func cheapestClimb(open []job, has, cash int) []job {
	best, most, least := 0, rungsAt(has), 0
	for set := 1; set < 1<<len(open); set++ {
		cost, pays := 0, has
		for i, j := range open {
			if set&(1<<i) != 0 {
				cost, pays = cost+j.cost, pays+j.adds
			}
		}
		if n := rungsAt(pays); cost <= cash && (n > most || n == most && best != 0 && cost < least) {
			best, most, least = set, n, cost
		}
	}
	var chosen []job
	for i, j := range open {
		if best&(1<<i) != 0 {
			chosen = append(chosen, j)
		}
	}
	return chosen
}

// hopesForDream tells whether a bot on its last turn may still get to its dream, with the money for it, by this roll.
func (g *Game) hopesForDream(p *Player) bool {
	steps := (g.plotOf(p.DreamID)-p.Pos+outerSize-1)%outerSize + 1
	return !p.hasDream() && g.stampsShort(p) == 0 && p.Cash >= g.dreamToPay(p) && steps <= 6*g.botDice(p)
}
