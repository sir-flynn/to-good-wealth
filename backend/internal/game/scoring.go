package game

import (
	"cmp"
	"fmt"
	"slices"
)

const (
	// Once somebody has their dream, the table plays on for at least this many more rounds and at most this many.
	leastRounds = 8
	mostRounds  = 14

	freedomPoints = 20
	stampPoints   = 3
	dreamPoints   = 60 // for any dream. Points by price made the cheap ones, which need the most stamps, win half as often as the dear ones
)

// dreamCome gives a player their dream, for what they have just paid. The first one to be bought starts the clock on the end of the game.
func (g *Game) dreamCome(p *Player, paid int) {
	s := &g.state
	p.DreamTurn = s.TurnNo
	g.settleCraze(p)
	g.becomeKnown(p)
	g.log(p.ID, fmt.Sprintf("%s bought %s.", p.Name, g.dream(p.DreamID).Name))
	g.tell(Happening{Kind: saysDreamBought, PlayerID: p.ID, Space: at(g.plotOf(p.DreamID)), Amount: paid})
	if s.Closing == nil {
		s.Closing = &Closing{
			Why: closingDream, Least: leastRounds, Most: mostRounds, FirstID: p.ID,
			Worth: Worth{Freedom: freedomPoints, Stamp: stampPoints, Reputation: startReputation},
		}
		g.shortenClosing()
	}
}

// Why the countdown began.
const (
	closingDream  = "dream"  // somebody bought theirs
	closingCalled = "called" // everybody agreed to call time
	closingLate   = "late"   // it had gone on for long enough
)

// countDown puts the rounds left into one figure. While somebody is in The Grind that is the most there can be, since only their leaving
// makes it fewer.
func (g *Game) countDown() {
	c := g.state.Closing
	if c == nil || !g.inPlay() {
		return
	}
	c.Left = c.Most
	if g.allFree() {
		c.Left = max(1, c.Least)
	}
	c.Total = c.gone + c.Left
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
	c.Least, c.Most = max(0, c.Least-1), c.Most-1
	c.gone++
	if c.Most > 0 && (c.Least > 0 || !g.allFree()) {
		return false
	}
	g.finish()
	return true
}

func (p *Player) score(g *Game) Score {
	s := Score{PlayerID: p.ID, Name: p.Name, Stamps: len(p.Stamps) * stampPoints, DreamWorth: dreamPoints, DreamTurn: p.DreamTurn}
	if p.Ring == ringOuter {
		s.Freedom = freedomPoints
	}
	if p.hasDream() {
		s.Dream = s.DreamWorth
	}
	if p.Fame != nil {
		s.Reputation, s.Style = p.Fame.Reputation, p.Fame.Name
	}
	if l := g.state.Legacy; l != nil && l.ByID == p.ID {
		s.Lasting = legacyPoints
	}
	s.Total = s.Freedom + s.Stamps + s.Dream + s.Reputation + s.Lasting
	return s
}

// keepScore puts everybody in order, best first, from the moment the end is in sight. Level scores go to the better reputation, then to
// whoever had their dream first, then to the most cash.
func (g *Game) keepScore() {
	s := &g.state
	if s.Closing == nil || !g.inPlay() {
		return
	}
	order := slices.Clone(s.Players)
	scores := map[string]Score{}
	for _, p := range order {
		scores[p.ID] = p.score(g)
	}
	slices.SortStableFunc(order, func(a, b *Player) int {
		return cmp.Or(
			cmp.Compare(scores[b.ID].Total, scores[a.ID].Total),
			cmp.Compare(scores[b.ID].Reputation, scores[a.ID].Reputation),
			cmp.Compare(a.dreamOrder(), b.dreamOrder()),
			cmp.Compare(b.Cash, a.Cash),
		)
	})
	s.Scores = make([]Score, 0, len(order))
	for _, p := range order {
		s.Scores = append(s.Scores, scores[p.ID])
	}
}

func (p *Player) dreamOrder() int {
	if p.DreamTurn == 0 {
		return 1 << 30
	}
	return p.DreamTurn
}

func (g *Game) finish() {
	s := &g.state
	g.hearTheRest()
	for _, p := range s.Players {
		g.comeClean(p)
	}
	g.keepScore()
	s.Closing.Left, s.Closing.Total = 0, s.Closing.gone
	best := g.player(s.Scores[0].PlayerID)
	s.Phase, s.WinnerID, s.Card, s.Waiting = phaseOver, best.ID, nil, []string{}
	s.Winner = &Winner{Name: best.Name, DreamID: best.DreamID, Bought: best.hasDream(), Stamps: slices.Clone(best.Stamps), Points: s.Scores[0].Total}
	g.log(best.ID, fmt.Sprintf("%s wins with %d points.", best.Name, s.Scores[0].Total))
}
