package game

import "testing"

// manyGames marks a test that plays thousands of games to see who wins, and has it run beside the others. Each game is played by one
// goroutine, so the race detector has nothing to find there and takes seven times as long. GitHub runs these without it, in jobs of their own.
func manyGames(t *testing.T) {
	t.Helper()
	if raceDetector {
		t.Skip("plays too many games for the race detector: run it without -race")
	}
	t.Parallel()
}
