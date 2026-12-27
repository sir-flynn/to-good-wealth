package game

const (
	botReadsRight = 4 // a bot misreads one card in this many
	botGivesAway  = 3 // and gives it to everybody one time in this many
)

// botCraze makes the most of being famous about as well as a careful reader does.
func (g *Game) botCraze(p *Player, card *Card) Action {
	x, option := p.Craze, 0
	answers := card.Craze.Answers
	switch {
	case x.Left == crazeTurns:
		if p.Cash+answers[0].Cash < botReserve(p)/2 && answers[0].Cash < 0 {
			option = 1 // the sofas pay, and setting it up does not
		}
	case x.Left > 0:
		option = g.craze.version.Doubles
		if g.rng.IntN(botReadsRight) == 0 {
			option = bestPaidBut(answers, option)
		}
	case x.Spoiled:
		if p.Cash+answers[0].Cash < botReserve(p) {
			option = 1
		}
	default:
		option = g.botLastWord(p)
	}
	return Action{Type: "answer", Option: option}
}

func bestPaidBut(answers []CrazeAnswer, not int) int {
	best := -1
	for i, a := range answers {
		if i != not && (best < 0 || a.Cash > answers[best].Cash) {
			best = i
		}
	}
	return best
}

// botLastWord keeps it if that opens the way out of The Grind, or if cash is no worry, and sells it otherwise.
func (g *Game) botLastWord(p *Player) int {
	choices := p.Craze.lastChoices()
	if last := len(choices) - 1; choices[last].ended == crazeGiven && g.rng.IntN(botGivesAway) == 0 {
		return last
	}
	if p.Finances.Passive+choices[0].sum > p.Finances.Expenses || p.Cash >= botBigDealCash {
		return 0
	}
	return 1
}
