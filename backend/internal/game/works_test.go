package game

import (
	"slices"
	"strings"
	"testing"
)

// outThere is a table where everybody has left The Grind with a flat, a cafe and some shares, and a million in cash.
func outThere(t *testing.T, players int) (*Game, *Player) {
	t.Helper()
	return allOut(t, table(t, players))
}

func allOut(t *testing.T, g *Game) (*Game, *Player) {
	t.Helper()
	for _, p := range g.state.Players {
		wellOff(p)
		g.crossOver(p)
		for i := range p.Holdings {
			p.Holdings[i].ID += "-" + p.ID
		}
		p.Cash = 1_000_000
	}
	p := current(g)
	g.takeStock(p.ID)
	g.told.newMove()
	return g, p
}

func (p *Player) own(what string) *Holding { return p.holding(what + "-" + p.ID) }

// ready puts a player at the start of their own turn again.
func ready(g *Game, p *Player) {
	g.state.TurnID, g.state.Phase, g.state.Card, g.state.Waiting = p.ID, phaseRoll, nil, []string{}
	g.takeStock(p.ID)
	g.told.newMove()
}

// checkWorks is part of the invariants every random game is held to.
func checkWorks(t *testing.T, g *Game, p *Player) {
	t.Helper()
	busy := 0
	for i := range p.Holdings {
		h := &p.Holdings[i]
		if h.Level < 0 || h.Level > topLevel || h.lost < 0 || h.RunDown != (h.lost > 0 && h.Snag == "") {
			t.Fatalf("%s has something in an impossible state: %+v", p.ID, h)
		}
		if w := h.Works; w != nil {
			if w.Level < h.Level || w.Left < 1 || w.Left > worksPaydays || w.Stopped != (w.Cost > 0) || w.Adds <= 0 {
				t.Fatalf("%s has impossible builders: %+v", p.ID, w)
			}
			if !w.Stopped {
				busy++
			}
		}
		open := p.Ring == ringOuter && g.state.Phase == phaseRoll && g.state.TurnID == p.ID
		if len(h.Ways) > 0 && !open || len(h.Ways) > 2 {
			t.Fatalf("%s is offered work at the wrong moment: %+v", p.ID, h)
		}
		for _, way := range h.Ways {
			if way.Cost <= 0 || way.Adds <= 0 || way.Risk < 0 || way.Risk > 100 || way.Harms != nil && (way.Harms.PlayerID == p.ID || g.player(way.Harms.PlayerID).holding(way.Harms.HoldingID) == nil) {
				t.Fatalf("%s is offered something impossible: %+v", p.ID, way)
			}
		}
	}
	if busy > 1 && !g.lastLap() {
		t.Fatalf("%s has builders in %d places", p.ID, busy)
	}
}

func TestDoingUpProperly(t *testing.T) {
	g, p := outThere(t, 2)
	flat := p.own("flat")
	equal(t, "ways", len(flat.Ways), 2)
	equal(t, "properly", flat.Ways[0], Way{Cost: 31_200, Adds: 7_800, Risk: 20})
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	told(t, g, Happening{Kind: saysWorksStarted, PlayerID: p.ID, HoldingID: flat.ID, Plot: at(0), Class: "flat", Level: 1, Result: "proper", Shot: shotFree})
	equal(t, "paid", p.Cash, 1_000_000-31_200)
	equal(t, "nothing more yet", flat.Cashflow, 26_000)
	for _, h := range p.Holdings {
		if len(h.Ways) > 0 {
			t.Fatalf("one job at a time, but %s could be started", h.Name)
		}
	}
	refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: p.own("cafe").ID}))

	flat.Works.risk = 0
	g.monthOfWorks(p)
	equal(t, "one more payday", flat.Works.Left, 1)
	income := p.OuterIncome
	g.outerPayday(p)
	equal(t, "finished", flat.Works == nil, true)
	equal(t, "level", flat.Level, 1)
	equal(t, "pays", flat.Cashflow, 33_800)
	equal(t, "is worth", flat.Worth, 130_000+5*7_800)
	equal(t, "and so does the payday after", p.OuterIncome, income+7_800)
	equal(t, "well thought of", better(p), 1)
	told(t, g, Happening{Kind: saysWorksDone, PlayerID: p.ID, HoldingID: flat.ID, Plot: at(0), Class: "flat", Level: 1, Shot: shotAll})

	ready(g, p)
	equal(t, "extending it costs a quarter more, and overruns more", flat.Ways[0], Way{Cost: tens(33_800 * 120 / 100 * 125 / 100), Adds: 10_140, Risk: 30})
	flat.Level = topLevel
	ready(g, p)
	equal(t, "and then there is no more to do", len(flat.Ways), 0)
	refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: flat.ID}))
}

