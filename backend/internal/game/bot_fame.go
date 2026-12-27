package game

// botCluesToMarry is how much a bot likes to know about somebody first.
const botCluesToMarry = 5

// botMeeting sees somebody again unless everything it noticed was a worry.
func botMeeting(card *Card) bool {
	h := card.Partner.hinted
	return h[traitDiscretion] > 0 || h[traitMoney] > 0
}

// botRomance marries somebody who seems steady, and parts from somebody who does not.
func botRomance(p *Player) (Action, bool) {
	x := p.Partner
	if x == nil || x.Status == partnerMarried || len(x.Clues) < botCluesToMarry {
		return Action{}, false
	}
	if x.hinted[traitDiscretion] <= 0 {
		return Action{Type: "part"}, true
	}
	return Action{Type: "marry"}, p.Cash-x.Wedding >= botReserve(p)
}

// botAnswer gives the best answer two times in three and the next best otherwise, which is about how a careful reader does.
func (g *Game) botAnswer(p *Player) Action {
	worth := func(i int) int {
		r := g.spotlight.results[i]
		change, _, _ := p.weigh(g.spotlight.hows[i], r.Points)
		if r.Later != nil {
			change += r.Later.Points * r.Later.Percent / 100
		}
		return change
	}
	best, next := 0, -1
	for i := 1; i < len(g.spotlight.results); i++ {
		switch {
		case worth(i) > worth(best):
			best, next = i, best
		case next < 0 || worth(i) > worth(next):
			next = i
		}
	}
	if g.rng.IntN(3) == 0 { // drawn, not counted off by turn, which would pick out the same seats every round
		best = next
	}
	return Action{Type: "answer", Option: best}
}
