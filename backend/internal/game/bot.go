package game

import "slices"

// IdleAction is the neutral move for someone who is away: it keeps the game going and never spends by choice.
func (g *Game) IdleAction(id string) Action {
	switch g.state.Phase {
	case phaseRoll:
		p := g.player(id)
		if p != nil && (p.playedFor() || p.Resting) {
			for _, settle := range []func(*Player) (Action, bool){botTax, botVAT} { // or they would come back to fines for every payday they missed
				if a, ok := settle(p); ok {
					return a
				}
			}
			if p.mustCheckOut() { // or they would come back to living in Britain, and all the tax that they had put off
				return Action{Type: "checkout"}
			}
		}
		if p != nil && p.Ring == ringOuter {
			if s := g.caseToAnswer(p); s != nil {
				return Action{Type: "plead", Ref: s.ID, Option: pleadSilent}
			}
			return Action{Type: "roll", Dice: 2}
		}
		return Action{Type: "roll", Dice: 1}
	case phaseChoose:
		return Action{Type: "choose", Size: sizeSmall}
	}
	return Action{Type: "done"}
}

// BotAction is a sensible next move for a player the game is waiting on. It is always legal and never loops:
// every move either spends, sells, pays a debt down or ends the step.
func (g *Game) BotAction(id string) Action {
	p := g.player(id)
	if p == nil || !g.inPlay() {
		return g.IdleAction(id)
	}
	switch g.state.Phase {
	case phaseRoll:
		for _, decide := range []func(*Player) (Action, bool){g.botCourt, g.botGifts, g.botReserve, g.botPart, g.botWorks, botTax, botVAT} {
			if a, ok := decide(p); ok {
				return a
			}
		}
		if a, ok := g.botCheckOut(p); ok {
			return a
		}
		if a, ok := g.botHobby(p); ok {
			return a
		}
		if a, ok := g.botSelling(p); ok {
			return a
		}
		if a, ok := botRomance(p); ok {
			return a
		}
		if a, ok := botRepayment(p); ok {
			return a
		}
		if a, ok := botRefinance(p); ok && g.lending() {
			return a
		}
		if a, ok := g.botFix(p); ok {
			return a
		}
		if a, ok := botCover(p); ok {
			return a
		}
		if a, ok := botPension(p); ok {
			return a
		}
		if a, ok := g.botTrade(p); ok {
			return a
		}
		return Action{Type: "roll", Dice: g.botDice(p)}
	case phaseChoose:
		if p.Cash >= botBigDealCash {
			return Action{Type: "choose", Size: sizeBig}
		}
		return Action{Type: "choose", Size: sizeSmall}
	}
	if g.state.Card.Kind == kindBacking {
		return g.botBacking(p)
	}
	if a, ok := g.botHonour(p); ok { // once they have rolled, so that their piece stays where it is while the table sees them honoured
		return a
	}
	if a, ok := g.botDinner(p); ok {
		return a
	}
	if g.state.Card.Kind == kindLast {
		return Action{Type: "lastChoice", Option: slices.Index(lastChoices, botLasts[p.Style])}
	}
	if p.ID == g.state.TurnID {
		if a, ok := g.botAffairs(p, g.state.Card); ok {
			return a
		}
	}
	if a, ok := g.botRow(p, g.state.Card); ok {
		return a
	}
	if a, ok := g.botAsked(p, g.state.Card); ok {
		return a
	}
	if a, ok := g.botSale(p, g.state.Card); ok {
		return a
	}
	if a, ok := botRelease(p); ok && g.lending() {
		return a
	}
	if p.ID == g.state.TurnID && g.state.Card.unanswered() {
		switch g.state.Card.Kind {
		case kindCraze:
			return g.botCraze(p, g.state.Card)
		case kindLetter:
			return g.botLetter(p)
		case kindRepair:
			return g.botMend(p)
		case kindCaller:
			return Action{Type: "answer", Option: callerNo}
		}
		return g.botAnswer(p)
	}
	if p.ID == g.state.TurnID && !g.state.Card.Taken {
		return g.botPurchase(p, g.state.Card)
	}
	return Action{Type: "done"}
}

// botDice takes the most dice on offer: more ground means more paydays and a sooner arrival.
func (g *Game) botDice(p *Player) int {
	_, high := diceAllowed(p)
	return high
}
