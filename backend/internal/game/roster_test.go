package game

import (
	"errors"
	"fmt"
	"testing"
)

func TestLobbyRules(t *testing.T) {
	g := New("TEST", newBotGame(t, 1, 2).rng)
	must(t, g.AddPlayer("bot", "Bot", true))
	equal(t, "a bot is never host", g.state.HostID, "")
	refused(t, g.Start(""))
	must(t, g.AddPlayer("a", "Ann", false))
	must(t, g.AddPlayer("b", "Ben", false))
	equal(t, "host", g.state.HostID, "a")
	refused(t, g.AddPlayer("a", "Again", false))
	refused(t, g.AddPlayer("c", "  ", false))
	refused(t, g.Start("b"))

	refused(t, g.SetDream("a", "castle"))
	refused(t, g.SetDream("nobody", "aqualot"))
	must(t, g.SetDream("a", "aqualot"))
	must(t, g.SetDream("b", "aqualot"))

	refused(t, g.SetPiece("a", "tank", Colours[7]))
	refused(t, g.SetPiece("a", "piano", "#000000"))
	refused(t, g.SetPiece("a", "piano", g.player("b").Colour))
	must(t, g.SetPiece("a", "piano", Colours[7]))
	must(t, g.SetPiece("a", "jet", Colours[7]))
	must(t, g.SetPiece("b", "jet", Colours[6]))

	for _, id := range []string{"d", "e", "f"} {
		must(t, g.AddPlayer(id, id, true))
	}
	if err := g.AddPlayer("g", "Seventh", false); !errors.Is(err, ErrRoomFull) {
		t.Fatalf("seventh player: %v", err)
	}
	refused(t, g.Start("a")) // while Ben is still choosing
	refused(t, g.SetReady("nobody", true))
	must(t, g.SetReady("b", true))
	must(t, g.Start("a"))
	refused(t, g.SetReady("b", false))
	if err := g.AddPlayer("h", "Late", false); !errors.Is(err, ErrStarted) {
		t.Fatalf("late player: %v", err)
	}
	if err := g.Start("a"); !errors.Is(err, ErrStarted) {
		t.Fatalf("second start: %v", err)
	}
	refused(t, g.SetPiece("a", "piano", Colours[7]))
	refused(t, g.SetDream("a", "starbonne"))
	refused(t, g.Rematch("a"))
}

func TestNobodyWhoIsAwayHoldsUpTheStart(t *testing.T) {
	g := lobby(t, 3)
	must(t, g.AddPlayer("bot", "Bot", true))
	must(t, g.SetReady("p1", false))
	refused(t, g.Start("p0"))
	g.SetConnected("p1", false)
	must(t, g.Start("p0"))
}

func TestANewHostIsReadyByPressingStart(t *testing.T) {
	g := lobby(t, 3)
	must(t, g.SetReady("p1", false))
	g.RemovePlayer("p0")
	equal(t, "host", g.state.HostID, "p1")
	must(t, g.Start("p1"))
}

func TestStartNeedsTwo(t *testing.T) {
	refused(t, lobby(t, 1).Start("p0"))
}

func TestHostPassesToAConnectedHuman(t *testing.T) {
	g := lobby(t, 3)
	must(t, g.AddPlayer("bot", "Bot", true))
	g.SetConnected("p1", false)
	g.RemovePlayer("p0")
	equal(t, "host", g.state.HostID, "p2")
	g.RemovePlayer("p2")
	equal(t, "host", g.state.HostID, "p1")
	g.RemovePlayer("p1")
	equal(t, "host", g.state.HostID, "")
	g.RemovePlayer("nobody")
	equal(t, "players", len(g.state.Players), 1)
}

func TestRemoveCurrentPlayerPassesTheTurn(t *testing.T) {
	for _, phase := range []string{phaseRoll, phaseChoose, phaseCard} {
		g := table(t, 3)
		p := current(g)
		next := after(g, p)
		switch phase {
		case phaseChoose:
			g.state.Phase = phaseChoose
		case phaseCard:
			g.show(p, Card{Kind: kindBill})
		}
		g.RemovePlayer(p.ID)
		equal(t, phase+": turn", g.state.TurnID, next.ID)
		equal(t, phase+": phase", g.state.Phase, phaseRoll)
		checkInvariants(t, g)
	}
}

func TestRemoveLastInOrderWrapsRound(t *testing.T) {
	g := table(t, 3)
	g.beginTurn(2)
	g.RemovePlayer(current(g).ID)
	equal(t, "turn", g.state.TurnID, g.state.Players[0].ID)
}

