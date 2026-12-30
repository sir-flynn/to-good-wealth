package game

import "slices"

const (
	innerSize = 24
	outerSize = 32
)

var innerKinds = map[int]string{
	0: kindPayday, 8: kindPayday, 16: kindPayday,
	2: kindSplurge, 10: kindSplurge, 18: kindSplurge,
	6: kindMarket, 14: kindMarket, 22: kindMarket,
	7: kindBill, 15: kindBill, 23: kindBill,
	5: kindCompany, 13: kindCompany, 21: kindCompany,
	4: kindGiving, 12: kindBaby, 20: kindRedundancy,
}

var outerKinds = map[int]string{
	0: kindPayday, 8: kindPayday, 16: kindPayday, 24: kindPayday,
	7: kindDeal, 17: kindDeal, 27: kindDeal,
	4: kindDream, 9: kindDream, 12: kindDream, 20: kindDream, 25: kindDream, 28: kindDream,
	6: kindSetback, 22: kindSetback,
	14: kindGiving, 30: kindGiving,
	2: kindVisit, 10: kindVisit, 18: kindVisit, 26: kindVisit,
	5: kindVisit, 13: kindVisit, 21: kindVisit, 29: kindVisit,
}

var spaceLabels = map[string]string{
	kindPayday: "Payday", kindOpportunity: "Opportunity", kindMarket: "Market", kindSplurge: "Splurge",
	kindBill: "Bill", kindGiving: "Giving", kindBaby: "Baby", kindRedundancy: "Redundancy", kindSetback: "Letter",
	kindCompany: "Company", kindDeal: "Big deal",
}

func buildInner() []Space {
	spaces := make([]Space, innerSize)
	for i := range spaces {
		kind, ok := innerKinds[i]
		if !ok {
			kind = kindOpportunity
		}
		spaces[i] = Space{Kind: kind, Label: spaceLabels[kind]}
	}
	return spaces
}

// layOuter lays out The Good Life: the dreams first, then real places drawn at random around them.
func (g *Game) layOuter() {
	before := g.state.Outer
	g.state.Outer = make([]Space, outerSize)
	for i := range g.state.Outer {
		kind, ok := outerKinds[i]
		if !ok {
			kind = kindVenture
		}
		g.state.Outer[i] = Space{Kind: kind, Label: spaceLabels[kind]}
	}
	g.fillPlots(before)
	for i := range g.state.Outer {
		if space := &g.state.Outer[i]; space.Kind == kindVenture || space.Kind == kindVisit {
			g.fillVenue(space)
		}
	}
}

// fillVenue gives a space a random place that is not on the board: hotels for ventures, anything else for visits.
func (g *Game) fillVenue(s *Space) {
	free := slices.DeleteFunc(g.placesOffBoard(), func(p Place) bool {
		return (p.Category == categoryHotel) != (s.Kind == kindVenture)
	})
	p := free[g.rng.IntN(len(free))]
	s.Label, s.Place = p.Name, &p
	if s.Kind == kindVenture {
		s.Price, s.Income = venturePrice(p), ventureIncome(p)
	} else {
		s.Price = visitCost(p)
	}
}

// replaceVenue finds another place for the space holding this one, if there is one.
func (g *Game) replaceVenue(placeID string) {
	for i := range g.state.Outer {
		if s := &g.state.Outer[i]; s.Place != nil && s.Place.ID == placeID {
			g.fillVenue(s)
		}
	}
}

// placesOffBoard leaves out everything on the outer ring, so a splurge never uses up a later visit. Some places are
// also dreams, under the same id, and those count as on the board while the dream is.
func (g *Game) placesOffBoard() []Place {
	return slices.DeleteFunc(slices.Clone(content().places), func(p Place) bool {
		return slices.ContainsFunc(g.state.Outer, func(s Space) bool {
			return s.DreamID == p.ID || (s.Place != nil && s.Place.ID == p.ID)
		})
	})
}