func TestWorkIsRefusedPolitely(t *testing.T) {
	g, p := outThere(t, 2)
	other := after(g, p)
	flat, theirs := p.own("flat").ID, other.own("flat").ID
	for name, a := range map[string]Action{
		"nothing": {}, "somebody else's": {HoldingID: theirs}, "shares": {HoldingID: p.own("energy").ID},
		"no such way": {HoldingID: flat, Option: 2}, "nor this": {HoldingID: flat, Option: -1}, "far off": {HoldingID: flat, Option: 1<<63 - 1},
	} {
		a.Type = "improve"
		if g.Apply(p.ID, a) == nil {
			t.Errorf("%s was allowed", name)
		}
	}
	refused(t, g.Apply(other.ID, Action{Type: "improve", HoldingID: theirs}))
	p.Cash = 31_199
	refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: flat}))
	g.show(p, Card{Kind: kindPayday})
	p.Cash = 1_000_000
	refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: flat}))
	ready(g, p)
	p.Ring = ringInner
	refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: flat}))
}

func TestDoingItForLessNamesWhoItHurts(t *testing.T) {
	g, p := outThere(t, 3)
	next, last := after(g, p), after(g, after(g, p))
	flat := p.own("flat")
	cheap := flat.Ways[1]
	equal(t, "cost", cheap.Cost, 18_200)
	equal(t, "adds the same", cheap.Adds, 7_800)
	equal(t, "risk", cheap.Risk, 50)
	equal(t, "with no hotels, the next player's property", cheap.Harms.PlayerID+cheap.Harms.HoldingID, next.ID+next.own("flat").ID)

	pos := spaceOf(g.state.Outer, kindVenture)
	g.holdStake(last, pos)
	p.Pos = pos
	ready(g, p)
	equal(t, "a hotel comes first", flat.Ways[1].Harms.HoldingID, stakeID(pos))
	if what := flat.Ways[1].Harms.What; !strings.Contains(what, last.Name) || !strings.Contains(what, g.state.Outer[pos].Label) {
		t.Fatalf("who it hurts is not plain from %q", what)
	}
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID, Option: 1})
	equal(t, "cheap", flat.Works.Cheap, true)
	equal(t, "how", lastOf(t, g, saysWorksStarted).Result, "cheap")
	equal(t, "and who it hurt", lastOf(t, g, saysHarmed).OtherID, last.ID)
	equal(t, "who may sue", len(last.Grounds), 1)
	flat.Works.risk = 0
	g.monthOfWorks(p)
	g.monthOfWorks(p)
	equal(t, "done", flat.Level, 1)
	equal(t, "and nobody thinks better of them", better(p), 0)

	ready(g, p)
	equal(t, "never the same person twice running", flat.Ways[1].Harms.PlayerID, next.ID)
	g.court.harmed[pair{p.ID, next.ID}] = g.state.TurnNo
	ready(g, p)
	equal(t, "with nobody left to hurt, no corner to cut", len(flat.Ways), 1)
	g.state.TurnNo += harmRounds * len(g.state.Players)
	ready(g, p)
	equal(t, "until it has been forgotten", flat.Ways[1].Harms.PlayerID, last.ID)
	next.Ring, last.Ring = ringInner, ringInner
	ready(g, p)
	equal(t, "nobody in The Grind is touched", len(flat.Ways), 1)
}

