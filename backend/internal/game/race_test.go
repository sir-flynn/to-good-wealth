package game

import (
	"fmt"
	"slices"
	"testing"
)

// limit is how far a figure that misses its target may be from it, whichever side that is.
// One that is left out is no limit.
type limit struct{ low, high float64 }

// neverMet are the figures that a normal race misses, for each size of table. Neither may get much worse than it was when it was written down,
// and everything else is held to its target here, on games that are the same every time.
//
// F18 cannot be met while whoever called wins 65% or more: with two players that alone makes 1.9, and with six 9.3. F19 by job is met by little
// with two players: 1.53 give or take 0.10 over 20,000 games, against 1.6. If a change of rules turns it red, look at the jobs and not at the limit.
var neverMet = map[string]map[int]limit{
	"F18 by seat after whoever called":            {2: {high: 3.8}, 3: {high: 6.2}, 4: {high: 9}, 6: {high: 17}},
	"F21 first payday outside after second turns": {2: {high: 1.66}, 3: {high: 1.75}, 4: {high: 1.8}, 6: {high: 1.85}},
}

// normalRaces is how many games for each size of table. With a third as many, luck alone made fair jobs look unfair now and then: the fewer
// play in a game, the more games it takes.
var normalRaces = map[int]int{2: 16_000, 3: 4_800, 4: 4_800, 6: 3_600}

// TestANormalRace is a short version of TestTheRace, which plays every length, with and without the running start. TestEveryOtherRace has the rest.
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
				may, known := neverMet[f.name][players]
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

const otherRaces = 1_200 // games for each of them

// heldInEveryRace are the figures that this few games can tell. The others, such as how fair the jobs are, take about 20,000 for each length and
// size, so nothing here notices if they get worse where TestANormalRace does not look: only TestTheRace does.
var heldInEveryRace = []string{"F3 never ended", "F4 the flag walks", "F8 whoever reaches the flag wins", "F16 first place level before the tie rules", "E2 whoever is in front at the last question loses"}

// TestEveryOtherRace plays the lengths and sizes that TestANormalRace leaves out, with the running start and without it.
func TestEveryOtherRace(t *testing.T) {
	manyGames(t)
	for _, length := range lengths {
		for players := MinPlayers; players <= maxPlayers; players++ {
			for _, start := range []bool{true, false} {
				if _, normal := normalRaces[players]; normal && start && length == raceNormal {
					continue
				}
				t.Run(fmt.Sprintf("%s, %d players, running start %v", length, players, start), func(t *testing.T) {
					tables := make([]raceTable, otherRaces)
					for i := range tables {
						tables[i] = raceTable{seed: uint64(i), players: players, length: length, headStart: start}
					}
					for _, f := range figures(playRaces(t, tables), length) {
						if !slices.Contains(heldInEveryRace, f.name) {
							continue
						}
						t.Logf("%s: %s", f.name, f.got)
						if !f.ok {
							t.Errorf("%s is not where it is meant to be: %s, and not %s", f.name, f.got, f.want)
						}
					}
				})
			}
		}
	}
}
