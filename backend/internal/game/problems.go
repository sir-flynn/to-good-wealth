package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	problemEvery = 2 // landings, once somebody has their dream
	printedSize  = 2 // the size a problem's points are written for
	mostLost     = 16
	costStep     = 5_000

	paydaysPerSize = 2 // to put a problem right in full

	costFull = "full"
	costHalf = "half"

	conduct = "" // the manner of an answer that is about what somebody does, and not how they say it
)

type problemContent struct {
	Silence       result    `json:"silence"`
	SilenceLesson string    `json:"silenceLesson"`
	Problems      []trouble `json:"problems"`
}

// trouble is a problem as it is written. It belongs to one of the groups or to one of the events.
type trouble struct {
	ID       string          `json:"id"`
	Group    string          `json:"group"`
	World    string          `json:"world"`
	Needs    string          `json:"needs"`
	Title    string          `json:"title"`
	Note     string          `json:"note"`
	Lesson   string          `json:"lesson"`
	Answers  []troubleAnswer `json:"answers"`
	Versions []version       `json:"versions"`
}

type troubleAnswer struct {
	Label string `json:"label"`
	Cost  string `json:"cost"`
	Helps bool   `json:"helps"` // it pays the other players too
}

// price is what an answer costs somebody with this payday when the problem is this size.
func (a troubleAnswer) price(size, payday int) int {
	switch a.Cost {
	case costFull:
		return roundTo(size*payday*paydaysPerSize, costStep)
	case costHalf:
		return roundTo(size*payday*paydaysPerSize/2, costStep)
	}
	return 0
}

// scaled is what printed points come to at a size. Only losses grow with it.
func scaled(points, size int) int {
	if points >= 0 {
		return points
	}
	return max(-mostLost, points*size/printedSize)
}

func (r result) atSize(size int) result {
	r.Points = scaled(r.Points, size)
	if r.Later != nil {
		later := *r.Later
		later.Points = scaled(later.Points, size)
		r.Later = &later
	}
	return r
}

// troubles are the problems a group could still bring a player.
func (p *Player) troubles(group string) []*trouble {
	var open []*trouble
	all := content().problems.Problems
	for i := range all {
		if t := &all[i]; t.Group == group && p.fits(t.Needs) && !slices.Contains(p.faced, t.ID) {
			open = append(open, t)
		}
	}
	return open
}

// firstInLine is who may bring the next problem: anybody whose letter was left, then the biggest. Everybody has a turn before anybody
// has a second.
func firstInLine(p *Player, relying []Relying) (first Relying, found bool) {
	rank := func(r Relying) int {
		if r.Left {
			return biggestSize + r.Size
		}
		return r.Size
	}
	for _, again := range []bool{false, true} {
		for _, r := range relying {
			if rank(r) > rank(first) && (again || !slices.Contains(p.turnsHad, r.Group)) && len(p.troubles(r.Group)) > 0 {
				first, found = r, true
			}
		}
		if found {
			break
		}
	}
	return first, found
}

// inLine is who brings a player's next problem, if an event is on at the time or not.
func (g *Game) inLine(p *Player, relying []Relying, eventOn bool) (Relying, bool) {
	if eventOn && !p.metWorld {
		return g.reached(p), true
	}
	return firstInLine(p, relying)
}

// next is what a player may see coming, before their dream as well as after it.
func (g *Game) next(p *Player, relying []Relying) *Next {
	in, eventOn := 0, false
	if p.Fame != nil {
		in = problemEvery - p.landings%problemEvery
		eventOn = g.eventOnIn(g.roundsUntil(p, in))
	}
	r, ok := g.inLine(p, relying, eventOn)
	if !ok {
		return nil
	}
	return &Next{Group: r.Group, Name: r.Name, Size: r.Size, In: in, Cost: troubleAnswer{Cost: costFull}.price(r.Size, p.OuterIncome)}
}

// roundsUntil is how many new rounds begin before a player has landed this many more times.
func (g *Game) roundsUntil(p *Player, landings int) int {
	at, now := g.indexOf(p.ID), g.indexOf(g.state.TurnID)
	if at > now || at == now && g.state.Phase == phaseRoll {
		return landings - 1
	}
	return landings
}