func TestOverrunning(t *testing.T) {
	for _, tc := range []struct {
		name              string
		cash              int
		cover             bool
		paid, stillNeeded int
	}{
		{"paid at once", 100_000, false, 15_600, 0},
		{"halved by cover", 100_000, true, 7_800, 0},
		{"stopped", 15_599, false, 0, 15_600},
		{"cover makes the difference", 7_800, true, 7_800, 0},
		{"stopped even so", 100, true, 0, 7_800},
	} {
		t.Run(tc.name, func(t *testing.T) {
			g, p := outThere(t, 2)
			flat := p.own("flat")
			do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
			p.Cash, p.Cover, flat.Works.risk = tc.cash, tc.cover, 100
			g.told.newMove()
			g.monthOfWorks(p)
			equal(t, "paid", tc.cash-p.Cash, tc.paid)
			equal(t, "needs", flat.Works.Cost, tc.stillNeeded)
			equal(t, "stopped", flat.Works.Stopped, tc.stillNeeded > 0)
			equal(t, "cover is used up", p.Cover, false)
			if tc.stillNeeded == 0 {
				told(t, g, Happening{Kind: saysWorksOverran, PlayerID: p.ID, HoldingID: flat.ID, Plot: at(0), Class: "flat", Amount: tc.paid, Shot: shotFree})
				g.monthOfWorks(p)
				equal(t, "finished all the same", flat.Level, 1)
				return
			}
			told(t, g, Happening{Kind: saysWorksStopped, PlayerID: p.ID, HoldingID: flat.ID, Plot: at(0), Class: "flat", Amount: tc.stillNeeded, Shot: shotFree})
			g.monthOfWorks(p)
			equal(t, "nothing happens by itself", flat.Works.Stopped, true)

			p.Cash = 500_000
			ready(g, p)
			equal(t, "one way to finish", len(flat.Ways), 1)
			equal(t, "which is certain", flat.Ways[0], Way{Cost: tc.stillNeeded, Adds: 7_800})
			equal(t, "and it keeps nobody busy", len(p.own("cafe").Ways), 2)
			refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: flat.ID, Option: 1}))
			do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
			equal(t, "paid for", p.Cash, 500_000-tc.stillNeeded)
			checkWorks(t, g, p)
			flat.Works.risk = 100
			g.monthOfWorks(p)
			equal(t, "finished on the next payday", flat.Level, 1)
		})
	}
}

func TestWhoMakesOverrunningLessLikely(t *testing.T) {
	g, p := outThere(t, 2)
	flat := p.own("flat")
	wed(p, true, false, false)
	ready(g, p)
	equal(t, "somebody careful at home", flat.Ways[0].Risk, 10)
	equal(t, "for less", flat.Ways[1].Risk, 40)
	p.Builder = true
	ready(g, p)
	equal(t, "somebody's best builder", flat.Ways[1].Risk, 0)
	do(t, g, p, Action{Type: "improve", HoldingID: p.own("cafe").ID})
	equal(t, "who is not needed to hire people", p.Builder, true)
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	equal(t, "and goes home afterwards", p.Builder, false)
	equal(t, "whatever happens", flat.Works.risk, 0)
}

func TestGrowingABusiness(t *testing.T) {
	g, p := outThere(t, 2)
	other := after(g, p)
	cafe := p.own("cafe")
	cafe.Stage = stageStartUp
	equal(t, "with its own people", cafe.Ways[0], Way{Cost: 352_500, Adds: 117_500})
	equal(t, "with somebody else's", cafe.Ways[1].Cost, 188_000)
	equal(t, "whose", cafe.Ways[1].Harms.PlayerID, other.ID)
	do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID, Option: 1})
	grown := lastOf(t, g, saysGrown)
	equal(t, "told of the cafe", grown.HoldingID, cafe.ID)
	equal(t, "and what it cost", grown.Amount, 188_000)
	equal(t, "whoever lost their people may sue", len(other.Grounds) == 1 && other.Grounds[0].Kind == groundStaff, true)
	equal(t, "pays at once", cafe.Cashflow, 352_500)
	equal(t, "worth half as much again", cafe.Worth, 1_175_000*3/2)
	equal(t, "no longer a start-up", cafe.Stage, stageGrowing)
	equal(t, "nobody left to hire away", len(cafe.Ways), 1)
	equal(t, "a quarter dearer", cafe.Ways[0].Cost, tens(352_500*150/100*125/100))
	do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID})
	equal(t, "and that is as big as it gets", len(cafe.Ways), 0)
	equal(t, "more people count on them", p.deeds.enlarged, 2)
	equal(t, "but it is no reason to call them a builder", p.deeds.grown, 0)
	other.Holdings = slices.DeleteFunc(other.Holdings, func(h Holding) bool { return h.Kind == kindBusiness })
	g.state.TurnNo += harmRounds * len(g.state.Players)
	cafe.Level = 0
	ready(g, p)
	equal(t, "nor from somebody with no business", len(cafe.Ways), 1)
}

func TestSomethingThatLosesMoneyCanBeMended(t *testing.T) {
	g, p := outThere(t, 2)
	flat := p.own("flat")
	flat.Cashflow, flat.Worth = -9_000, 50_000
	p.refresh()
	ready(g, p)
	equal(t, "priced by its worth", flat.Ways[0], Way{Cost: 12_000, Adds: 3_000, Risk: 20})
}

