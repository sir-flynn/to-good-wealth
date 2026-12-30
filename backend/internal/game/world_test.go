package game

import (
	"slices"
	"testing"
)

// eventAt is a table on which this event has reached the start of a round.
func eventAt(t *testing.T, players int, id string, round int) (*Game, *Player) {
	t.Helper()
	g := table(t, players)
	p := known(t, g, styleBuilder)
	g.state.Closing = &Closing{Least: leastRounds, Most: mostRounds, FirstID: p.ID}
	e := content().world[slices.IndexFunc(content().world, func(e worldEvent) bool { return e.ID == id })]
	g.state.World = &World{ID: id, Title: e.Title, Phase: worldComing, Left: worldArrives, Lines: []WorldLine{}, event: e}
	for range round {
		g.turnWorld()
	}
	return g, p
}

func TestTheEventComesAndGoes(t *testing.T) {
	g := table(t, 2)
	g.turnWorld()
	if g.state.World != nil {
		t.Fatal("nothing happens before the first dream")
	}
	p := known(t, g, styleBuilder)
	g.state.Closing = &Closing{Least: leastRounds, Most: mostRounds, FirstID: p.ID}
	var id string
	for i, want := range []struct {
		phase     string
		left, off int
	}{{worldComing, 2, 0}, {worldComing, 1, 0}, {worldOn, 3, worldDreamOff}, {worldOn, 2, worldDreamOff}, {worldOn, 1, worldDreamOff}, {worldOver, 0, worldDreamOff}, {worldOver, 0, worldDreamOff}} {
		g.turnWorld()
		w := g.state.World
		equal(t, "phase", w.Phase, want.phase)
		equal(t, "left", w.Left, want.left)
		equal(t, "off", w.DreamOff, want.off)
		if i == 0 {
			id = w.ID
		}
		equal(t, "one event a game", w.ID, id)
		equal(t, "words", w.Body, map[string]string{worldComing: w.event.Coming, worldOn: w.event.On, worldOver: w.event.Over}[want.phase])
		checkWorld(t, g)
	}
}

func TestEveryEventIsDrawn(t *testing.T) {
	seen := map[string]bool{}
	for range 100 {
		g := table(t, 2)
		g.state.Closing = &Closing{}
		g.rng = freshDice(uint64(len(seen)*100 + len(seen)))
		for range 20 {
			g.state.World = nil
			g.turnWorld()
			seen[g.state.World.ID] = true
		}
	}
	equal(t, "events", len(seen), len(content().world))
}

func TestTheBillInTheGrind(t *testing.T) {
	for _, tc := range []struct {
		id          string
		prepare     func(*Player)
		cash, taken int
	}{
		{worldSea, func(*Player) {}, 5_000, 150},
		{worldSea, func(p *Player) { p.deeds.fixes = 1 }, 5_000, 75},
		{worldSea, func(*Player) {}, 100, 100},
		{worldSea, func(*Player) {}, 0, 0},
		{worldMachines, func(p *Player) { p.Holdings = []Holding{{Kind: kindShares, Qty: 1}, {Kind: kindProperty, Qty: 1}} }, 5_000, 75},
		{worldMachines, func(p *Player) { p.Holdings = []Holding{{Kind: kindShares, Qty: 1}, {Kind: kindShares, Qty: 1}} }, 5_000, 150},
		{worldCards, func(p *Player) { p.deeds.insuredAny = true }, 5_000, 75},
	} {
		g, p := eventAt(t, 2, tc.id, worldArrives-1)
		other := after(g, p)
		tc.prepare(other)
		other.Cash = tc.cash
		g.turnWorld()
		equal(t, tc.id, other.Cash, tc.cash-tc.taken)
		equal(t, "no loan", len(other.Loans), 0)
		equal(t, "nothing on the spot in The Good Life", p.Cash, 0)
		equal(t, "a line only if it cost something", len(g.state.World.Lines), min(1, tc.taken))
		if tc.taken > 0 {
			l := g.state.World.Lines[0]
			equal(t, "line", l, WorldLine{PlayerID: other.ID, Cost: tc.taken, Why: "everything costs more this month", Ready: l.Ready})
		}
		g.turnWorld()
		equal(t, "once", other.Cash, tc.cash-tc.taken)
	}
}

