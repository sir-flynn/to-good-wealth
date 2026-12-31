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
	g.lastPost()
	g.clearRows()
	g.letOutTheFree()
	g.finishPaidWorks()
	loose := g.hearSuits()
	opened := g.openTheQuarters()
	before := g.standings()
	loose = append(loose, g.tellSecrets(before)...)
	for _, p := range s.Players {
		if p.LastChoice == "" && len(p.Holdings) > 0 {
			p.LastChoice = lastRunning // nobody has to say so
		}
	}
	order := g.standings()
	s.Scores = []Score{}
	r := &Result{WinnerIDs: []string{}, Decided: decided(order), Places: placings(order), Before: orderOf(before), Loose: loose, Epilogues: g.epilogues(), Quarters: opened, Watching: g.present()}
	var names []string
	for _, at := range order {
		s.Scores = append(s.Scores, at.Score)
		if _, c := toldApart(order[0], at); c == 0 {
			r.WinnerIDs, names = append(r.WinnerIDs, at.PlayerID), append(names, at.Name)
		}
	}
	r.Scores = slices.Clone(s.Scores)
	s.Result, s.Call, s.CallIn = r, nil, 0
	s.Closing.Left, s.Closing.Skip = 0, false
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

// letOutTheFree has anybody whose things cover what they spend leave The Grind. That happens as a turn begins, and nobody has another, so what
// they bought on their last one would count for nothing.
func (g *Game) letOutTheFree() {
	for _, p := range g.state.Players {
		if p.isFree() {
			g.crossOver(p)
		}
	}
}

// finishPaidWorks counts work as done where it has been paid for. The builders only ever keep somebody waiting. Work that stopped for want
// of money has not been paid for.
func (g *Game) finishPaidWorks() {
	for _, p := range g.state.Players {
		for i := range p.Holdings {
			if h := &p.Holdings[i]; h.Works != nil && !h.Works.Stopped {
				g.finishWorks(p, h)
			}
		}
		p.refresh()
	}
}

// hearSuits hears every case that is still open.
func (g *Game) hearSuits() []LooseEnd {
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
	g.seeComebacks()
	return loose
}

// tellSecrets lets every lie come out, one at a time, with what it cost and who is where after it. Before is the order until then.
func (g *Game) tellSecrets(before []placed) []LooseEnd {
	loose, order := []LooseEnd{}, orderOf(before)
	for _, p := range g.state.Players {
		g.openDrawers(p)
		for p.Fame != nil && len(p.Fame.due) > 0 {
			had := p.score(g).Total
			g.comeClean(p)
			news := p.Fame.News
			end := LooseEnd{Kind: looseNews, PlayerID: p.ID, About: news.About, Text: news.Text, Change: news.Change, Points: p.score(g).Total - had}
			if now := orderOf(g.standings()); !slices.Equal(now, order) {
				order, end.Order = now, now
			}
			loose = append(loose, end)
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
