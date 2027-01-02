package game

import (
	"fmt"
	"slices"
)

const (
	callEvery = 5 // rounds between one question and the next

	voteYes = 0
	voteNo  = 1
)

// callTime asks the table to agree to have the last lap now. Once everybody else has gone, it takes the last person straight to the end.
func (g *Game) callTime(p *Player) error {
	s := &g.state
	switch {
	case s.Phase != phaseRoll || p.ID != s.TurnID:
		return refuse("you can only call time before you roll")
	case p.Bot:
		return refuse("only people can call time")
	case s.Closing != nil && s.Closing.Skip:
		g.endGame()
		return nil
	case g.closing():
		return refuse("the end is already settled")
	case s.Call != nil:
		return refuse("the table is already being asked")
	case s.CallIn > 0:
		return refuse("the table was asked not long ago, so play on for a while")
	}
	s.Call, s.CallIn = &Vote{ByID: p.ID, Yes: []string{p.ID}, Waiting: []string{}}, callEvery
	g.log(p.ID, fmt.Sprintf("%s would like to call time.", p.Name))
	return nil // whoever has to answer is counted next, with everything else
}

// vote answers that. Nobody waits for their turn to do it, and nobody has to play any differently until everybody has.
func (g *Game) vote(p *Player, option int) error {
	c := g.state.Call
	switch {
	case c == nil || !g.inPlay():
		return refuse("there is nothing to vote on")
	case !slices.Contains(c.Waiting, p.ID):
		return refuse("you have no answer to give")
	case option != voteYes && option != voteNo:
		return refuse("the answer is yes or no")
	}
	if option == voteNo {
		g.state.Call = nil
		g.log(p.ID, fmt.Sprintf("%s would rather play on.", p.Name))
		return nil
	}
	c.Yes = append(c.Yes, p.ID)
	return nil
}

// countCall works out who still has to answer, since anybody may have left or lost their connection. Whoever is away or in bed is not asked.
func (g *Game) countCall() {
	s := &g.state
	c := s.Call
	if c == nil {
		return
	}
	if g.player(c.ByID) == nil || !g.inPlay() {
		s.Call = nil
		return
	}
	c.Yes = slices.DeleteFunc(c.Yes, func(id string) bool { return g.player(id) == nil })
	c.Waiting = []string{}
	for _, p := range g.people() {
		if !p.away() && !p.Asleep && !slices.Contains(c.Yes, p.ID) {
			c.Waiting = append(c.Waiting, p.ID)
		}
	}
	if len(c.Waiting) == 0 {
		g.startClosing(closingCalled, "")
		g.log("", "Everybody agreed to call time. This round is finished, and then everybody has one more turn.")
	}
}

// dropCall gives up on an answer once the turn is back with whoever asked, so that nobody can hold it open by saying nothing.
func (g *Game) dropCall(turnID string) {
	if c := g.state.Call; c != nil && c.ByID == turnID {
		g.state.Call = nil
		g.log("", "Not everybody answered about calling time, so the table plays on.")
	}
}
