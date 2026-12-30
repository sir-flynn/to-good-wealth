package game

import "slices"

const (
	botSuesFrom = 50 // percent
	// What a point of a bot's name is worth to it, in percent of a payday: least while its dream is far off, and most once it has it.
	pointWorthLeast = 20
	pointWorthMost  = 60
)

// botCourt answers a case, or decides about grounds for one. It comes before anything else, because a case has to be answered first.
func (g *Game) botCourt(p *Player) (Action, bool) {
	if s := g.caseToAnswer(p); s != nil {
		return Action{Type: "plead", Ref: s.ID, Option: g.botPlea(p, s)}, true
	}
	i := slices.IndexFunc(p.Grounds, func(gr Ground) bool { return !gr.Waits })
	if i < 0 {
		return Action{}, false
	}
	gr := &p.Grounds[i]
	if g.cannotSue(p, gr) != "" || p.Cash < gr.Fee && gr.Left > 1 {
		return Action{}, false // there may be another chance next turn
	}
	if p.Cash >= gr.Fee && !g.putsOffDream(p, gr.Fee) && g.botChance(p, gr.ID, p, g.player(gr.ByID)) >= botSuesFrom {
		return Action{Type: "sue", Ref: gr.ID}, true
	}
	return Action{Type: "forgive", Ref: gr.ID}, true
}

// botPlea compares what each answer can be expected to cost, in money and in name.
func (g *Game) botPlea(p *Player, s *Suit) int {
	point := p.Scale * g.pointWorth(p) / 100
	lose := g.botChance(p, s.ID, g.player(s.FromID), p)
	settle := s.Settle
	sorry := s.Sorry - nameSorry*point
	fight := (lose*(s.Costs+s.Lose-nameLostCase*point) - (100-lose)*nameCleared*point) / 100
	switch min(settle, sorry, fight) {
	case fight:
		return pleadFight
	case settle:
		return pleadSettle
	}
	return pleadSorry
}

// pointWorth grows as a player nears their dream, since after that a name is worth points and money is not.
func (g *Game) pointWorth(p *Player) int {
	if p.hasDream() {
		return pointWorthMost
	}
	price := max(1, g.dreamPrice(g.dream(p.DreamID)))
	return pointWorthLeast + (pointWorthMost-pointWorthLeast)*min(p.Cash, price)/price
}

// botChance is how likely a bot thinks whoever sues is to win. It knows what everybody knows and what it kept itself, reads each rightly
// two times in three, and takes the third fact to be like most.
func (g *Game) botChance(p *Player, id string, from, to *Player) int {
	f := g.court.facts[id]
	sum := leastChance + witness(from, to)
	read := func(d drawn, counts int) {
		if d.helps == (g.rng.IntN(3) > 0) {
			sum += counts
		}
	}
	read(f.everybody, seenCounts)
	if p == from {
		read(f.victim, victimCounts)
		return within(sum + defendantCounts*factHelps/100)
	}
	read(f.defendant, defendantCounts)
	return within(sum + victimCounts*factHelps/100)
}

// putsOffDream reports whether spending this would have a player wait another payday for a dream that only wants money.
func (g *Game) putsOffDream(p *Player, cost int) bool {
	if p.hasDream() || g.stampsShort(p) > 0 {
		return false
	}
	saving := g.dreamPrice(g.dream(p.DreamID)) - p.Cash
	paydays := func(short int) int { return max(0, short+p.OuterIncome-1) / max(1, p.OuterIncome) }
	return paydays(saving+cost) > paydays(saving)
}