func TestDoingUpPutsRightWhatWasWrong(t *testing.T) {
	g, p := outThere(t, 2)
	flat := p.own("flat")
	g.runDown(p, flat)
	equal(t, "a quarter less", flat.Cashflow, 19_500)
	equal(t, "and worth less", flat.Worth, 130_000-5*6_500)
	ready(g, p)
	equal(t, "at the same price", flat.Ways[0], Way{Cost: 31_200, Adds: 7_800 + 6_500, Risk: 20})
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	flat.Works.risk = 0
	g.monthOfWorks(p)
	g.monthOfWorks(p)
	equal(t, "all of it is back", flat.Cashflow, 33_800)
	equal(t, "worth", flat.Worth, 130_000+5*7_800)
	equal(t, "run down", flat.RunDown, false)

	flat.Level = topLevel
	g.runDown(p, flat)
	ready(g, p)
	equal(t, "something that cannot be made bigger", len(flat.Ways), 1)
	equal(t, "can still be put right", flat.Ways[0].Adds, 33_800/4)
	p.Builder = true
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	equal(t, "which no builder is needed for", p.Builder, true)
	g.monthOfWorks(p)
	g.monthOfWorks(p)
	equal(t, "as it was", flat.Cashflow, 33_800)
	equal(t, "and no higher", flat.Level, topLevel)
}

// A snag is somebody else's to give, but doing the thing up is what takes it away.
func TestDoingUpMendsASnag(t *testing.T) {
	g, p := outThere(t, 2)
	flat := p.own("flat")
	flat.Snag = "There is a stream in the cellar."
	flat.spoil(26_000*65/100, 130_000*35/100)
	p.refresh()
	equal(t, "pays", flat.Cashflow, 9_100)
	equal(t, "worth", flat.Worth, 84_500)
	ready(g, p)
	equal(t, "nothing else until that is mended", len(flat.Ways), 1)
	equal(t, "for", flat.Ways[0], Way{Cost: 20_800, Adds: 16_900})
	do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
	g.monthOfWorks(p)
	g.monthOfWorks(p)
	equal(t, "as was promised", flat.Cashflow, 26_000)
	equal(t, "and worth it", flat.Worth, 130_000)
	equal(t, "and the snag has gone", flat.Snag, "")
	equal(t, "but it is no better than it was", flat.Level, 0)
	equal(t, "which nobody remarks on", p.jobs.proper, 0)
	ready(g, p)
	equal(t, "and may be from now on", flat.Ways[0].Adds, 7_800)
}

func TestPeopleRemarkOnFourJobsAtMost(t *testing.T) {
	g, p := outThere(t, 2)
	flat := p.own("flat")
	for range 6 {
		flat.Level = 0
		ready(g, p)
		p.Cash = 10_000_000
		do(t, g, p, Action{Type: "improve", HoldingID: flat.ID})
		flat.Works.risk = 0
		g.monthOfWorks(p)
		g.monthOfWorks(p)
	}
	equal(t, "good name", better(p), mostProper)
	winDream(g, p)
	equal(t, "and their dream changes nothing", p.Fame.Reputation, startReputation+mostProper)
	g.changeName(p, 1)
	equal(t, "though other things still may", p.Fame.Reputation, startReputation+mostProper+1)
}

func TestABusinessInTheGoodLife(t *testing.T) {
	g, p := outThere(t, 2)
	cafe := p.own("cafe")
	cafe.Worth, cafe.Mortgage = 900_000, 700_000
	equal(t, "what is owed is not theirs", floatRaises(p, cafe), 200_000)
	cafe.Mortgage = 0
	for worth, raises := range map[int]int{50_000: 150_000, 400_000: 400_000, 3_000_000: 1_000_000} {
		cafe.Worth = worth
		equal(t, "floating", floatRaises(p, cafe), raises)
	}
	p.Cash = 1_000
	card := Card{HoldingID: cafe.ID}
	g.happen(p, cafe, companyEvent{Effect: effectCost, Percent: 10, Title: "The systems go down"}, &card)
	equal(t, "a cost takes what there is", p.Cash, 0)
	equal(t, "and no more", card.Cost, 1_000)
	equal(t, "with no loan", len(p.Loans), 0)

	p.own("cafe").Garden = []string{"swan"}
	for i := range p.Holdings {
		p.Holdings[i].Cashflow = -5_000
	}
	p.Pension = Pension{}
	p.refresh()
	g.happen(p, cafe, companyEvent{Effect: effectClose}, &card)
	equal(t, "one that closes takes nothing else with it", len(p.Holdings), 2)
	equal(t, "nor two turns", p.SkipTurns, 0)
	equal(t, "and the swan has moved", slices.Equal(p.own("flat").Garden, []string{"swan"}), true)
}

