package game

func (g *Game) moveOuter(p *Player, steps int) {
	p.casinoWait, p.taxWait = max(0, p.casinoWait-1), max(0, p.taxWait-1)
	paid := 0
	for range steps {
		p.Pos = (p.Pos + 1) % outerSize
		if g.state.Outer[p.Pos].Kind == kindPayday {
			paid = g.outerPayday(p)
		}
		if g.dreamInReach(p) {
			break
		}
	}
	if !g.dreamInReach(p) && (g.crazeTurn(p) || g.rowTurn(p, paid)) {
		return
	}
	g.landOuter(p, paid)
}

// dreamInReach is standing in front of one's own dream with enough to buy it, which comes before everything else.
func (g *Game) dreamInReach(p *Player) bool {
	return !p.hasDream() && g.state.Outer[p.Pos].DreamID == p.DreamID && g.canBuyDream(p)
}

// landOuter acts on the space the player stopped at; paid is the latest payday, for a landing on one.
func (g *Game) landOuter(p *Player, paid int) {
	space := &g.state.Outer[p.Pos]
	if p.hasDream() && g.meetPublic(p, space) {
		return
	}
	switch space.Kind {
	case kindPayday:
		if g.offerResidency(p, paid) || g.meet(p, paid) {
			return
		}
		g.affairs(p)
	case kindDeal:
		g.offerBigDeal(p)
	case kindVisit:
		g.visit(p, space)
	case kindVenture:
		g.landVenture(p, space)
	case kindGiving:
		g.offerGiving(p, "founding")
	case kindSetback:
		if !g.post(p) {
			g.affairs(p)
		}
	case kindDream:
		if space.DreamID == p.DreamID && !p.hasDream() {
			g.landDream(p, space)
		} else if !g.post(p) {
			g.affairs(p)
		}
	}
}

func (g *Game) visit(p *Player, space *Space) {
	g.show(p, Card{
		Kind: kindVisit, Title: space.Label, Body: outingBody(*space.Place), Place: space.Place, Cost: g.visitCost(space.Price),
	})
}

// landDream is reaching one's own dream. Whoever is too early may put some of the price down, and need not come back. If they do, it is a
// landing like any other, as there is nothing left to do there until they can buy it.
func (g *Game) landDream(p *Player, space *Space) {
	if p.Reserved > 0 && !g.canBuyDream(p) {
		if g.post(p) {
			return
		}
		if p.hasAffairs() || p.movingAsked() {
			g.affairs(p)
			return
		}
	}
	name, reserve := "dreamReady", g.toReserve(p)
	switch {
	case reserve > 0:
		name = "dreamWaiting"
	case !g.canBuyDream(p):
		name = "dreamReserved"
	}
	card := momentCard(kindDream, name)
	card.Title, card.Cost, card.Reserve = space.Label, g.dreamToPay(p), reserve
	g.show(p, card)
}
