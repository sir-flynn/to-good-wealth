package game

import (
	"math"
	"testing"
)

// meanByTable is the average of what players did, and how far luck alone may have moved it nineteen times in twenty. Players at one table
// share a board and what happens on it, so a whole table counts as one throw of the dice and not each player as one of their own.
func meanByTable(tables [][]int) (mean, spread float64) {
	count := 0
	for _, table := range tables {
		for _, v := range table {
			mean += float64(v)
		}
		count += len(table)
	}
	if count == 0 {
		return 0, 0
	}
	mean /= float64(count)
	for _, table := range tables {
		off := 0.0
		for _, v := range table {
			off += float64(v) - mean
		}
		spread += off * off
	}
	return mean, 1.96 * math.Sqrt(spread) / float64(count)
}

func TestPlayersAtOneTableAreNotSeparateEvidence(t *testing.T) {
	near := func(what string, got, want float64) {
		t.Helper()
		if math.Abs(got-want) > 0.001 {
			t.Errorf("%s is %.3f, want %.3f", what, got, want)
		}
	}
	mean, apart := meanByTable([][]int{{10}, {10}, {20}, {20}})
	near("the average", mean, 15)
	near("four tables", apart, 1.96*10/4)
	mean, together := meanByTable([][]int{{10, 10}, {}, {20, 20}})
	near("the same average", mean, 15)
	near("two tables that each move together", together, 1.96*math.Sqrt(200)/4)
	_, none := meanByTable(nil)
	near("nobody", none, 0)
}
