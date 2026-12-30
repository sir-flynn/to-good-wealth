package game

import (
	"fmt"
	"slices"
	"strings"
)

const (
	groundTurns  = 3 // of their own, for somebody to decide in
	harmRounds   = 3 // before the same player can harm the same rival again
	harmShare    = 4 // the harm is a quarter of a payday
	harmStep     = 1_000
	feeShare     = 4 // of the harm, both to sue and to fight
	awardTimes   = 3
	settleTenths = 15
)

// harms is why a player's cash went down, for each kind that takes it. For unpaid bills nothing goes: it never came.
var harms = map[string]string{
	groundWorks: "Noise, dust and lost income, thanks to %s's building work",
	groundStaff: "A worse year, after %s hired your people",
	groundStay:  "The night and a suitcase, at %s's hotel",
}

// harmLines is the same for everybody.
var harmLines = map[string]string{
	groundWorks:  "%s had building work done on the cheap, which cost %s %s.",
	groundStaff:  "%s hired people away from %s, which cost them %s.",
	groundStay:   "%s has let a hotel run down. The night there cost %s %s, and a suitcase.",
	groundUnpaid: "%s did not pay the suppliers in full, and %s was owed %s.",
}

// mayHarm reports whether one player could harm another today. Nobody is harmed twice by the same rival in three rounds, so an answer that
// would do so is not to be offered. Whoever is still in The Grind can be owed money, and nothing else.
func (g *Game) mayHarm(kind string, by, victim *Player) bool {
	if by == nil || victim == nil || by == victim || by.Ring != ringOuter || victim.Ring != ringOuter && kind != groundUnpaid {
		return false
	}
	last, before := g.court.harmed[pair{by.ID, victim.ID}]
	return !before || g.state.TurnNo >= last+harmRounds*len(g.state.Players)
}

// harmTo is what a wrong would cost somebody: a quarter of the smaller of the two paydays, and never more than they have.
func harmTo(kind string, by, victim *Player) int {
	harm := min(max(leastScale, by.Scale), max(leastScale, victim.Scale)) / harmShare
	if kind != groundUnpaid {
		harm = min(harm, victim.Cash)
	}
	return harm / harmStep * harmStep
}

// wrong notes that one player has harmed another, who may then have grounds to sue. The holding is the victim's, if it was one.
func (g *Game) wrong(kind string, by, victim *Player, holding *Holding) {
	if harmLines[kind] == "" || !g.mayHarm(kind, by, victim) {
		return
	}
	harm := harmTo(kind, by, victim)
	if harm <= 0 {
		return // nothing was lost, so there is nothing to sue over
	}
	g.court.harmed[pair{by.ID, victim.ID}] = g.state.TurnNo
	if why := harms[kind]; why != "" {
		victim.pay(-harm, fmt.Sprintf(why, by.Name))
	}
	g.log(by.ID, fmt.Sprintf(harmLines[kind], by.Name, victim.Name, pounds(harm)))
	h := Happening{Kind: saysHarmed, PlayerID: by.ID, OtherID: victim.ID, Amount: harm, Result: kind}
	if holding != nil {
		h.HoldingID, h.Plot, h.Class, h.Space = holding.ID, holding.Plot, holding.Class, holding.Space
	} else if kind == groundStay {
		h.Space = at(victim.Pos)
	}
	g.tell(h)
	// A sum from The Good Life would be a fortune in The Grind, so there it waits for them to arrive, as all grounds do.
	if g.courtDone(by, harm) && !by.away() && victim.Ring == ringOuter {
		g.makeGood(by, victim, harm)
		return
	}
	g.court.last++
	c := content().court
	facts := g.drawFacts(kind, by)
	gr := Ground{
		ID: fmt.Sprintf("case-%d", g.court.last), Kind: kind, ByID: by.ID, What: strings.ReplaceAll(pick(g, c.Grounds[kind]), "{name}", by.Name),
		Harm: harm, Left: groundTurns, Seen: facts.everybody.text, Waits: true,
	}
	g.priceGround(victim, &gr)
	victim.Grounds = append(victim.Grounds, gr)
	g.court.facts[gr.ID] = facts
	g.Confide(victim.ID, gr.ID, facts.victim.text)
}

// makeGood has somebody from whom the court has taken all that it may pay for the harm, and no more is said.
func (g *Game) makeGood(by, victim *Player, harm int) {
	g.makePay(by, victim, harm, "", "Paid for the harm to "+victim.Name, "Paid for the harm, by "+by.Name)
	g.log(by.ID, fmt.Sprintf("%s has seen enough of the court for one lifetime, and paid %s back at once.", by.Name, victim.Name))
}

// cannotSue is why nobody may be sued over this today, or empty. While it lasts, the time to decide stands still.
func (g *Game) cannotSue(p *Player, gr *Ground) string {
	by := g.player(gr.ByID)
	c := g.state.Closing
	switch {
	case by == nil:
		return "they have left the game"
	case p.Ring != ringOuter || by.Ring != ringOuter:
		return "the court only sits in The Good Life"
	case by.away():
		return by.Name + " has lost their connection, so this has to wait"
	case c != nil && c.Left <= lastCases:
		return "the court takes no new cases this close to the end"
	case g.openSuit(func(s Suit) bool { return s.FromID == p.ID }) != nil:
		return "you already have a case in court"
	case g.openSuit(func(s Suit) bool { return s.ToID == by.ID }) != nil:
		return by.Name + " already has a case to answer"
	case g.state.TurnNo < g.court.rested[by.ID]:
		return by.Name + " has only just been in court, so this has to wait"
	case g.atPeace(p, by):
		return "you have made your peace with " + by.Name + " for now"
	}
	return ""
}

