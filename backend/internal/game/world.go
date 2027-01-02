package game

import (
	"fmt"
	"slices"
)

// One event a game touches everybody. Its rounds are counted from the first dream or, where that takes longer, from so many rounds after
// somebody first left The Grind.
const (
	worldWaits   = 8
	worldArrives = 3
	worldEnds    = 6

	worldComing = "coming"
	worldOn     = "on"
	worldOver   = "over"

	worldDreamOff = 15 // percent
	worldBill     = 5  // percent of salary, once, in The Grind
	worldPerHotel = 5  // percent of each payday in The Good Life
	worldMostCut  = 30

	kindsToBeReady = 2

	worldSea      = "sea"
	worldMachines = "machines"
	worldCards    = "cards"
)

// worldEvent is what happens to the world, in words. Reach fits after "because".
type worldEvent struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Coming string `json:"coming"`
	On     string `json:"on"`
	Over   string `json:"over"`
	Reach  string `json:"reach"`
	Ready  string `json:"ready"`
	Missed string `json:"missed"` // what would have made its own problem smaller
}

// turnWorld moves the event on at the start of a round.
func (g *Game) turnWorld() {
	s := &g.state
	if s.World == nil && !g.worldDue() { // once begun, it runs its course even if the table plays on
		return
	}
	if s.World == nil {
		e := pick(g, content().world)
		s.World = &World{ID: e.ID, Title: e.Title, Body: e.Coming, Phase: worldComing, Left: worldArrives, Lines: []WorldLine{}, event: e}
		g.log("", e.Coming)
	}
	w := s.World
	w.round++
	w.Left = max(0, w.Left-1)
	switch w.round {
	case worldArrives:
		w.Phase, w.Body, w.Left = worldOn, w.event.On, worldEnds-worldArrives
		g.log("", w.Body)
		g.cheapenDreams()
		g.billEverybody()
	case worldEnds:
		w.Phase, w.Body = worldOver, w.event.Over
		g.log("", w.Body)
	}
}

func (g *Game) worldDue() bool {
	return g.state.Encore == nil && (g.dreamt || g.firstOut > 0 && g.state.Race.Round >= g.firstOut+worldWaits)
}

// cheapenDreams takes something off every dream once the event has arrived and somebody has theirs. It is there to help the others catch up,
// so it waits until there is somebody to catch.
func (g *Game) cheapenDreams() {
	w := g.state.World
	if w == nil || w.round < worldArrives || !g.dreamt || w.DreamOff > 0 {
		return
	}
	w.DreamOff = worldDreamOff
	g.log("", fmt.Sprintf("Dreams nobody has bought cost %d%% less from now on.", w.DreamOff))
}

// eventOnIn tells whether the event will be on once this many more rounds have begun.
func (g *Game) eventOnIn(rounds int) bool {
	w := g.state.World
	return w != nil && w.round+rounds >= worldArrives && w.round+rounds < worldEnds
}

// billEverybody is the one thing the event does to those still in The Grind. It takes only cash they have.
func (g *Game) billEverybody() {
	for _, p := range g.state.Players {
		if p.Ring == ringInner {
			cost := min(p.Cash, g.softened(p, tens(p.Salary*worldBill/100)))
			g.worldTakes(p, cost, "everything costs more this month")
		}
	}
}

// worldCut is what the event takes from a payday in The Good Life, which is more for each hotel. It never pays somebody whose
// things lose money.
func (g *Game) worldCut(p *Player) int {
	if !g.eventOnIn(0) {
		return 0
	}
	cut := max(0, p.OuterIncome) * min(worldMostCut, p.hotels()*worldPerHotel) / 100
	return min(g.softened(p, cut), max(0, p.Finances.Cashflow))
}

func (g *Game) softened(p *Player, cost int) int {
	if g.readyForWorld(p) == "" {
		return cost
	}
	return cost / 2
}

// worldTakes charges a player for the event, and adds it to what it has cost them.
func (g *Game) worldTakes(p *Player, cost int, why string) {
	if cost == 0 {
		return
	}
	w := g.state.World
	p.pay(-cost, w.Title)
	g.log(p.ID, fmt.Sprintf("%s: it cost %s %s.", w.Title, p.Name, pounds(cost)))
	i := slices.IndexFunc(w.Lines, func(l WorldLine) bool { return l.PlayerID == p.ID })
	if i < 0 {
		i = len(w.Lines)
		w.Lines = append(w.Lines, WorldLine{PlayerID: p.ID})
	}
	l := &w.Lines[i]
	l.Cost, l.Why, l.Ready = l.Cost+cost, why, g.readyForWorld(p)
}

// readyForWorld says what a player did that prepared them for this event, if anything.
func (g *Game) readyForWorld(p *Player) string {
	if e, i := p.perk(dreamReady); i >= 0 {
		return e.Lines[0]
	}
	kinds := p.deeds.kinds
	if p.Ring == ringInner {
		kinds = p.kindsOwned()
	}
	ready := map[string]bool{worldSea: p.deeds.fixes > 0, worldMachines: kinds >= kindsToBeReady, worldCards: p.deeds.insuredAny}
	return said(ready[g.state.World.ID], g.state.World.event.Ready)
}

// kindsOwned is how many of property, businesses and shares a player holds today.
func (p *Player) kindsOwned() int {
	seen := map[string]bool{}
	for _, h := range p.Holdings {
		seen[h.Kind] = true
	}
	return len(seen)
}

// reached is the event as somebody counting on a player, for the problem it brings to anybody with a dream and a hotel.
func (g *Game) reached(p *Player) Relying {
	size, why := owesGuests(g, p)
	r := Relying{Group: groupWorld, Name: g.state.World.Title, Size: size, Why: g.state.World.event.Reach + ", and " + why}
	switch ready := g.readyForWorld(p); {
	case r.Size == 1:
	case ready != "":
		r.Size, r.Eased = r.Size-1, ready
	default:
		r.Advice = g.state.World.event.Missed
	}
	return r
}

// dreamPrice is what a dream costs today. Its points always go by the full price.
func (g *Game) dreamPrice(d *Dream) int {
	if g.state.World == nil {
		return d.Price
	}
	return d.Price * (100 - g.state.World.DreamOff) / 100
}

// markDown shows today's prices on the board, for every dream that somebody could still buy.
func (g *Game) markDown() {
	for i := range g.state.Outer {
		space := &g.state.Outer[i]
		if space.Kind != kindDream {
			continue
		}
		d := g.dream(space.DreamID)
		space.Price, d.Now = d.Price, 0
		if today := g.dreamPrice(d); today < d.Price && !g.dreamBought(d.ID) {
			space.Price, d.Now = today, today
		}
	}
}

// dreamBought tells whether everybody who wanted a dream has it. Dreams may be shared.
func (g *Game) dreamBought(id string) bool {
	wanted := func(p *Player) bool { return p.DreamID == id }
	return slices.ContainsFunc(g.state.Players, wanted) &&
		!slices.ContainsFunc(g.state.Players, func(p *Player) bool { return wanted(p) && !p.hasDream() })
}
