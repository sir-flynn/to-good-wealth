package game

import (
	"fmt"
	"slices"
	"testing"
)

// notYetMet are the figures that a normal race misses with the points there are in the first step, by the size of the table. They wait for
// the owner, or for what the later steps bring. Everything else is held to its target here, on games that are the same every time.
var notYetMet = map[int][]string{
	2: {firstToDreamWins, unfairByJob},
	3: {levelAtTheTop},
	4: {nothingToShow, "F11 whoever leads half way to the flag wins", levelAtTheTop, "F18 by seat after them, among the others", unfairByJob},
	6: {nothingToShow, firstToDreamWins, levelAtTheTop, "F20 by what the dream asks"},
}

// neverMet are those that a normal race misses at every size of table.
var neverMet = []string{
	"F8 whoever reaches the flag wins", "F9 the lead changes from the call to the podium", "F13 won without a dream",
	"F18 by seat after whoever called", "F21 first payday outside after second turns", "A2 idle cash after the dream",
}

const (
	nothingToShow    = "F7 finish on nought"
	firstToDreamWins = "F10 the first to a dream wins"
	levelAtTheTop    = "F16 first place level before the tie rules"
	unfairByJob      = "F19 by job"
)

// TestANormalRace is a short version of TestTheRace, which plays every length and many more games.
func TestANormalRace(t *testing.T) {
	manyGames(t)
	for _, players := range []int{2, 3, 4, 6} {
		t.Run(fmt.Sprintf("%d players", players), func(t *testing.T) {
			tables := make([]raceTable, players*simGamesPerSeat)
			for i := range tables {
				tables[i] = raceTable{seed: uint64(i), players: players, length: raceNormal, headStart: true}
			}
			missed := show(t, figures(playRaces(t, tables), raceNormal))
			for _, name := range missed {
				if !slices.Contains(notYetMet[players], name) && !slices.Contains(neverMet, name) {
					t.Errorf("%s is not where it is meant to be", name)
				}
			}
		})
	}
}
