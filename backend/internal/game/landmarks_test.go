package game

import (
	"slices"
	"testing"
)

// checkLandmarks is part of checkInvariants.
func checkLandmarks(t *testing.T, g *Game) {
	t.Helper()
	open := 0
	for _, l := range g.state.Landmarks {
		if l.Parts == nil || l.Of != landmarkParts || len(l.Parts) > l.Of || (l.Done > 0) != (len(l.Parts) == l.Of) || l.Open && l.Done > 0 {
			t.Fatalf("impossible landmark: %+v", l)
		}
		if l.Open {
			open++
		}
	}
	if open > 2 {
		t.Fatalf("%d landmarks are open at once", open)
	}
	for _, p := range g.state.Players {
		if n := g.partsOf(p.ID); n > mostParts {
			t.Fatalf("%s has %d parts", p.ID, n)
		}
	}
}

func TestEveryLandmarkHasItsWords(t *testing.T) {
	var ids []string
	for _, l := range content().landmarks {
		ids = append(ids, l.ID)
		equal(t, "a name for each part of "+l.ID, len(l.Parts), landmarkParts)
		for _, words := range append([]string{l.Name, l.Does, l.Opened}, l.Parts...) {
			if words == "" || banned.MatchString(words) {
				t.Errorf("%s: %q", l.ID, words)
			}
		}
	}
	slices.Sort(ids)
	if want := []string{landmarkFerry, landmarkLookout, landmarkTram, landmarkWorkshop}; !slices.Equal(ids, want) {
		t.Errorf("landmarks are %v, want %v", ids, want)
	}
}

func TestPartsBringPointsForGood(t *testing.T) {
	g := newBotGame(t, 1, 2)
	must(t, g.Start("p0"))
	p := g.player("p1")
	before := p.score(g)
	part := Part{PlayerID: p.ID, Name: p.Name, Colour: p.Colour}
	g.state.Landmarks = []Landmark{{ID: landmarkFerry, Parts: []Part{part, {PlayerID: "gone"}, part}, Of: landmarkParts, Done: 9}, {ID: landmarkTram, Parts: []Part{}, Of: landmarkParts, Open: true}}
	after := p.score(g)
	equal(t, "points for two parts", after.Landmarks-before.Landmarks, 2*partPoints)
	equal(t, "in the total", after.Total-before.Total, 2*partPoints)
	equal(t, "the ferry is running", g.finished(landmarkFerry), true)
	equal(t, "the tram is running", g.finished(landmarkTram), false)
}

// builders is a table in The Good Life, with money for any number of parts, whose landmarks come up in the order of the content file.
func builders(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	g, p := outThere(t, players)
	order := []string{landmarkFerry, landmarkTram, landmarkLookout, landmarkWorkshop}
	slices.SortFunc(g.state.Landmarks, func(a, b Landmark) int { return slices.Index(order, a.ID) - slices.Index(order, b.ID) })
	g.openLandmarks()
	for _, p := range g.state.Players {
		p.Cash = 100_000_000
	}
	g.takeStock(p.ID)
	return g, p
}

// finishFor has a landmark built by nobody who is still at the table.
func (g *Game) finishFor(id string) {
	l := g.landmark(id)
	l.Parts = []Part{{PlayerID: "gone"}, {PlayerID: "gone"}, {PlayerID: "gone"}}
	l.Done = g.state.TurnNo
	g.openLandmarks()
}

func build(id string) Action { return Action{Type: "buildPart", Ref: id} }

func openOnes(g *Game) (ids []string) {
	for _, l := range g.state.Landmarks {
		if l.Open {
			ids = append(ids, l.ID)
		}
	}
	return ids
}

func TestLandmarksComeUpInAnOrderOfTheirOwn(t *testing.T) {
	seen := map[string]bool{}
	for seed := range uint64(40) {
		g := newBotGame(t, seed, 2)
		equal(t, "in the lobby", len(g.state.Landmarks), 0)
		must(t, g.Start("p0"))
		equal(t, "all of them", len(g.state.Landmarks), len(content().landmarks))
		if open := openOnes(g); !slices.Equal(open, []string{g.state.Landmarks[0].ID, g.state.Landmarks[1].ID}) {
			t.Fatalf("%v are open", open)
		}
		seen[g.state.Landmarks[0].ID] = true
	}
	equal(t, "each of them comes first at some table", len(seen), len(content().landmarks))
}

