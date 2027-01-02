package game

import (
	"slices"
	"strconv"
	"strings"
)

const postcardEvery = 10 // rounds

// carryOn says whether to play on after the result, with 0 for yes and 1 for no. The first yes asks everybody else who is connected. While
// the table is already playing on, a yes joins in.
func (g *Game) carryOn(p *Player, option int) error {
	s := &g.state
	switch {
	case p.Bot:
		return refuse("only people can say that")
	case option != voteYes && option != voteNo:
		return refuse("the answer is yes or no")
	case s.Encore != nil && g.inPlay():
		if !p.Resting || option == voteNo {
			return refuse("the table is already playing on")
		}
		return nil // which is all it takes, as any move of their own would
	case s.Phase != phaseOver || s.Result == nil:
		return refuse("the game has not ended yet")
	case g.Watching():
		return g.stillWatching()
	}
	v := s.Result.CarryOn
	if v == nil {
		if option == voteNo {
			return refuse("nobody has asked to play on")
		}
		v = &Vote{ByID: p.ID, Yes: []string{}, Waiting: g.present()}
		s.Result.CarryOn = v
	}
	g.dropAnswer(p.ID)
	if option == voteYes {
		v.Yes = append(v.Yes, p.ID)
	}
	g.countCarryOn()
	return nil
}

func (g *Game) dropAnswer(id string) {
	is := func(v string) bool { return v == id }
	v := g.state.Result.CarryOn
	v.Yes, v.Waiting = slices.DeleteFunc(v.Yes, is), slices.DeleteFunc(v.Waiting, is)
}

// countCarryOn plays on once everybody has answered, or puts the question away if nobody wants to any more.
func (g *Game) countCarryOn() {
	v := g.state.Result.CarryOn
	switch {
	case v == nil:
	case len(v.Yes) == 0:
		g.state.Result.CarryOn = nil
	case len(v.Waiting) == 0:
		g.startEncore()
	case !slices.Contains(v.Yes, v.ByID):
		v.ByID = v.Yes[0] // whoever asked has gone, or thought better of it
	}
}

// StopAsking plays on without whoever has not answered. The room calls it when they have had long enough.
func (g *Game) StopAsking() {
	if r := g.state.Result; g.state.Phase == phaseOver && r != nil && r.CarryOn != nil {
		r.CarryOn.Waiting = []string{}
		g.countCarryOn()
	}
}

// Asking reports whether somebody still has to say whether they will play on.
func (g *Game) Asking() bool {
	r := g.state.Result
	return g.state.Phase == phaseOver && r != nil && r.CarryOn != nil
}

// startEncore has the same table play on from its first seat. The result is safe: there is no countdown out here and nothing is counted.
func (g *Game) startEncore() {
	s := &g.state
	g.after.saved = &savedResult{s.WinnerID, s.Winner, s.Closing}
	yes := s.Result.CarryOn.Yes
	s.Result.CarryOn, s.Result.Watching = nil, nil
	s.Quarters = nil
	s.Encore, s.Closing, s.Scores, s.WinnerID, s.Winner = &Encore{}, nil, []Score{}, "", nil
	for _, p := range g.people() {
		p.Resting = !slices.Contains(yes, p.ID)
		if !p.Connected && p.Missed == nil {
			p.startMissing()
		}
	}
	for _, p := range s.Players {
		for i := range p.Holdings {
			p.Holdings[i].raised = false // one level at most was only for the last lap
		}
	}
	g.log("", "The result is safe, and life goes on.")
	g.handOver(0, true, false) // the round is counted when it is over
	g.takeStock(s.TurnID)
}

// playOn counts a round after the end, and sends a postcard now and then.
func (g *Game) playOn() {
	e := g.state.Encore
	if e == nil {
		return
	}
	e.Rounds++
	if e.Rounds%postcardEvery == 0 {
		e.Postcard = g.postcard(e.Rounds)
		g.log("", e.Postcard)
	}
}

// postcard is news of somebody at the table, in turn, from some years after the evening everybody was counted.
func (g *Game) postcard(rounds int) string {
	n := rounds/postcardEvery - 1
	p := g.state.Players[n%len(g.state.Players)]
	words, thing := content().ending.Empty, ""
	if best := p.bestThing(); best != nil {
		words, thing = content().ending.Postcards, best.Name
	}
	return strings.NewReplacer("{years}", strconv.Itoa(rounds), "{name}", p.Name, "{thing}", thing).Replace(words[n%len(words)])
}

// stopHere goes back to the result as it was. Only the host may, or anybody while the host is not there.
func (g *Game) stopHere(p *Player) error {
	s := &g.state
	host := g.player(s.HostID)
	switch {
	case s.Encore == nil || !g.inPlay():
		return refuse("the table is not playing on")
	case p.Bot || p.ID != s.HostID && host != nil && host.Connected:
		return refuse("only the host can stop here")
	}
	was := g.after.saved
	s.Phase, s.Encore, s.Card, s.Waiting, s.Passed = phaseOver, nil, nil, []string{}, nil
	s.WinnerID, s.Winner, s.Closing, s.Scores = was.winnerID, was.winner, was.closing, slices.Clone(s.Result.Scores)
	for _, p := range s.Players {
		p.Resting = false
	}
	return nil
}

// lookedAway is for somebody who comes or goes once the game is over. They get the results without the finale, and nobody waits for them.
func (g *Game) lookedAway(id string) {
	if g.state.Result == nil {
		return
	}
	g.stopWatching(id)
	if p := g.player(id); g.state.Result.CarryOn != nil && (p == nil || !p.Connected) {
		g.dropAnswer(id)
		g.countCarryOn()
	}
}
