package game

import "slices"

// botFavour sees to what its dream asks if it has the money, unless its share would never earn that back.
func (g *Game) botFavour(p *Player, card *Card) int {
	e, _ := p.perk(dreamAsks)
	cost := card.Favour.Costs[favourDo]
	if cost > p.Cash || e.Left.Halves && p.dreamPays()/2*g.paydaysLeft(p) <= cost {
		return favourLeave
	}
	return favourDo
}

// botSellsWell takes an offer over the odds once it has its dream, if it needs the money for its next problem and the thing would not
// bring in as much by the end. Otherwise what it owns is worth more to it than cash.
func (g *Game) botSellsWell(p *Player, card *Card, h Holding) bool {
	return card.Mult > 100 && card.Sale != nil && p.Next != nil && p.Cash < p.Next.Cost && card.Sale.Net > h.Cashflow*g.paydaysLeft(p)
}

// botSeat gives a seat to somebody, while that does its own name good. Anybody with something against it comes first, since a seat is peace.
func (g *Game) botSeat(p *Player) (Action, bool) {
	if _, i := p.spare(dreamSeats); i < 0 || g.settled() {
		return Action{}, false
	}
	var to *Player
	for _, o := range g.giftOffers(p) {
		friend := g.player(o.ToID)
		if o.Kind == giftSeat && (to == nil || slices.ContainsFunc(friend.Grounds, func(gr Ground) bool { return gr.ByID == p.ID })) {
			to = friend
		}
	}
	if to == nil {
		return Action{}, false
	}
	return Action{Type: "gift", ToID: to.ID, Option: slices.Index(giftKinds, giftSeat)}, true
}
