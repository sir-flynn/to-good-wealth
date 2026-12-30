package game

import (
	"slices"
	"testing"
)

// calls is a table of people, all of them connected, on which the first has asked to call time.
func calls(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g := table(t, players)
	p := current(g)
	do(t, g, p, Action{Type: "callTime"})
	return g, p
}

func TestTheCountdownHasAFixedLength(t *testing.T) {
	for players, rounds := range map[int]int{2: 10, 3: 9, 4: 9, 5: 8, 6: 8} {
		g := table(t, players)
		p := current(g)
		winDream(g, p)
		g.startClosing(closingDream, p.ID, g.fullRounds()+1)
		c := g.state.Closing
		equal(t, "this round and then", c.Left-1, rounds)
		equal(t, "in all", c.Total, c.Left)
		equal(t, "whose", c.FirstID, p.ID)
		played := 0
		for g.inPlay() {
			if played == 3 { // it used to be over sooner once everybody was out
				for _, p := range g.state.Players {
					sendOut(p, 0)
				}
			}
			g.closeRound()
			played++
		}
		equal(t, "played", played, rounds+1)
		equal(t, "left at the end", c.Left, 0)
	}
}

func TestTheCountdownStartsOnce(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	g.startClosing(closingCalled, "", 7)
	g.closeRound()
	g.startClosing(closingDream, p.ID, 11)
	equal(t, "still", g.state.Closing.Left, 6)
	equal(t, "and nobody's", g.state.Closing.FirstID, "")
}

func TestAGameWithNoDreamsEndsAllTheSame(t *testing.T) {
	g := table(t, 2)
	g.round = lateRound - 2
	turnTo(g, g.state.Players[1])
	turnTo(g, g.state.Players[0]) // the first seat again, so round 64 is over
	equal(t, "not yet", g.state.Closing == nil, true)
	turnTo(g, g.state.Players[1])
	turnTo(g, g.state.Players[0])
	c := g.state.Closing
	equal(t, "why", c.Why, closingLate)
	equal(t, "rounds, counting this one", c.Left, roundsForTwo)
	equal(t, "whose", c.FirstID, "")
}

func TestTheStagesOfTheCountdown(t *testing.T) {
	g := table(t, 2)
	sendOut(g.state.Players[0], 0)
	g.startClosing(closingLate, "", 6)
	told := func() string { return g.state.Happenings[len(g.state.Happenings)-1].Kind }
	for _, stage := range []struct {
		left         int
		door, sealed bool
		kind         string
	}{{5, true, false, saysDoorOpen}, {4, true, false, saysDoorOpen}, {3, true, false, saysDoorOpen}, {2, true, true, saysSealed}, {1, true, true, saysLastRound}} {
		g.closeRound()
		g.takeStock(g.state.TurnID)
		c := g.state.Closing
		equal(t, "left", c.Left, stage.left)
		equal(t, "door", c.Door, stage.door)
		equal(t, "sealed", c.Sealed, stage.sealed)
		equal(t, "told", told(), stage.kind)
	}
	sendOut(g.state.Players[1], 0)
	g.countDown()
	equal(t, "nobody is left to use the door", g.state.Closing.Door, false)
}

func TestCallingTime(t *testing.T) {
	g, p := calls(t, 3)
	second, third := after(g, p), after(g, after(g, p))
	equal(t, "to answer", len(g.state.Call.Waiting), 2)
	refused(t, g.Apply(p.ID, Action{Type: "vote"}))
	refused(t, g.Apply(second.ID, Action{Type: "vote", Option: 2}))
	do(t, g, second, Action{Type: "vote"})
	refused(t, g.Apply(second.ID, Action{Type: "vote"}))
	equal(t, "not yet", g.state.Closing == nil, true)
	do(t, g, third, Action{Type: "vote"})
	equal(t, "six rounds after this one", g.state.Closing.Left, 7)
	equal(t, "why", g.state.Closing.Why, closingCalled)
	equal(t, "answered", g.state.Call == nil, true)
	equal(t, "everybody has points", len(g.state.Scores), 3)
	refused(t, g.Apply(p.ID, Action{Type: "callTime"}))
}

func TestOneNoIsEnoughAndNobodyAsksAgainForAWhile(t *testing.T) {
	g, p := calls(t, 2)
	do(t, g, after(g, p), Action{Type: "vote", Option: voteNo})
	equal(t, "over", g.state.Call == nil && g.state.Closing == nil, true)
	for range callEvery {
		refused(t, g.Apply(p.ID, Action{Type: "callTime"}))
		turnTo(g, p)
	}
	if g.state.TurnID != p.ID {
		t.Fatal("it should be their turn again")
	}
	do(t, g, p, Action{Type: "callTime"})
}