func TestPaydaysDuringTheEvent(t *testing.T) {
	for _, tc := range []struct {
		round, stakes, fixes, want int
	}{
		{worldArrives - 1, 4, 0, 100_000}, {worldArrives, 0, 0, 100_000}, {worldArrives, 1, 0, 95_000}, {worldArrives, 4, 0, 80_000},
		{worldArrives, 6, 0, 70_000}, {worldArrives, 9, 0, 70_000}, {worldArrives, 1, 1, 97_500}, {worldArrives, 9, 1, 85_000}, {worldEnds, 4, 0, 100_000},
	} {
		g, p := eventAt(t, 2, worldSea, tc.round)
		p.deeds.fixes = tc.fixes
		ownHotels(p, tc.stakes)
		p.Pos = 7
		g.moveOuter(p, 1)
		equal(t, "payday", p.Cash, tc.want)
		if lost := 100_000 - tc.want; lost > 0 {
			lines := g.state.World.Lines
			l := lines[slices.IndexFunc(lines, func(l WorldLine) bool { return l.PlayerID == p.ID })]
			equal(t, "cost", l.Cost, lost)
			equal(t, "why", l.Why, "you own "+several(tc.stakes, "hotel", "hotels"))
			equal(t, "what helped", l.Ready != "", tc.fixes > 0)
		}
	}
	g, p := eventAt(t, 2, worldSea, worldArrives)
	other := after(g, p)
	sendOut(other, 0)
	ownHotels(other, 2)
	other.Pos = 7
	g.moveOuter(other, 1)
	equal(t, "with or without a dream", other.Cash, 90_000)
	equal(t, "and the card says what arrived", g.state.Card.Cashflow == 90_000 || g.state.Card.Kind != kindPayday, true)
}

func TestDreamsCostLessFromTheEventOn(t *testing.T) {
	g := dreamTable(t, 2, "starbonne")
	p := known(t, g, styleBuilder)
	other := after(g, p)
	d := g.dream("starbonne")
	g.state.Closing = &Closing{Least: leastRounds, Most: mostRounds, FirstID: p.ID}
	for range worldArrives - 1 {
		g.turnWorld()
	}
	g.takeStock(p.ID)
	equal(t, "not yet", d.Now, 0)
	g.turnWorld()
	g.takeStock(p.ID)
	less := d.Price * 85 / 100
	equal(t, "shown", d.Now, less)
	equal(t, "on the board", g.state.Outer[g.plotOf(d.ID)].Price, less)
	for range worldEnds {
		g.turnWorld()
	}
	sendOut(other, less)
	fillPassport(other, d.Stamps)
	other.Pos = g.plotOf(d.ID) - 1
	g.state.TurnID = other.ID
	g.moveOuter(other, 1)
	equal(t, "to the end", g.state.Card.Cost, less)
	do(t, g, other, Action{Type: "buy"})
	equal(t, "paid", other.Cash, 0)
	equal(t, "points as for any dream", other.score(g).Dream, dreamPoints)
	equal(t, "nobody is left to buy it", d.Now, 0)
	equal(t, "so it is back at its price", g.state.Outer[g.plotOf(d.ID)].Price, d.Price)
	for _, o := range g.state.Dreams {
		equal(t, "the rest are still down", o.Now > 0, o.ID != d.ID)
	}
	g.state.HostID = p.ID
	g.finish()
	must(t, g.Rematch(p.ID))
	if g.state.World != nil || slices.ContainsFunc(g.state.Dreams, func(d Dream) bool { return d.Now > 0 }) || len(g.player(p.ID).Relying) > 0 {
		t.Fatal("a rematch starts afresh")
	}
	checkBoard(t, g)
}

// Whoever can pay today's price stops at their dream, however far the dice would have taken them.
func TestTheLowerPriceIsEnoughToStopFor(t *testing.T) {
	for _, tc := range []struct {
		name  string
		short int
		stops bool
	}{{"exactly today's price", 0, true}, {"a pound less", 1, false}} {
		t.Run(tc.name, func(t *testing.T) {
			g := dreamTable(t, 2, "starbonne")
			p := known(t, g, styleBuilder)
			other, d := after(g, p), g.dream("starbonne")
			g.state.Closing = &Closing{Least: leastRounds, Most: mostRounds, FirstID: p.ID}
			for range worldArrives {
				g.turnWorld()
			}
			plot := g.plotOf(d.ID)
			sendOut(other, g.dreamPrice(d)-tc.short)
			fillPassport(other, d.Stamps)
			other.Pos, g.state.TurnID = plot-1, other.ID
			g.moveOuter(other, 3)
			equal(t, "stopped", other.Pos == plot, tc.stops)
			if tc.stops {
				equal(t, "ready to buy", g.state.Card.Body, content().moments["dreamReady"].Body)
			}
		})
	}
}

