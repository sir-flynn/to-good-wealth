package game

func (g *Game) moveOuter(p *Player, steps int) {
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
	if !g.dreamInReach(p) && g.crazeTurn(p) {
		return
	}
	g.landOuter(p, paid)
}

// dreamInReach is standing in front of one's own dream with enough to buy it, which comes before everything else.
func (g *Game) dreamInReach(p *Player) bool {
	return !p.hasDream() && g.state.Outer[p.Pos].DreamID == p.DreamID && g.canBuyDream(p)
}

func (g *Game) canBuyDream(p *Player) bool {
	d := g.dream(p.DreamID)
	return p.Cash >= g.dreamPrice(d) && len(p.Stamps) >= d.Stamps
}

// landOuter acts on the space the player stopped at; paid is the latest payday, for a landing on one.
func (g *Game) landOuter(p *Player, paid int) {
	space := &g.state.Outer[p.Pos]
	if p.hasDream() {
		g.meetPublic(p, space)
		return
	}
	switch space.Kind {
	case kindPayday:
		if g.offerResidency(p, paid) || g.meet(p, paid) {
			return
		}
		card := momentCard(kindPayday, "goodPayday")
		if paid < 0 {
			card = momentCard(kindPayday, "shortPayday")
		}
		card.Cashflow = paid
		g.show(p, card)
	case kindVisit:
		g.show(p, Card{
			Kind: kindVisit, Title: space.Label, Body: outingBody(*space.Place), Place: space.Place, Cost: space.Price,
		})
	case kindVenture:
		g.landVenture(p, space)
	case kindGiving:
		g.offerGiving(p, "founding")
	case kindSetback:
		if !g.post(p) {
			g.show(p, momentCard(kindLetter, "quietPost"))
		}
	case kindDream:
		if space.DreamID == p.DreamID || !g.post(p) {
			g.landDream(p, space)
		}
	}
}

func (g *Game) landDream(p *Player, space *Space) {
	name := "dreamOther"
	if space.DreamID == p.DreamID {
		name = "dreamWaiting"
		if g.canBuyDream(p) {
			name = "dreamReady"
		}
	}
	card := momentCard(kindDream, name)
	card.Title, card.Cost = space.Label, space.Price
	g.show(p, card)
}
