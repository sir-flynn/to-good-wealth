package game

import "slices"

const (
	outerSoon, outerLate = 3, 10 // paydays in The Good Life that something may be kept

	flopBack = 0.55 // of what was put in, on average
)

// weighStranger judges what somebody made of a stranger's offer, by the clues on the card and how often each of those is a warning sign.
func (g *Game) weighStranger(p *Player, card *Card, yes bool) func() {
	a := card.Approach
	kept := p.Cash - card.Cost
	if !yes && !g.canSpare(p, card.Cost) { // nobody has to put their last money into anything
		return nil
	}
	odds := strangerOdds(a)
	backs := (float64(100-flopPercent)*float64(a.Pays) + flopPercent*flopBack*float64(card.Cost)) / 100
	gains := func(scam float64) float64 { return (1-scam)*backs - float64(card.Cost) }
	const right = checkRightPercent / 100.0
	clean := odds*(1-right) + (1-odds)*right // how often a check finds nothing
	ifClean, ifNot := odds*(1-right)/clean, odds*right/(1-clean)
	asIs := gains(odds)
	checked := clean*max(0, gains(ifClean)) + (1-clean)*max(0, gains(ifNot)) - float64(a.Fee)

	what, expected := []float64{asIs, 0}, 0.0
	stake, lost, ok := 0.0, 0.0, false
	switch {
	case a.Check == nil:
		if kept >= a.Fee {
			what = append(what, checked)
		}
		chosen := 1
		if yes {
			chosen, expected = 0, asIs
		}
		stake, lost, ok = measure(p.payday(), mostStake, chosen, what)
	default:
		scam := ifNot
		if a.Check.Clean {
			scam = ifClean
		}
		gave := max(0, gains(scam)) // up by not doing what the check said, as things stood then
		if yes {
			gave, expected = max(0, -gains(scam)), gains(scam)
			if a.Check.Clean {
				gave = 0
			}
		}
		gave += max(asIs, 0, checked) - checked
		if hangs := max(slices.Max([]float64{asIs, 0, checked})-min(asIs, 0, checked), gave); hangs/p.payday() >= leastStake {
			stake, lost, ok = min(mostStake, hangs/p.payday()), gave/hangs, true
		}
	}
	if !ok {
		return nil
	}
	if a.Check == nil {
		wary := !yes && a.warnings() > 0 && lost > goodShare // walking away from a warning sign is always reasonable
		fair := yes && asIs > 0 && lost > slipShare          // the odds were with them, even if a check would have bettered them
		if wary || fair {
			return nil
		}
	}
	word := map[bool]string{true: "yes", false: "no"}[yes]
	if a.Check != nil {
		word = map[bool]string{true: "checkedYes", false: "checkedNo"}[yes]
	}
	j := judged{kind: choiceStranger, title: card.Title, chose: chose(word), stake: stake, lost: lost, inWords: yes, refused: !yes}
	payday := p.payday()
	return func() {
		back := a.Reveal.Back - card.Cost
		if j.paid = back >= 0; !yes {
			j.paid = !j.paid
		} else {
			j.luck = (float64(back) - expected) / payday
		}
		p.chose.add(g, j)
	}
}

// canSpare is whether somebody could pay for something and still have what they need: a month's costs and any tax that will not wait, or
// the price of the dream that they could buy today.
func (g *Game) canSpare(p *Player, cost int) bool {
	left := p.Cash - cost
	if p.Ring == ringOuter && !p.hasDream() && g.stampsShort(p) == 0 {
		if price := g.dreamToPay(p); p.Cash >= price && left < price {
			return false
		}
	}
	return left >= p.Finances.Expenses+p.taxWaiting()
}

// taxWaiting is the tax in The Grind that a player has to find by their next payday or so, besides what they have set aside.
func (p *Player) taxWaiting() int {
	m := p.Ministry
	if m == nil || p.Ring != ringInner {
		return 0
	}
	owed := m.Due + p.till.late.owed()
	if m.DueIn <= 1 {
		owed += m.ToCome
	}
	if m.Late != nil {
		owed += m.Late.owed()
	}
	return max(0, owed-m.Pot)
}

