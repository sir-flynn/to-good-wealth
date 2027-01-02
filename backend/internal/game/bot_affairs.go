package game

// What a bot expects a big deal to pay, as a percentage of what the seller says, by what it knows. One in three has a snag, a reader
// is right two times in three and a survey 88 times in 100.
const (
	expectsSound    = 87 // from the words alone
	expectsSurveyed = 92 // when the words worried it, and the survey found nothing
)

const (
	botBetsProvocateur = 67 // percent, for the first bet of an evening. The second is half as likely
	botBetsOther       = 10
	botMostBets        = 2

	botLooksAhead = 10 // paydays at least, until the last lap
)

// botAffairs answers the cards that The Good Life deals: a big deal, a company with an offer to make, or an evening at the casino.
func (g *Game) botAffairs(p *Player, card *Card) (Action, bool) {
	switch {
	case card.Casino != nil:
		return g.botCasino(p, card.Casino), true
	case card.Taken || p.Ring != ringOuter:
		return Action{}, false
	case card.Sayso:
		return g.botBigDeal(p, card), true
	case card.Kind == kindCompany:
		if g.mayAccept(p, card, 0) == nil && (card.Effect == effectFloat || g.paysBack(p, card.Cost, card.Cashflow) || g.worthPointsWith(p, p.holding(card.HoldingID), card.Cost, card.Cashflow)) {
			return Action{Type: "buy"}, true
		}
		return Action{Type: "done"}, true
	}
	return Action{}, false
}

// paysBack reports whether something bought today would bring in more than it costs while that still matters, and would not put off a
// dream that is nearly there.
func (g *Game) paysBack(p *Player, cost, cashflow int) bool {
	return cost <= g.botSpare(p) && cashflow*g.paydaysLeft(p) > cost && !g.putsOffDream(p, cost)
}

// paydaysLeft is how many more paydays a bot counts on. The race goes on after its dream, and nobody knows when the flag will be reached, so
// that is a good few even when the dream is near. One that does not know what brings points thinks no further than its dream until it has
// it. Once the flag has been reached there is about one more, and on the last turn none.
func (g *Game) paydaysLeft(p *Player) int {
	c := g.state.Closing
	switch {
	case c != nil && p.hasDream():
		return c.Left - 1
	case c != nil:
		return min(c.Left-1, g.botHorizon(p))
	case p.hasDream():
		return botLooksAhead
	case p.unaware:
		return g.botHorizon(p)
	}
	return max(botLooksAhead, g.botHorizon(p))
}

// botBigDeal reads the words, haggles by the clue, and has a survey done only where the words worry it and the answer would settle it.
func (g *Game) botBigDeal(p *Player, card *Card) Action {
	pass := Action{Type: "done"}
	if card.gone() {
		return pass
	}
	expects, survey := expectsSound, card.Approach.Check
	worried := (g.dealt.snag != "") != g.dealt.misread
	if worried {
		expects = expectsSurveyed // which is what it would think after a good one
	}
	worthIt := func(c *Card, fee int) bool {
		adds := c.Cashflow * expects / 100
		return g.paysBack(p, c.Cost+fee, adds) || g.worthPoints(p, c.Cost+fee, adds, c.standsIn(g.botStands(p, c, adds)))
	}
	fee := 0
	if worried && survey == nil {
		fee = card.Approach.Fee
	}
	if survey != nil && !survey.Clean {
		return pass
	}
	if offer, ok := botOffer(card, g.seller.clue); ok {
		cheaper := *card
		cheaper.reprice(offer)
		if worthIt(&cheaper, fee) {
			return Action{Type: "haggle", Amount: offer}
		}
	}
	switch {
	case !worthIt(card, fee):
		return pass
	case survey == nil && (worried || card.Approach.Fee == 0): // a look that costs nothing is always worth having
		return Action{Type: "check"}
	}
	return Action{Type: "buy", Option: g.botStands(p, card, card.Cashflow*expects/100)}
}

// botCasino plays small and goes home. A provocateur usually has a bet or two, and the rest seldom do. No bot goes there to win a dream.
func (g *Game) botCasino(p *Player, c *CasinoCard) Action {
	home, played, stake := Action{Type: "done"}, CasinoSpins-c.Spins, c.Stakes[0]
	if c.Lesson != "" || played >= botMostBets || c.Most <= 0 || stake > p.Cash || g.putsOffDream(p, stake) {
		return home
	}
	keen := botBetsOther
	if p.Style == styleProvocateur {
		keen = botBetsProvocateur
	}
	if !g.chance(keen / (played + 1)) {
		return home
	}
	return Action{Type: "bet", Option: 0, Qty: 1 + g.rng.IntN(2), Amount: stake}
}
