package game

import (
	"fmt"
	"testing"
)

// limit is how far a figure that misses its target may be from it, whichever side that is.
// One that is left out is no limit.
type limit struct{ low, high float64 }

// neverMet are the figures that a normal race misses at every size of table. Neither may get much worse than it was when it was written down,
// and everything else is held to its target here, on games that are the same every time.
var neverMet = map[string]limit{
	"F18 by seat after whoever called":            {high: 20}, // it cannot be met while whoever called wins 65% or more: with two players that alone makes 1.9
	"F21 first payday outside after second turns": {high: 1.85},
}

// normalRaces is how many games for each size of table. With a third as many, luck alone made fair jobs look unfair now and then: the fewer
// play in a game, the more games it takes.
var normalRaces = map[int]int{2: 16_000, 3: 4_800, 4: 4_800, 6: 3_600}

// TestANormalRace is a short version of TestTheRace, which plays every length, with and without the running start.
func TestANormalRace(t *testing.T) {
	manyGames(t)
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			tables := make([]raceTable, normalRaces[players])
			for i := range tables {
				tables[i] = raceTable{seed: uint64(i), players: players, length: raceNormal, headStart: true}
			}
			all := figures(playRaces(t, tables), raceNormal)
			show(t, all)
			for _, f := range all {
				may, known := neverMet[f.name]
				switch {
				case f.ok:
				case !known:
					t.Errorf("%s is not where it is meant to be", f.name)
				case f.at < may.low || may.high > 0 && f.at > may.high:
					t.Errorf("%s has got worse: %.2f, with limits of %+v", f.name, f.at, may)
				}
			}
		})
	}
}