// meetPublic is a landing by somebody who has their dream. Every second one brings a problem, while there are any left.
func (g *Game) meetPublic(p *Player, space *Space) {
	p.landings++
	if p.landings%problemEvery == 0 {
		if r, ok := g.inLine(p, g.relying(p), g.eventOnIn(0)); ok {
			g.bringProblem(p, r)
			return
		}
	}
	g.invite(p, space)
}

func (g *Game) bringProblem(p *Player, r Relying) {
	t := g.takeTrouble(p, r.Group)
	v := pick(g, t.Versions)
	from := &Problem{Group: r.Group, Name: r.Name, Size: r.Size, Why: r.Why}
	if r.Left {
		from.Why += ", and left the letter about it"
	}
	card := Card{Kind: kindProblem, Title: t.Title, Body: p.named(v.Body), Publicity: &Publicity{Problem: from}}
	g.spotlight = spotlight{lesson: t.Lesson, because: r.because()}
	for at, i := range g.rng.Perm(len(t.Answers)) {
		a := t.Answers[i]
		card.Publicity.Answers = append(card.Publicity.Answers, a.Label)
		card.Publicity.Costs = append(card.Publicity.Costs, a.price(r.Size, p.OuterIncome))
		g.spotlight.hows = append(g.spotlight.hows, conduct)
		g.spotlight.results = append(g.spotlight.results, v.Results[i].atSize(r.Size))
		if a.Helps && len(g.stillSaving(p)) > 0 {
			from.Helps, from.Note = &at, t.Note
		}
	}
	g.show(p, card)
}

// takeTrouble picks one of the problems a group could bring, and notes that they have had their turn.
func (g *Game) takeTrouble(p *Player, group string) *trouble {
	if group == groupWorld {
		p.metWorld = true
		all := content().problems.Problems
		return &all[slices.IndexFunc(all, func(t trouble) bool { return t.World == g.state.World.ID })]
	}
	if slices.Contains(p.turnsHad, group) {
		p.turnsHad = nil
	}
	p.turnsHad = append(p.turnsHad, group)
	t := pick(g, p.troubles(group))
	p.faced = append(p.faced, t.ID)
	return t
}

// solve carries out an answer to a problem. That the player can pay for it has been checked.
func (g *Game) solve(p *Player, option int) {
	card := g.state.Card
	cost, helps := card.Publicity.Costs[option], card.Publicity.Problem.Helps
	p.pay(-cost, card.Title)
	g.respond(p, option, conduct, g.spotlight.results[option], g.spotlight.lesson)
	out := card.Publicity.Outcome
	out.Paid, out.Because = cost, g.spotlight.because
	if helps != nil && *helps == option {
		if names := g.payTheOthers(p); names != "" {
			out.Notes = append(out.Notes, fmt.Sprintf("Others at the table were paid too: %s.", names))
		}
	}
}

// ignore is what happens to somebody who does not answer a problem.
func (g *Game) ignore(p *Player) {
	c := content().problems
	g.respond(p, -1, conduct, c.Silence.atSize(g.state.Card.Publicity.Problem.Size), c.SilenceLesson)
	g.state.Card.Publicity.Outcome.Because = g.spotlight.because
}

// stillSaving are the other players who do not have their dream yet.
func (g *Game) stillSaving(p *Player) []*Player {
	return slices.DeleteFunc(slices.Clone(g.state.Players), func(o *Player) bool { return o == p || o.Fame != nil })
}

// payTheOthers settles what suppliers were owed, and the other players are among the suppliers.
func (g *Game) payTheOthers(p *Player) string {
	var names []string
	for _, o := range g.stillSaving(p) {
		owed := o.Salary / 2
		if o.Ring == ringOuter {
			owed = o.OuterIncome / 4
		}
		o.pay(owed, "Paid by "+p.Name)
		names = append(names, o.Name)
	}
	return strings.Join(names, ", ")
}
