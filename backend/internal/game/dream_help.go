package game

// What a dream does about prices, repairs and building work, and with presents.
const (
	dreamTrusted  = "trusted"  // to sellers, and to whoever brings a problem
	dreamCovers   = "covers"   // an overrun or an award in court is halved
	dreamCrew     = "crew"     // building work costs less and never overruns
	dreamSurveyed = "surveyed" // every big deal has been
	dreamCheaper  = "cheaper"  // the first problem
	dreamRoofers  = "roofers"  // repairs and snags for nothing
	dreamSellers  = "sellers"  // will go lower
	dreamReady    = "ready"    // for the world event
	dreamSeats    = "seats"    // a present that is free

	// The order of what the roofers have to say.
	roofersMended = 0
	roofersSnag   = 1
	roofersPassed = 2
	roofersSang   = 3
)

// problemCosts is what a problem takes from this player, once their name and their dream have had their say. They do not add up: the
// better one counts.
func (p *Player) problemCosts(cost int) int {
	least := p.givenTime(cost)
	if e, i := p.spare(dreamCheaper); i >= 0 {
		least = min(least, roundTo(cost*(100-int(e.Percent))/100, costStep))
	}
	return least
}

// easeProblem tells what a dream took off a problem. Full is what putting it all right would cost anybody.
func (g *Game) easeProblem(p *Player, card *Card, full int) {
	saved := dreamDeed{saved: full - p.problemCosts(full), onCard: true}
	if _, i := p.spare(dreamCheaper); i >= 0 {
		card.Help = g.dreamActs(p, i, saved)
		p.DreamLife.left[i]--
		return
	}
	if _, i := p.perk(dreamTrusted); i >= 0 && !p.called(nameTrusted) {
		card.Help = g.dreamActs(p, i, saved)
	}
}

// takeCover uses up something that halves a cost, if a player has it: cover that was paid up, or else a good address.
func (g *Game) takeCover(p *Player) bool {
	if p.Cover {
		p.Cover = false
		return true
	}
	_, i := p.spare(dreamCovers)
	if i < 0 {
		return false
	}
	p.DreamLife.left[i]--
	g.dreamActs(p, i, dreamDeed{})
	return true
}

func (p *Player) covered() bool {
	_, i := p.spare(dreamCovers)
	return p.Cover || i >= 0
}

// crewPrice is what building work costs somebody with willing hands.
func (p *Player) crewPrice(cost int) int {
	e, i := p.perk(dreamCrew)
	if i < 0 {
		return cost
	}
	return tens(cost * (100 - int(e.Percent)) / 100)
}

func (g *Game) crewWorked(p *Player, paid int) {
	if e, i := p.perk(dreamCrew); i >= 0 {
		g.dreamActs(p, i, dreamDeed{saved: paid*100/(100-int(e.Percent)) - paid})
	}
}

// roofersMend puts something right for nothing before its owner has heard about it.
func (g *Game) roofersMend(p *Player, h *Holding) bool {
	e, i := p.spare(dreamRoofers)
	if i < 0 {
		return false
	}
	p.DreamLife.left[i]--
	h.putRight()
	g.dreamActs(p, i, dreamDeed{line: e.Lines[roofersMended], fill: []string{"{thing}", h.Name}})
	return true
}

// roofersFix deals with a snag on the day it shows.
func (g *Game) roofersFix(p *Player, card *Card) bool {
	e, i := p.spare(dreamRoofers)
	if i < 0 {
		return false
	}
	p.DreamLife.left[i]--
	card.Help = g.dreamActs(p, i, dreamDeed{line: e.Lines[roofersSnag], fill: []string{"{snag}", g.dealt.snag}, onCard: true})
	return true
}

// roofersCome is the day they stop waiting for something to go wrong. They mend whatever is worst or, if nothing is, make the best of
// what there is better.
func (g *Game) roofersCome(p *Player, i int) {
	l := p.DreamLife
	if e := l.effects[i]; l.left[i] < e.Times {
		return
	}
	var worst, best *Holding
	for j := range p.Holdings {
		h := &p.Holdings[j]
		if h.Kind != kindProperty && h.Kind != kindHotel || h.Works != nil {
			continue
		}
		if h.lost > 0 && (worst == nil || h.lost > worst.lost) {
			worst = h
		}
		if h.lost == 0 && h.Level < topLevel && !h.raised && h.fullPay() > 0 && (best == nil || h.fullPay() > best.fullPay()) {
			best = h
		}
	}
	lines := l.effects[i].Lines
	switch {
	case worst != nil:
		g.roofersMend(p, worst)
	case best != nil:
		l.left[i]--
		adds := tens(best.fullPay() * worksAdd / 100)
		best.Worth = best.value() + adds*paydaysOfWorth
		best.Cashflow += adds
		best.Level++
		best.raised = g.lastLap()
		g.dreamActs(p, i, dreamDeed{line: lines[roofersPassed], fill: []string{"{thing}", best.Name, "{money}", pounds(adds)}})
		g.tellOf(p, *best, Happening{Kind: saysWorksDone, Space: best.Space, Level: best.Level})
	default:
		l.left[i]--
		g.dreamActs(p, i, dreamDeed{line: lines[roofersSang], points: 1})
	}
}

// friendlySeller has a seller go by whose dream it is.
func (g *Game) friendlySeller(p *Player, card *Card) {
	if g.seller == nil {
		return
	}
	if e, i := p.perk(dreamSellers); i >= 0 {
		g.seller.floor = tens(g.seller.floor * (100 - int(e.Percent)) / 100)
		card.Help = g.dreamActs(p, i, dreamDeed{onCard: true})
	}
}

// alreadySurveyed has a big deal looked at before its owner has asked.
func (g *Game) alreadySurveyed(p *Player, card *Card) {
	if _, i := p.perk(dreamSurveyed); i >= 0 {
		found := g.survey()
		card.Approach.Check = &found
		card.Help = g.dreamActs(p, i, dreamDeed{onCard: true})
	}
}

// seatFor is a seat beside one's dad. The first few are good for a name on the day they are given, whatever is done with them.
func (g *Game) seatFor(p, to *Player) {
	if e, i := p.spare(dreamSeats); i >= 0 && !g.settled() {
		p.DreamLife.left[i]--
		g.dreamActs(p, i, dreamDeed{points: e.Points, fill: []string{"{to}", to.Name}})
	}
}

// hideCover has a player go without anything that halves a cost, until what it returns is called. It is for working out what that is worth.
func (p *Player) hideCover() func() {
	cover := p.Cover
	p.Cover = false
	if _, i := p.spare(dreamCovers); i >= 0 {
		left := p.DreamLife.left[i]
		p.DreamLife.left[i] = 0
		return func() { p.Cover, p.DreamLife.left[i] = cover, left }
	}
	return func() { p.Cover = cover }
}
