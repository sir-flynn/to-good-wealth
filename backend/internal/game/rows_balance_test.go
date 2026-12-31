//go:build balance

package game

import (
	"fmt"
	"slices"
	"testing"
)

// rowSeen is what one table of bots made of other people's governments.
type rowSeen struct {
	g         *Game
	mine      map[string]*rowTold // by player
	rows      int
	people    int            // in all of those
	contracts int            // signed
	tested    int            // of those, met a row
	cutShort  int            // rows that the last lap came before the news of
	open      string         // the row that these are of
	had       map[string]int // what its contract has paid
	base      map[string]int
	mic       int
}

type rowTold struct{ met, signed, had, cost, base, leading int }

func (w *rowSeen) look(g *Game) {
	r := g.state.Row
	w.g = g
	if c := g.state.Card; c != nil && c.Kind == kindPublicity && c.Publicity.Outcome != nil && c.Taken && g.spotlight.crime > 0 {
		w.mic++
		g.spotlight.crime = 0 // so that it is counted once
	}
	if r == nil {
		return
	}
	if r.ID != w.open {
		w.open, w.had, w.base = r.ID, map[string]int{}, map[string]int{}
	}
	for _, p := range g.state.Players {
		if c := p.Contract; c != nil {
			w.had[p.ID], w.base[p.ID] = c.Had, c.Base
		}
	}
	if r.Phase != rowOver || len(w.had) == 0 && r.Came == nil {
		return
	}
	if r.Came != nil {
		w.rows++
		w.people += len(r.Lines)
	}
	if len(g.rows.told) > 0 && g.state.Closing != nil {
		w.cutShort++
	}
	for _, l := range r.Lines {
		m := w.mine[l.PlayerID]
		if m == nil {
			m = &rowTold{}
			w.mine[l.PlayerID] = m
		}
		w.contracts++
		m.signed++
		m.had, m.cost, m.base = m.had+w.had[l.PlayerID], m.cost+l.Cost, m.base+w.base[l.PlayerID]
		if _, told := g.rows.told[l.PlayerID]; told {
			w.tested++
			m.met++
		}
	}
	w.had = map[string]int{}
	g.rows.told = map[string]int{} // so that it is counted once
}

// playRows plays the same games with these ways of playing, and hands back what each saw.
func playRows(t *testing.T, rt raceTable, games int) ([]raced, []*rowSeen) {
	t.Helper()
	tables, seen := racesOf(rt, games), make([]*rowSeen, games)
	for i := range tables {
		w := &rowSeen{mine: map[string]*rowTold{}}
		seen[i], tables[i].watch = w, w.look
	}
	return playRaces(t, tables), seen
}

func sizes(t *testing.T) []int {
	t.Helper()
	var out []int
	for _, size := range chosen("RACE_PLAYERS", []string{"2", "3", "4", "6"}) {
		var n int
		_, err := fmt.Sscan(size, &n)
		must(t, err)
		out = append(out, n)
	}
	return out
}

func lengthsOf(games []raced) (rounds []int, unended int) {
	for _, g := range games {
		rounds = append(rounds, g.rounds)
		if !g.over {
			unended++
		}
	}
	return rounds, unended
}

// TestHowOftenOtherGovernmentsFallOut measures how often it comes to anything, and that it changes nothing else about a game.
func TestHowOftenOtherGovernmentsFallOut(t *testing.T) {
	for _, length := range chosen("RACE_LENGTH", []string{raceShort, raceNormal, raceLong}) {
		for _, players := range sizes(t) {
			t.Run(fmt.Sprintf("%s, %d players", length, players), func(t *testing.T) {
				rt, games := raceTable{players: players, length: length, headStart: true}, setting("RACE_GAMES", 600)
				with, seen := playRows(t, rt, games)
				rt.noRows = true
				without := playRaces(t, racesOf(rt, games))
				var any, rows, people, met, contracts, tested, cut, mic, had, cost, base int
				for _, w := range seen {
					rows, people, contracts, tested, cut, mic = rows+w.rows, people+w.people, contracts+w.contracts, tested+w.tested, cut+w.cutShort, mic+w.mic
					if w.rows > 0 {
						any++
					}
					for _, m := range w.mine {
						met, had, cost, base = met+m.met, had+m.had, cost+m.cost, base+m.base
					}
				}
				on, stuck := lengthsOf(with)
				off, _ := lengthsOf(without)
				longer := float64(mean(on))/float64(mean(off))*100 - 100
				t.Logf("a row in %.0f%% of games, %.2f for each player, %.1f people in each; %.0f%% of contracts never tested; %.1f%% of rows cut short", outOf(any, games), float64(met)/float64(games*players), float64(people)/float64(max(1, rows)), 100-outOf(tested, contracts), outOf(cut, rows))
				t.Logf("signing brings in %+.0f%% of a best payday in all (paid %.0f%%, cost %.0f%%); the microphone in %.1f%% of games", outOf(had-cost, base), outOf(had, base), outOf(cost, base), outOf(mic, games))
				t.Logf("rounds: middle %d with and %d without, mean %+.1f%%", quantile(on, 50), quantile(off, 50), longer)
				if stuck > 0 {
					t.Errorf("%d games never ended", stuck)
				}
				if longer > 2 || longer < -2 {
					t.Errorf("games are %+.1f%% longer", longer)
				}
				each := float64(met) / float64(games*players)
				if length == raceNormal && (outOf(any, games) < 80 || each < 0.55 || each > 1.1) {
					t.Errorf("a row in %.0f%% of games and %.2f for each player", outOf(any, games), each)
				}
			})
		}
	}
}

