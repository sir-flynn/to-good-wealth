package game

import (
	"encoding/json"
	"slices"
	"strings"
	"testing"
)

// dreamOwner is somebody in The Good Life who has just bought this dream, with the best payday of 331,000 that everybody there has.
func dreamOwner(t *testing.T, players int, dreamID string) (*Game, *Player) {
	t.Helper()
	g, p := allOut(t, dreamTable(t, players, dreamID))
	winDream(g, p)
	g.beginDream(p)
	g.takeStock(p.ID)
	return g, p
}

// daysGoBy has this many go by.
func daysGoBy(g *Game, p *Player, n int) {
	for range n {
		g.outerPayday(p)
	}
	g.takeStock(p.ID)
}

// checkDreamLife holds for every player after every move of a random game. It returns what their dream adds to a payday.
func checkDreamLife(t *testing.T, g *Game, p *Player) int {
	t.Helper()
	l := p.DreamLife
	if l == nil {
		return 0
	}
	if !p.hasDream() || l.Did == nil || l.Soon == nil || len(l.Did) > mostDeeds || slices.ContainsFunc(l.left, func(n int) bool { return n < 0 }) {
		t.Fatalf("%s has an impossible dream: %+v", p.ID, l)
	}
	said := l.News
	for _, d := range l.Did {
		said += d.Text
	}
	for _, s := range l.Soon {
		said += s.Text
		if s.In < 0 || s.Text == "" {
			t.Fatalf("%s is told of something that has been: %+v", p.ID, s)
		}
	}
	if strings.ContainsAny(said, "{}%") && !strings.Contains(said, "60%") && !strings.Contains(said, "8%") {
		t.Fatalf("words were left out: %s", said)
	}
	return l.Pays
}

func TestEveryDreamHasALifeOfItsOwn(t *testing.T) {
	seen := map[string]string{}
	words := func(s string) int { return len(strings.Fields(s)) }
	for _, d := range content().dreams {
		life := content().dreamLife(d.ID)
		if d.Day == "" || d.Brings == "" || life.Postcard == "" || len(life.Effects) == 0 {
			t.Errorf("%s has something missing", d.ID)
		}
		if words(d.Day) > 30 || words(d.Brings) > 30 {
			t.Errorf("%s takes too long to read: %q %q", d.ID, d.Day, d.Brings)
		}
		for _, line := range []string{d.Day, d.Brings, life.Postcard} {
			if seen[line] != "" {
				t.Errorf("%s and %s say the same", d.ID, seen[line])
			}
			seen[line] = d.ID
		}
		for _, e := range life.Effects {
			if e.Kind != dreamEarns && e.Soon == "" || e.Kind == dreamEarns && e.Why == "" || e.Kind != dreamEarns && e.Kind != dreamForgets && len(e.Lines) == 0 {
				t.Errorf("%s: %s has something missing", d.ID, e.Kind)
			}
			if e.Kind == dreamRoofers && len(e.Lines) != roofersSang+1 || e.Kind == dreamAsks && len(e.Answers)+len(e.Notes)+len(e.Results) != 6 {
				t.Errorf("%s: %s has the wrong number of lines", d.ID, e.Kind)
			}
			for _, line := range slices.Concat(e.Lines, e.Results, []string{e.Else.Line, e.Last.Line}) {
				if words(line) > 45 {
					t.Errorf("%s: %d words in %q", d.ID, words(line), line)
				}
			}
		}
	}
	equal(t, "lives", len(content().dreamLives), len(content().dreams))
}