func TestBuyingAPart(t *testing.T) {
	g, p := builders(t, 2)
	p.Scale = 600_000
	g.takeStock(p.ID)
	equal(t, "today's price", *p.Building, Building{Cost: 1_800_000, Most: mostParts})
	cash, points := p.Cash, p.score(g).Total
	do(t, g, p, build(landmarkFerry))
	equal(t, "paid", cash-p.Cash, 1_800_000)
	equal(t, "whose", g.landmark(landmarkFerry).Parts[0], Part{PlayerID: p.ID, Name: p.Name, Colour: p.Colour})
	equal(t, "points at once", p.score(g).Total-points, partPoints)
	told(t, g, Happening{Kind: saysPartBought, PlayerID: p.ID, Ref: landmarkFerry, Amount: 1_800_000, Shot: shotNone})
	equal(t, "said in the log", g.state.Log[len(g.state.Log)-1].Text, p.Name+" paid £1,800,000 towards the Ferry: the jetty.")
	equal(t, "still their turn", g.state.Phase, phaseRoll)
	equal(t, "the next one", *p.Building, Building{Cost: 2_100_000, Bought: 1, Most: mostParts, From: g.state.Race.Round + partWait})
}

func TestWhatPartsCost(t *testing.T) {
	g, p := builders(t, 2)
	p.Scale = leastScale
	g.landmark(landmarkFerry).Parts = nil
	for i, want := range []int{1_350_000, 1_580_000, 1_800_000, 2_030_000, 2_250_000} {
		equal(t, "for somebody with a small payday", g.partCost(p), want)
		equal(t, "parts so far", g.partsOf(p.ID), i)
		g.landmark(landmarkFerry).Parts = append(g.landmark(landmarkFerry).Parts, Part{PlayerID: p.ID})
	}
	g.landmark(landmarkFerry).Parts = []Part{}
	p.Scale = 1_000_000
	p.OuterIncome = 0
	equal(t, "selling up makes it no cheaper", g.partCost(p), 3_000_000)
}

func TestAPartIsRefusedPolitely(t *testing.T) {
	g, p := builders(t, 2)
	other := after(g, p)
	for _, id := range []string{"", "castle", landmarkLookout} {
		refused(t, g.Apply(p.ID, build(id)))
	}
	refused(t, g.Apply(other.ID, build(landmarkFerry)))
	p.Cash = p.Building.Cost - 1
	refused(t, g.Apply(p.ID, build(landmarkFerry)))
	p.Cash++
	g.show(p, Card{Kind: kindPayday})
	refused(t, g.Apply(p.ID, build(landmarkFerry)))
	ready(g, p)
	p.Ring = ringInner
	g.takeStock(p.ID)
	equal(t, "no price in The Grind", p.Building == nil, true)
	refused(t, g.Apply(p.ID, build(landmarkFerry)))
	p.Ring = ringOuter
	do(t, g, p, build(landmarkFerry))
	equal(t, "to the last pound", p.Cash, 0)
	g.finishFor(landmarkTram)
	p.Cash, p.Building = 100_000_000, nil
	refused(t, g.Apply(p.ID, build(landmarkTram)))
}

func TestThreeRoundsBetweenParts(t *testing.T) {
	g, p := builders(t, 2)
	do(t, g, p, build(landmarkFerry))
	for range partWait {
		refused(t, g.Apply(p.ID, build(landmarkFerry)))
		g.state.Race.Round++
		g.takeStock(p.ID)
	}
	equal(t, "nothing left to wait for", p.Building.From, 0)
	do(t, g, p, build(landmarkFerry))
}

func TestOnePartOnTheLastTurnWhateverTheWait(t *testing.T) {
	g, p := builders(t, 2)
	do(t, g, p, build(landmarkFerry))
	g.startClosing(closingLate, "")
	g.takeStock(p.ID)
	refused(t, g.Apply(p.ID, build(landmarkFerry)))
	g.state.Race.Round, g.state.Closing.Left = g.state.Race.Round+1, 1
	g.takeStock(p.ID)
	equal(t, "no wait", p.Building.From, 0)
	do(t, g, p, build(landmarkFerry))
	refused(t, g.Apply(p.ID, build(landmarkTram)))
	g.takeStock(p.ID)
	refused(t, g.Apply(p.ID, build(landmarkTram)))
	equal(t, "two in all", g.partsOf(p.ID), 2)
}

func TestFivePartsEachAtMost(t *testing.T) {
	g, p := builders(t, 2)
	for i := range mostParts {
		p.Building.From = 0
		do(t, g, p, build(openOnes(g)[0]))
		equal(t, "parts", g.partsOf(p.ID), i+1)
	}
	p.Building.From = 0
	g.takeStock(p.ID)
	equal(t, "nothing more to pay", *p.Building, Building{Bought: mostParts, Most: mostParts})
	refused(t, g.Apply(p.ID, build(openOnes(g)[0])))
	checkLandmarks(t, g)
}

