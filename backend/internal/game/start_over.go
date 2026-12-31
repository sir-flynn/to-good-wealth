package game

// jobAfter is what somebody who has gone broke does next. The first time they keep their job. After that they start again from the bottom,
// with another.
func (g *Game) jobAfter(p *Player) profession {
	p.timesBroke++
	job := content().profession(p.Profession)
	if p.timesBroke == 1 {
		return job
	}
	for next := g.decks.professions.draw(); ; next = g.decks.professions.draw() {
		if next.Name != job.Name {
			return next
		}
	}
}

// startOver gives somebody another job, with its ordinary savings and the loans that come with it. They miss no turns for it, since they are
// far enough behind, and keep what is only theirs: their children, their stamps, what is locked in a pension and any comeback still open.
//
// Nobody can go broke in The Good Life, so nobody who does has points for a dream, a name or what they run. Should that change, all but the
// last of those are to be kept.
func (p *Player) startOver(job profession) {
	p.doJob(job)
	p.Car, p.wheels = nil, wheels{}
	if p.Ministry != nil {
		p.Ministry.Rate = taxRate(job)
	}
	p.SkipTurns, p.SkipWhy, p.toTheStart = 0, "", true
}

// walkBack puts somebody who has started again on the first space, once they have done with the card in front of them.
func (p *Player) walkBack() {
	if p.toTheStart && p.Ring == ringInner {
		p.Pos = 0
	}
	p.toTheStart = false
}

// taxRate is what somebody with this job pays on what their things bring in, in percent.
func taxRate(job profession) int {
	facts := content().taxFacts
	if job.Higher {
		return facts.HigherRate.Value
	}
	return facts.BasicRate.Value
}