func TestADreamPaysWithoutBeingPartOfAnEmpire(t *testing.T) {
	for _, tc := range []struct {
		dream string
		pays  int
	}{{"vegas-modest", 16_500}, {"aqualot", -13_000}, {"queensdown-house", 13_000}, {"equestrian-estate", -3_000}, {"finca-cortesin", 23_000}, {"lake-cabin", 0}} {
		t.Run(tc.dream, func(t *testing.T) {
			g, p := dreamOwner(t, 2, tc.dream)
			equal(t, "pays", p.DreamLife.Pays, tc.pays)
			equal(t, "in the sums", p.Finances.Cashflow, 331_000+tc.pays)
			cash := p.Cash
			daysGoBy(g, p, 1)
			equal(t, "arrives", p.Cash-cash >= 331_000+tc.pays, true)
			equal(t, "what they own", p.OuterIncome, 331_000)
			equal(t, "and what prices go by", p.Scale, 331_000)
			equal(t, "adds up", p.DreamLife.Money, tc.pays)
		})
	}
}

func TestADreamBeginsOnTheDayItIsBought(t *testing.T) {
	g, p := allOut(t, dreamTable(t, 2, "vegas-modest"))
	equal(t, "nothing before", p.DreamLife == nil, true)
	fillPassport(p, 20)
	p.Cash, p.Reserved = 10_000_000, 1
	do(t, g, p, Action{Type: "buyDream"})
	equal(t, "from then on", p.DreamLife.Pays, 16_500)
	equal(t, "the others wait for theirs", after(g, p).DreamLife == nil, true)

	g, p = allOut(t, dreamTable(t, 2, "vegas-modest"))
	fillPassport(p, 20)
	p.Cash = 10_000_000
	p.Pos = g.plotOf(p.DreamID)
	g.landOuter(p, 0)
	do(t, g, p, Action{Type: "buy"})
	equal(t, "or from its own space", p.DreamLife.Pays, 16_500)
	p.Ring = ringInner
	if e, i := p.perk(dreamEarns); i >= 0 {
		t.Errorf("a dream should sleep in The Grind, and %+v does not", e)
	}
}

func TestWhatADreamBringsOnItsDay(t *testing.T) {
	for _, tc := range []struct {
		dream         string
		days          int
		money, points int
	}{
		{"aqualot", 1, -13_000, 0}, {"aqualot", 2, 148_500 - 26_000, 0}, {"aqualot", 6, 297_000 - 78_000, 0},
		{"namesake-park", 2, 0, 0}, {"namesake-park", 3, 0, 1}, {"namesake-park", 6, 0, 2},
		{"founders-abroad", 6, 165_000, 0}, {"fund-the-cure", 5, 0, 0}, {"fund-the-cure", 6, 0, 2}, {"city-farm", 3, 28_500, 2}, {"island-escape", 2, 0, -1},
	} {
		g, p := dreamOwner(t, 2, tc.dream)
		daysGoBy(g, p, tc.days)
		equal(t, tc.dream+" money", p.DreamLife.Money, tc.money)
		equal(t, tc.dream+" points", p.DreamLife.Points, tc.points)
		equal(t, tc.dream+" name", better(p), tc.points)
	}
}

func TestWhatIsLeftToChanceComesOutBothWays(t *testing.T) {
	for _, tc := range []struct {
		dream          string
		effect         int
		least, most    int // times in 400
		points, money  int
		otherwiseMoney int
	}{
		{"film-festival", 0, 160, 240, 3, 0, 66_000}, {"queensdown-house", 1, 160, 240, 2, 99_000, 0},
		{"race-crew", 1, 160, 240, 1, 0, 0}, {"equestrian-estate", 0, 50, 110, 1, 0, 0},
	} {
		g, p := dreamOwner(t, 2, tc.dream)
		won := 0
		for range 400 {
			p.Fame.Reputation = startReputation
			before := *p.DreamLife
			g.dreamBrings(p, tc.effect)
			points, money := p.DreamLife.Points-before.Points, p.DreamLife.Money-before.Money
			switch {
			case points == tc.points && money == tc.money:
				won++
			case points != 0 || money != tc.otherwiseMoney:
				t.Fatalf("%s brought %d points and %d", tc.dream, points, money)
			}
		}
		if won < tc.least || won > tc.most {
			t.Errorf("%s came off %d times in 400", tc.dream, won)
		}
	}
}

