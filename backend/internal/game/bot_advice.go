package game

const (
	botCrooked     = 25 // percent of provocateurs who say yes to something that they should not
	botPlanPaydays = 2  // to come, before ordinary planning is worth the fee
)

// botAdvised takes ordinary advice when there is time for it to pay. Only a provocateur ever goes in for the other kind, and seldom.
func (g *Game) botAdvised(p *Player, card *Card) int {
	fee := card.Tax.Costs[adviceYes]
	switch {
	case fee > g.botSpare(p) || g.putsOffDream(p, fee):
	case g.advice.kind == advicePlan && g.paydaysLeft(p) >= botPlanPaydays:
		return adviceYes
	case g.advice.kind == adviceScheme && p.Style == styleProvocateur && g.chance(botCrooked):
		return adviceYes
	}
	return adviceNo
}