func TestTheEventBringsItsOwnProblem(t *testing.T) {
	g, p := eventAt(t, 2, worldMachines, worldArrives)
	ownHotels(p, 5)
	in, _ := firstInLine(p, g.relying(p))
	before := in.Group
	p.landings = 2
	n := g.next(p, g.relying(p))
	equal(t, "coming", n.Group, groupWorld)
	equal(t, "called", n.Name, "The clever machines")
	g.landOuter(p, 0)
	from := g.state.Card.Publicity.Problem
	equal(t, "title", g.state.Card.Title, "What you said in spring")
	equal(t, "size", from.Size, 3)
	equal(t, "why", from.Why, "the clever machines have disappointed everybody, and you own 5 hotels")
	equal(t, "takes nobody's turn", g.next(p, g.relying(p)).Group, before)
	for range problemEvery {
		g.landOuter(p, 0)
	}
	equal(t, "once", g.state.Card.Publicity.Problem.Group, before)
}

func TestHowBigTheEventIsForSomebody(t *testing.T) {
	g, p := eventAt(t, 2, worldSea, worldArrives)
	for _, tc := range []struct {
		stakes, fixes, want int
		eased               bool
	}{{1, 0, 1, false}, {1, 1, 1, false}, {3, 0, 2, false}, {3, 1, 1, true}, {5, 1, 2, true}, {9, 0, 3, false}} {
		p.deeds.fixes = tc.fixes
		ownHotels(p, tc.stakes)
		r := g.reached(p)
		equal(t, "size", r.Size, tc.want)
		equal(t, "eased", r.Eased != "", tc.eased)
		equal(t, "told how it could have been", r.Advice != "", tc.stakes >= 3 && !tc.eased)
	}
}

func TestTheEventsProblemIsForHotelOwners(t *testing.T) {
	g, p := eventAt(t, 2, worldSea, worldArrives)
	p.deeds.homes = 5
	for _, landings := range []int{0, 1, 2} {
		p.landings = landings
		equal(t, "foretold", g.next(p, g.relying(p)).Group, groupTenants)
	}
	g.landOuter(p, 0)
	equal(t, "somebody with no hotels meets whoever is next", g.state.Card.Publicity.Problem.Group, groupTenants)
}

// What is said to be coming has to be right about an event that starts or ends in between.
func TestWhatIsComingKnowsWhenTheEventIs(t *testing.T) {
	for _, tc := range []struct {
		round, landings int
		rolled, event   bool
	}{
		{worldArrives - 2, 2, false, false}, // this turn, two rounds early
		{worldArrives - 1, 2, false, false}, // this turn, a round early
		{worldArrives - 1, 2, true, true},   // the next turn, once it has arrived
		{worldArrives - 1, 1, false, true},  // the turn after this one
		{worldEnds - 1, 2, false, true},     // this turn, the last of it
		{worldEnds - 1, 1, false, false},    // the turn after, too late
		{worldEnds, 2, false, false},
	} {
		g, p := eventAt(t, 2, worldCards, tc.round)
		p.landings = tc.landings
		ownHotels(p, 1)
		g.state.Phase = phaseRoll
		if tc.rolled {
			g.state.Phase, p.landings = phaseCard, tc.landings
		}
		equal(t, "the event", g.next(p, g.relying(p)).Group == groupWorld, tc.event)
	}
}

func TestTheEventNeverPaysSomebodyWhoIsLosingMoney(t *testing.T) {
	g, p := eventAt(t, 2, worldSea, worldArrives)
	sendOut(p, 200_000)
	g.state.World.Lines = []WorldLine{} // what it cost them in The Grind
	p.Holdings = []Holding{{ID: "pit", Kind: kindProperty, Name: "A money pit", Cashflow: -160_000, Qty: 1, Plot: at(0)}}
	ownHotels(p, 1)
	equal(t, "payday", p.OuterIncome, -60_000)
	equal(t, "what the event takes", g.worldCut(p), 0)
	equal(t, "what they get", g.outerPayday(p), -60_000)
	equal(t, "cash", p.Cash, 140_000)
	equal(t, "nothing said about it", len(g.state.World.Lines), 0)
}
