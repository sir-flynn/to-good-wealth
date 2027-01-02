package game

import (
	"fmt"
	"slices"
)

// lapRounds is the last lap: the round in which it is called, and one more turn each. At a table of two that somebody has raced to the flag,
// the other one has the second round alone.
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
	s.Call, s.Race.Minutes = nil, 0
	g.settleRows()
	s.Closing = &Closing{Left: lapRounds, Total: lapRounds, Why: why, FirstID: firstID}
	if why == closingFlag && len(s.Players) == 2 {
		s.Closing.AloneID = s.Players[1-g.indexOf(firstID)].ID
	}
	g.tell(Happening{Kind: saysLastLap, PlayerID: firstID, Result: why, Amount: lapRounds})
	switch why {
	case closingFlag:
		then := "everybody has one more turn"
		if other := g.player(s.Closing.AloneID); other != nil {
			then = other.Name + " has the last round alone, with two turns, and an extra payday if one would leave them anything"
		}
		g.log(firstID, fmt.Sprintf("%s has reached the flag. This round is finished, and then %s.", g.player(firstID).Name, then))
	case closingLate:
		g.log("", "The flag has walked all the way. This round is finished, and then everybody has one more turn.")
	}
}

// lastLap reports whether everybody is having their last turn.
func (g *Game) lastLap() bool { return g.state.Closing != nil && g.state.Closing.Left <= 1 }

// hasRoundAlone reports whether it is the last round of a table of two and this player is the one who did not reach the flag. They have it to
// themselves, with an extra payday and two turns in it, or whoever got there first would nearly always win.
func (g *Game) hasRoundAlone(p *Player) bool {
	c := g.state.Closing
	return c != nil && c.Left == 1 && c.AloneID == p.ID
}

// leavesTheRest reports whether the other one of two has the last round alone, so that this player has no turn after the round in which they
// reached the flag.
func (g *Game) leavesTheRest(p *Player) bool {
	c := g.state.Closing
	return c != nil && c.Left > 0 && c.AloneID != p.ID && g.player(c.AloneID) != nil
}

// sitsOut reports whether that last round has come.
func (g *Game) sitsOut(p *Player) bool { return g.leavesTheRest(p) && g.state.Closing.Left == 1 }

// lending reports whether anybody may still borrow by choice. Nobody may once the last lap has been called, or they would never have to pay it
// back. A cost that somebody has to meet is still lent for.
func (g *Game) lending() bool { return g.state.Closing == nil || g.state.Encore != nil }

// offerTheEnd works out whether the only person left may go straight to it.
func (g *Game) offerTheEnd() {
	c := g.state.Closing
	if c == nil || !g.inPlay() || c.Left <= 0 {
		return
	}
	c.Skip = len(g.people()) == 1 && slices.ContainsFunc(g.after.leavers, func(l leaver) bool { return !l.bot })
}

// closeRound counts a round of the last lap, and ends the game when it is time.
func (g *Game) closeRound() bool {
	c := g.state.Closing
	if c == nil {
		return false
	}
	c.Left--
	if c.Left <= 0 {
		g.endGame()
		return true
	}
	if g.lastLap() {
		g.tell(Happening{Kind: saysLastRound})
		if alone := g.player(c.AloneID); alone != nil {
			with := "two turns"
			if extra := g.extraPayday(alone); extra > 0 {
				with += " and an extra payday of " + pounds(extra)
			}
			g.log(alone.ID, fmt.Sprintf("This is the last round, and %s has it alone, with %s.", alone.Name, with))
		} else {
			g.log("", "This is the last round. Everybody has one more turn.")
		}
	}
	return false
}

// extraPayday gives somebody what a payday would leave them, and returns it. One that would cost them something is no help, so they get nothing.
// The VAT that they have yet to pay comes in with it, as at any payday, or the log would tell the others that it is there.
func (g *Game) extraPayday(p *Player) int {
	flow, till := p.Finances.Cashflow, 0
	if p.Ring == ringInner {
		till = p.vatInTill()
	}
	if flow+till <= 0 {
		return 0
	}
	p.pay(till, "VAT you have yet to pay")
	p.pay(flow, "An extra payday for the last round")
	switch {
	case till == 0:
	case p.till.late != nil:
		g.missVAT(p)
	case p.till.split:
		p.till.owed += till
	}
	return flow + till
}

// endGame is what follows the last turn of all, however it came: the one question that is left, if there is anybody to ask, and then the
// final count.
func (g *Game) endGame() {
	s := &g.state
	s.Closing.Left, s.Closing.Skip = 0, false
	g.closeHonours()
	g.closeDinner()
	if g.player(s.TurnID) == nil { // whoever had the last turn has left, and every page looks for them
		s.TurnID = s.Players[0].ID
	}
	if !g.askBacking() {
		g.finish()
	}
}

// lastQuestion reports whether everybody is being asked where their last money stands. Nothing else may happen until they have answered.
func (g *Game) lastQuestion() bool { return IsLastQuestion(&g.state) }

// IsLastQuestion is the same, for whoever keeps the clocks.
func IsLastQuestion(s *State) bool {
	return s.Phase == phaseCard && s.Card != nil && s.Card.Kind == kindBacking
}
