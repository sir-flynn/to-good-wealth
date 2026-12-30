//go:build balance

package game

import "testing"

// buysEveryDeal takes any big deal it can pay for at the price asked, and never reads a word of it.
func buysEveryDeal(g *Game, me *Player) Action {
	if card := g.state.Card; g.state.Phase == phaseCard && g.state.TurnID == me.ID && card.Sayso && !card.Taken && card.Cost <= me.Cash {
		return Action{Type: "buy"}
	}
	return asBot(g, me)
}

// buysNoDeal walks away from every one of them.
func buysNoDeal(g *Game, me *Player) Action {
	if card := g.state.Card; g.state.Phase == phaseCard && g.state.TurnID == me.ID && card.Sayso && !card.Taken {
		return Action{Type: "done"}
	}
	return asBot(g, me)
}

// readsWell is a bot that never takes the words the wrong way.
func readsWell(g *Game, me *Player) Action {
	g.dealt.misread = false
	return asBot(g, me)
}

// playsTheWheel bets the most it can on every spin of every evening, and leaves nothing on the table that it may bet. Without a kind of
// bet, it never plays.
func playsTheWheel(option int) policy {
	return func(g *Game, me *Player) Action {
		if g.state.Phase != phaseCard || g.state.Card.Casino == nil || g.state.TurnID != me.ID {
			return asBot(g, me)
		}
		c := g.state.Card.Casino
		if option < 0 || c.Lesson != "" || c.Spins == 0 || c.Most <= 0 {
			return Action{Type: "done"}
		}
		most := 0
		for _, stake := range c.Stakes {
			if stake <= me.Cash {
				most = stake
			}
		}
		if most = max(most, c.Table); most == 0 {
			return Action{Type: "done"}
		}
		return Action{Type: "bet", Option: option, Qty: 1, Amount: most}
	}
}

// fromBothSeats is how often the first policy beats the second, in percent, over this many games from each seat. The seats are not alike: two
// bots that play the same way win 53% and 47%, perhaps because fame prefers the seat of a person.
func fromBothSeats(t *testing.T, games int, a, b policy) float64 {
	t.Helper()
	return (contest(t, games, a, b)[0].winRate() + contest(t, games, b, a)[1].winRate()) / 2
}

// TestHowAffairsAreBestPlayed only measures. The figures to aim for are settled once all of The Good Life is in.
func TestHowAffairsAreBestPlayed(t *testing.T) {
	const games = 2_000
	never := playsTheWheel(-1)
	for _, tc := range []struct {
		name string
		a, b policy
	}{
		{"a bot against itself", asBot, asBot},
		{"reading every deal rightly against buying every deal", readsWell, buysEveryDeal},
		{"reading every deal rightly against buying none", readsWell, buysNoDeal},
		{"the most on half at every spin against never playing", playsTheWheel(0), never},
		{"the most on a dozen against never playing", playsTheWheel(1), never},
		{"the most on one number against never playing", playsTheWheel(2), never},
	} {
		t.Run(tc.name, func(t *testing.T) {
			t.Parallel()
			t.Logf("%s: won %.1f%%, give or take 1.6", tc.name, fromBothSeats(t, games, tc.a, tc.b))
		})
	}
}

// TestWhatAffairsBringInAWholeGame only measures how often each kind of card comes before a player has their dream, and who could pay.
func TestWhatAffairsBringInAWholeGame(t *testing.T) {
	const games = 150
	for _, players := range []int{2, 4, 6} {
		cards, seats, deals, within, bought, snags, house := map[string]int{}, 0, 0, 0, 0, 0, 0
		for seed := range uint64(games) {
			last, taken := "", ""
			var ended *Game
			playBotsWith(t, seed, players, func(g *Game) {
				ended = g
				card := g.state.Card
				if card == nil || current(g).Ring != ringOuter || current(g).hasDream() {
					return
				}
				if card.ID != last {
					last = card.ID
					cards[card.Kind]++
					if card.Sayso {
						deals++
						if card.Cost <= current(g).Cash {
							within++
						}
					}
				}
				if card.Sayso && card.Taken && card.ID != taken {
					taken = card.ID
					bought++
					if card.Snag != "" {
						snags++
					}
				}
			})
			house += ended.state.House
			for _, p := range ended.state.Players {
				if p.Ring == ringOuter {
					seats++
				}
			}
		}
		t.Logf("%d players: %.1f big deals each, %d%% within reach, %d%% bought, %d%% of those with a snag; the casino made %s a game; cards %v",
			players, float64(deals)/float64(seats), within*100/deals, bought*100/deals, snags*100/max(1, bought), pounds(house/games), cards)
	}
}