// attendCourt is what the court has for a player as their turn begins: the result of a case they brought, and then at most one thing to ask.
func (g *Game) attendCourt(p *Player) {
	if s := g.openSuit(func(s Suit) bool { return s.FromID == p.ID && s.Phase == suitFighting }); s != nil {
		g.hear(s)
	}
	g.tidySuits()
	p.Grounds = slices.DeleteFunc(p.Grounds, func(gr Ground) bool {
		by := g.player(gr.ByID)
		if p.Ring != ringOuter || by.away() || !g.courtDone(by, gr.Harm) {
			return false
		}
		g.shutFile(gr.ID, p.ID)
		g.makeGood(by, p, gr.Harm)
		return true
	})
	g.askGrounds(p)
}

// askGrounds picks the one thing that a player may decide about this turn. The rest wait.
func (g *Game) askGrounds(p *Player) {
	asked := g.caseToAnswer(p) != nil || slices.ContainsFunc(p.Gifts, func(gift Gift) bool { return gift.Answered == "" })
	for i := range p.Grounds {
		gr := &p.Grounds[i]
		gr.Waits = asked || g.cannotSue(p, gr) != ""
		asked = asked || !gr.Waits
	}
}

// passGrounds runs the clock of what a player was asked about and did not decide, as they roll. Nobody loses the chance while they are away.
func (g *Game) passGrounds(p *Player) {
	i := slices.IndexFunc(p.Grounds, func(gr Ground) bool { return !gr.Waits })
	if i < 0 || !p.Connected || g.cannotSue(p, &p.Grounds[i]) != "" {
		return
	}
	if p.Grounds[i].Left--; p.Grounds[i].Left <= 0 {
		g.closeGround(p, i)
	}
}

func (g *Game) closeGround(p *Player, i int) {
	g.shutFile(p.Grounds[i].ID, p.ID)
	p.Grounds = slices.Delete(p.Grounds, i, i+1)
}

// toDecide finds the grounds a player means, if it is what they are being asked about.
func (g *Game) toDecide(p *Player, ref string) (int, error) {
	i := slices.IndexFunc(p.Grounds, func(gr Ground) bool { return gr.ID == ref })
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return 0, refuse("you decide that at the start of your own turn")
	case i < 0:
		return 0, refuse("you have no such grounds to sue")
	case p.Grounds[i].Waits:
		return 0, refuse("that has to wait for another turn")
	}
	return i, nil
}

// sue takes somebody to court over what they did.
func (g *Game) sue(p *Player, ref string) error {
	i, err := g.toDecide(p, ref)
	if err != nil {
		return err
	}
	gr := p.Grounds[i]
	if why := g.cannotSue(p, &gr); why != "" {
		return refuse("%s", why)
	}
	if p.Cash < gr.Fee {
		return refuse("the court asks for %s first", pounds(gr.Fee))
	}
	by := g.player(gr.ByID)
	g.court.taken[p.ID] += gr.Fee // it counts from now, and no longer if it comes back
	p.pay(-gr.Fee, "Court fee")
	p.Grounds = slices.Delete(p.Grounds, i, i+1)
	s := Suit{ID: gr.ID, Kind: gr.Kind, FromID: p.ID, ToID: by.ID, What: gr.What, Harm: gr.Harm, Fee: gr.Fee, Seen: gr.Seen, Phase: suitServed}
	g.priceSuit(&s)
	g.state.Suits = append(g.state.Suits, s)
	g.Confide(by.ID, s.ID, g.court.facts[s.ID].defendant.text) // the other side only has to look for theirs now
	g.log(p.ID, fmt.Sprintf("%s is taking %s to court.", p.Name, by.Name))
	g.tell(Happening{Kind: saysSuitServed, PlayerID: p.ID, OtherID: by.ID, Ref: s.ID})
	return nil
}

// forgive lets it go, for good.
func (g *Game) forgive(p *Player, ref string) error {
	i, err := g.toDecide(p, ref)
	if err != nil {
		return err
	}
	by := g.player(p.Grounds[i].ByID)
	g.closeGround(p, i)
	g.changeName(p, namePaidUp)
	g.log(p.ID, fmt.Sprintf("%s could have taken %s to court, and let it go.", p.Name, by.Name))
	return nil
}

// atPeace reports whether a player has kept a gift too lately to take whoever sent it to court.
func (g *Game) atPeace(p, giver *Player) bool {
	return g.state.TurnNo < g.court.truce[pair{giver.ID, p.ID}]
}

// makePeace closes whatever a player holds against another, and keeps the two of them out of court for some rounds. It is for whoever has
// kept a gift.
func (g *Game) makePeace(by, holder *Player, rounds int) {
	for i := len(holder.Grounds) - 1; i >= 0; i-- {
		if holder.Grounds[i].ByID == by.ID {
			g.closeGround(holder, i)
		}
	}
	g.court.truce[pair{by.ID, holder.ID}] = g.inRounds(rounds)
}
