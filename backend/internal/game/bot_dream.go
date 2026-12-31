package game

import "slices"

// botsGiveUp is off until quarters count at the end. With landmarks alone a bot without a dream wins 1 to 4% of the time, and whoever has the
// dream with the most stamps would hardly ever win.
const botsGiveUp = false

const (
	botGivesUpFrom   = 10 // stamps short on leaving The Grind, from which a bot plays on without its dream
	botPaydaysAStamp = 3  // that a bot expects each to take
)

// weighDream has a bot decide, as it leaves The Grind, whether its dream is worth going after. It tells nobody.
func (g *Game) weighDream(p *Player) { p.deeds.without = botsGiveUp && g.farFromDream(p) }

// farFromDream reports whether a bot has so many stamps still to find that it might do better without its dream. There is no time for that in
// a short game, where a dream decides nearly everything.
func (g *Game) farFromDream(p *Player) bool {
	return p.Bot && !p.unaware && g.state.Race.Length != raceShort && p.Reserved == 0 && g.stampsShort(p) >= botGivesUpFrom
}

// stampsWanted is how many more stamps a bot is after. One that has given up its dream wants none.
func (g *Game) stampsWanted(p *Player) int {
	if p.deeds.without {
		return 0
	}
	return g.stampsShort(p)
}

// botFavour sees to what its dream asks if it has the money, unless its share would never earn that back.
func (g *Game) botFavour(p *Player, card *Card) int {
	e, _ := p.perk(dreamAsks)
	cost := card.Favour.Costs[favourDo]
	if cost > p.Cash || e.Left.Halves && p.dreamPays()/2*g.paydaysLeft(p) <= cost {
		return favourLeave
	}
	return favourDo
}

// botSeesPlace goes somewhere new for what its dream makes of that, where it is worth the fare. After a dream a stamp by itself brings nothing.
func (g *Game) botSeesPlace(p *Player, card *Card) bool {
	e, i := p.spare(dreamStamps)
	if i < 0 || card.Cost > g.botSpare(p) {
		return false
	}
	return e.Percent == 0 || p.ofBest(e.Percent) > card.Cost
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
