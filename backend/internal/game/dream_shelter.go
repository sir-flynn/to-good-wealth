package game

import "slices"

// What a dream does for its owner's name, and with the questions they are asked. It covers the press, family news and problems. It never
// covers tax, the court or a lie that comes out, or cheating would be free.
const (
	dreamAbsent  = "absent"  // nobody is in, to the press
	dreamStrikes = "strikes" // a wrong answer is crossed out
	dreamSoftens = "softens" // a bad loss is halved
	dreamUnheard = "unheard" // the first loss never happens
	dreamForgets = "forgets" // earlier mistakes are not held against them
	dreamFloor   = "floor"   // how far below that day their name can be taken

	nobodyIn = "Nobody is in"
)

// sheltered is what is left of something that would hurt a player's name, and what to say about it. News is for something in the papers,
// which has no card to say so.
func (g *Game) sheltered(p *Player, change int, news bool) (int, string) {
	if change >= 0 {
		return change, ""
	}
	if _, i := p.spare(dreamUnheard); i >= 0 {
		p.DreamLife.left[i]--
		return 0, g.dreamActs(p, i, dreamDeed{onCard: !news})
	}
	if _, i := p.spare(dreamSoftens); i >= 0 && change <= bigMistake {
		p.DreamLife.left[i]--
		return change / 2, g.dreamActs(p, i, dreamDeed{onCard: !news})
	}
	if e, i := p.perk(dreamFloor); i >= 0 {
		if least := min(0, p.DreamLife.floor-e.Points-p.Fame.Reputation); change < least {
			return least, g.dreamActs(p, i, dreamDeed{onCard: !news})
		}
	}
	return change, ""
}

// helpWith adds what a dream can do about a question that has just been put together: an answer that costs nothing, or one less to choose
// from.
func (g *Game) helpWith(p *Player, card *Card) {
	if e, i := p.spare(dreamAbsent); i >= 0 && card.Kind == kindPublicity {
		at := len(card.Publicity.Answers)
		card.Publicity.Answers = append(card.Publicity.Answers, nobodyIn)
		card.Publicity.Absent = &at
		g.spotlight.hows = append(g.spotlight.hows, conduct)
		g.spotlight.results = append(g.spotlight.results, result{Text: e.Lines[0]})
	}
	if _, i := p.spare(dreamStrikes); i >= 0 {
		if at, ok := g.wrongAnswer(p, card.Publicity); ok {
			p.DreamLife.left[i]--
			card.Publicity.Struck = &at
			card.Help = g.dreamActs(p, i, dreamDeed{onCard: true})
		}
	}
}

// wrongAnswer is the worst there is to give. It is never the best, nor the only one that is free.
func (g *Game) wrongAnswer(p *Player, a *Publicity) (int, bool) {
	all := make([]int, len(a.Answers))
	for i := range all {
		all[i] = i
	}
	byWorth := func(i, j int) int { return g.worthOf(p, i) - g.worthOf(p, j) }
	best := slices.MaxFunc(all, byWorth)
	free := 0
	for _, cost := range a.Costs {
		if cost == 0 {
			free++
		}
	}
	all = slices.DeleteFunc(all, func(i int) bool {
		onlyFree := a.Costs != nil && a.Costs[i] == 0 && free == 1
		return onlyFree || g.worthOf(p, i) >= g.worthOf(p, best)
	})
	if len(all) == 0 {
		return 0, false
	}
	return slices.MinFunc(all, byWorth), true
}

// goneOut uses up a day on which nobody was in.
func (g *Game) goneOut(p *Player) {
	if _, i := p.spare(dreamAbsent); i >= 0 {
		p.DreamLife.left[i]--
		g.dreamActs(p, i, dreamDeed{onCard: true})
	}
}
