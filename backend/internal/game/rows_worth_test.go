package game

import "testing"

// signsAll has somebody take every contract, whatever its card says.
var signsAll = kind{move: func(g *Game, p *Player, a Action) Action {
	if c := g.state.Card; g.state.Phase == phaseCard && p.ID == g.state.TurnID && c.Row.waits() && c.Row.Step == rowContract {
		return Action{Type: "answer", Option: rowSign, Ref: c.Row.RowID}
	}
	return a
}}

// contractWatch adds up what contracts bring in, in percent of a best payday, by whether their card said that they were worth it.
type contractWatch struct {
	open  map[string]bool // contracts by row and player, with what the card said
	had   map[string]int
	base  map[string]int
	sum   map[bool]int // pounds, over all of either sort
	of    map[bool]int // and the best paydays that they go by
	count map[bool]int
}

func newContractWatch() *contractWatch {
	return &contractWatch{map[string]bool{}, map[string]int{}, map[string]int{}, map[bool]int{}, map[bool]int{}, map[bool]int{}}
}

func (w *contractWatch) look(g *Game) {
	r := g.state.Row
	if r == nil {
		return
	}
	for _, p := range g.state.Players {
		key := r.ID + " " + p.ID
		if c := g.state.Card; c != nil && c.Row.waits() && c.Row.Step == rowContract && p.ID == g.state.TurnID {
			w.open[key] = c.Row.worthSigning()
		}
		if p.Contract != nil {
			w.had[key], w.base[key] = p.Contract.Had, p.Contract.Base
		}
	}
	if r.Phase != rowOver {
		return
	}
	for _, l := range r.Lines {
		key := r.ID + " " + l.PlayerID
		if worth, waiting := w.open[key]; waiting {
			w.sum[worth] += w.had[key] - l.Cost
			w.of[worth] += w.base[key]
			w.count[worth]++
			delete(w.open, key)
		}
	}
}

// TestAContractIsWorthAThought has everybody sign everything, and splits what it came to by what the card said. The points in a game and the
// flag both move this, so it has to be looked at again whenever they change.
func TestAContractIsWorthAThought(t *testing.T) {
	manyGames(t)
	const games = 900
	for _, length := range lengths {
		t.Run(length, func(t *testing.T) {
			tables, seen := make([]raceTable, games), make([]*contractWatch, games)
			for i := range tables {
				seen[i] = newContractWatch()
				rt := raceTable{seed: uint64(i), players: 4, length: length, headStart: true, kinds: map[string]kind{}, watch: seen[i].look}
				for _, id := range []string{"p0", "p1", "p2", "p3"} {
					rt.kinds[id] = signsAll
				}
				tables[i] = rt
			}
			playRaces(t, tables)
			mean, count := map[bool]float64{}, map[bool]int{}
			for _, worth := range []bool{true, false} {
				sum, of := 0, 0
				for _, w := range seen {
					sum, of, count[worth] = sum+w.sum[worth], of+w.of[worth], count[worth]+w.count[worth]
				}
				mean[worth] = outOf(sum, of)
			}
			t.Logf("%+.0f%% of a best payday for each of %d that the card spoke for, %+.0f%% for each of %d others", mean[true], count[true], mean[false], count[false])
			if mean[true] < 5 || mean[true] > 20 {
				t.Errorf("a contract worth signing brings in %+.1f%%, and not 5 to 20", mean[true])
			}
			if mean[false] > -5 {
				t.Errorf("one that is not worth it brings in %+.1f%%, and should cost something", mean[false])
			}
			if share := outOf(count[false], count[true]+count[false]); share < 15 || share > 60 {
				t.Errorf("%.0f%% are not worth it, which leaves little to think about", share)
			}
		})
	}
}
