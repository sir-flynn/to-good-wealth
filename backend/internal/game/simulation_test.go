package game

import (
	"fmt"
	"maps"
	"math"
	"math/rand/v2"
	"slices"
	"testing"
)

const (
	simGames          = 600
	simGamesPerSeat   = 200 // with half as many, fair seats at a table of six looked unfair one time in seventy
	simTurnsPerPlayer = 200 // a game still going after this counts as stalled
)

// terms are what a dream asks for. Dreams on the same terms are equally hard, and any one dream is picked too rarely
// to measure, so fairness is judged by terms.
type terms struct{ price, stamps int }

func termsOf(d Dream) terms { return terms{d.Price, d.Stamps} }

// pickByTerms draws the terms first, so each is tried equally often however many dreams share them.
func pickByTerms(g *Game) Dream {
	byTerms := map[terms][]Dream{}
	var order []terms
	for _, d := range g.state.Dreams {
		if byTerms[termsOf(d)] == nil {
			order = append(order, termsOf(d))
		}
		byTerms[termsOf(d)] = append(byTerms[termsOf(d)], d)
	}
	dreams := byTerms[order[g.rng.IntN(len(order))]]
	return dreams[g.rng.IntN(len(dreams))]
}

type simResult struct {
	won            bool
	rounds         int
	turnsPerPlayer int // with the second turns that some have
	winningTerms   terms
	winningSeat    int
	winnerID       string
	firstWon       bool // the first to their dream also had the most points
	dreams         int
	styles         []string
	reputations    []int
	married        int
	picks          map[terms]int
	escapeTurns    []int
	crazes         []string // how each fifteen minutes of fame ended, or "" for one cut off by the end of the game
}

func newBotGame(t *testing.T, seed uint64, players int) *Game {
	t.Helper()
	g := New("SIMS", rand.New(rand.NewPCG(seed, 7)))
	g.GiveHonours(honourDice(seed)) // as every room does
	g.GiveDinners(dinnerDice(seed))
	must(t, g.AddPlayer("p0", "Host", false))
	for i := 1; i < players; i++ {
		must(t, g.AddPlayer(fmt.Sprintf("p%d", i), fmt.Sprintf("Bot %d", i), true))
	}
	return g
}

func playBots(t *testing.T, seed uint64, players int) simResult {
	t.Helper()
	return playBotsWith(t, seed, players, func(*Game) {})
}

// playBotsWith looks at the game before every move, and may change it.
func playBotsWith(t *testing.T, seed uint64, players int, look func(*Game)) simResult {
	t.Helper()
	g := newBotGame(t, seed, players)
	res := simResult{picks: map[terms]int{}}
	for _, p := range g.state.Players {
		d := pickByTerms(g)
		must(t, g.SetDream(p.ID, d.ID))
		res.picks[termsOf(d)]++
	}
	must(t, g.Start("p0"))
	escaped, famous := map[string]bool{}, map[*Craze]bool{}
	for g.inPlay() && g.state.TurnNo <= players*simTurnsPerPlayer {
		look(g)
		id := g.Pending()[0]
		a := g.BotAction(id)
		if err := g.Apply(id, a); err != nil {
			t.Fatalf("seed %d: bot move %+v refused: %v", seed, a, err)
		}
		if p := g.player(id); p.Ring == ringOuter && !escaped[id] {
			escaped[id] = true
			res.escapeTurns = append(res.escapeTurns, g.state.TurnNo/players)
		}
		if x := g.player(id).Craze; x != nil {
			famous[x] = true
		}
	}
	for x := range famous {
		res.crazes = append(res.crazes, x.Ended)
	}
	res.rounds, res.turnsPerPlayer = g.state.Race.Round, g.state.TurnNo/players
	if g.state.Phase == phaseOver {
		res.won, res.winningTerms = true, termsOf(*g.dream(g.player(g.state.WinnerID).DreamID))
		res.winningSeat, res.winnerID = g.indexOf(g.state.WinnerID), g.state.WinnerID
		res.dreams = 0
		first := 0
		for _, p := range g.state.Players {
			if p.spouse() != nil {
				res.married++
			}
			if !p.hasDream() {
				continue
			}
			res.dreams++
			res.styles = append(res.styles, p.Fame.Style)
			res.reputations = append(res.reputations, p.Fame.Reputation)
			if first == 0 || p.DreamTurn < first {
				first, res.firstWon = p.DreamTurn, p.ID == g.state.WinnerID
			}
		}
	}
	return res
}

