package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	letterPercent = 60 // of the bills it could take the place of
	letterRests   = 5  // turns between two things from the Ministry
	falsePercent  = 40 // of the strangers who come to somebody the Ministry has written to
	swapPercent   = 30 // how often the real leaflet is tried at the market, and the false letter in place of a bill

	letterReal   = "real"
	letterRefund = "refund"
	letterFalse  = "false"
	letterAsks   = "asks"

	leaflet  = "receipts" // these two come by other names in the content, because they are answered or depend on an answer
	question = "question"

	receiptsKept = 0
	receiptsLost = 1
)

// taxLetter is one that comes by chance. One with both bodies is as likely to pay as to charge.
type taxLetter struct {
	ID    string `json:"id"`
	Title string `json:"title"`
	Low   int    `json:"low"`
	High  int    `json:"high"`
	Body  string `json:"body"` // where the player owes it
	Owed  string `json:"owed"` // where the Ministry does
}

// post is what the engine remembers about a player's letters.
type post struct {
	last    int      // the turn of the latest
	had     []string // letters that came by chance, each of which comes once
	leaflet int      // the turn they were told to keep their receipts
	kept    bool     // and did
	untaxed int      // the profit on the latest return
}

// taxLetter puts a letter from the Ministry on the table, in place of a bill.
func (g *Game) taxLetter(p *Player) bool {
	c := content().tax
	if !g.mayWrite(p) {
		return false
	}
	could := []string{}
	for _, l := range c.Letters {
		could = append(could, l.ID)
	}
	if p.untaxedProfit() > 0 {
		could = append(could, leaflet)
	}
	if p.post.leaflet > 0 {
		could = append(could, question)
	}
	could = slices.DeleteFunc(could, func(id string) bool { return slices.Contains(p.post.had, id) })
	if len(could) == 0 || !g.chance(letterPercent) {
		return false
	}
	id := pick(g, could)
	if id == leaflet {
		g.showLeaflet(p)
		return true
	}
	p.post.had, p.post.last = append(p.post.had, id), g.turnsTaken()
	switch id {
	case question:
		body, cost := c.Question.Bad, c.Question.Lost
		if p.post.kept {
			body, cost = c.Question.Good, c.Question.Kept
		}
		g.taxDemand(p, c.Question.Title, body, cost)
	default:
		g.openLetter(p, c.Letters[slices.IndexFunc(c.Letters, func(l taxLetter) bool { return l.ID == id })])
	}
	return true
}

// mayWrite is whether the Ministry has been quiet for long enough to write by chance.
func (g *Game) mayWrite(p *Player) bool {
	m := p.Ministry
	busy := m != nil && (m.DueIn == 1 || m.Due > 0 || m.Late != nil)
	return !busy && g.turnsSince(p.post.last) >= letterRests
}

func (g *Game) showLeaflet(p *Player) {
	r := content().tax.Receipts
	p.post.had, p.post.last, p.post.leaflet = append(p.post.had, leaflet), g.turnsTaken(), g.turnsTaken()
	due, _ := g.billCost(r.Cost)
	g.truth = approachTruth{letter: true}
	g.showDoubtful(p, r.Title, r.Body, r.Answers, due)
}

// letterAtBill brings a letter in place of a bill, which now and then is the false one, for the same reason as letterAtMarket.
func (g *Game) letterAtBill(p *Player) bool {
	if g.mayWrite(p) && g.chance(swapPercent) && g.falseLetterDue(p) {
		g.showFalseLetter(p)
		return true
	}
	return g.taxLetter(p)
}

// letterAtMarket brings a letter in place of a stranger. It may be the real leaflet as well as the false letter, or the space somebody stands
// on would say which.
func (g *Game) letterAtMarket(p *Player) bool {
	leafletFits := p.Ministry != nil && p.untaxedProfit() > 0 && !slices.Contains(p.post.had, leaflet) && g.mayWrite(p)
	switch {
	case leafletFits && g.chance(swapPercent):
		g.showLeaflet(p)
	case g.falseLetterDue(p):
		g.showFalseLetter(p)
	default:
		return false
	}
	return true
}

func (g *Game) openLetter(p *Player, l taxLetter) {
	amount := g.between(l.Low/10, l.High/10) * 10
	if l.Owed == "" || l.Body != "" && g.chance(50) {
		g.taxDemand(p, l.Title, l.Body, amount)
		return
	}
	p.pay(amount, l.Title)
	g.logLetter(p, fmt.Sprintf("The Ministry of Brown Envelopes sent %s %s.", p.Name, pounds(amount)), "")
	g.show(p, Card{Kind: kindTax, From: fromMinistry, Title: l.Title, Body: strings.ReplaceAll(l.Owed, "{cash}", pounds(amount)), Gain: amount})
	g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterRefund, Amount: amount})
}