func TestSomethingReachesEveryOwnerOnTheSecondPayday(t *testing.T) {
	g, p := dreamOwner(t, 2, "lake-cabin")
	daysGoBy(g, p, 1)
	equal(t, "nothing yet", p.DreamLife.News, "")
	daysGoBy(g, p, 1)
	equal(t, "a postcard", p.DreamLife.News, content().dreamLife("lake-cabin").Postcard)
	equal(t, "worth nothing", p.DreamLife.Money+p.DreamLife.Points+better(p), 0)
	do(t, g, p, Action{Type: "roll", Dice: 2})
	equal(t, "read by the time they roll", strings.Contains(p.DreamLife.News, "caught nothing"), false)
}

func TestADreamSaysWhatIsStillToCome(t *testing.T) {
	g, p := dreamOwner(t, 2, "town-hall")
	in := func() (days []int) {
		for _, s := range p.DreamLife.Soon {
			days = append(days, s.In)
		}
		return days
	}
	equal(t, "at first", slices.Equal(in(), []int{0, 2, 3}), true)
	daysGoBy(g, p, 2)
	equal(t, "later", slices.Equal(in(), []int{0, 1}), true)
	daysGoBy(g, p, 3)
	equal(t, "at the end", slices.Equal(in(), []int{0}), true)
}

func TestDiceOfYourOwnChoosing(t *testing.T) {
	g, p := dreamOwner(t, 2, "alpine-winter")
	daysGoBy(g, p, 1)
	equal(t, "not yet", p.BoostTurns, 0)
	daysGoBy(g, p, 1)
	equal(t, "a choice", p.BoostTurns, 1)
	do(t, g, p, Action{Type: "roll", Dice: 3})
}

func TestFriendsTakeYouSomewhereNew(t *testing.T) {
	g, p := dreamOwner(t, 2, "mediterranean-summer")
	before := len(p.Stamps)
	daysGoBy(g, p, 3)
	equal(t, "a stamp", len(p.Stamps), before+1)
	equal(t, "and a better name", better(p), 1)
	if !strings.Contains(p.DreamLife.News, p.Stamps[before].Name) {
		t.Errorf("it does not say where: %s", p.DreamLife.News)
	}
}

// seePlaces has somebody go to this many places they have never been.
func seePlaces(p *Player, n int) {
	for _, place := range content().places[:n] {
		p.stamp(placeStamp(&place))
	}
}

func TestNewPlacesGoOnCounting(t *testing.T) {
	for _, tc := range []struct {
		dream                  string
		points, money, crosses int
	}{{"seven-wonders", 3, 0, 0}, {"photo-safari", 0, 198_000, 0}, {"ancient-cities", 0, 0, 3}} {
		g, p := dreamOwner(t, 2, tc.dream)
		g.takeStock(p.ID)
		equal(t, "nothing for the places they had been", p.DreamLife.acts, 0)
		seePlaces(p, 5) // of which the first three count
		g.takeStock(p.ID)
		g.takeStock(p.ID)
		equal(t, tc.dream+" points", p.DreamLife.Points, tc.points)
		equal(t, tc.dream+" money", p.DreamLife.Money, tc.money)
		if _, i := p.perk(dreamStrikes); i >= 0 {
			equal(t, "answers to cross out", p.DreamLife.left[i], tc.crosses)
		}
	}
}

func TestOnlyPlacesCountAsPlaces(t *testing.T) {
	for _, dream := range []string{"seven-wonders", "photo-safari", "ancient-cities"} {
		g, p := dreamOwner(t, 2, dream)
		_, i := p.perk(dreamStamps)
		g.give(p)
		p.stamp(Stamp{Name: stampBell})
		g.takeStock(p.ID)
		equal(t, dream+" made nothing of a good cause", p.DreamLife.acts, 0)
		equal(t, "and has them all to come", p.DreamLife.left[i], 3)
		seePlaces(p, 1)
		g.takeStock(p.ID)
		equal(t, "but of a place it did", p.DreamLife.left[i], 2)
	}
}

