package game

import "slices"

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

// botAnswer gives the best answer it can pay for two times in three and the next best otherwise, which is about how a careful reader does.
func (g *Game) botAnswer(p *Player) Action {
	var open []int
	for i := range g.spotlight.results {
		if g.state.Card.Publicity.affordable(i, p.Cash) {
			open = append(open, i)
		}
	}
	slices.SortStableFunc(open, func(a, b int) int { return g.botWorth(p, b) - g.botWorth(p, a) })
	choice := open[0]
	if g.rng.IntN(3) == 0 && len(open) > 1 { // drawn, not counted off by turn, which would pick out the same seats every round
		choice = open[1]
	}
	return Action{Type: "answer", Option: choice}
}

// botWorth is what an answer can be expected to do to a player's reputation, now and later.
func (g *Game) botWorth(p *Player, option int) int {
	r := g.spotlight.results[option]
	change, _, _ := p.weigh(g.spotlight.hows[option], r.Points)
	if r.Later != nil {
		change += r.Later.Points * r.Later.Percent / 100
	}
	return change
}
