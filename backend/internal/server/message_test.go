package server

import (
	"fmt"
	"testing"
)

// A number that reached the rules unchecked could be used to look something up, and a panic there closes the room for everybody.
func TestNumbersOutOfRangeNeverReachTheRules(t *testing.T) {
	for _, field := range []string{"dice", "qty", "amount", "option", "owed", "price", "held"} {
		for _, n := range []int{-1, maxNumber + 1} {
			if _, err := parse(fmt.Appendf(nil, `{"type":"plead","%s":%d}`, field, n)); err == nil {
				t.Errorf("%s of %d was let through", field, n)
			}
		}
		if _, err := parse(fmt.Appendf(nil, `{"type":"plead","%s":2}`, field)); err != nil {
			t.Errorf("%s of 2: %v", field, err)
		}
	}
}
