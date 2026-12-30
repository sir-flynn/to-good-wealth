package game

import "fmt"

// landVenture offers a free stake, or settles the stay at once if somebody holds it.
func (g *Game) landVenture(p *Player, space *Space) {
	card := Card{Kind: kindVenture, Title: space.Label, Place: space.Place, Cashflow: space.Income, OwnerID: space.OwnerID}
	switch space.OwnerID {
	case "":
		card.Body, card.Cost = content().moments["venture"].Body, space.Price
	case p.ID:
		card.Body, card.Taken = content().moments["home"].Body, true
		p.stamp(placeStamp(space.Place))
		g.log(p.ID, fmt.Sprintf("%s stayed at %s, on the house.", p.Name, space.Label))
		g.tell(Happening{Kind: saysStayed, PlayerID: p.ID, HoldingID: stakeID(p.Pos), Space: at(p.Pos)})
	default:
		owner := g.player(space.OwnerID)
		fee := min(space.Price/10, p.Cash)
		p.pay(-fee, "Hotel stay, "+space.Label)
		owner.pay(fee, fmt.Sprintf("%s's stay, %s", p.Name, space.Label))
		p.stamp(placeStamp(space.Place))
		card.Body, card.Cost, card.Taken = content().moments["stay"].Body, fee, true
		g.log(p.ID, fmt.Sprintf("%s stayed at %s and paid %s %s.", p.Name, space.Label, owner.Name, pounds(fee)))
		g.tell(Happening{Kind: saysStayed, PlayerID: p.ID, OtherID: owner.ID, HoldingID: stakeID(p.Pos), Space: at(p.Pos), Amount: fee})
	}
	g.show(p, card)
}

func (g *Game) buyStake(p *Player, card *Card) {
	card.OwnerID = p.ID
	g.holdStake(p, p.Pos)
	p.stamp(placeStamp(card.Place))
	g.log(p.ID, fmt.Sprintf("%s bought a stake in %s.", p.Name, card.Title))
	g.tell(Happening{Kind: saysStakeBought, PlayerID: p.ID, HoldingID: stakeID(p.Pos), Space: at(p.Pos), Amount: card.Cost})
}

// holdStake makes a hotel one of the things a player owns. Its space keeps their name too, for the board.
func (g *Game) holdStake(p *Player, pos int) {
	space := &g.state.Outer[pos]
	space.OwnerID = p.ID
	p.Holdings = append(p.Holdings, Holding{
		ID: stakeID(pos), Kind: kindHotel, Class: kindHotel, Name: space.Label, Price: space.Price, Worth: space.Income * paydaysOfWorth,
		Cashflow: space.Income, Qty: 1, PlaceID: space.Place.ID, Space: at(pos),
	})
	p.refresh()
}

// hotels is how many a player owns today.
func (p *Player) hotels() int {
	n := 0
	for _, h := range p.Holdings {
		if h.Kind == kindHotel {
			n++
		}
	}
	return n
}

// stakeID names the stake in the hotel on a space. Nobody else can hold that one, so it needs no number of its own.
func stakeID(space int) string { return fmt.Sprintf("hotel-%d", space) }

// at is a space of the outer ring for the board to look at.
func at(space int) *int { return &space }
