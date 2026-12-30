package game

import (
	"fmt"
	"slices"
	"strings"
)

// The kinds of loose end.
const (
	looseSuit = "suit"
	looseNews = "news"
)

// finish settles everything at once and says how it ended. Nothing after this needs anybody's browser: the finale is only ever shown.
func (g *Game) finish() {
	s := &g.state
	loose := g.tieUp()
	for _, p := range s.Players {
		p.mine.Score = nil
		if p.LastChoice == "" && len(p.Holdings) > 0 {
			p.LastChoice = lastRunning // nobody has to say so
		}
	}
	order := g.standings()
	s.Scores = []Score{}
	r := &Result{WinnerIDs: []string{}, Decided: decided(order), Loose: loose, Epilogues: g.epilogues(), Watching: g.present()}
	var names []string
	for _, at := range order {
		s.Scores = append(s.Scores, at.Score)
		if _, c := toldApart(order[0], at); c == 0 {
			r.WinnerIDs, names = append(r.WinnerIDs, at.PlayerID), append(names, at.Name)
		}
	}
	r.Scores = slices.Clone(s.Scores)
	s.Result, s.Call, s.CallIn = r, nil, 0
	s.Closing.Left, s.Closing.Door, s.Closing.Sealed, s.Closing.Skip = 0, false, false, false
	best := order[0].p
	s.Phase, s.WinnerID, s.Card, s.Waiting = phaseOver, best.ID, nil, []string{}
	s.Winner = &Winner{Name: best.Name, DreamID: best.DreamID, Bought: best.hasDream(), Stamps: slices.Clone(best.Stamps), Points: s.Scores[0].Total}
	g.tell(Happening{Kind: saysLastDay})
	if len(names) > 1 {
		g.log("", fmt.Sprintf("%s share the win, with %d points each.", inAList(names), s.Scores[0].Total))
		return
	}
	g.log(best.ID, fmt.Sprintf("%s wins with %d points.", best.Name, s.Scores[0].Total))
}

// tieUp hears every case that is still open and then lets every lie come out, since both change what people think of somebody.
func (g *Game) tieUp() []LooseEnd {
	loose := []LooseEnd{}
	for _, s := range g.hearTheRest() {
		end := LooseEnd{Kind: looseSuit, PlayerID: s.FromID, Ref: s.ID, Text: s.Outcome.Line}
		for _, c := range s.Outcome.Changes {
			if c.PlayerID == s.FromID {
				end.Change = c.Change
			}
		}
		loose = append(loose, end)
	}
	for _, p := range g.state.Players {
		g.openDrawers(p)
		if g.comeClean(p) {
			loose = append(loose, LooseEnd{Kind: looseNews, PlayerID: p.ID, About: p.Fame.News.About, Text: p.Fame.News.Text, Change: p.Fame.News.Change})
		}
	}
	return loose
}

// inAList joins names as a sentence would.
func inAList(names []string) string {
	last := len(names) - 1
	if last < 1 {
		return strings.Join(names, "")
	}
	return strings.Join(names[:last], ", ") + " and " + names[last]
}

// watched is somebody's page saying that the finale is over, or that they have skipped it.
func (g *Game) watched(p *Player) error {
	if g.state.Phase != phaseOver || g.state.Result == nil {
		return refuse("the game has not ended yet")
	}
	g.stopWatching(p.ID)
	return nil
}

func (g *Game) stopWatching(id string) {
	r := g.state.Result
	r.Watching = slices.DeleteFunc(r.Watching, func(w string) bool { return w == id })
}

// StopWatching lets the table move on without whoever is still being shown the end.
func (g *Game) StopWatching() {
	if r := g.state.Result; r != nil {
		r.Watching = nil
	}
}

// Watching reports whether anybody is still being shown the end.
func (g *Game) Watching() bool { return g.state.Result != nil && len(g.state.Result.Watching) > 0 }

func (g *Game) stillWatching() error {
	return refuse("somebody is still being shown how it ended, so give them a moment")
}
