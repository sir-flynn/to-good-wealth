package game

import (
	"os"
	"runtime/debug"
	"testing"
)

// rarelyTidied is how far the memory may grow before Go clears it up, in percent. A game needs very little, so with the usual 100 Go would
// clear up thousands of times a second, and a simulation would spend about half of its time on it.
const rarelyTidied = 1_600

func TestMain(m *testing.M) {
	if os.Getenv("GOGC") == "" { // which somebody measuring memory would set
		debug.SetGCPercent(rarelyTidied)
	}
	m.Run()
}