// strangerOdds is how likely the clues on a card make a scam.
func strangerOdds(a *Approach) float64 {
	scam, honest := scamPercent/100.0, 1-scamPercent/100.0
	signs := a.warnings()
	for i := range a.Clues {
		if i < signs {
			scam, honest = scam*scamSignPercent/100, honest*honestSignPercent/100
		} else {
			scam, honest = scam*(100-scamSignPercent)/100, honest*(100-honestSignPercent)/100
		}
	}
	return scam / (scam + honest)
}

// deepByWords is what the words of a repair say about how far the trouble goes.
func deepByWords(card *Card) (deep, known bool) {
	for _, r := range append(slices.Clone(content().repairs), content().vat.Squeeze) {
		for _, v := range r.Versions {
			if r.Title == card.Title && v.Body == card.Body {
				return v.Deep, true
			}
		}
	}
	return false, false
}

// weighRepair judges an answer about something that needs mending. How long its owner will have it nobody knows.
func (g *Game) weighRepair(p *Player, card *Card, option int) func() {
	h := p.holding(card.HoldingID)
	deep, known := deepByWords(card)
	if h == nil || !known || option < 0 || option >= len(card.Repair.Costs) {
		return nil
	}
	loses := h.Cashflow * runDownPercent / 100
	if h.RunDown {
		loses = h.lost
	}
	costs := card.Repair.Costs
	if costs[mendCause] > p.Cash { // they had no choice, or only half of one
		return nil
	}
	var ends [][]float64
	for _, paydays := range []int{outerSoon, outerLate} {
		if left := float64(loses * paydays); deep {
			ends = append(ends, []float64{float64(-costs[mendCause]), float64(-costs[mendShows]) - left, -left})
		} else {
			ends = append(ends, []float64{float64(-costs[mendCause]), float64(-costs[mendShows]), -left})
		}
	}
	right := mendShows
	if deep {
		right = mendCause
	}
	stake, lost, ok := measure(p.payday(), mostStake, option, ends...)
	ok = ok && (lost <= goodShare || g.canSpare(p, costs[right]))
	words := chose("answer", "{answer}", card.Repair.Answers[option])
	return func() {
		if option != mendLeave { // which says nothing about how it was read
			p.chose.read(option == right)
		}
		if ok {
			p.chose.add(g, judged{kind: choiceRepair, title: card.Title, chose: words, stake: stake, lost: lost, paid: lost <= goodShare, inWords: true})
		}
	}
}

// trueByWords is whether there is something in a letter, as its words say.
func trueByWords(card *Card) (real, known bool) {
	for _, l := range content().letters.Letters {
		if l.Title == card.Title && (l.Real.Body == card.Body || l.Empty.Body == card.Body) {
			return l.Real.Body == card.Body, true
		}
	}
	return false, false
}

// weighLetter judges an answer to a letter by what it costs and does to a name today. What it may save after a dream is left out, since
// nobody can count on that.
func (g *Game) weighLetter(p *Player, card *Card, option int) func() {
	real, known := trueByWords(card)
	cost := card.Publicity.Costs[answerRight]
	if !known || option != answerRight && option != answerLeave || cost > p.Cash {
		return nil
	}
	ends := [][]float64{{float64(-cost), 0}}
	if real {
		ends = nil
		for _, point := range []float64{nameLeast * p.payday(), nameMost * p.payday()} {
			ends = append(ends, []float64{nameLetter*point - float64(cost), nameLeftLetter * point})
		}
	}
	stake, lost, ok := measure(p.payday(), mostStake, option, ends...)
	ok = ok && (lost <= goodShare || !real || g.canSpare(p, cost))
	words := chose("answer", "{answer}", card.Publicity.Answers[option])
	return func() {
		p.chose.read(real == (option == answerRight))
		if ok {
			p.chose.add(g, judged{kind: choiceLetter, title: card.Title, chose: words, stake: stake, lost: lost, paid: lost <= goodShare, inWords: true})
		}
	}
}

