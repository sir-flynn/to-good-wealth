package game

import "slices"

// Landmarks are built by the whole table, a part at a time. A part brings its owner points for good, and a finished landmark makes a rule
// kinder for everybody: see landmark_rules.go.

const (
	landmarkFerry    = "ferry"
	landmarkTram     = "tram"
	landmarkLookout  = "lookout"
	landmarkWorkshop = "workshop"

	landmarkParts = 3 // in each
	mostParts     = 5 // for each player
)

type landmarkContent struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Does string `json:"does"`
}

// drawLandmarks puts them on the table as the game starts, in an order of their own, with the first two open.
func (g *Game) drawLandmarks() {}

// priceParts keeps what everybody's next part would take up to date, after every move.
func (g *Game) priceParts() {}

// partCost is what a player's next part would cost today.
func (g *Game) partCost(p *Player) int { return 0 }

// mayBuild says why a player may not buy a part of a landmark now, or nothing if they may. Money comes into it too.
func (g *Game) mayBuild(p *Player, id string) error { return refuse("there is nothing to build") }

// buildPart pays for one part of a landmark.
func (g *Game) buildPart(p *Player, id string) error { return g.mayBuild(p, id) }

// partsOf is how many parts a player has paid for.
func (g *Game) partsOf(playerID string) int {
	n := 0
	for _, l := range g.state.Landmarks {
		for _, part := range l.Parts {
			if part.PlayerID == playerID {
				n++
			}
		}
	}
	return n
}

// finished reports whether a landmark is working for everybody.
func (g *Game) finished(id string) bool {
	return slices.ContainsFunc(g.state.Landmarks, func(l Landmark) bool { return l.ID == id && l.Done > 0 })
}