func TestBotsDoThingsUpWhileItPays(t *testing.T) {
	g, p := outThere(t, 2)
	p.Bot, p.Cash, p.Style = true, 2_000_000, styleBuilder
	a, ok := g.botWorks(p)
	equal(t, "with a dream far off", ok, true)
	equal(t, "what pays best", a.HoldingID, p.own("cafe").ID)
	equal(t, "a builder does it properly", a.Option, waysProper)
	do(t, g, p, a)

	d := g.dream(p.DreamID)
	fillPassport(p, d.Stamps)
	p.Cash = d.Price - p.OuterIncome
	if a, ok := g.botWorks(p); ok {
		t.Fatalf("one payday from its dream, and it would %+v", a)
	}
	p.Style = styleProvocateur
	p.Stamps, p.Cash = nil, 5_000_000
	ways, cheap := []Way{{Cost: 100}, {Cost: 50}}, 0
	for range 300 {
		cheap += g.botWay(p, ways)
	}
	if cheap < 160 || cheap > 240 {
		t.Errorf("a provocateur cut corners %d times in 300, want about 200", cheap)
	}
	p.Style, p.Cash = styleShowman, 60
	equal(t, "anybody else goes by what they have", g.botWay(p, ways), waysCheap)
}

func TestEveryLineAboutWorkSaysWhatItIsAbout(t *testing.T) {
	w := content().works
	for _, line := range slices.Concat(w.Started, w.Done, w.Overran, w.Stopped) {
		if !strings.Contains(line, "{owner}") || !strings.Contains(line, "{name}") {
			t.Errorf("%q names nobody, or nothing", line)
		}
	}
}

// Building, harming, giving and mending all happen in ordinary games between bots, and nothing is ever left half said.
func TestBotsLiveTheGoodLife(t *testing.T) {
	t.Parallel()
	seen := map[string]int{}
	for seed := range uint64(12) {
		last, asked := 0, 0
		playBotsWith(t, seed, 2+int(seed)%5, func(g *Game) {
			checkInvariants(t, g)
			for _, h := range g.state.Happenings {
				if h.Seq > last {
					last = h.Seq
					seen[h.Kind]++
				}
			}
			for _, l := range g.state.Log {
				if strings.Contains(l.Text, "{") {
					t.Fatalf("something is missing from %q", l.Text)
				}
			}
			// Until something else brings a repair, one takes the place of every fifth payday.
			c := g.state.Card
			if c == nil || c.Kind != kindPayday || !slices.Equal(g.state.Waiting, []string{g.state.TurnID}) {
				return
			}
			if asked++; asked%5 == 0 {
				g.repair(current(g))
			}
		})
	}
	t.Log(seen)
	for _, kind := range []string{saysWorksStarted, saysWorksDone, saysWorksOverran, saysGrown, saysRunDown, saysMended, saysGiftSent, saysGiftOpened} {
		if seen[kind] == 0 {
			t.Errorf("nothing was ever %s", kind)
		}
	}
}

// A business can have a snag too. Mending it takes that away once, and no number of presses makes it bigger than it can be.
func TestGrowingMendsASnagOnce(t *testing.T) {
	for _, level := range []int{0, topLevel} {
		g, p := outThere(t, 2)
		cafe := p.own("cafe")
		cafe.Level, cafe.Snag = level, "The regulars are all the seller's cousins."
		cafe.spoil(235_000*65/100, 1_175_000*35/100)
		p.refresh()
		p.Cash = 50_000_000
		ready(g, p)
		pays, worth, cash := 235_000, 1_175_000, p.Cash
		equal(t, "only what was lost", cafe.Ways[0].Adds, 152_750)
		do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID})
		equal(t, "pays", cafe.Cashflow, pays)
		equal(t, "worth", cafe.Worth, worth)
		equal(t, "so missing one costs something", cash-p.Cash, 188_000)
		equal(t, "snag", cafe.Snag, "")
		equal(t, "which is not growing", p.deeds.enlarged, 0)
		equal(t, "nor a level", cafe.Level, level)
		checkWorks(t, g, p)
		for len(cafe.Ways) > 0 {
			do(t, g, p, Action{Type: "improve", HoldingID: cafe.ID})
			checkWorks(t, g, p)
		}
		refused(t, g.Apply(p.ID, Action{Type: "improve", HoldingID: cafe.ID}))
	}
}
