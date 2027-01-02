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

func TestTheLastLapIsCalledOnce(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	g.startClosing(closingCalled, "")
	equal(t, "this round and one more", g.state.Closing.Left, 2)
	g.closeRound()
	g.startClosing(closingFlag, p.ID)
	equal(t, "still", g.state.Closing.Left, 1)
	equal(t, "and nobody's", g.state.Closing.FirstID, "")
	equal(t, "told", g.state.Happenings[len(g.state.Happenings)-1].Kind, saysLastRound)
	equal(t, "over", g.closeRound(), true)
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
	equal(t, "this round and one more turn each", g.state.Closing.Left, 2)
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
	t.Run("by being in bed", func(t *testing.T) {
		g, p := calls(t, 2)
		must(t, g.GoToBed(after(g, p).ID))
		equal(t, "agreed without them at once", g.state.Closing.Why, closingCalled)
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

func TestTheFlagSettlesAVote(t *testing.T) {
	g, p := calls(t, 2)
	reachFlag(g, p)
	g.takeStock(p.ID)
	g.lookForTarget()
	equal(t, "called", g.state.Closing.Why, closingFlag)
	equal(t, "nothing left to ask", g.state.Call == nil, true)
	refused(t, g.Apply(after(g, p).ID, Action{Type: "vote"}))
}

func TestTheLastPersonMayGoStraightToTheEnd(t *testing.T) {
	g := newBotGame(t, 3, 3)
	must(t, g.Start("p0"))
	p := g.player("p0")
	ready(g, p)
	g.startClosing(closingLate, "")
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
		if (c.Left < 1) != g.lastQuestion() || c.Left > c.Total || s.Encore != nil || s.Call != nil {
			t.Fatalf("impossible last lap: %+v", c)
		}
	}
	checkRace(t, g)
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

func TestNobodyBorrowsOnceTheLastLapIsCalled(t *testing.T) {
	g, p := owner(t, 700)
	ready(g, p)
	mortgage := remortgageMost(p, p.Remortgages[0])
	g.startClosing(closingFlag, p.ID)
	refused(t, g.Apply(p.ID, Action{Type: "borrow", Amount: loanStep}))
	refused(t, g.Apply(p.ID, mortgage))
	deal := Card{Kind: kindBusiness, Price: 40_000, Worth: 40_000, Cost: p.Cash + loanStep, Cashflow: 4_000}
	equal(t, "nor does a bot ask", g.botAsset(p, &deal).Type, "done")
	g.charge(p, p.Cash+1, "A bill")
	equal(t, "but a bill is still lent for", p.loan(bankLoanID).Balance, loanStep)

	g, p = owner(t, 700)
	ready(g, p)
	equal(t, "a bot would have before", g.botAsset(p, &deal).Type != "done", true)
	g.state.Closing, g.state.Encore = &Closing{}, &Encore{}
	do(t, g, p, mortgage)
}
