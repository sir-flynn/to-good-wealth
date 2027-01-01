package game

import (
	"slices"
)

const (
	snagOneIn        = 3
	snagPaysPercent  = 35 // of what the seller said it pays
	snagWorthPercent = 65 // and of what they said it is worth
	surveyPercent    = 2  // of the price
)

// bigDeal is a property or a business in The Good Life. It is sound or has a snag, and only what is said differs. Each can be said in more
// than one way, so that nobody who has met it before knows it by its first few words.
type bigDeal struct {
	Kind     string   `json:"kind"`
	Class    string   `json:"class"`
	Title    string   `json:"title"`
	Price    int      `json:"price"`
	Worth    int      `json:"worth"` // where that is not the price
	Down     int      `json:"down"`
	Cashflow int      `json:"cashflow"` // a payday, after the mortgage
	Sound    []string `json:"sound"`
	Snag     []snag   `json:"snag"`
}

// snag is one thing that may be wrong, and the words that give it away.
type snag struct {
	Says  string `json:"says"`
	Wrong string `json:"wrong"`
}

func (d bigDeal) name() string { return d.Title }

// dealTruth is what the engine keeps back about the big deal on the table.
type dealTruth struct {
	snag    string // what is wrong with it, if anything is
	misread bool   // whether a bot takes the words the wrong way
}

// offerBigDeal puts a property or a business with bigger figures on the table. The words are the only sign of a snag: everything else
// on the card is what the seller says, and is the same either way.
func (g *Game) offerBigDeal(p *Player) {
	d := g.decks.bigDeals.draw()
	g.lately.note(d.name())
	g.dealt = dealTruth{misread: g.rng.IntN(3) == 0}
	var body string
	if g.rng.IntN(snagOneIn) == 0 {
		s := pick(g, d.Snag)
		body, g.dealt.snag = s.Says, s.Wrong
	} else {
		body = pick(g, d.Sound)
	}
	card := d.card(body)
	if p.knows(learntEye) {
		card.Approach.Fee = 0
	}
	card.Approach.Fee = g.surveyFee(card.Approach.Fee)
	card.Quarters = g.quartersFrom(p)
	g.alreadySurveyed(p, &card)
	g.show(p, card)
}

func (d bigDeal) card(body string) Card {
	card := deal{Kind: d.Kind, Class: d.Class, Title: d.Title, Body: body, Price: d.Price, Worth: d.Worth, Down: d.Down, Cashflow: d.Cashflow}.card()
	card.Sayso = true
	card.Month = card.monthOf(paydaysAYear)
	card.Approach = &Approach{Fee: tens(d.Price * surveyPercent / 100), Clues: []Clue{}}
	return card
}

// surveyable reports whether this is a big deal that could still be bought, and so is worth having looked at.
func (c *Card) surveyable() bool { return c.Sayso && !c.Taken && !c.gone() }

// survey looks for a snag. It is as good as any other check, and no better.
func (g *Game) survey() Finding {
	clean := (g.dealt.snag == "") == g.chance(checkRightPercent)
	c := pick(g, slices.DeleteFunc(slices.Clone(content().approach.Surveys), func(c checkContent) bool { return c.Clean != clean }))
	return Finding{Clean: c.Clean, Title: c.Title, Body: c.Body}
}

// turnOut tells the buyer of a big deal what they have really bought. A snag shows at once, and stays until it is mended.
func (g *Game) turnOut(p *Player, h *Holding, card *Card) {
	if g.dealt.snag == "" || g.roofersFix(p, card) {
		return
	}
	card.Snag, h.Snag = g.dealt.snag, g.dealt.snag
	h.spoil(h.Cashflow-tens(h.Cashflow*snagPaysPercent/100), h.Worth-tens(h.Worth*snagWorthPercent/100))
	missed := ""
	if found := card.Approach.Check; found != nil && found.Clean {
		missed = " The survey had missed it."
	}
	found := p.Name + " found a snag in what they bought."
	g.logPrivately(p, found+" "+card.Snag+missed, found)
	g.tellOf(p, *h, Happening{Kind: saysDealSnag})
}

// truly says in a sentence what a big deal was, for somebody who did not buy it.
func (d dealTruth) truly() string {
	if d.snag == "" {
		return "It was as good as the seller said."
	}
	return "There was a snag. " + d.snag
}