// read counts a card whose words gave it away.
func (c *choices) read(rightly bool) {
	c.of++
	if rightly {
		c.spotted++
	}
}

// readHotel counts somebody who moved into a hotel, and why, or who saw through a poor reason to. Leaving a good one says nothing: they may
// have had other plans.
func (p *Player) readHotel(card *Card, yes bool) func() {
	useful := card.Residency.useful
	if !yes && (useful || p.Cash < card.Cost) {
		return nil
	}
	return func() { p.chose.read(useful == yes) }
}

// readSnag counts a big deal whose words said that something was wrong. Nobody is blamed for one that a survey found nothing wrong with.
func (g *Game) readSnag(p *Player, card *Card, yes bool) func() {
	if !card.Sayso || g.dealt.snag == "" || !yes && p.Cash < card.Cost || yes && card.Approach.Check != nil && card.Approach.Check.Clean {
		return nil
	}
	return func() { p.chose.read(!yes) }
}

// drawer is a tax return that somebody has put off. The choice is judged once it is sent or collected, by what the waiting came to, since
// every payday of it was a choice too.
type drawer struct {
	round       int
	title       string
	owes, whole int  // so far, besides the tax, and once the Ministry has to collect it
	least       int  // what the best answer would have cost
	void        bool // somebody else has played for them since
}

// weighReturn judges sending a tax return, or puts the judging of it off as well.
func (g *Game) weighReturn(p *Player, card *Card) func() {
	r := card.Return
	l := g.laterStill(LateReturn{Tax: r.Tax}, latePaydays)
	d := drawer{round: g.state.Race.Round, title: card.Title, whole: l.Fines + l.Interest}
	if !p.canPay(r.Tax) {
		due := r.Tax - r.Pot
		d.least = g.instalment(due)*instalments - due
	}
	return func() {
		switch card.Tax.Outcome.Result {
		case returnSent:
			p.judgeReturn(g, d, d.least, chose("paid"))
		case returnLate:
			d.owes = p.Ministry.Late.Fines
			p.chose.drawer = &d
		default:
			p.judgeReturn(g, d, d.least, chose("time"))
		}
	}
}

func (p *Player) judgeReturn(g *Game, d drawer, cost int, words string) {
	stake, lost, ok := measure(p.payday(), mostStake, 1, []float64{float64(-d.least), float64(-min(max(cost, d.least), d.whole)), float64(-d.whole)})
	if ok && !d.void {
		p.chose.add(g, judged{kind: choiceReturn, round: d.round, title: d.title, chose: words, stake: stake, lost: lost, paid: lost <= goodShare, unlisted: cost > d.least && lost <= goodShare})
	}
}

func (p *Player) closeDrawer(g *Game, cost int) {
	d := *p.chose.drawer
	p.chose.drawer = nil
	p.judgeReturn(g, d, cost, chose("late"))
}

// watchDrawer follows a late return through one of its owner's moves.
func (g *Game) watchDrawer(p *Player, a Action) func() {
	d := p.chose.drawer
	d.void = d.void || g.standingIn
	late := func() *LateReturn {
		if p.Ministry == nil {
			return nil
		}
		return p.Ministry.Late
	}
	if late() == nil || g.closing() { // they have left The Grind, or money no longer matters
		return func() { p.closeDrawer(g, d.owes) }
	}
	return func() {
		throw, l := g.throwBy(p), late()
		switch {
		case l != nil:
			d.owes = l.Fines + l.Interest
		case a.Type == "sendReturn" || p.Ring == ringOuter:
			p.closeDrawer(g, d.owes)
		case throw != nil && throw.FreshStart != nil: // everything was written off
			p.chose.drawer = nil
		default:
			p.closeDrawer(g, d.whole)
		}
	}
}
