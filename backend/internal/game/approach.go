package game

import (
	"fmt"
	"slices"
)

const (
	approachPercent = 60 // of the market landings where nobody at the table owns what the buyer wants
	scamPercent     = 50
	flopPercent     = 12 // of the genuine ones

	// How often a clue is a warning sign, and how often a check tells the truth.
	scamSignPercent   = 55
	honestSignPercent = 25
	checkRightPercent = 88

	minCheckFee     = 50
	checkFeePercent = 6

	cluePromise = "promise"

	approachScam = "scam"
	approachPaid = "paid"
	approachFlop = "flop"
)

// approachTruth is what nobody at the table may see until the player has decided. The card carries only clues.
type approachTruth struct {
	kind   string
	back   int // what saying yes brings back
	signs  []Sign
	wrong  string // why a check misled, if it did
	false  bool   // it calls itself the Ministry of Brown Envelopes
	letter bool   // from the Ministry, or so it says. A real one is kept here too
}

type oddClue struct {
	Text   string `json:"text"`
	Scam   string `json:"scam"`
	Honest string `json:"honest"`
}

type clueContent struct {
	Key   string    `json:"key"`
	Plain []string  `json:"plain"`
	Odd   []oddClue `json:"odd"`
}

type checkContent struct {
	Clean bool   `json:"clean"`
	Title string `json:"title"`
	Body  string `json:"body"`
	Wrong string `json:"wrong"`
}

type approachContent struct {
	Ventures []moment       `json:"ventures"`
	Clues    []clueContent  `json:"clues"`
	Checks   []checkContent `json:"checks"`
	Surveys  []checkContent `json:"surveys"` // of a big deal
	Endings  []ending       `json:"endings"`
	False    falseLetter    `json:"falseLetter"`
}

func pick[T any](g *Game, items []T) T { return items[g.rng.IntN(len(items))] }

// approached sometimes puts a stranger's offer on the table in place of a buyer who wants nothing anybody owns.
func (g *Game) approached(p *Player, buyer Card) bool {
	if !g.unwanted(buyer) || !g.chance(approachPercent) {
		return false
	}
	if g.letterAtMarket(p) {
		return true
	}
	card, truth := g.newApproach(p)
	g.truth = truth
	g.show(p, card)
	return true
}

// newApproach settles the truth first, then draws clues that only lean towards it. The venture, the stake and the fee are drawn
// the same way for both, so they give nothing away.
func (g *Game) newApproach(p *Player) (Card, approachTruth) {
	c := content().approach
	scam := g.chance(scamPercent)
	odds := honestSignPercent
	if scam {
		odds = scamSignPercent
	}
	stake := max(200, p.Salary*g.between(25, 55)/100/50*50)
	a := &Approach{Fee: max(minCheckFee, stake*checkFeePercent/100/10*10), Clues: []Clue{}}
	truth := approachTruth{signs: []Sign{}}
	percent := g.between(130, 170)
	for _, clue := range c.Clues {
		if !g.chance(odds) {
			a.Clues = append(a.Clues, Clue{Key: clue.Key, Text: pick(g, clue.Plain)})
			continue
		}
		odd := pick(g, clue.Odd)
		sign := Sign{Key: clue.Key, Text: odd.Text, Note: odd.Honest}
		if scam {
			sign.Note = odd.Scam
		}
		if clue.Key == cluePromise {
			percent = g.between(150, 230)
		}
		a.Clues = append(a.Clues, Clue{Key: clue.Key, Text: odd.Text})
		truth.signs = append(truth.signs, sign)
	}
	a.Pays = stake * percent / 100 / 10 * 10
	switch {
	case scam:
		truth.kind = approachScam
	case g.chance(flopPercent):
		truth.kind, truth.back = approachFlop, stake*g.between(40, 70)/100/10*10
	default:
		truth.kind, truth.back = approachPaid, a.Pays
	}
	v := g.ventures.draw()
	return Card{Kind: kindApproach, Title: v.Title, Body: v.Body, Cost: stake, Approach: a}, truth
}

