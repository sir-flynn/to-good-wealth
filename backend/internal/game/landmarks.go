package game

import (
	"fmt"
	"slices"
)

// Landmarks are built by the whole table, a part at a time. A part brings its owner points for good, and a finished landmark makes a rule
// kinder for everybody: see landmark_rules.go.

const (
	landmarkFerry    = "ferry"
	landmarkTram     = "tram"
	landmarkLookout  = "lookout"
	landmarkWorkshop = "workshop"

	landmarkParts = 3 // in each
	mostParts     = 5 // for each player
	openAtOnce    = 2

	partScale = 450_000 // the least that a best payday counts as, or the first to arrive would have them all for next to nothing
	firstPart = 6       // half paydays for somebody's first part. Each one after it takes another half
	partWait  = 3       // rounds from one part to the next
	partStep  = 10_000
)

type landmarkContent struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Does string `json:"does"`

	Parts  []string `json:"parts"`  // what each of them is, for the log
	Opened string   `json:"opened"` // once the last is paid for
}

// drawLandmarks puts them on the table as the game starts, in an order of their own, with the first two open.
func (g *Game) drawLandmarks() {
	order := slices.Clone(content().landmarks)
	g.rng.Shuffle(len(order), func(i, j int) { order[i], order[j] = order[j], order[i] })
	g.state.Landmarks = make([]Landmark, 0, len(order))
	for _, l := range order {
		g.state.Landmarks = append(g.state.Landmarks, Landmark{ID: l.ID, Name: l.Name, Does: l.Does, Parts: []Part{}, Of: landmarkParts})
	}
	g.openLandmarks()
}

// openLandmarks puts the next ones up for sale until enough of them are, or there are no more.
func (g *Game) openLandmarks() {
	open := 0
	for i := range g.state.Landmarks {
		l := &g.state.Landmarks[i]
		l.Open = l.Done == 0 && open < openAtOnce
		if l.Open {
			open++
		}
	}
}

func (g *Game) landmark(id string) *Landmark {
	i := slices.IndexFunc(g.state.Landmarks, func(l Landmark) bool { return l.ID == id })
	if i < 0 {
		return nil
	}
	return &g.state.Landmarks[i]
}

// partsOnSale reports whether there is anything left to build. Nothing is once the game has ended, even for a table that plays on.
func (g *Game) partsOnSale() bool {
	return g.state.Encore == nil && slices.ContainsFunc(g.state.Landmarks, func(l Landmark) bool { return l.Open })
}

// priceParts keeps what everybody's next part would take up to date, after every move.
func (g *Game) priceParts() {
	if g.state.Encore != nil {
		for i := range g.state.Landmarks {
			g.state.Landmarks[i].Open = false
		}
	}
	for _, p := range g.state.Players {
		if p.Ring != ringOuter || !g.partsOnSale() {
			p.Building = nil
			continue
		}
		b := Building{Bought: g.partsOf(p.ID), Most: mostParts}
		if b.Bought < mostParts {
			b.Cost = g.partCost(p)
			if g.waitsForPart(p) {
				b.From = p.Building.From
			}
		}
		p.Building = &b
	}
}

// waitsForPart reports whether a player has bought a part too recently to buy another. On the last turn only one bought on that very turn
// is too recent.
func (g *Game) waitsForPart(p *Player) bool {
	round := g.state.Race.Round
	if p.Building == nil || p.Building.From <= round {
		return false
	}
	return !g.lastLap() || p.Building.From == round+partWait
}

// partCost is what a player's next part would cost today. It goes by their best payday, so that selling up makes it no cheaper.
func (g *Game) partCost(p *Player) int {
	return roundTo(max(p.Scale, partScale)*(firstPart+g.partsOf(p.ID))/2, partStep)
}

// mayBuild says why a player may not buy a part of a landmark now, or nothing if they may. Money comes into it too.
func (g *Game) mayBuild(p *Player, id string) error {
	l := g.landmark(id)
	switch {
	case !g.inPlay() || !g.partsOnSale():
		return refuse("there is nothing left to build")
	case p.Ring != ringOuter:
		return refuse("landmarks are for people in The Good Life")
	case p.ID != g.state.TurnID || g.state.Phase != phaseRoll:
		return refuse("you can only build on your own turn, before rolling")
	case l == nil:
		return refuse("nobody has any plans for that")
	case l.Done > 0:
		return refuse("%s is finished", l.Name)
	case !l.Open:
		return refuse("nobody has started selling parts of that yet")
	case g.partsOf(p.ID) >= mostParts:
		return refuse("you have paid for %d parts, which is as many as anybody may", mostParts)
	case g.waitsForPart(p):
		return refuse("you have only just paid for a part, so let the mortar dry")
	case g.partCost(p) > p.Cash:
		return refuse("you do not have enough cash")
	}
	return nil
}

// buildPart pays for one part of a landmark.
func (g *Game) buildPart(p *Player, id string) error {
	if err := g.mayBuild(p, id); err != nil {
		return err
	}
	l, words, cost := g.landmark(id), landmarkWords(id), g.partCost(p)
	name, what := lowerFirst(l.Name), words.Parts[len(l.Parts)]
	p.pay(-cost, "A part of "+name)
	l.Parts = append(l.Parts, Part{PlayerID: p.ID, Name: p.Name, Colour: p.Colour})
	p.Building = &Building{From: g.state.Race.Round + partWait} // the rest is worked out after the move
	g.log(p.ID, fmt.Sprintf("%s paid %s towards %s: %s.", p.Name, pounds(cost), name, what))
	g.tell(Happening{Kind: saysPartBought, PlayerID: p.ID, Ref: id, Amount: cost})
	if len(l.Parts) == l.Of {
		l.Done = g.state.TurnNo
		g.openLandmarks()
		g.log("", words.Opened)
		g.tell(Happening{Kind: saysLandmarkDone, PlayerID: p.ID, Ref: id})
	}
	return nil
}

func landmarkWords(id string) landmarkContent {
	all := content().landmarks
	return all[slices.IndexFunc(all, func(l landmarkContent) bool { return l.ID == id })]
}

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
