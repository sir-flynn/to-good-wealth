package game

import "slices"

// The three names somebody can have, by their reputation.
const (
	nameDoubted = "doubted"
	nameKnown   = "known"
	nameTrusted = "trusted"

	doubtedBelow = 30
	trustedFrom  = 60
)

// What a name does to a price, in percent of what anybody else would be asked or offered.
const (
	doubtedOffer = 90 // from a buyer
	trustedFloor = 95 // the least that a seller would take
	trustedCost  = 85 // of a problem or a letter, since people give them time
)

// What moves a name before the dream as well as after it. Work done properly, repairs, presents and the court have their own.
const (
	nameGave       = 3
	nameLetter     = 3
	nameLeftLetter = -2
)

// standingWords is what a name is called, and what it does. Seller and Buyer are what those two say on their own cards.
type standingWords struct {
	Title  string   `json:"title"`
	Lines  []string `json:"lines"`
	Seller string   `json:"seller"`
	Buyer  string   `json:"buyer"`
}

func nameFor(reputation int) string {
	switch {
	case reputation < doubtedBelow:
		return nameDoubted
	case reputation >= trustedFrom:
		return nameTrusted
	}
	return nameKnown
}

// called reports whether this is the name a player has. Nobody has one in The Grind.
func (p *Player) called(name string) bool { return p.Standing != nil && p.Standing.Name == name }

// repute is what people make of a player, or nothing for somebody nobody knows.
func (p *Player) repute() int {
	if p.Fame == nil {
		return 0
	}
	return p.Fame.Reputation
}

// adjust moves a reputation, and the name that goes with it.
func (g *Game) adjust(p *Player, change int) {
	p.Fame.Reputation = min(topReputation, max(0, p.Fame.Reputation+change))
	g.nameThem(p)
	if p.Fame.Reputation < doubtedBelow {
		g.forfeit(p)
	}
}

// nameThem keeps a player's name true to their reputation, and tells the board when it has changed.
func (g *Game) nameThem(p *Player) {
	name := nameFor(p.Fame.Reputation)
	if p.called(name) {
		return
	}
	first := p.Standing == nil
	p.Standing = &Standing{Name: name, Lines: slices.Clone(content().standing[name].Lines)}
	if !first {
		g.tell(Happening{Kind: saysNameChanged, PlayerID: p.ID, Result: name})
	}
}

// givenTime is what a problem or a letter costs this player.
func (p *Player) givenTime(cost int) int {
	if p.called(nameTrusted) || p.dreamHas(dreamTrusted) {
		return roundTo(cost*trustedCost/100, costStep)
	}
	return cost
}

// buyerPays is what a buyer in The Good Life offers this player, in percent of what a thing is worth.
func (p *Player) buyerPays(mult int) int {
	if p.called(nameDoubted) {
		return goodLifeMult(mult) * doubtedOffer / 100
	}
	return goodLifeMult(mult)
}

// sellerHasHeard has the seller on the table go by a player's name. Somebody doubted is told the price and no more,
// unless their dream has sellers go lower for them, which they could not do without haggling.
func (g *Game) sellerHasHeard(p *Player, card *Card) {
	switch {
	case g.seller == nil:
	case p.dreamHas(dreamTrusted):
		g.seller.floor = tens(g.seller.floor * trustedFloor / 100)
	case p.called(nameDoubted) && !p.dreamHas(dreamSellers):
		g.seller.floor, card.Offers, card.Seller = card.Price, nil, content().standing[nameDoubted].Seller
	case p.called(nameTrusted):
		g.seller.floor = tens(g.seller.floor * trustedFloor / 100)
	}
	g.friendlySeller(p, card)
}
