package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	// Landings, once somebody has their dream: three like anybody else's and then the press, three more and then a problem.
	publicEvery  = 4
	problemEvery = 8
	printedSize  = 2 // the size a problem's points are written for
	mostLost     = 16
	costStep     = 5_000

	costFull = "full"
	costHalf = "half"

	conduct = "" // the manner of an answer that is about what somebody does, and not how they say it
)

type problemContent struct {
	Silence       string    `json:"silence"`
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

func (t *trouble) name() string { return t.Title }

type troubleAnswer struct {
	Label string `json:"label"`
	Cost  string `json:"cost"`
	Helps bool   `json:"helps"` // it pays the other players too
}

// inFull is what it takes to put a problem of this size right: two paydays for a small one, three and a half for a large one and five for
// a very large one. Losses grow faster than that, so that a big one can still be put right by somebody who kept cash back.
func inFull(size, payday int) int { return (3*size + 1) * payday / 2 }

// price is what an answer costs somebody whose best payday is this when the problem is this size.
func (a troubleAnswer) price(size, payday int) int {
	switch a.Cost {
	case costFull:
		return roundTo(inFull(size, payday), costStep)
	case costHalf:
		return roundTo(inFull(size, payday)/2, costStep)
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

// meetsEvent tells whether an event reaches a player who is in public this many rounds from now. It does so through their hotels, and once.
func (g *Game) meetsEvent(p *Player, rounds int) bool {
	return g.eventOnIn(rounds) && !p.metWorld && p.hotels() > 0
}

// next is what a player may see coming, before their dream as well as after it.
func (g *Game) next(p *Player, relying []Relying) *Next {
	in := 0
	r, ok := firstInLine(p, relying)
	if p.hasDream() {
		in = problemEvery - p.landings%problemEvery
		for soon := publicEvery - p.landings%publicEvery; soon <= in; soon += publicEvery {
			if g.meetsEvent(p, g.roundsUntil(p, soon)) { // which takes the place of the press too
				r, in, ok = g.reached(p), soon, true
			}
		}
	}
	if !ok {
		return nil
	}
	return &Next{Group: r.Group, Name: r.Name, Size: r.Size, In: in, Cost: p.problemCosts(troubleAnswer{Cost: costFull}.price(r.Size, p.Scale))}
}

// roundsUntil is how many new rounds begin before a player has landed this many more times.
func (g *Game) roundsUntil(p *Player, landings int) int {
	at, now := g.indexOf(p.ID), g.indexOf(g.state.TurnID)
	if at > now || at == now && g.state.Phase == phaseRoll {
		return landings - 1
	}
	return landings
}

// meetPublic is a landing by somebody who has their dream. One in four is the press or, every other time, a problem. The rest are like
// anybody else's, for which it reports false, or what they own would hardly grow once they had their dream. While an event is on, it comes
// first. Once there are no problems left it is always the press.
func (g *Game) meetPublic(p *Player, space *Space) bool {
	p.landings++
	if p.landings%publicEvery != 0 {
		return g.dreamCalls(p)
	}
	if g.meetsEvent(p, 0) {
		g.bringProblem(p, g.reached(p))
		return true
	}
	if p.landings%problemEvery == 0 {
		if r, ok := firstInLine(p, g.relying(p)); ok {
			g.bringProblem(p, r)
			return true
		}
	}
	if g.dreamCalls(p) {
		return true
	}
	g.invite(p, space)
	return true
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
		card.Publicity.Costs = append(card.Publicity.Costs, p.problemCosts(a.price(r.Size, p.Scale)))
		g.spotlight.hows = append(g.spotlight.hows, conduct)
		g.spotlight.results = append(g.spotlight.results, v.Results[i].atSize(r.Size))
		if a.Helps && len(g.stillSaving(p)) > 0 {
			from.Helps, from.Note = &at, t.Note
		}
	}
	g.easeProblem(p, &card, troubleAnswer{Cost: costFull}.price(r.Size, p.Scale))
	g.helpWith(p, &card)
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
	t := pickFresh(g, p.troubles(group), (*trouble).name)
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
	g.leaveUnpaid(p, g.spotlight.results[option])
}

// ignore is what happens to somebody who does not answer a problem.
func (g *Game) ignore(p *Player) {
	c := content().problems
	r := g.spotlight.results[g.worstFor(p)]
	r.Text = c.Silence
	g.respond(p, -1, conduct, r, c.SilenceLesson)
	g.state.Card.Publicity.Outcome.Because = g.spotlight.because
	g.leaveUnpaid(p, r)
}

// leaveUnpaid is for an answer that keeps suppliers waiting for their money. One of the other players was among them, and has grounds to
// sue. The engine picks which, so nobody can aim, and one deed can only bring one case.
func (g *Game) leaveUnpaid(p *Player, r result) {
	if !r.Unpaid {
		return
	}
	suppliers := slices.DeleteFunc(g.stillSaving(p), func(o *Player) bool { return !g.mayHarm(groundUnpaid, p, o) })
	if len(suppliers) == 0 {
		return
	}
	owed := pick(g, suppliers)
	g.wrong(groundUnpaid, p, owed, nil)
	out := g.state.Card.Publicity.Outcome
	out.Notes = append(out.Notes, owed.Name+" was one of the suppliers left waiting.")
}

// worstFor is the answer that silence is taken for: the worst of the free ones or, where the only free one does some good, the worst of
// them all. So nobody gains by letting the clock run out.
func (g *Game) worstFor(p *Player) int {
	worst := func(from []int) int {
		return slices.MinFunc(from, func(a, b int) int { return g.worthOf(p, a) - g.worthOf(p, b) })
	}
	var all, free []int
	for i, cost := range g.state.Card.Publicity.Costs {
		all = append(all, i)
		if cost == 0 {
			free = append(free, i)
		}
	}
	if i := worst(free); g.worthOf(p, i) <= 0 {
		return i
	}
	return worst(all)
}

// stillSaving are the other players who do not have their dream yet.
func (g *Game) stillSaving(p *Player) []*Player {
	return slices.DeleteFunc(slices.Clone(g.state.Players), func(o *Player) bool { return o == p || o.hasDream() })
}

// payTheOthers settles what suppliers were owed, and the other players are among the suppliers.
func (g *Game) payTheOthers(p *Player) string {
	var names []string
	for _, o := range g.stillSaving(p) {
		owed := o.Salary / 2
		if o.Ring == ringOuter {
			owed = o.Scale / 4
		}
		o.pay(owed, "Paid by "+p.Name)
		names = append(names, o.Name)
	}
	return strings.Join(names, ", ")
}
