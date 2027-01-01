package game

import (
	"fmt"
	"strings"
)

const (
	meetingPercent = 60 // of landings on a payday, for somebody who is single
	clueRight      = 82 // how often what a player notices about somebody is typical of them
	mostClues      = 6

	partnerSeeing  = "seeing"
	partnerMarried = "married"

	traitMoney      = "money"
	traitDiscretion = "discretion"
	traitCompany    = "company"

	sharedBillsPercent = 8 // of living costs, saved by marrying somebody careful and added by somebody who is not
	goodLifeWedding    = 50_000
)

var traits = []string{traitMoney, traitDiscretion, traitCompany}

type person struct {
	Name string `json:"name"`
	Job  string `json:"job"`
	Body string `json:"body"`
}

// eitherWay is a set of words for a trait somebody has, and for its opposite.
type eitherWay struct {
	Yes []string `json:"yes"`
	No  []string `json:"no"`
}

type romanceContent struct {
	People []person             `json:"people"`
	Clues  map[string]eitherWay `json:"clues"`
	Truths map[string]struct {
		Yes string `json:"yes"`
		No  string `json:"no"`
	} `json:"truths"`
}

// character is what somebody is really like. It stays with the engine until the wedding.
type character struct {
	is     map[string]bool // careful, discreet, outgoing
	hinted map[string]int  // clues so far, for less against, which is all a bot goes by
	used   map[string]bool
}

// meet sometimes introduces a single player to somebody. Paid is the payday they have just had, for the card.
func (g *Game) meet(p *Player, paid int) bool {
	if p.Partner != nil || p.hasDream() {
		return false
	}
	introduced := p.use(learntMeeting)
	if !introduced && !g.chance(meetingPercent) {
		return false
	}
	who := g.decks.people.draw()
	x := &Partner{Name: who.Name, Job: who.Job, Status: partnerSeeing, Clues: []string{}, character: character{is: map[string]bool{}, hinted: map[string]int{}, used: map[string]bool{}}}
	for _, trait := range traits {
		x.is[trait] = g.chance(50)
		g.notice(x, trait)
	}
	if introduced { // they have danced
		for _, trait := range traits {
			g.notice(x, trait)
		}
	}
	x.Wedding = p.weddingCost()
	g.show(p, Card{Kind: kindMeeting, Title: who.Name + ", " + withArticle(who.Job), Body: who.Body, Cashflow: paid, Partner: x})
	return true
}

// notice adds one more thing a player has seen of somebody. It is usually typical of them.
func (g *Game) notice(x *Partner, trait string) {
	reads := x.is[trait] == g.chance(clueRight)
	words, lean := content().romance.Clues[trait].Yes, 1
	if !reads {
		words, lean = content().romance.Clues[trait].No, -1
	}
	line := pick(g, words)
	for range words {
		if !x.used[line] {
			break
		}
		line = pick(g, words)
	}
	x.used[line] = true
	x.hinted[trait] += lean
	x.Clues = append(x.Clues, strings.ReplaceAll(line, "{name}", x.Name))
}

func (g *Game) startSeeing(p *Player, card *Card) {
	x := *card.Partner
	x.Since = g.state.TurnNo
	p.Partner = &x
	p.refresh()
	g.logPrivately(p, fmt.Sprintf("%s is seeing %s, %s.", p.Name, x.Name, withArticle(x.Job)), p.Name+" is seeing somebody.")
}

// monthTogether lets a player find out a little more about whoever they are seeing, at each payday.
func (g *Game) monthTogether(p *Player) {
	if x := p.Partner; x != nil && x.Status == partnerSeeing && len(x.Clues) < mostClues {
		g.notice(x, traits[len(x.Clues)%len(traits)])
	}
}

// partnerCosts is what being married adds to a player's monthly living costs, which only The Grind charges. Below zero, it saves.
func (p *Player) partnerCosts() int {
	if p.spouse() == nil || p.Ring == ringOuter {
		return 0
	}
	shared := tens(p.Living * sharedBillsPercent / 100)
	if p.Partner.is[traitMoney] {
		return -shared
	}
	return shared
}

func (p *Player) weddingCost() int {
	if p.Ring == ringOuter {
		return goodLifeWedding
	}
	return p.Salary / 2 / 50 * 50
}

// mayDecideOnPartner allows for a decision only before rolling, on a player's own turn.
func (g *Game) mayDecideOnPartner(p *Player) error {
	switch {
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("decide that on your own turn, before rolling")
	case p.Partner == nil:
		return refuse("you are not seeing anybody")
	case p.Partner.Status == partnerMarried:
		return refuse("you are already married")
	}
	return nil
}

func (g *Game) marry(p *Player) error {
	if err := g.mayDecideOnPartner(p); err != nil {
		return err
	}
	x := p.Partner
	if x.Wedding > p.Cash {
		return refuse("you do not have enough cash for the wedding")
	}
	p.pay(-x.Wedding, "Wedding")
	p.indoors()
	x.Status, x.Since, x.Truths = partnerMarried, g.state.TurnNo, []string{}
	for _, trait := range traits {
		words := content().romance.Truths[trait]
		line := words.No
		if x.is[trait] {
			line = words.Yes
		}
		x.Truths = append(x.Truths, strings.ReplaceAll(line, "{name}", x.Name))
	}
	p.refresh()
	g.log(p.ID, fmt.Sprintf("%s married %s.", p.Name, x.Name))
	return nil
}

func (g *Game) part(p *Player) error {
	if err := g.mayDecideOnPartner(p); err != nil {
		return err
	}
	g.logPrivately(p, fmt.Sprintf("%s and %s have parted, kindly.", p.Name, p.Partner.Name), p.Name+" and somebody have parted, kindly.")
	p.Partner = nil
	p.refresh()
	return nil
}

// spouse is the person a player is married to, if anybody. Only they are ever asked about in public.
func (p *Player) spouse() *Partner {
	if p.Partner == nil || p.Partner.Status != partnerMarried {
		return nil
	}
	return p.Partner
}
