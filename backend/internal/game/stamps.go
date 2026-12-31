package game

import (
	"fmt"
	"slices"
)

func (p *Player) hasStamp(name string) bool {
	return slices.ContainsFunc(p.Stamps, func(s Stamp) bool { return s.Name == name })
}

// stamp adds to the passport, once per name.
func (p *Player) stamp(s Stamp) {
	if !p.hasStamp(s.Name) {
		p.Stamps = append(p.Stamps, s)
	}
}

func placeStamp(place *Place) Stamp {
	return Stamp{Name: place.Name, PlaceID: place.ID, Category: place.Category}
}

func (g *Game) goOut(p *Player, card *Card) {
	p.stamp(placeStamp(card.Place))
	g.log(p.ID, fmt.Sprintf("%s went to %s.", p.Name, card.Place.Name))
	g.tellPlace(saysWentOut, p, *card.Place)
}