func TestLeavingInTurnCountsEachRoundOnce(t *testing.T) {
	for seat, rounds := range []int{0, 0, 1} {
		g := table(t, 3)
		g.state.TurnID = g.state.Players[seat].ID
		g.state.Closing = &Closing{Left: 9}
		reports, bank := g.round, g.state.Rates.DecisionIn
		g.RemovePlayer(g.state.TurnID)
		equal(t, fmt.Sprintf("seat %d: rounds of the ending", seat), 9-g.state.Closing.Left, rounds)
		equal(t, fmt.Sprintf("seat %d: investor reports", seat), g.round-reports, rounds)
		equal(t, fmt.Sprintf("seat %d: rounds at the bank", seat), bank-g.state.Rates.DecisionIn, rounds)
	}
}

func TestARoundStillEndsWhenTheRestMissTheirTurns(t *testing.T) {
	g := table(t, 3)
	g.state.Closing = &Closing{Left: 9}
	g.state.Players[1].SkipTurns, g.state.Players[2].SkipTurns = 1, 1
	g.RemovePlayer(g.state.Players[0].ID)
	equal(t, "rounds of the ending", 9-g.state.Closing.Left, 1)
}

func TestRemoveWaitingSellerReleasesTheCard(t *testing.T) {
	g := table(t, 3)
	p := current(g)
	seller := after(g, p)
	last := after(g, seller)
	seller.Holdings = []Holding{{ID: "s", Kind: kindShares, Class: "DRZL", Price: 5, Qty: 10}}
	g.show(p, Card{Kind: kindShares, Class: "DRZL", Price: 40})
	do(t, g, p, Action{Type: "done"})
	equal(t, "still waiting", g.state.Phase, phaseCard)
	g.RemovePlayer(seller.ID)
	equal(t, "turn", g.state.TurnID, last.ID)
}

func TestRemoveFreesStakesAndLastOnePlaysOn(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	sendOut(other, 1_000_000)
	venture := spaceOf(g.state.Outer, kindVenture)
	g.state.Outer[venture].OwnerID = other.ID
	g.RemovePlayer(other.ID)
	equal(t, "stake", g.state.Outer[venture].OwnerID, "")
	equal(t, "turn", g.state.TurnID, p.ID)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	g.RemovePlayer(p.ID)
	equal(t, "empty game", g.state.Phase, phaseOver)
}

func TestRematchKeepsChoices(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	piece, dream, seq := p.Piece, p.DreamID, g.lastID
	sendOut(p, 50_000_000)
	fillPassport(p, 13)
	p.Pos = g.plotOf(dream) - 1
	g.moveOuter(p, 2)
	do(t, g, p, Action{Type: "buy"})
	g.startClosing(closingCalled, "")
	g.finish()
	equal(t, "winner", g.state.WinnerID, p.ID)
	equal(t, "pending", len(g.Pending()), 0)
	refused(t, g.Rematch("p1"))
	refused(t, g.Rematch("p0")) // they are still being shown the end
	g.StopWatching()
	must(t, g.Rematch("p0"))
	again := g.player(p.ID)
	equal(t, "phase", g.state.Phase, phaseLobby)
	equal(t, "piece", again.Piece, piece)
	equal(t, "dream", again.DreamID, dream)
	equal(t, "stamps", len(again.Stamps), 0)
	equal(t, "winner cleared", g.state.WinnerID, "")
	equal(t, "scores cleared", len(g.state.Scores), 0)
	equal(t, "nothing closing", g.state.Closing == nil, true)
	refused(t, g.Start("p0")) // everybody says again that they are ready
	everybodyReady(t, g)
	must(t, g.Start("p0"))
	if g.state.Log[0].Seq <= seq {
		t.Fatal("log numbers must keep rising across a rematch")
	}
}

func TestJobTitlesReadAsSentences(t *testing.T) {
	for title, want := range map[string]string{"Vet": "a vet", "Electrician": "an electrician", "GP": "a GP", "Train driver": "a train driver"} {
		if got := withArticle(title); got != want {
			t.Errorf("withArticle(%q) = %q, want %q", title, got, want)
		}
	}
}

func TestTheResultSurvivesTheWinnerLeaving(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	other := after(g, p)
	sendOut(p, 50_000_000)
	fillPassport(p, 13)
	p.Pos = g.plotOf(p.DreamID) - 1
	g.moveOuter(p, 1)
	do(t, g, p, Action{Type: "buy"})
	g.startClosing(closingCalled, "")
	g.finish()
	g.RemovePlayer(p.ID)
	equal(t, "phase", g.state.Phase, phaseOver)
	equal(t, "winner", g.state.WinnerID, p.ID)
	equal(t, "name", g.state.Winner.Name, p.Name)
	equal(t, "dream", g.state.Winner.DreamID, p.DreamID)
	equal(t, "stamps", len(g.state.Winner.Stamps), 13)
	equal(t, "host", g.state.HostID, other.ID)
	g.StopWatching()
	must(t, g.Rematch(other.ID))
	equal(t, "cleared for the next game", g.state.Winner == nil, true)
}
