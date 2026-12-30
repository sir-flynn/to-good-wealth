package game

import (
	"cmp"
	"fmt"
	"slices"
)

const (
	freedomPoints = 20
	stampPoints   = 3
	dreamPoints   = 60 // for any dream. Points by price made the cheap ones, which need the most stamps, win half as often as the dear ones

	keptEach = 25_000 // of each payday, from things owned
	keptMost = 30
)

// dreamCome gives a player their dream, for what they have just paid. The first one to be bought starts the clock on the end of the game.
func (g *Game) dreamCome(p *Player, paid int) {
	s := &g.state
	p.DreamTurn = s.TurnNo
	g.settleCraze(p)
	g.becomeKnown(p)
	g.log(p.ID, fmt.Sprintf("%s bought %s.", p.Name, g.dream(p.DreamID).Name))
	g.tell(Happening{Kind: saysDreamBought, PlayerID: p.ID, Space: at(g.plotOf(p.DreamID)), Amount: paid})
	g.startClosing(closingDream, p.ID, g.fullRounds()+1)
}

func (p *Player) score(g *Game) Score {
	s := Score{PlayerID: p.ID, Name: p.Name, Stamps: len(p.Stamps) * stampPoints, DreamWorth: dreamPoints, DreamTurn: p.DreamTurn, Kept: p.keeps()}
	if p.Ring == ringOuter {
		s.Freedom = freedomPoints
		if p.walked {
			s.Freedom = walkPoints
		}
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
	s.Total = s.Freedom + s.Stamps + s.Dream + s.Reputation + s.Lasting + s.Kept
	return s
}

// keeps is the points for what carries on without its owner. A pension is not something they own, and stops with them.
func (p *Player) keeps() int {
	switch {
	case p.Ring != ringOuter:
		return 0
	case p.kept != nil:
		return *p.kept
	}
	pays := 0
	for _, h := range p.Holdings {
		pays += h.Cashflow
	}
	return min(keptMost, max(0, pays)/keptEach)
}

// fixKept counts what carries on once and for all, so that nobody gains by buying on their last turn.
func (p *Player) fixKept() {
	p.kept = nil
	points := p.keeps()
	p.kept = &points
}

// placed is a player with their points, for putting everybody in order.
type placed struct {
	Score
	p *Player
}

// scoreShared is what decided a game that nothing decided.
const scoreShared = "shared"

// decisions put two players in order, the first that tells them apart. All but the total settle a tie.
var decisions = []struct {
	name    string
	compare func(a, b placed) int
}{
	{"total", func(a, b placed) int { return cmp.Compare(b.Total, a.Total) }},
	{"reputation", func(a, b placed) int { return cmp.Compare(b.Reputation, a.Reputation) }},
	{"dream", func(a, b placed) int { return cmp.Compare(a.p.dreamOrder(), b.p.dreamOrder()) }},
	{"kept", func(a, b placed) int { return cmp.Compare(b.Kept, a.Kept) }},
	{"cash", func(a, b placed) int { return cmp.Compare(b.p.savings(), a.p.savings()) }},
}

// toldApart is what puts one player ahead of the other, and how.
func toldApart(a, b placed) (string, int) {
	for _, d := range decisions {
		if c := d.compare(a, b); c != 0 {
			return d.name, c
		}
	}
	return scoreShared, 0
}

// standings has everybody in order, best first.
func (g *Game) standings() []placed {
	order := make([]placed, 0, len(g.state.Players))
	for _, p := range g.state.Players {
		order = append(order, placed{p.score(g), p})
	}
	slices.SortStableFunc(order, func(a, b placed) int {
		_, c := toldApart(a, b)
		return c
	})
	return order
}

// parts are what a total is made of, in the order it is counted.
var parts = []struct {
	name   string
	points func(s Score) int
}{
	{"freedom", func(s Score) int { return s.Freedom }},
	{"stamps", func(s Score) int { return s.Stamps }},
	{"dream", func(s Score) int { return s.Dream }},
	{"kept", func(s Score) int { return s.Kept }},
	{"lasting", func(s Score) int { return s.Lasting }},
	{"reputation", func(s Score) int { return s.Reputation }},
}

// decided is what settled the game between the first two: the part that put the winner furthest ahead, or whatever broke a tie.
func decided(order []placed) string {
	if len(order) < 2 {
		return ""
	}
	first, second := order[0], order[1]
	by, _ := toldApart(first, second)
	if by != "total" {
		return by
	}
	most := 0
	for _, part := range parts {
		if lead := part.points(first.Score) - part.points(second.Score); lead > most {
			by, most = part.name, lead
		}
	}
	return by
}

// keepScore puts everybody's points on the table from the moment the end is in sight. While they are sealed, each player hears only of
// their own, and nobody is told who is ahead.
func (g *Game) keepScore() {
	s := &g.state
	if s.Closing == nil || !g.inPlay() {
		return
	}
	s.Scores = []Score{}
	if s.Closing.Sealed {
		for _, p := range s.Players {
			own := p.score(g)
			p.mine.Score = &own
		}
		return
	}
	for _, at := range g.standings() {
		s.Scores = append(s.Scores, at.Score)
	}
}

// savings is all the cash a player has, with what they set aside for tax or put down on a dream they never bought.
func (p *Player) savings() int {
	all := p.Cash
	if p.Ministry != nil {
		all += p.Ministry.Pot
	}
	if !p.hasDream() {
		all += p.Reserved
	}
	return all
}

func (p *Player) dreamOrder() int {
	if p.DreamTurn == 0 {
		return 1 << 30
	}
	return p.DreamTurn
}
