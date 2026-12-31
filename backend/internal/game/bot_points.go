package game

import (
	"cmp"
	"slices"
)

const (
	botRungPaydays = 1  // the most of its best paydays that a bot gives for five points, before the last lap
	botPlansFor    = 10 // jobs at most that a bot weighs up together on its last turn, besides a part of a landmark. Few ever own as many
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
		pays += h.toCome() - h.Cashflow
	}
	return pays
}

// toCome is what something pays each payday, with work that has been paid for and has not stopped.
func (h *Holding) toCome() int {
	if h.Works != nil && !h.Works.Stopped {
		return h.Cashflow + h.Works.Adds
	}
	return h.Cashflow
}

// worthPoints reports whether a bot would buy something for the points it brings, whatever it earns. Before the last lap part of the way
// to a rung counts too. In the last lap only a whole one does, and money is good for nothing else. Winning the quarter it stands in is worth
// as many rungs as bring the same at any time, although nobody has those points until the end.
func (g *Game) worthPoints(p *Player, cost, adds, quarter int) bool {
	return g.worthPointsIf(p, cost, adds, g.wouldWin(p, quarter, adds))
}

// worthPointsWith is the same for making something better that a player owns.
func (g *Game) worthPointsWith(p *Player, h *Holding, cost, adds int) bool {
	return g.worthPointsIf(p, cost, adds, g.winsWith(p, h, adds))
}

func (g *Game) worthPointsIf(p *Player, cost, adds int, winsQuarter bool) bool {
	if p.unaware || p.Ring != ringOuter || cost > g.botSpare(p) || g.putsOffDream(p, cost) {
		return false
	}
	has, wins := p.empireToCome(), 0
	if winsQuarter {
		wins = g.state.Race.Worth.Quarter * 100 / rungPoints
	}
	if g.lastLap() {
		return wins > 0 || rungsAt(has+adds) > rungsAt(has)
	}
	return cost*100 <= (climbed(has+adds)-climbed(has)+wins)*p.Scale*botRungPaydays
}

// job is one thing that could go up a level today, or a part of a landmark.
type job struct {
	action     Action
	cost, adds int
	quarter    int // where it adds that
	uncounted  int // of what it adds, what does not count there
	points     int // for the thing itself, whatever it adds
}

// lastJobs is what a bot does before it rolls for the last time: whatever brings the most points for the cash it has, from rungs, quarters and
// one part of a landmark, and of those the cheapest. Several small things may win together what none wins alone.
func (g *Game) lastJobs(p *Player) []job {
	var open []job
	for i := range p.Holdings {
		h := &p.Holdings[i]
		ways := g.waysFor(p, h)
		if len(ways) == 0 {
			continue
		}
		option := len(ways) - 1 // the cheapest, which adds as much as any
		open = append(open, job{action: Action{Type: "improve", HoldingID: h.ID, Option: option}, cost: ways[option].Cost, adds: ways[option].Adds, quarter: h.Quarter, uncounted: ways[option].Adds - h.countsMore(ways[option].Adds)})
	}
	slices.SortStableFunc(open, func(a, b job) int { return cmp.Compare(b.adds*a.cost, a.adds*b.cost) })
	open = open[:min(len(open), botPlansFor)]
	if a, cost, ok := g.partInPlan(p); ok {
		open = append(open, job{action: a, cost: cost, points: partPoints})
	}
	var needs quarterNeeds
	for q := range needs {
		needs[q] = g.needsToWin(p, q+1)
	}
	return cheapestClimb(open, p.empireToCome(), g.botSpare(p), needs, g.state.Race.Worth.Quarter)
}

// quarterNeeds is how much more somebody's things in each quarter would have to pay for them to run it, or nothing where they do.
type quarterNeeds [quarterCount]int

// won is how many quarters more they would run with this much added in each.
func (needs quarterNeeds) won(adds [quarterCount]int) int {
	n := 0
	for q, need := range needs {
		if need > 0 && adds[q] >= need {
			n++
		}
	}
	return n
}

func cheapestClimb(open []job, has, cash int, needs quarterNeeds, aQuarter int) []job {
	best, most, least := 0, rungsAt(has)*rungPoints, 0
	for set := 1; set < 1<<len(open); set++ {
		cost, pays, points, adds := 0, has, 0, [quarterCount]int{}
		for i, j := range open {
			if set&(1<<i) != 0 {
				cost, pays, points = cost+j.cost, pays+j.adds, points+j.points
				if j.quarter > 0 {
					adds[j.quarter-1] += j.adds - j.uncounted
				}
			}
		}
		if n := rungsAt(pays)*rungPoints + needs.won(adds)*aQuarter + points; cost <= cash && (n > most || n == most && best != 0 && cost < least) {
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
