//go:build balance

package game

import (
	"slices"
	"testing"
)

// quartersSeen is what happened to the quarters in one game.
type quartersSeen struct {
	runners     [quarterCount]string // now
	first       int                  // quarters that somebody took from nobody
	taken       int                  // and from somebody else
	lost        int                  // that nobody ran any more
	late        int                  // taken from somebody after the last lap was called
	atCall      []placed             // with what everybody has in hand
	atEnd       []placed             // with the quarters counted, and no last money
	run, theirs int                  // quarters that anybody ran at the end, and those of whoever was really in front at the call
}

// countQuartersIn plays games and says what happened to the quarters in each. Until the final count opens them for itself they are counted here.
func countQuartersIn(t *testing.T, tables []raceTable) ([]raced, []*quartersSeen) {
	t.Helper()
	seen := make([]*quartersSeen, len(tables))
	for i := range tables {
		seen[i] = &quartersSeen{}
		tables[i].watch = seen[i].watch
	}
	games := playRaces(t, tables)
	for i, s := range seen {
		games[i] = s.recount(games[i])
	}
	return games, seen
}

// withQuarters puts everybody in order with ten points for each quarter that they run.
func withQuarters(g *Game, runners [quarterCount]string) []placed {
	order := g.standings()
	for i := range order {
		s := &order[i].Score
		s.Total -= s.Quarters
		s.Quarters = 0
		for _, id := range runners {
			if id == s.PlayerID {
				s.Quarters += quarterPoints
			}
		}
		s.Total += s.Quarters
	}
	slices.SortStableFunc(order, func(a, b placed) int {
		_, c := toldApart(a, b)
		return c
	})
	return order
}

func (s *quartersSeen) watch(g *Game) {
	now := s.runners
	for i := range now {
		now[i] = g.runnerOf(i + 1)
		if !g.inPlay() { // the count has let people out and finished what they paid for
			now[i] = runs(g.strengthsIn(i+1), now[i])
		}
	}
	for i, id := range now {
		switch was := s.runners[i]; {
		case id == was:
		case was == "":
			s.first++
		case id == "":
			s.lost++
		default:
			s.taken++
			if g.closing() {
				s.late++
			}
		}
	}
	s.runners = now
	if g.closing() && s.atCall == nil {
		s.atCall = withQuarters(g, now)
	}
	if !g.inPlay() && s.atEnd == nil {
		s.atEnd = withQuarters(g, now)
		for _, id := range now {
			if id != "" {
				s.run++
			}
			if id != "" && id == s.atCall[0].PlayerID {
				s.theirs++
			}
		}
	}
}

// recount says who won with the quarters in the total.
func (s *quartersSeen) recount(r raced) raced {
	if s.atEnd == nil {
		return r
	}
	r.winners, r.shared = nil, len(s.atEnd) > 1 && s.atEnd[0].Total == s.atEnd[1].Total
	for _, at := range s.atEnd {
		if _, c := toldApart(s.atEnd[0], at); c == 0 {
			r.winners = append(r.winners, at.PlayerID)
		}
	}
	r.racers = slices.Clone(r.racers)
	for i := range r.racers {
		for _, at := range s.atEnd {
			if at.PlayerID == r.racers[i].id {
				r.racers[i].total = at.Total
			}
		}
	}
	return r
}

// TestWhatBecomesOfQuarters says how often they change hands, and what they do to the race. It holds the figures to nothing but the number
// that change hands, since the last money and the landmarks have still to be added.
func TestWhatBecomesOfQuarters(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		for _, length := range chosen("RACE_LENGTH", []string{raceShort, raceNormal, raceLong}) {
			t.Run(length, func(t *testing.T) {
				rt.length = length
				games, seen := countQuartersIn(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players)))
				n := float64(len(games))
				first, taken, lost, late, run, frontLoses, theirs, ahead := 0, 0, 0, 0, 0, 0, 0, 0
				var changes []int
				for i, s := range seen {
					first, taken, lost, late, run, theirs = first+s.first, taken+s.taken, lost+s.lost, late+s.late, run+s.run, theirs+s.theirs
					changes = append(changes, s.taken)
					if !games[i].won(s.atCall[0].PlayerID) {
						frontLoses++
					}
					if s.atCall[0].PlayerID != games[i].atCall[0].PlayerID {
						ahead++
					}
				}
				t.Logf("taken from somebody else %.1f a game (a tenth under %d, a tenth over %d), from nobody %.1f, lost to nobody %.1f", float64(taken)/n, quantile(changes, 10), quantile(changes, 90), float64(first)/n, float64(lost)/n)
				t.Logf("taken after the call %.2f a game; at the end %.1f of 4 are run, %.1f of them by whoever was really in front at the call", float64(late)/n, float64(run)/n, float64(theirs)/n)
				t.Logf("E1 whoever was really in front at the call loses %.1f%%; the points shown had somebody else in front %.1f%%", outOf(frontLoses, len(games)), outOf(ahead, len(games)))
				show(t, figures(games, length))
				if each := float64(taken+first+lost) / n; each < 4 {
					t.Errorf("only %.1f changes a game", each)
				}
			})
		}
	})
}

// heedless is a bot that plays as if there were no quarters.
func heedless(g *Game, p *Player, a Action) Action {
	kept := g.state.Quarters
	g.state.Quarters = nil
	defer func() { g.state.Quarters = kept }()
	return g.BotAction(p.ID)
}

// TestBotsPlayForQuarters has one bot pay them no heed, among others that do. It should win less than its share.
func TestBotsPlayForQuarters(t *testing.T) {
	eachRace(t, func(t *testing.T, rt raceTable) {
		rt.length, rt.kinds = raceNormal, map[string]kind{"p1": {move: heedless}}
		games, _ := countQuartersIn(t, racesOf(rt, setting("RACE_GAMES", raceFirstSize*rt.players)))
		won := map[bool]*winShare{}
		for _, g := range games {
			add(won, true, g, "p1")
		}
		t.Logf("one that pays quarters no heed wins %.2fx its share of %d games", won[true].rate(), len(games))
		if won[true].rate() > 1 {
			t.Error("so there is nothing to be gained by playing for them")
		}
	})
}