// undecided reports whether the card is an offer whose truth is still to come out.
func (c *Card) undecided() bool {
	return c.Kind == kindApproach && c.Approach.Reveal == nil
}

// check pays to have a stranger's offer or a big deal looked into. The answer is usually right.
func (g *Game) check(p *Player) error {
	card := g.state.Card
	switch {
	case g.state.Phase != phaseCard || !card.undecided() && !card.surveyable() && !card.doubtful():
		return refuse("there is nothing to check")
	case p.ID != g.state.TurnID:
		return refuse("this one was not offered to you")
	case card.Approach.Check != nil:
		return refuse("you have already had this checked")
	case card.Approach.Fee > p.Cash:
		return refuse("you do not have enough cash for a check")
	}
	if card.Sayso {
		if card.Approach.Fee == 0 && !g.finished(landmarkLookout) { // or an eye for it would be spent on what is free for everybody
			p.use(learntEye)
		}
		p.pay(-card.Approach.Fee, "Survey, "+card.Title)
		f := g.survey()
		card.Approach.Check = &f
		g.logPrivately(p, fmt.Sprintf("%s paid %s for a survey: %s.", p.Name, pounds(card.Approach.Fee), card.Title), "")
		return nil
	}
	p.pay(-card.Approach.Fee, "Checking "+card.Title)
	f, truth := g.lookInto(g.truth)
	card.Approach.Check, g.truth = &f, truth
	p.deeds.checks++
	p.deeds.vetted++
	if card.doubtful() {
		g.logPrivately(p, fmt.Sprintf("%s paid %s to have a letter checked: %s.", p.Name, pounds(card.Approach.Fee), card.Title), "")
		return nil
	}
	g.logPrivately(p, fmt.Sprintf("%s paid %s to have an offer checked: %s.", p.Name, pounds(card.Approach.Fee), card.Title), "")
	return nil
}

func (g *Game) lookInto(truth approachTruth) (Finding, approachTruth) {
	right := truth.letter && !truth.false || g.chance(checkRightPercent) // the Ministry always knows its own letters
	clean := (truth.kind != approachScam) == right
	c := pick(g, slices.DeleteFunc(slices.Clone(truth.checks()), func(c checkContent) bool { return c.Clean != clean }))
	if !right {
		truth.wrong = c.Wrong
	}
	return Finding{Clean: c.Clean, Title: c.Title, Body: c.Body}, truth
}

// unmask ends the wondering: it pays out if the player said yes, and tells them what the offer really was.
func (g *Game) unmask(p *Player, accepted bool) {
	card, truth := g.state.Card, g.truth
	e := g.endingOf(p, truth)
	card.Approach.Reveal = &Reveal{Kind: truth.kind, Title: e.Title, Body: e.Body, Back: truth.back, Signs: truth.signs, Misled: truth.wrong}
	was := "It was genuine"
	if truth.kind == approachScam {
		was = "It was a scam"
	}
	if card.Kind == kindTax {
		did := "threw away a letter"
		if accepted {
			did = "paid " + pounds(card.Cost) + " to answer a letter"
		}
		g.logPrivately(p, fmt.Sprintf("%s %s: %s. It was false.", p.Name, did, card.Title), "")
		return
	}
	if !accepted {
		turned := fmt.Sprintf("%s turned down an offer: %s.", p.Name, card.Title)
		g.logPrivately(p, turned+" "+was+".", turned)
		return
	}
	p.pay(truth.back, "Back from "+card.Title)
	in := fmt.Sprintf("%s put %s into %s", p.Name, pounds(card.Cost), card.Title)
	g.logPrivately(p, fmt.Sprintf("%s and got %s back. %s.", in, pounds(truth.back), was), in+".")
}