func mean(all []int) float64 {
	sum := 0
	for _, n := range all {
		sum += n
	}
	return float64(sum) / float64(max(1, len(all)))
}

// answers has somebody sign every contract and answer every notice in one way.
func answers(notice func(g *Game, r *RowCard) int) kind {
	return kind{move: func(g *Game, p *Player, a Action) Action {
		c := g.state.Card
		if g.state.Phase != phaseCard || p.ID != g.state.TurnID || !c.Row.waits() {
			return a
		}
		option := rowSign
		if c.Row.Step == rowNotice {
			option = notice(g, c.Row)
		}
		if option == rowSilent {
			return Action{Type: "done"}
		}
		return Action{Type: "answer", Option: option, Ref: c.Row.RowID}
	}}
}

var refuses = kind{move: func(g *Game, p *Player, a Action) Action {
	if c := g.state.Card; g.state.Phase == phaseCard && p.ID == g.state.TurnID && c.Row.waits() && c.Row.Step == rowContract {
		return Action{Type: "answer", Option: rowRefuse, Ref: c.Row.RowID}
	}
	return a
}}

// rowReader is right this many times in twelve about what the words say, and acts on it.
func rowReader(right int) kind {
	return answers(func(g *Game, r *RowCard) int {
		careful, _, hopeful := r.byRisk()
		if g.rows.strong == (g.rng.IntN(12) < right) {
			return careful
		}
		return hopeful
	})
}

// TestWaysOfAnswering has one player at each table answer in a way of their own, to see what each is worth.
func TestWaysOfAnswering(t *testing.T) {
	const reads, careful, halfway, hopes, silent = "right three times in four", "always careful", "always halfway", "always hopes", "always silent"
	ways := map[string]kind{
		"never signs":              refuses,
		reads:                      rowReader(9),
		"right two times in three": rowReader(8),
		"right every time":         rowReader(12),
		careful:                    answers(func(_ *Game, r *RowCard) int { c, _, _ := r.byRisk(); return c }),
		halfway:                    answers(func(_ *Game, r *RowCard) int { _, h, _ := r.byRisk(); return h }),
		hopes:                      answers(func(_ *Game, r *RowCard) int { _, _, h := r.byRisk(); return h }),
		silent:                     answers(func(*Game, *RowCard) int { return rowSilent }),
	}
	var order []string
	for name := range ways {
		order = append(order, name)
	}
	slices.Sort(order)
	for _, players := range sizes(t) {
		cost := map[string]float64{}
		for _, name := range order {
			rt := raceTable{players: players, length: chosen("RACE_LENGTH", []string{raceNormal})[0], headStart: true, kinds: map[string]kind{"p1": ways[name]}}
			games, seen := playRows(t, rt, setting("RACE_GAMES", 600))
			won, met, had, paid, base := map[bool]*winShare{}, 0, 0, 0, 0
			for i, g := range games {
				add(won, true, g, "p1")
				if m := seen[i].mine["p1"]; m != nil {
					met, had, paid, base = met+m.met, had+m.had, paid+m.cost, base+m.base
				}
			}
			cost[name] = outOf(paid, base) * float64(sum(seen, "p1")) / float64(max(1, met))
			t.Logf("%d players, %-26s won %.2fx their share; met %.2f rows, each costing %.0f%% of a best payday; %+.0f%% in all for each contract", players, name, won[true].rate(), float64(met)/float64(len(games)), cost[name], outOf(had-paid, base))
		}
		if better := cost[careful] - cost[reads]; better < 12 {
			t.Errorf("%d players: reading well saves %.0f%% of a best payday, want at least 12", players, better)
		}
		for name, c := range cost {
			if name != silent && name != "never signs" && c >= cost[silent] {
				t.Errorf("%d players: %q costs as much as silence", players, name)
			}
		}
	}
}

// sum is how many contracts one player signed over all these games.
func sum(seen []*rowSeen, id string) (n int) {
	for _, w := range seen {
		if m := w.mine[id]; m != nil {
			n += m.signed
		}
	}
	return n
}
