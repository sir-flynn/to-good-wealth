package game

import "fmt"

const (
	crazeSign      = 0  // the answer to a large cheque that a bad offer punishes
	crazeKeptPrice = 40 // months of what it makes, for one somebody keeps
	crazeClass     = "own idea"
	silenceMark    = 10 // off the reputation of somebody who said nothing, from the day they arrive in The Good Life, or at once if they have
)

// lastChoice is a way to end it, with the sum on its button and what choosing it does.
type lastChoice struct {
	crazeLast
	ended string
	sum   int // shown in the detail
	cash  int // which changes hands
	why   string
}

// lastChoices are the ways to end it that are open today, in the order they are shown.
func (x *Craze) lastChoices() []lastChoice {
	c, s := content().craze, x.story
	if x.Spoiled {
		return []lastChoice{
			{s.Quiet.Right, crazeRight, c.Amends, -c.Amends, "Putting it right"},
			{s.Quiet.Silent, crazeSilent, 0, 0, ""},
		}
	}
	today := c.Ladder[x.rung]
	choices := []lastChoice{
		{s.Whose.Keep, crazeKept, today.Kept, 0, ""},
		{s.Whose.Sell, crazeSold, today.Sold, today.Sold, "Sold " + s.Called},
	}
	if x.rung == len(c.Ladder)-1 {
		choices = append(choices, lastChoice{s.Whose.Give, crazeGiven, c.Grant, c.Grant, "A grant for " + s.Called})
	}
	return choices
}

func lastAnswers(p *Player, choices []lastChoice) []CrazeAnswer {
	var out []CrazeAnswer
	for _, c := range choices {
		if c.GoodLife != "" && p.Ring == ringOuter {
			c.Detail, c.sum = c.GoodLife, c.sum*outerIncomeMultiple
		}
		out = append(out, CrazeAnswer{Label: c.Label, Detail: filled(c.Detail, c.sum), Cash: c.cash})
	}
	return out
}

func (g *Game) answerCraze(p *Player, option int) error {
	face := g.state.Card.Craze
	switch {
	case option < 0 || option >= len(face.Answers):
		return refuse("choose one of the answers")
	case p.Cash < -face.Answers[option].Cash:
		return refuse("you do not have enough cash")
	}
	if p.Craze.Left > 0 {
		g.useFame(p, option)
		return nil
	}
	choice := p.Craze.lastChoices()[option]
	g.endCraze(p, choice)
	g.tellCraze(p, CrazeOutcome{Chosen: option, Before: p.Craze.Minutes, Text: choice.Text, Why: choice.Why})
	return nil
}

// useFame spends one of the three turns.
func (g *Game) useFame(p *Player, option int) {
	card, x, v := g.state.Card, p.Craze, g.craze.version
	turn := x.story.Turns[crazeTurns-x.Left]
	a, r := turn.Answers[option], v.Results[option]
	out := CrazeOutcome{Chosen: option, Before: x.Minutes, Text: r.Text, Why: r.Why}
	if out.Why == "" {
		out.Why = v.Why
	}
	p.pay(card.Craze.Answers[option].Cash, a.Why)
	x.Left--
	switch {
	case a.Ends:
		x.end(crazeHome)
	case v.Quiet != "" && option == crazeSign:
		out.Spoiled, x.Spoiled, x.quiet = true, true, v.Quiet
		g.log(p.ID, fmt.Sprintf("%s signed something. It is over.", p.Name))
	case option == v.Doubles:
		x.reach(x.rung + 1)
		out.Doubled = true
	}
	if a.Free != "" {
		g.log(p.ID, fmt.Sprintf("%s set up %s. %s.", p.Name, x.story.Called, content().craze.Ladder[x.rung].Name))
	}
	if x.Left == 0 && x.rung == 0 && !x.Spoiled && x.Ended == "" {
		x.end(crazeFaded)
		out.Ending = x.story.Faded
	}
	x.Past = append(x.Past, CrazeTurn{Title: card.Title, Chose: a.Chose, Doubled: out.Doubled})
	g.tellCraze(p, out)
}

func (g *Game) tellCraze(p *Player, out CrazeOutcome) {
	out.Minutes = p.Craze.Minutes
	g.state.Card.Taken, g.state.Card.Craze.Outcome = true, &out
}

func (g *Game) endCraze(p *Player, c lastChoice) {
	x := p.Craze
	called, monthly := x.story.Called, content().craze.Ladder[x.rung].Kept
	p.pay(c.cash, c.why)
	x.end(c.ended)
	switch c.ended {
	case crazeKept:
		g.keepCraze(p, monthly)
		g.log(p.ID, fmt.Sprintf("%s kept %s.", p.Name, called))
	case crazeSold:
		g.log(p.ID, fmt.Sprintf("%s sold %s for %s.", p.Name, called, pounds(c.cash)))
	case crazeGiven:
		p.stamp(Stamp{Name: x.Name})
		g.log(p.ID, fmt.Sprintf("%s gave %s to everybody. Bills are halved from now on, and so is putting a letter right.", p.Name, called))
		g.changeTheRules(p)
	case crazeRight:
		p.stamp(Stamp{Name: stampAmends})
		g.log(p.ID, fmt.Sprintf("%s put it right.", p.Name))
	case crazeSilent:
		x.Mark = silenceMark
		if p.Fame != nil {
			g.adjust(p, -silenceMark)
		}
		g.log(p.ID, fmt.Sprintf("%s is saying nothing.", p.Name))
	}
}

// keepCraze makes a business of it, of a size to suit the ring its owner is in.
func (g *Game) keepCraze(p *Player, monthly int) {
	worth := monthly * crazeKeptPrice
	h := Holding{
		ID: g.holdingID(), Kind: kindBusiness, Class: crazeClass, Name: p.Craze.Name, Price: worth, Worth: worth, Cashflow: monthly, Qty: 1, Plot: p.freePlot(),
	}
	if p.Ring == ringOuter {
		h.carry(0, nil)   // not shares, so neither matters
		h.brought = false // it began out here
	}
	p.Holdings = append(p.Holdings, h)
	g.settleIn(p, p.holding(h.ID), standsHere)
	g.tellOf(p, h, Happening{Kind: saysDealBought, Amount: h.Price, Result: "fame"})
	p.refresh()
}

// stopCraze is what happens to somebody who does not answer. It never spends their money.
func (g *Game) stopCraze(p *Player) {
	before := p.Craze.Minutes
	text, why := g.cutShort(p)
	g.tellCraze(p, CrazeOutcome{Chosen: -1, Before: before, Text: text, Why: why})
}

// cutShort ends it where it stands, for whatever it is worth today, and says what became of it.
func (g *Game) cutShort(p *Player) (text, why string) {
	x := p.Craze
	if x.rung == 0 && !x.Spoiled {
		x.end(crazeHome)
		return x.story.Stopped.Early, ""
	}
	last := x.lastChoices()[1] // selling it, or saying nothing
	g.endCraze(p, last)
	if last.ended == crazeSilent {
		return last.Text, last.Why
	}
	return filled(x.story.Stopped.Sold, last.cash), ""
}

// settleCraze is for somebody who gets their dream while they are still famous, which leaves them no time for it.
func (g *Game) settleCraze(p *Player) {
	if p.Craze != nil && p.Craze.Ended == "" {
		g.cutShort(p)
	}
}
