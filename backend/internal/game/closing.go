package game

import "slices"

// lapRounds is the last lap: the round in which it is called, and one more turn each.
const lapRounds = 2

// Why the last lap was called.
const (
	closingFlag   = "flag"   // somebody reached it
	closingCalled = "called" // everybody agreed to
	closingLate   = "late"   // the flag had walked all the way
)

// startClosing calls the last lap. Nothing calls it off, even if the points of whoever reached the flag then fall.
func (g *Game) startClosing(why, firstID string) {
	s := &g.state
	if g.closing() {
		return
	}
	s.Call = nil
	g.settleRows()
	s.Closing = &Closing{Left: lapRounds, Total: lapRounds, Why: why, FirstID: firstID, Worth: Worth{Freedom: freedomPoints}}
	g.tell(Happening{Kind: saysCountdown, PlayerID: firstID, Result: why, Amount: lapRounds})
	switch why {
	case closingFlag:
		g.log(firstID, g.player(firstID).Name+" has reached the flag. This round is finished, and then everybody has one more turn.")
	case closingLate:
		g.log("", "The flag has walked all the way. This round is finished, and then everybody has one more turn.")
	}
}

// lastLap reports whether everybody is having their last turn.
func (g *Game) lastLap() bool { return g.state.Closing != nil && g.state.Closing.Left <= 1 }

// lending reports whether anybody may still borrow by choice. Nobody may once the last lap has been called, or they would never have to pay it
// back. A cost that somebody has to meet is still lent for.
func (g *Game) lending() bool { return g.state.Closing == nil || g.state.Encore != nil }

// countDown works out whether the only person left may go straight to the end.
func (g *Game) countDown() {
	c := g.state.Closing
	if c == nil || !g.inPlay() {
		return
	}
	c.Skip = len(g.people()) == 1 && slices.ContainsFunc(g.after.leavers, func(l leaver) bool { return !l.bot })
}

// closeRound counts a round of the table down, and ends the game when it is time.
func (g *Game) closeRound() bool {
	c := g.state.Closing
	if c == nil {
		return false
	}
	c.Left--
	if c.Left <= 0 {
		g.finish()
		return true
	}
	if g.lastLap() {
		g.tell(Happening{Kind: saysLastRound})
		g.log("", "This is the last round. Everybody has one more turn.")
	}
	return false
}
