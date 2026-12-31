package game

import (
	"slices"
	"strings"
)

// Costs are percentages of what a thing pays each payday, and so is what the work adds to that.
const (
	properCost = 120
	cheapCost  = 70
	worksAdd   = 30
	extendCost = 125 // percent of what the first level costs
	rightCost  = 80  // to put right something that cannot be made any bigger

	growCost = 150 // for a business, with people of its own
	hireCost = 80  // with a rival's
	growAdd  = 50

	properRisk   = 20 // percent chance of overrunning
	cheapRisk    = 50
	extendRisk   = 10 // more
	carefulRisk  = 10 // less, for somebody married to a careful person
	overrunExtra = 50 // percent of what the work cost
	worksPaydays = 2
	topLevel     = 2
	mostProper   = 4 // jobs done properly that anybody will remark on

	waysProper = 0
	waysCheap  = 1
)

// worksContent is what is said as something is done up. {owner} is whose it is and {name} what it is.
type worksContent struct {
	Started []string `json:"started"`
	Done    []string `json:"done"`
	Overran []string `json:"overran"`
	Stopped []string `json:"stopped"`
}

// jobs is what a player has done up so far, and what it did to others.
type jobs struct {
	proper int      // finished, with nothing cut
	amends string   // somebody a bot means to send something to
	mended []string // what has needed repair, by title
}

// atWork reports whether the player has builders in. A job that has stopped keeps nobody busy.
func (p *Player) atWork() bool {
	return slices.ContainsFunc(p.Holdings, func(h Holding) bool { return h.Works != nil && !h.Works.Stopped })
}

// buildersBusy reports whether nobody can be found to work on something today. In the last lap there are builders for everything at once, so
// that somebody with properties can do as much on their last turn as somebody with businesses.
func (g *Game) buildersBusy(p *Player, h *Holding) bool {
	if g.lastLap() {
		return h.Works != nil && !h.Works.Stopped
	}
	return p.atWork()
}

// fullPay is what a thing would pay if there were nothing wrong with it, which is what work on it is priced by. For something that
// loses money it is what other things of the same worth pay.
func (h *Holding) fullPay() int {
	if pays := h.Cashflow + h.lost; pays > 0 {
		return pays
	}
	return h.value() / paydaysOfWorth
}

// spoil takes something off what a thing pays, until it is put right or done up. That puts all of it back.
func (h *Holding) spoil(income, worth int) {
	h.Worth = h.value() - worth
	h.Cashflow -= income
	h.lost, h.lostWorth = h.lost+income, h.lostWorth+worth
}

func (h *Holding) putRight() {
	h.Worth = h.value() + h.lostWorth
	h.Cashflow += h.lost
	h.lost, h.lostWorth, h.RunDown, h.Snag = 0, 0, false, ""
}

// offerWays prices what a player could do with each thing they own. It is only ever open at the start of their own turn.
func (g *Game) offerWays(p *Player) {
	for i := range p.Holdings {
		p.Holdings[i].Ways = g.waysFor(p, &p.Holdings[i])
	}
}

func (g *Game) waysFor(p *Player, h *Holding) []Way {
	switch {
	case p.Ring != ringOuter || p.ID != g.state.TurnID || g.state.Phase != phaseRoll || h.Kind == kindShares || g.buildersBusy(p, h):
		return nil
	case h.raised && !h.onlyToPutRight():
		return nil
	case h.Works != nil:
		return []Way{{Cost: h.Works.Cost, Adds: h.Works.adds}}
	case h.onlyToPutRight():
		return g.waysToPutRight(h)
	case h.Kind == kindBusiness:
		return g.waysToGrow(p, h)
	}
	return g.waysToDoUp(p, h)
}

// onlyToPutRight reports whether there is no making a thing better yet. One with a snag has to be mended first, for money, or whoever
// missed the snag would be no worse off than somebody who read the words.
func (h *Holding) onlyToPutRight() bool { return h.Level >= topLevel || h.Snag != "" }

// waysToPutRight is for something with a snag, or that has been made as good as it can be and then let go.
func (g *Game) waysToPutRight(h *Holding) []Way {
	if h.lost == 0 {
		return nil
	}
	return []Way{{Cost: g.mendCost(tens(h.fullPay() * rightCost / 100)), Adds: h.lost}}
}

func (g *Game) waysToDoUp(p *Player, h *Holding) []Way {
	pays, adds, dearer, riskier := h.fullPay(), tens(h.fullPay()*worksAdd/100), 100, 0
	if adds == 0 {
		return nil
	}
	if h.Level > 0 {
		dearer, riskier = extendCost, extendRisk
	}
	way := func(cost, risk int) Way {
		return Way{Cost: p.crewPrice(tens(pays * cost / 100 * dearer / 100)), Adds: adds + h.lost, Risk: p.riskOf(risk + riskier)}
	}
	ways := []Way{way(properCost, properRisk)}
	if harm := g.neighbour(p, h); harm != nil { // with nobody next door there is no corner to cut
		cheap := way(cheapCost, cheapRisk)
		cheap.Harms = harm
		ways = append(ways, cheap)
	}
	return ways
}

// riskOf is the chance that this player's work overruns, once whoever helps them has been counted.
func (p *Player) riskOf(risk int) int {
	if p.Builder || p.dreamHas(dreamCrew) {
		return 0
	}
	if x := p.spouse(); x != nil && x.is[traitMoney] {
		risk -= carefulRisk
	}
	return max(0, risk)
}

func (g *Game) waysToGrow(p *Player, h *Holding) []Way {
	pays, adds, dearer := h.fullPay(), tens(h.fullPay()*growAdd/100), 100
	if adds == 0 {
		return nil
	}
	if h.Level > 0 {
		dearer = extendCost
	}
	ways := []Way{{Cost: tens(pays * growCost / 100 * dearer / 100), Adds: adds + h.lost}}
	if harm := g.employer(p); harm != nil {
		ways = append(ways, Way{Cost: tens(pays * hireCost / 100 * dearer / 100), Adds: adds + h.lost, Harms: harm})
	}
	return ways
}

// improve does something up or makes a business grow: properly with option 0, for less with 1. It also finishes what has stopped.
func (g *Game) improve(p *Player, holdingID string, option int) error {
	h := p.holding(holdingID)
	switch {
	case p.Ring != ringOuter:
		return refuse("there is no doing things up in The Grind")
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only do things up on your own turn, before rolling")
	case h == nil:
		return refuse("you do not own that")
	case g.buildersBusy(p, h):
		return refuse("you already have builders in, and they do one job at a time")
	}
	ways := g.waysFor(p, h)
	switch {
	case len(ways) == 0:
		return refuse("there is nothing more to be done to that")
	case option < 0 || option >= len(ways):
		return refuse("that way of doing it is not open to you today")
	case ways[option].Cost > p.Cash:
		return refuse("you do not have enough cash")
	}
	way := ways[option]
	h.raised = h.raised || g.lastLap() && !h.onlyToPutRight()
	switch {
	case h.Works != nil:
		g.carryOnWith(p, h)
	case h.Kind == kindBusiness:
		g.grow(p, h, way)
	default:
		g.startWorks(p, h, way, option == waysCheap)
	}
	g.harm(p, way.Harms)
	p.refresh()
	return nil
}

// sayOfWorks puts the owner and the thing into one of the lines about works.
func (g *Game) sayOfWorks(p *Player, h *Holding, lines []string) {
	g.log(p.ID, strings.NewReplacer("{owner}", p.Name, "{name}", h.Name).Replace(pick(g, lines)))
}
