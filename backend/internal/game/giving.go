package game

import "fmt"

const (
	boostTurnsGiven = 1

	// Of every 100 a cause receives, this is what the giver is out of pocket: the basic rate comes back to the cause, and in
	// The Good Life the giver claims back the rest.
	grindNet    = 80
	goodLifeNet = 60
)

// giftOf is what giving would cost a player today, after tax relief, and what the cause would get. It follows what they earn, not
// what they have saved, so nobody pays more for having waited. In The Good Life that is the best payday they
// have had, or somebody who sold everything could give for nothing.
func giftOf(p *Player) (cost, reaches int) {
	if p.Ring == ringOuter {
		reaches = roundTo(p.Scale/2*100/goodLifeNet, 5_000)
		return reaches * goodLifeNet / 100, reaches
	}
	reaches = roundTo(p.Salary/10*100/grindNet, 25)
	return reaches * grindNet / 100, reaches
}

func (g *Game) offerGiving(p *Player, moment string) {
	card := momentCard(kindGiving, moment)
	card.Cost, card.Gift = giftOf(p)
	g.show(p, card)
}

func (g *Game) give(p *Player) {
	p.BoostTurns += boostTurnsGiven
	p.Goodwill++
	p.deeds.gifts++
	if p.Ring == ringOuter {
		p.stamp(Stamp{Name: stampFounded})
		g.changeName(p, nameGave)
		g.log(p.ID, fmt.Sprintf("%s founded a good cause.", p.Name))
		return
	}
	p.stamp(Stamp{Name: stampGaveBack})
	g.log(p.ID, fmt.Sprintf("%s gave something back.", p.Name))
}

// remembered halves a bad loss for somebody who has given, once for each gift.
func (p *Player) remembered(change int) (int, bool) {
	if p.Goodwill == 0 || change > bigMistake {
		return change, false
	}
	p.Goodwill--
	return change / 2, true
}