func median(values []int) int {
	slices.Sort(values)
	return values[len(values)/2]
}

func TestBotGamesAreBalanced(t *testing.T) {
	manyGames(t)
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			t.Parallel()
			games := max(simGames, players*simGamesPerSeat)
			var rounds, turns, escapes []int
			wins, picks := map[terms]int{}, map[terms]int{}
			seats := make([]int, players)
			won := 0
			firsts, dreams, married := 0, 0, 0
			styles := map[string]int{}
			var reputations []int
			crazes, endings := 0, map[string]int{}
			for seed := range uint64(games) {
				r := playBots(t, seed, players)
				rounds, turns = append(rounds, r.rounds), append(turns, r.turnsPerPlayer)
				escapes = append(escapes, r.escapeTurns...)
				for d, n := range r.picks {
					picks[d] += n
				}
				if r.won {
					won++
					wins[r.winningTerms]++
					seats[r.winningSeat]++
				}
				if r.firstWon {
					firsts++
				}
				dreams += r.dreams
				married += r.married
				reputations = append(reputations, r.reputations...)
				if len(r.crazes) > 1 {
					t.Fatalf("seed %d: two crazes in one game", seed)
				}
				for _, how := range r.crazes {
					crazes++
					endings[how]++
				}
				for _, s := range r.styles {
					styles[s]++
				}
			}
			mid := median(rounds)
			t.Logf("won %d/%d, rounds: median %d, p10 %d, p90 %d; turns each: median %d; median escape %d",
				won, games, mid, rounds[games/10], rounds[games*9/10], median(turns), median(escapes))
			t.Logf("first to a dream won %d%%; dreams a game %.1f; marriages %.1f; styles %v; reputation median %d, p10 %d, p90 %d",
				firsts*100/games, float64(dreams)/float64(games), float64(married)/float64(games), styles, median(reputations), reputations[len(reputations)/10], reputations[len(reputations)*9/10])
			t.Logf("somebody became famous in %.1f%% of games: %v", float64(crazes)*100/float64(games), endings)
			checkFame(t, crazes, games)
			if won*100 < games*98 {
				t.Errorf("too many stalled games: only %d of %d were won", won, games)
			}
			if mid < 40 || mid > 90 {
				t.Errorf("median game is %d rounds, want 40 to 90", mid)
			}
			checkFirsts(t, firsts, games, players)
			checkDreamOdds(t, wins, picks)
			checkSeatOdds(t, seats)
		})
	}
}

// checkFame allows for luck: over 9,000 games of each size it comes in 25 to 26%, but over a few hundred that alone can look like 28%.
func checkFame(t *testing.T, crazes, games int) {
	t.Helper()
	luck := 3 * math.Sqrt(0.25*0.75/float64(games))
	if rate := float64(crazes) / float64(games); rate < 0.20-luck || rate > 0.27+luck {
		t.Errorf("fifteen minutes of fame came in %d of %d games, want 20 to 27%%, give or take %.1f", crazes, games, luck*100)
	}
}

// checkFirsts holds the first to a dream to what the design allows them, and allows for luck in so few games.
func checkFirsts(t *testing.T, firsts, games, players int) {
	t.Helper()
	most := float64(firstsMayWin[players]) / 100
	luck := 3 * math.Sqrt(most*(1-most)/float64(games))
	if rate := float64(firsts) / float64(games); rate > most+luck {
		t.Errorf("the first to a dream won %d of %d games, want at most %.0f%%, give or take %.1f", firsts, games, most*100, luck*100)
	}
}

func checkDreamOdds(t *testing.T, wins, picks map[terms]int) {
	t.Helper()
	low, high := 1.0, 0.0
	for _, d := range slices.SortedFunc(maps.Keys(picks), func(a, b terms) int { return a.price - b.price }) {
		rate := float64(wins[d]) / float64(picks[d])
		low, high = min(low, rate), max(high, rate)
		t.Logf("%s and %d stamps won %.1f%% of %d picks", pounds(d.price), d.stamps, rate*100, picks[d])
	}
	if high > low*1.6 {
		t.Errorf("dreams are unfair: best rate is %.2fx the worst", high/low)
	}
}

// checkSeatOdds makes sure that where somebody sits, which is drawn at random, does not decide how they do.
func checkSeatOdds(t *testing.T, wins []int) {
	t.Helper()
	t.Logf("wins by seat: %v", wins)
	if low, high := slices.Min(wins), slices.Max(wins); high*10 > low*16 {
		t.Errorf("seats are unfair: the best won %d games and the worst %d", high, low)
	}
}
