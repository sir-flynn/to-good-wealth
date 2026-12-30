package game

import (
	"encoding/json"
	"strings"
	"testing"
)

// Left out, a limit that is used up would read as no limit at all, and the page would promise winnings that cannot come.
func TestTheCasinoAlwaysSaysWhatMayStillBeWon(t *testing.T) {
	raw, err := json.Marshal(CasinoCard{})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(raw), `"most":0`) {
		t.Fatalf("nothing left to win is not sent: %s", raw)
	}
}