func TestALetterThatDoesNotArriveInTime(t *testing.T) {
	last := func(days int) (*Game, *Player) {
		g, p := dreamOwner(t, 2, "fund-the-cure")
		daysGoBy(g, p, days)
		g.startClosing(closingFlag, p.ID)
		g.state.Closing.Left = 2
		g.beginTurn(0)
		equal(t, "nothing while there is time", p.DreamLife.Points, 0)
		return g, p
	}
	over := func(g *Game) {
		g.beginTurn(0)
		nobodySays(t, g)
		equal(t, "over", g.state.Phase, phaseOver)
	}
	g, p := last(5)
	over(g)
	equal(t, "something at the very end", p.DreamLife.Points, 1)

	g, p = last(5)
	daysGoBy(g, p, 1) // in the last turn of all
	over(g)
	equal(t, "the letter, and nothing besides", p.DreamLife.Points, 2)

	g, p = last(0) // which is as good as buying it today
	over(g)
	equal(t, "for somebody who has only just bought it", p.DreamLife.Points, 1)
	equal(t, "and it counts", better(p), 1)
}

func TestTheHotelIsPaidNothingWhileTheEventIsOn(t *testing.T) {
	g, p := dreamOwner(t, 2, "finca-cortesin")
	g.state.World = &World{Phase: worldOn, round: worldArrives, event: content().world[0]}
	g.takeStock(p.ID)
	equal(t, "shut", p.DreamLife.Pays, 0)
	equal(t, "and out of the sums", p.Finances.Cashflow, 331_000)
	g.state.World.round = worldEnds
	g.takeStock(p.ID)
	equal(t, "open again", p.DreamLife.Pays, 23_000)
}

func TestARematchForgetsWhatDreamsDid(t *testing.T) {
	g, p := dreamOwner(t, 2, "stadium-box")
	daysGoBy(g, p, 2)
	g.startClosing(closingFlag, p.ID)
	g.finish()
	g.StopWatching()
	must(t, g.Rematch(g.state.HostID))
	for _, p := range g.state.Players {
		equal(t, "a dream to win again", p.DreamLife == nil && !p.hasDream(), true)
	}
}

func TestAnOwnerIsNotToldWhatIsLeftToChance(t *testing.T) {
	g, p := dreamOwner(t, 2, "film-festival")
	daysGoBy(g, p, 2)
	sent, err := json.Marshal(g.State())
	must(t, err)
	for _, line := range []string{content().dreamLife(p.DreamID).Effects[0].Lines[0], content().dreamLife(p.DreamID).Effects[0].Else.Line} {
		if strings.Contains(string(sent), line[:20]) {
			t.Errorf("sent before its day: %q", line)
		}
	}
}

func TestTheLetterComesBeforeTheEndWhicheverWayThatComes(t *testing.T) {
	g := newBotGame(t, 3, 3)
	must(t, g.SetDream("p0", "fund-the-cure"))
	must(t, g.Start("p0"))
	p := g.player("p0")
	sendOut(p, 1_000_000)
	g.becomeKnown(p)
	winDream(g, p)
	g.beginDream(p)
	ready(g, p)
	g.startClosing(closingLate, "")
	g.after.leavers = []leaver{{id: "x", name: "Ann"}}
	g.takeStock("p0")
	before := p.DreamLife.Points
	do(t, g, p, Action{Type: "callTime"}) // whoever is left goes straight to the end
	nobodySays(t, g)
	equal(t, "over", g.state.Phase, phaseOver)
	equal(t, "the letter", p.DreamLife.Points-before, 1)
}
