package game

import (
	"cmp"
	"fmt"
	"slices"
)

const (
	freedomPoints = 10
	dreamPoints   = 20 // for any dream. With 30 a short game was over on the day of the first one, and the second was too far behind to answer it
	legacyPoints  = 5  // for the Plain Bill
	partPoints    = 5  // for each part of a landmark

	nameStep      = 2 // of reputation above what everybody starts with, for each point. In fives, like the rest, one crowded game in seven was level at the top
	namePoints    = 1
	doubtedPoints = -5
)

// rungs are what the businesses, properties and hotels somebody owns have to pay each payday for each five points. Every second one is about
// twice as much as the last but one.
var rungs = []int{180_000, 250_000, 350_000, 500_000, 700_000, 1_000_000, 1_400_000, 2_000_000, 2_800_000}

const rungPoints = 5

// quarterPoints is what each quarter somebody runs brings them at the final count, with 2, 3, 4, 5 and 6 players. The more there are, the more
// of a lottery the end would otherwise be.
var quarterPoints = [maxPlayers - MinPlayers + 1]int{15, 14, 12, 9, 9}

// dreamCome gives a player their dream, for what they have just paid.
func (g *Game) dreamCome(p *Player, paid int) {
	s := &g.state
	p.DreamTurn, g.dreamt = s.TurnNo, true
	g.settleCraze(p)
	g.becomeKnown(p)
	g.log(p.ID, fmt.Sprintf("%s bought %s.", p.Name, g.dream(p.DreamID).Name))
	g.tell(Happening{Kind: saysDreamBought, PlayerID: p.ID, Space: at(g.plotOf(p.DreamID)), Amount: paid})
	g.cheapenDreams()
}

func (p *Player) score(g *Game) Score {
	s := Score{
		PlayerID: p.ID, Name: p.Name, DreamWorth: dreamPoints, DreamTurn: p.DreamTurn,
		Empire: rungsAt(p.empire()) * rungPoints, Comebacks: p.cameBack(),
		Pays: p.empire(), Coming: p.empireToCome() - p.empire(),
	}
	if p.Ring == ringOuter {
		s.Freedom = freedomPoints
	}
	if p.hasDream() {
		s.Dream = dreamPoints
	}
	if p.Fame != nil {
		s.Reputation, s.Style = pointsForName(p.Fame.Reputation), p.Fame.Name
	}
	if l := g.state.Legacy; l != nil && l.ByID == p.ID {
		s.Landmarks = legacyPoints
	}
	s.Landmarks += g.partsOf(p.ID) * partPoints
	s.Quarters, s.InHand = g.quartersWon(p)*g.state.Race.Worth.Quarter, g.inHand(p)
	s.Total = max(0, s.Freedom+s.Dream+s.Empire+s.Reputation+s.Landmarks+s.Comebacks+s.Quarters) // never what is in hand
	return s
}

// empire is what the businesses, properties and hotels of somebody in The Good Life pay each payday. Shares, a pension and cash are not
// something they run.
func (p *Player) empire() int {
	if p.Ring != ringOuter {
		return 0
	}
	pays := 0
	for _, h := range p.Holdings {
		if h.Kind != kindShares {
			pays += h.Cashflow
		}
	}
	return pays
}

// worth is what brings points at a table of this size, for the pages to tell.
func worth(players int, length string) Worth {
	quarter := quarterPoints[min(maxPlayers, max(MinPlayers, players))-MinPlayers]
	return Worth{Freedom: freedomPoints, Rungs: rungs, Rung: rungPoints, NameFrom: startReputation, NameStep: nameStep, Name: namePoints, Quarter: quarter, Part: partPoints, HonourFrom: honourFrom[length], MoneyPer: moneyPer}
}

// rungsAt is how many rungs somebody whose empire pays this much stands on.
func rungsAt(pays int) int {
	n := 0
	for n < len(rungs) && pays >= rungs[n] {
		n++
	}
	return n
}

func pointsForName(reputation int) int {
	if reputation < doubtedBelow {
		return doubtedPoints
	}
	return max(0, reputation-startReputation) / nameStep * namePoints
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
	{"dream", func(a, b placed) int { return cmp.Compare(a.p.dreamOrder(), b.p.dreamOrder()) }},
	{"kept", func(a, b placed) int { return cmp.Compare(b.p.empire(), a.p.empire()) }},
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

// part is one source of points, by its name in Score.
type part struct {
	name   string
	points func(s Score) int
}

// parts are what a total is made of, in the order it is counted.
var parts = []part{
	{"freedom", func(s Score) int { return s.Freedom }},
	{"dream", func(s Score) int { return s.Dream }},
	{"kept", func(s Score) int { return s.Empire }},
	{"lasting", func(s Score) int { return s.Landmarks }},
	{"comebacks", func(s Score) int { return s.Comebacks }},
	{"reputation", func(s Score) int { return s.Reputation }},
	{"quarters", func(s Score) int { return s.Quarters }},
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

// keepScore puts everybody's points on the table, from the first turn to the last. There are none while a table plays on after the end.
func (g *Game) keepScore() {
	s := &g.state
	if s.Encore != nil || !g.inPlay() {
		return
	}
	s.Scores = []Score{}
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
