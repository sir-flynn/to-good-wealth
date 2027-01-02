package game

import "fmt"

// reserveShare is how much of the price a player may put down on a dream that is still too dear: one part in this many.
const reserveShare = 10

// dreamToPay is what a player still has to find for their dream today, after what they have put down on it.
func (g *Game) dreamToPay(p *Player) int {
	return max(0, g.dreamPrice(g.dream(p.DreamID))-p.Reserved)
}

func (g *Game) canBuyDream(p *Player) bool {
	return p.Cash >= g.dreamToPay(p) && g.stampsShort(p) == 0
}

// toReserve is what a player who has reached their dream too early may put down on it, once.
func (g *Game) toReserve(p *Player) int {
	if p.Reserved > 0 || g.canBuyDream(p) {
		return 0
	}
	return g.dreamPrice(g.dream(p.DreamID)) / reserveShare
}

// reserve puts money down on the dream on the table. That it is theirs, and that they can pay, has been checked.
func (g *Game) reserve(p *Player, card *Card) {
	p.Reserved = card.Reserve
	p.pay(-p.Reserved, "Put down on "+card.Title)
	card.Reserve, card.Cost, card.Body = 0, g.dreamToPay(p), content().moments["dreamReserved"].Body
	g.log(p.ID, fmt.Sprintf("%s put down %s on %s.", p.Name, pounds(p.Reserved), card.Title))
	g.tell(Happening{Kind: saysDreamReserved, PlayerID: p.ID, Space: at(p.Pos), Amount: p.Reserved})
}

// buyDream buys a dream that was reserved, from anywhere on the board.
func (g *Game) buyDream(p *Player) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only do that on your own turn, before rolling")
	case p.hasDream():
		return refuse("you already have your dream")
	case p.Reserved == 0:
		return refuse("reserve your dream first, or go there to buy it")
	case g.stampsShort(p) > 0:
		return refuse("you need more stamps in your passport first")
	case p.Cash < g.dreamToPay(p):
		return refuse("you do not have enough cash")
	}
	rest := g.dreamToPay(p)
	p.pay(-rest, g.dream(p.DreamID).Name)
	g.dreamCome(p, rest)
	g.beginDream(p)
	return nil
}

// botReserve buys a reserved dream as soon as it can.
func (g *Game) botReserve(p *Player) (Action, bool) {
	return Action{Type: "buyDream"}, p.Reserved > 0 && !p.hasDream() && g.canBuyDream(p)
}
