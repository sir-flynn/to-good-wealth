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

	letterReal   = "real"
	letterRefund = "refund"
	letterFalse  = "false"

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
	c, m := content().tax, p.Ministry
	busy := m != nil && (m.DueIn == 1 || m.Due > 0 || m.Late != nil)
	if busy || g.turnsSince(p.post.last) < letterRests {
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
	p.post.had, p.post.last = append(p.post.had, id), g.state.TurnNo
	switch id {
	case leaflet:
		p.post.leaflet = g.state.TurnNo
		due, _ := g.billCost(c.Receipts.Cost)
		g.show(p, Card{Kind: kindTax, Title: c.Receipts.Title, Body: c.Receipts.Body, Tax: &Mending{Answers: c.Receipts.Answers, Costs: []int{due, 0}}})
		g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterReal})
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

func (g *Game) openLetter(p *Player, l taxLetter) {
	amount := g.between(l.Low/10, l.High/10) * 10
	if l.Owed == "" || l.Body != "" && g.chance(50) {
		g.taxDemand(p, l.Title, l.Body, amount)
		return
	}
	p.pay(amount, l.Title)
	g.log(p.ID, fmt.Sprintf("The Ministry of Brown Envelopes sent %s %s.", p.Name, pounds(amount)))
	g.show(p, Card{Kind: kindTax, Title: l.Title, Body: strings.ReplaceAll(l.Owed, "{cash}", pounds(amount)), Gain: amount})
	g.tell(Happening{Kind: saysTaxLetter, PlayerID: p.ID, Result: letterRefund, Amount: amount})
}

// taxDemand is a letter that has to be paid, like any other bill.
func (g *Game) taxDemand(p *Player, title, body string, cost int) {
	due, saved := g.billCost(cost)
	g.log(p.ID, fmt.Sprintf("%s paid the Ministry of Brown Envelopes %s.", p.Name, pounds(due)))
	g.noteSaving(p, saved, "bill")
	g.charge(p, due, title)
	g.show(p, Card{Kind: kindTax, Title: title, Body: body, Cost: due, Saved: saved})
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
		g.noteSaving(p, c.Cost-paid, "box")
	}
}

// falseLetter is a stranger who borrows the name of the Ministry. Its clues are always the same, and the spelling is only one of them.
type falseLetter struct {
	Title  string         `json:"title"`
	Body   string         `json:"body"`
	Pays   int            `json:"pays"`
	Fee    int            `json:"fee"`
	Check  int            `json:"check"`
	Clues  []Sign         `json:"clues"` // the ones with a note are warning signs
	Checks []checkContent `json:"checks"`
	Ending moment         `json:"ending"`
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

func newFalseLetter() (Card, approachTruth) {
	f := content().approach.False
	a := &Approach{Pays: f.Pays, Fee: f.Check, Clues: []Clue{}}
	truth := approachTruth{kind: approachScam, signs: []Sign{}, false: true}
	for _, s := range f.Clues {
		a.Clues = append(a.Clues, Clue{Key: s.Key, Text: s.Text})
		if s.Note != "" {
			truth.signs = append(truth.signs, s)
		}
	}
	return Card{Kind: kindApproach, Title: f.Title, Body: f.Body, Cost: f.Fee, Approach: a}, truth
}

func (t approachTruth) checks() []checkContent {
	if t.false {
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