func TestTheLastPartOpensALandmarkAndTheNextComesUp(t *testing.T) {
	g, p := builders(t, 2)
	for i := range landmarkParts {
		equal(t, "not running yet", g.finished(landmarkFerry), false)
		equal(t, "built", len(g.landmark(landmarkFerry).Parts), i)
		p.Building.From = 0
		do(t, g, p, build(landmarkFerry))
	}
	equal(t, "running at once", g.finished(landmarkFerry), true)
	equal(t, "since", g.landmark(landmarkFerry).Done, g.state.TurnNo)
	told(t, g, Happening{Kind: saysLandmarkDone, PlayerID: p.ID, Ref: landmarkFerry, Shot: shotNone})
	if open := openOnes(g); !slices.Equal(open, []string{landmarkTram, landmarkLookout}) {
		t.Fatalf("%v are open", open)
	}
	refused(t, g.Apply(p.ID, build(landmarkFerry)))
	checkLandmarks(t, g)
}

func TestPartsCanRunOut(t *testing.T) {
	g, p := builders(t, 3)
	for _, l := range content().landmarks {
		g.finishFor(l.ID)
	}
	g.takeStock(p.ID)
	equal(t, "nothing on sale", len(openOnes(g)), 0)
	equal(t, "and no price", p.Building == nil, true)
	refused(t, g.Apply(p.ID, build(landmarkFerry)))
}

func TestPartsOfSomebodyWhoLeavesStayBuilt(t *testing.T) {
	g, p := builders(t, 3)
	do(t, g, p, build(landmarkFerry))
	name := p.Name
	g.RemovePlayer(p.ID)
	equal(t, "still there", len(g.landmark(landmarkFerry).Parts), 1)
	equal(t, "with their name on it", g.landmark(landmarkFerry).Parts[0].Name, name)
	for _, p := range g.state.Players {
		equal(t, "nobody inherits it", g.partsOf(p.ID), 0)
	}
	checkInvariants(t, g)
}

func TestNothingIsForSaleOnceTheTablePlaysOn(t *testing.T) {
	g, p := builders(t, 2)
	do(t, g, p, build(landmarkTram))
	g.finishFor(landmarkFerry)
	g.startClosing(closingLate, "")
	g.finish()
	g.StopWatching()
	refused(t, g.Apply(p.ID, build(landmarkTram)))
	for _, p := range g.state.Players {
		do(t, g, p, Action{Type: "carryOn"})
	}
	equal(t, "playing on", g.state.Encore != nil, true)
	equal(t, "on sale", len(openOnes(g)), 0)
	for _, p := range g.state.Players {
		equal(t, "no price", p.Building == nil, true)
	}
	refused(t, g.Apply(g.state.TurnID, build(landmarkTram)))
	equal(t, "what was finished still works", g.visitCost(10_000), 5_000)
}

func TestARematchHasLandmarksOfItsOwn(t *testing.T) {
	g, p := builders(t, 2)
	do(t, g, p, build(landmarkFerry))
	g.startClosing(closingLate, "")
	g.finish()
	g.StopWatching()
	must(t, g.Rematch("p0"))
	equal(t, "none in the lobby", len(g.state.Landmarks), 0)
	everybodyReady(t, g)
	must(t, g.Start("p0"))
	for _, l := range g.state.Landmarks {
		equal(t, "parts of "+l.ID, len(l.Parts), 0)
	}
}

func TestPartsCountTowardsTheFlagAtOnce(t *testing.T) {
	g, p := builders(t, 2)
	g.state.Race.Flag = p.score(g).Total + partPoints
	g.lookForTarget()
	equal(t, "not there yet", g.closing(), false)
	do(t, g, p, build(landmarkFerry))
	g.lookForTarget()
	equal(t, "there", g.closing() && g.state.Closing.FirstID == p.ID, true)
}

// In TestRandomPlayKeepsTheRules hardly anybody has the money for a part. Here everybody always has.
func TestBuildingAtRandomKeepsTheRules(t *testing.T) {
	built, done := 0, 0
	for seed := range uint64(6) {
		g, _ := builders(t, 2+int(seed%5))
		rng := freshDice(seed)
		for range 1_200 {
			if !g.inPlay() {
				break
			}
			id := g.Pending()[0]
			for _, p := range g.state.Players {
				p.Cash = max(p.Cash, 20_000_000)
			}
			a := g.BotAction(id)
			if rng.IntN(3) == 0 {
				a = randomAction(rng, g, id)
			}
			before := snapshot(t, g)
			if g.Apply(id, a) != nil && snapshot(t, g) != before {
				t.Fatalf("a refused move changed the game: %+v", a)
			}
			checkInvariants(t, g)
		}
		for _, l := range g.state.Landmarks {
			built += len(l.Parts)
			if l.Done > 0 {
				done++
			}
		}
	}
	if built < 20 || done < 4 {
		t.Errorf("only %d parts and %d landmarks were ever built", built, done)
	}
}
