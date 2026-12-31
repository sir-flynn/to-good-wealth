package game

const (
	botCrooked     = 25 // percent of provocateurs who say yes to something that they should not
	botAbroadTimes = 2  // what moving abroad has to save, against what it costs at once
	botPlanPaydays = 2  // to come, before ordinary planning is worth the fee
)

// botAdvised takes ordinary advice when there is time for it to pay. Only a provocateur ever goes in for the other kind, and seldom.
func (g *Game) botAdvised(p *Player, card *Card) int {
	fee := card.Tax.Costs[adviceYes]
	switch {
	case fee > g.botSpare(p) || g.putsOffDream(p, fee):
	case g.advice.kind == adviceAbroad:
		if p.wouldSave() > botAbroadTimes*fee && g.stampsWanted(p) == 0 {
			return adviceYes
		}
	case g.advice.kind == advicePlan && g.paydaysLeft(p) >= botPlanPaydays:
		return adviceYes
	case g.advice.kind != advicePlan && p.Style == styleProvocateur && g.chance(botCrooked):
		return adviceYes
	}
	return adviceNo
}

// wouldSave is the tax on selling every business and all the shares that a player owns today.
func (p *Player) wouldSave() int {
	sum := 0
	for _, h := range p.Holdings {
		if h.Kind == kindBusiness || h.Kind == kindShares {
			sum += max(0, h.value()*h.Qty-h.counted()) * content().taxFacts.Gains.Value / 100
		}
	}
	return sum
}
