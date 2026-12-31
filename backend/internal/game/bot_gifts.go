package game

import "slices"

// botAmends is how seldom a bot sends something to somebody it has harmed: one time in this many.
const botAmends = 3

// botGifts answers a gift or sends one. Whatever it means to take to court comes first, so by now any grounds it still has are waiting.
func (g *Game) botGifts(p *Player) (Action, bool) {
	for _, gift := range p.Gifts {
		if gift.Answered == "" {
			option := 1
			if g.botKeeps(p, gift) {
				option = 0
			}
			return Action{Type: "receive", Ref: gift.ID, Option: option}, true
		}
	}
	if a, ok := g.botSeat(p); ok {
		return a, true
	}
	return g.botAmendsTo(p)
}

// botKeeps takes anything from somebody it has nothing against, and otherwise only the stamp it needs.
func (g *Game) botKeeps(p *Player, gift Gift) bool {
	aggrieved := slices.ContainsFunc(p.Grounds, func(ground Ground) bool { return ground.ByID == gift.FromID })
	return !aggrieved || gift.Kind == giftWeekend && !g.settled() && !p.hasDream() && g.stampsWanted(p) > 0
}

// botAmendsTo sends something to somebody the bot has harmed: a weekend if they are short of stamps, or something for the garden.
func (g *Game) botAmendsTo(p *Player) (Action, bool) {
	to := g.player(p.jobs.amends)
	if to == nil {
		return Action{}, false
	}
	offers := g.giftOffers(p)
	send := func(kind string) bool {
		return slices.ContainsFunc(offers, func(o GiftOffer) bool {
			return o.ToID == to.ID && o.Kind == kind && o.Cost <= g.botSpare(p) && !g.putsOffDream(p, o.Cost)
		})
	}
	a := Action{Type: "gift", ToID: to.ID}
	switch {
	case !to.hasDream() && g.stampsShort(to) > 0 && send(giftWeekend):
		a.Option, a.Ref = slices.Index(giftKinds, giftWeekend), pick(g, weekendsFor(p, to)).ID
	case send(giftGarden):
		a.Option, a.Ref = slices.Index(giftKinds, giftGarden), pick(g, content().gifts.Ornaments).ID
	default:
		return Action{}, false
	}
	return a, true
}
