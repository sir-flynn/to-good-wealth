package game

import "slices"

const (
	// Full rounds after the one in which the countdown begins, by how many are playing. A bigger table takes longer over each.
	roundsForTwo  = 10
	roundsForFour = 9
	roundsForMore = 8

	calledRounds = 6  // after everybody has agreed to call time
	lateRound    = 65 // when it is over and nobody has a dream, the countdown starts by itself

	// Rounds left, counting the one being played.
	doorRounds   = 5
	sealedRounds = 2
)

// Why the countdown began.
const (
	closingDream  = "dream"  // somebody bought theirs
	closingCalled = "called" // everybody agreed to call time
	closingLate   = "late"   // it had gone on for long enough
)

// fullRounds is how long the table has once the countdown begins.
func (g *Game) fullRounds() int {
	switch n := len(g.state.Players); {
	case n <= 2:
		return roundsForTwo
	case n <= 4:
		return roundsForFour
	}
	return roundsForMore
}

// startClosing begins the countdown, with this many rounds left counting the one being played. Nothing restarts it.
func (g *Game) startClosing(why, firstID string, rounds int) {
	s := &g.state
	if g.closing() {
		return
	}
	s.Call = nil
	s.Closing = &Closing{Left: rounds, Total: rounds, Why: why, FirstID: firstID, Worth: Worth{
		Freedom: freedomPoints, Walk: walkPoints, Stamp: stampPoints, Reputation: startReputation, KeptEach: keptEach, KeptMost: keptMost,
	}}
	g.shortenClosing()
	g.tell(Happening{Kind: saysCountdown, PlayerID: firstID, Result: why, Amount: s.Closing.Left})
}

// callLate starts it at the beginning of a round, for a game in which nobody has bought a dream for a very long time.
func (g *Game) callLate() {
	if done := g.round + 1; done >= lateRound && !g.closing() {
		g.startClosing(closingLate, "", g.fullRounds())
		g.log("", "The evening is getting on, so the countdown has begun. Dreams can still be bought.")
	}
}

// countDown works out what the rounds left mean for everybody.
func (g *Game) countDown() {
	c := g.state.Closing
	if c == nil || !g.inPlay() {
		return
	}
	c.Door = c.Left <= doorRounds && !g.allFree()
	c.Sealed = c.Left <= sealedRounds
	c.Skip = len(g.people()) == 1 && slices.ContainsFunc(g.after.leavers, func(l leaver) bool { return !l.bot })
}

func (g *Game) allFree() bool {
	return !slices.ContainsFunc(g.state.Players, func(p *Player) bool { return p.Ring == ringInner })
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
	g.nextStage()
	return false
}

// nextStage says what is different about the round that is beginning.
func (g *Game) nextStage() {
	switch g.state.Closing.Left {
	case doorRounds:
		if !g.allFree() {
			g.tell(Happening{Kind: saysDoorOpen})
			g.log("", "The door of The Grind has been propped open. Anybody still inside may walk out of it.")
		}
	case lastCases + 1:
		g.log("", "This is the last round in which anybody can start a lawsuit.")
	case sealedRounds:
		g.tell(Happening{Kind: saysSealed})
		g.log("", "The standings are sealed. From here on, everybody sees only their own points.")
	case 1:
		for _, p := range g.state.Players {
			p.fixKept()
		}
		g.tell(Happening{Kind: saysLastRound})
		g.log("", "This is the last round. Everybody has one more turn.")
	}
}
