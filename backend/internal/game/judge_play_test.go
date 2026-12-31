package game

import (
	"fmt"
	"testing"
)

// playJudged plays one game to its end, with a way of playing for each seat.
func playJudged(t *testing.T, seed uint64, policies ...policy) *Game {
	t.Helper()
	g := newBotGame(t, seed, len(policies))
	must(t, g.Start("p0"))
	plays := map[string]policy{}
	for i, play := range policies {
		plays[fmt.Sprintf("p%d", i)] = play
	}
	for g.inPlay() && g.state.TurnNo <= len(policies)*simTurnsPerPlayer {
		p := g.player(g.Pending()[0])
		a := ifLent(g, p, plays[p.ID](g, p))
		if err := g.Apply(p.ID, a); err != nil {
			t.Fatalf("seed %d: %+v refused: %v", seed, a, err)
		}
	}
	return g
}

// careless never reads a card. On everything that is judged it does whatever comes first to hand, and otherwise it plays as a bot does. It
// throws the dice of the game, as bots do.
func careless(g *Game, me *Player) Action {
	card := g.state.Card
	if g.state.Phase != phaseCard || g.state.TurnID != me.ID || card.Taken || card.gone() {
		return asBot(g, me)
	}
	roll := g.rng.IntN
	switch {
	case card.asked().waits() && (card.Return != nil || card.doubtful()), card.Repair != nil && card.unanswered(), card.Kind == kindLetter && card.unanswered():
		for {
			a := Action{Type: "answer", Option: roll(2)}
			switch {
			case card.Repair != nil:
				if a.Option = roll(3); card.Repair.Costs[a.Option] <= me.Cash {
					return a
				}
			case card.Kind == kindLetter:
				if card.Publicity.Costs[a.Option] <= me.Cash {
					return a
				}
			case card.Return != nil:
				pays := returnTime
				if me.canPay(card.Return.Tax) {
					pays = returnPay
				}
				return Action{Type: "answer", Option: []int{pays, returnLater}[a.Option]}
			case card.Tax.Costs[a.Option] <= me.Cash:
				return a
			}
		}
	case card.Kind == kindApproach && card.undecided():
		if roll(2) == 0 && card.Cost <= me.Cash {
			return Action{Type: "buy"}
		}
		return Action{Type: "done"}
	case card.Kind == kindProperty || card.Kind == kindBusiness:
		if len(card.Offers) > 0 && roll(2) == 0 {
			return Action{Type: "haggle", Amount: card.Offers[roll(len(card.Offers))]}
		}
		if roll(2) == 0 {
			return reckless(g, me)
		}
		return Action{Type: "done"}
	}
	return asBot(g, me)
}

// careful reads every card as anybody could, by its words, and otherwise plays as a bot does, which misreads one time in three.
func careful(g *Game, me *Player) Action {
	card := g.state.Card
	if g.state.Phase != phaseCard || g.state.TurnID != me.ID || !card.unanswered() {
		return asBot(g, me)
	}
	switch card.Kind {
	case kindLetter:
		if real, _ := trueByWords(card); real && card.Publicity.Costs[answerRight] <= me.Cash {
			return Action{Type: "answer", Option: answerRight}
		}
		return Action{Type: "answer", Option: answerLeave}
	case kindRepair:
		option := mendShows
		if deep, _ := deepByWords(card); deep {
			option = mendCause
		}
		if card.Repair.Costs[option] > me.Cash {
			option = mendLeave
		}
		return Action{Type: "answer", Option: option}
	}
	return asBot(g, me)
}

// mostly plays one way on some cards and another on the rest, in this many out of ten.
func mostly(first, second policy, outOfTen int) policy {
	last, use := "", first
	return func(g *Game, me *Player) Action {
		if c := g.state.Card; g.state.Phase == phaseCard && c.ID != last {
			if last, use = c.ID, second; g.rng.IntN(10) < outOfTen {
				use = first
			}
		}
		if g.state.Phase != phaseCard {
			return asBot(g, me)
		}
		return use(g, me)
	}
}

// saysYes buys everything at the asking price, trusts everybody and pays for every letter and repair in full.
func saysYes(g *Game, me *Player) Action {
	card := g.state.Card
	if g.state.Phase == phaseCard && g.state.TurnID == me.ID && card.unanswered() && (card.Kind == kindLetter || card.Kind == kindRepair) {
		return Action{Type: "answer", Option: payIfAbleTo(card, me)}
	}
	return reckless(g, me)
}

func payIfAbleTo(card *Card, me *Player) int {
	costs := card.Repair
	switch {
	case costs != nil && costs.Costs[mendCause] <= me.Cash:
		return mendCause
	case costs != nil:
		return mendLeave
	case card.Publicity.Costs[answerRight] <= me.Cash:
		return answerRight
	}
	return answerLeave
}
