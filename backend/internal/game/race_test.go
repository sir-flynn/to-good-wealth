package game

import (
	"fmt"
	"testing"
)

// limit is how far a figure that misses its target may be from it, whichever side that is.
type limit struct{ low, high float64 }

// notYetMet are the figures that a normal race misses with the points there are in the first step, by the size of the table. They wait for
// the owner, or for what the later steps bring. None may get much worse than it was when it was written down, and everything else is held
// to its target here, on games that are the same every time.
var notYetMet = map[int]map[string]limit{2: {}, 3: {}, 4: {}, 6: {}}

// neverMet are those that a normal race misses at every size of table.
var neverMet = map[string]limit{}

// TestANormalRace is a short version of TestTheRace, which plays every length and many more games.
func TestANormalRace(t *testing.T) {
	manyGames(t)
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			tables := make([]raceTable, players*simGamesPerSeat)
			for i := range tables {
				tables[i] = raceTable{seed: uint64(i), players: players, length: raceNormal, headStart: true}
			}
			all := figures(playRaces(t, tables), raceNormal)
			show(t, all)
			for _, f := range all {
				may, known := neverMet[f.name]
				if here, too := notYetMet[players][f.name]; too {
					may, known = here, true
				}
				switch {
				case f.ok:
				case !known:
					t.Errorf("%s is not where it is meant to be", f.name)
				case f.at < may.low || f.at > may.high:
					t.Errorf("%s has got worse: %.2f, where %.2f to %.2f was known", f.name, f.at, may.low, may.high)
				}
			}
		})
	}
}