func TestNobodyHoldsAVoteOpen(t *testing.T) {
	t.Run("by saying nothing", func(t *testing.T) {
		g, p := calls(t, 2)
		turnTo(g, p)
		equal(t, "dropped", g.state.Call == nil && g.state.Closing == nil, true)
	})
	t.Run("by leaving", func(t *testing.T) {
		g, p := calls(t, 3)
		do(t, g, after(g, p), Action{Type: "vote"})
		g.RemovePlayer(after(g, after(g, p)).ID)
		equal(t, "agreed without them", g.state.Closing.Why, closingCalled)
	})
	t.Run("by asking and leaving", func(t *testing.T) {
		g, p := calls(t, 3)
		g.RemovePlayer(p.ID)
		equal(t, "dropped", g.state.Call == nil && g.state.Closing == nil, true)
	})
	t.Run("by being away", func(t *testing.T) {
		g, p := calls(t, 2)
		other := after(g, p)
		g.SetConnected(other.ID, false)
		g.takeStock(p.ID)
		equal(t, "a moment's silence is not enough", len(g.state.Call.Waiting), 1)
		other.Missed.Turns = 1
		g.takeStock(p.ID)
		equal(t, "agreed without them", g.state.Closing.Why, closingCalled)
	})
	t.Run("and bots have none", func(t *testing.T) {
		g := newBotGame(t, 3, 4)
		must(t, g.Start("p0"))
		refused(t, g.callTime(g.player("p1")))
		ready(g, g.player("p0"))
		do(t, g, g.player("p0"), Action{Type: "callTime"})
		equal(t, "settled at once", g.state.Closing.Why, closingCalled)
	})
}

func TestTheFirstDreamSettlesAVote(t *testing.T) {
	g, p := calls(t, 2)
	winDream(g, p)
	g.startClosing(closingDream, p.ID, 11)
	equal(t, "nothing left to ask", g.state.Call == nil, true)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "vote"}))
}

func TestTheLastPersonMayGoStraightToTheEnd(t *testing.T) {
	g := newBotGame(t, 3, 3)
	must(t, g.Start("p0"))
	p := g.player("p0")
	ready(g, p)
	g.startClosing(closingLate, "", 9)
	g.takeStock("p0")
	equal(t, "not somebody who began alone with bots", g.state.Closing.Skip, false)
	g.after.leavers = []leaver{{id: "x", name: "Ann"}}
	g.takeStock("p0")
	equal(t, "but whoever is left", g.state.Closing.Skip, true)
	do(t, g, p, Action{Type: "callTime"})
	equal(t, "over", g.state.Phase, phaseOver)
	equal(t, "with a kind word", slices.ContainsFunc(g.state.Result.Epilogues, func(e Epilogue) bool { return e.Left && e.Name == "Ann" && len(e.Lines) == 1 }), true)
}

// checkEnding is part of the invariants every random game is held to.
func checkEnding(t *testing.T, g *Game) {
	t.Helper()
	s := g.state
	if c := s.Closing; c != nil && g.inPlay() {
		if c.Left < 1 || c.Left > c.Total || c.Sealed != (c.Left <= sealedRounds) || c.Door && c.Left > doorRounds || s.Encore != nil || s.Call != nil {
			t.Fatalf("impossible countdown: %+v", c)
		}
		if c.Sealed == (len(s.Scores) > 0) {
			t.Fatalf("sealed is %t, with %d scores on the table", c.Sealed, len(s.Scores))
		}
		for _, p := range s.Players {
			if (p.mine.Score != nil) != c.Sealed {
				t.Fatalf("%s should be told their own points only while they are sealed", p.ID)
			}
		}
	}
	if v := s.Call; v != nil && (g.player(v.ByID) == nil || len(v.Waiting) == 0) {
		t.Fatalf("a question nobody has to answer: %+v", v)
	}
	r := s.Result
	if r == nil {
		if s.Phase == phaseOver && len(s.Players) > 0 || s.Encore != nil {
			t.Fatal("over, with nothing to show for it")
		}
		return
	}
	if len(r.WinnerIDs) == 0 || r.WinnerIDs[0] != r.Scores[0].PlayerID || r.Decided == "" && len(r.Scores) > 1 || r.Loose == nil || (s.Encore != nil) != g.inPlay() && len(s.Players) > 0 {
		t.Fatalf("impossible result: %+v", r)
	}
	for _, e := range r.Epilogues {
		if len(e.Lines) == 0 || len(e.Lines) > epilogueLines || slices.Contains(e.Lines, "") {
			t.Fatalf("%s has an epilogue of %d lines", e.Name, len(e.Lines))
		}
	}
}