// taxDemand is a letter that has to be paid, like any other bill.
func (g *Game) taxDemand(p *Player, title, body string, cost int) {
	due, saved := g.billCost(cost)
	g.logLetter(p, fmt.Sprintf("%s paid the Ministry of Brown Envelopes %s.", p.Name, pounds(due)), "")
	g.noteLetterSaving(p, saved, "bill")
	g.charge(p, due, title)
	g.show(p, Card{Kind: kindTax, From: fromMinistry, Stamp: stampPaid, Title: title, Body: body, Cost: due, Saved: saved})
	g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterReal, Amount: due})
}

func (g *Game) settleReceipts(p *Player, chosen, does int) {
	card, c := g.state.Card, content().tax.Receipts
	paid := card.Tax.Costs[does]
	card.Taken = true
	card.Tax.Outcome = &MendingOutcome{Chosen: chosen, Result: "kept", Text: c.Results[does], Paid: paid}
	p.post.kept = does == receiptsKept
	if paid > 0 {
		p.pay(-paid, card.Title)
		g.noteLetterSaving(p, c.Cost-paid, "box")
	}
}

// showDoubtful puts a letter on the table that could be false. A real leaflet and a false letter both come this way and look the same in
// everything that is sent, so that only their words can give one away.
func (g *Game) showDoubtful(p *Player, title, body string, answers []string, cost int) {
	g.show(p, Card{
		Kind: kindTax, From: fromMinistry, Title: title, Body: body, Tax: &Mending{Answers: answers, Costs: []int{cost, 0}},
		Approach: &Approach{Fee: content().approach.False.Check, Clues: []Clue{}},
	})
	g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterAsks})
}

// doubtful is whether the card is a letter that can still be checked.
func (c *Card) doubtful() bool { return c.Kind == kindTax && c.Approach != nil && c.Tax.waits() }

// misspelt is what anybody could notice about a letter by reading its name. Bots do.
func (c *Card) misspelt() bool { return c.doubtful() && c.Title == content().approach.False.Title }

// falseLetter is a stranger who borrows the name and the seal of the Ministry. Its signs are always the same, and all in its words.
type falseLetter struct {
	Title   string         `json:"title"`
	Body    string         `json:"body"`
	Answers []string       `json:"answers"`
	Fee     int            `json:"fee"`
	Check   int            `json:"check"`
	Signs   []Sign         `json:"signs"`
	Checks  []checkContent `json:"checks"`
	Ending  moment         `json:"ending"`
}

// falseLetterDue is whether the stranger at the market pretends to be the Ministry. It has to have written first, or there would be
// nothing to compare it with.
func (g *Game) falseLetterDue(p *Player) bool {
	if p.Ministry == nil || slices.Contains(p.post.had, letterFalse) || !g.chance(falsePercent) {
		return false
	}
	p.post.had = append(p.post.had, letterFalse)
	return true
}

func (g *Game) showFalseLetter(p *Player) {
	f := content().approach.False
	g.truth = approachTruth{kind: approachScam, signs: slices.Clone(f.Signs), false: true, letter: true}
	g.showDoubtful(p, f.Title, f.Body, f.Answers, f.Fee)
}

// settleFalse is the answer to a false letter, which comes out for what it was.
func (g *Game) settleFalse(p *Player, chosen, does int) {
	card := g.state.Card
	paid := card.Tax.Costs[does]
	card.Cost, card.Taken = card.Tax.Costs[receiptsKept], does == receiptsKept
	p.pay(-paid, card.Title)
	if card.Taken {
		p.deeds.trust(card)
	}
	g.unmask(p, card.Taken)
	card.Tax.Outcome = &MendingOutcome{Chosen: chosen, Result: "kept", Text: card.Approach.Reveal.Body, Paid: paid}
}

func (t approachTruth) checks() []checkContent {
	if t.letter {
		return content().approach.False.Checks
	}
	return content().approach.Checks
}

// endingOf is how the story of a stranger's offer ends.
func (g *Game) endingOf(p *Player, truth approachTruth) ending {
	if truth.false {
		g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterFalse})
		end := content().approach.False.Ending
		return ending{Kind: truth.kind, Title: end.Title, Body: end.Body}
	}
	return pick(g, slices.DeleteFunc(slices.Clone(content().approach.Endings), func(e ending) bool { return e.Kind != truth.kind }))
}
