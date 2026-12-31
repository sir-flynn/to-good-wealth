package game

import (
	"fmt"
	"testing"
)

// limit is how far a figure that misses its target may be from it, whichever side that is.
// One that is left out is no limit.
type limit struct{ low, high float64 }

// notYetMet are the figures that a normal race misses with the points there are in the first step, by the size of the table. They wait for
// the owner, or for what the later steps bring. None may get much worse than it was when it was written down, and everything else is held
// to its target here, on games that are the same every time.
var notYetMet = map[int]map[string]limit{
	2: {unfairByJob: {high: 2.6}, "A3 rungs within reach that were taken": {low: 92}}, // only 56 last turns with a rung to take
	3: {unfairByJob: {high: 2.1}},
	4: {unfairByJob: {high: 2.1}, levelAtTheTop: {high: 15}, unfairToTheRest: {high: 2.8}},
	6: {levelAtTheTop: {high: 18}, unfairToTheRest: {high: 2.8}, "F20 by what the dream asks": {high: 2.1}},
}

// neverMet are those that a normal race misses at every size of table.
var neverMet = map[string]limit{
	"F8 whoever reaches the flag wins":                {high: 98},
	"F9 the lead changes from the call to the podium": {low: 2},
	"F13 won without a dream":                         {},
	"F18 by seat after whoever called":                {high: 120}, // which whoever called nearly always wins
	"F21 first payday outside after second turns":     {high: 1.85},
	"A2 idle cash after the dream":                    {high: 6},
}

const (
	unfairByJob     = "F19 by job"
	levelAtTheTop   = "F16 first place level before the tie rules"
	unfairToTheRest = "F18 by seat after them, among the others"
)

// normalRaces is how many games for each seat. With a third as many, luck alone made fair jobs look unfair now and then at a table of six.
const normalRaces = 600

// TestANormalRace is a short version of TestTheRace, which plays every length, with and without the running start.
func TestANormalRace(t *testing.T) {
	manyGames(t)
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			tables := make([]raceTable, players*normalRaces)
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
				case f.at < may.low || may.high > 0 && f.at > may.high:
					t.Errorf("%s has got worse: %.2f, with limits of %+v", f.name, f.at, may)
				}
			}
		})
	}
}
