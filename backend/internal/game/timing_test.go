package game

import (
	"testing"
	"time"
)

func TestTravelTimeCountsTheDiceAndTheWalk(t *testing.T) {
	equal(t, "a short walk past the start", (&Roll{Ring: ringInner, From: 22, To: 2}).TravelTime(), 2150*time.Millisecond)
	equal(t, "a long walk is capped", (&Roll{Ring: ringOuter, From: 28, To: 8}).TravelTime(), 3150*time.Millisecond)
}
