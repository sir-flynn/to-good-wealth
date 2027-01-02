package game

import (
	"fmt"
	"runtime"
	"slices"
	"sync"
	"testing"
)

const (
	noFlag         = 1 << 20 // points that nobody ever has
	halfShares     = 2       // of what somebody's things pay, one part in this many from shares makes them live mostly on dividends
	closeEnough    = 25      // points between the first two as the last lap is called
	idlePaydays    = 4       // of cash, from which it counts as idle
	raceRoundsMost = 200     // rounds after which a game counts as never ending
	movesInATurn   = 200     // after which whoever is playing is going round in circles
)

// raceTable is one game to be played by bots and measured.
type raceTable struct {
	seed      uint64
	players   int
	length    string
	headStart bool
	upTo      int             // stop after this many rounds with no flag at all, or 0 to race
	kinds     map[string]kind // how some of them play, by id
	noRows    bool            // no country ever offers anybody a contract
	noHonours bool            // nobody is ever offered a knighthood
	dinners   bool            // somebody may be asked to a table in the sky
	people    bool            // nobody at the table is a bot, though they play like them
	watch     func(*Game)     // called after every move
}

// kind changes what a bot would do. It may look at the game but not change it, except for the bot's own notes.
type kind struct {
	name    string
	prepare func(*Player)
	move    func(*Game, *Player, Action) Action
}

var partNames = [...]string{"freedom", "dream", "kept", "lasting", "comebacks", "reputation", "quarters"}

// racer is what became of one player.
type racer struct {
	id, job, by       string
	seat, afterCaller int
	terms             terms
	total             int
	biggest           int // points from their biggest source
	out, dreamed      bool
	firstPayday       int
	outRound          int
	sources           [len(partNames)]int // points at the end, in the order of parts
	pays              int                 // what their things pay at the end
	seconds           int                 // turns
	dividends         bool
	nameAfterDream    int
	lastRungs         int // gained since their last turn began
	missedRung        bool
	comebacks         []string
	lost              int // comebacks that were opened
}

// raced is what became of one game.
type raced struct {
	racers         []racer
	rounds, turns  int
	over           bool
	why            string
	walked         bool
	reached        map[int]int // the round in which each flag would have been reached
	dreamRound     int
	callRound      int
	caller         string
	firstDream     string
	halfway        string   // who led when somebody was half way to the flag
	atCall         []Score  // best first, without the players, who would each keep a whole game in memory
	ahead          string   // who was really in front as the last lap was called, with what they had in hand
	aheadLast      string   // and as the last question was put
	taken          int      // quarters that went from one player to another before the final count
	reopened       int      // and at it
	parts          int      // of landmarks
	finished       []string // landmarks
	winners        []string
	shared         bool // the first two had as many points
	event          bool
	fame           bool
	busy, spare    int   // turns after a dream with something bought, grown or mended, and all of them
	idle           []int // cash at the start of those, in tenths of a payday
	rich, slept    int   // turns begun with too much of it, and those on which something they own could have been worked on and nothing was done
	problems, news int
}

func playRace(rt raceTable) (raced, error) {
	g := New("RACE", freshDice(rt.seed))
	if !rt.noHonours {
		g.GiveHonours(honourDice(rt.seed))
	}
	if rt.dinners {
		g.GiveDinners(dinnerDice(rt.seed))
	}
	for i := range rt.players {
		if err := g.AddPlayer(fmt.Sprintf("p%d", i), fmt.Sprintf("Bot %d", i), i > 0); err != nil {
			return raced{}, err
		}
	}
	for _, p := range g.state.Players {
		if err := g.SetDream(p.ID, pickByTerms(g).ID); err != nil {
			return raced{}, err
		}
	}
	if err := g.SetHeadStart("p0", rt.headStart); err != nil {
		return raced{}, err
	}
	if rt.length != "" {
		if err := g.SetLength("p0", rt.length); err != nil {
			return raced{}, err
		}
	}
	if err := g.Start("p0"); err != nil {
		return raced{}, err
	}
	if rt.people {
		for _, p := range g.state.Players {
			p.Bot = false
		}
	}
	if rt.upTo > 0 {
		g.state.Race.Flag, g.state.Race.Planted, g.state.Race.Walks = noFlag, noFlag, noFlag
	}
	if rt.noRows {
		g.rows.begun = mostRows[raceLong]
	}
	w, turn, moves := newRaceWatch(g), 0, 0
	for g.inPlay() && g.state.Race.Round <= raceRoundsMost && (rt.upTo == 0 || g.state.Race.Round <= rt.upTo) {
		id := g.Pending()[0]
		p, k := g.player(id), rt.kinds[id]
		if k.prepare != nil {
			k.prepare(p)
		}
		w.before(p)
		a := g.BotAction(id)
		if k.move != nil {
			a = k.move(g, p, a)
		}
		if moves++; g.state.TurnNo != turn {
			turn, moves = g.state.TurnNo, 0
		}
		if moves > movesInATurn {
			return raced{}, fmt.Errorf("seed %d: %s never stops: %+v", rt.seed, id, a)
		}
		w.choice(p, a)
		round := g.state.Race.Round // the move may end it
		if err := g.Apply(id, a); err != nil {
			return raced{}, fmt.Errorf("seed %d: %s could not %+v: %w", rt.seed, id, a, err)
		}
		w.after(p, round)
		if rt.watch != nil {
			rt.watch(g)
		}
	}
	return w.finish(), nil
}

// playRaces plays many games at once, on as many threads as Go has been given, and hands them back in order.
func playRaces(t *testing.T, tables []raceTable) []raced {
	t.Helper()
	out, errs := make([]raced, len(tables)), make([]error, len(tables))
	next := make(chan int)
	var wg sync.WaitGroup
	for range runtime.GOMAXPROCS(0) {
		wg.Go(func() {
			for i := range next {
				out[i], errs[i] = playRace(tables[i])
			}
		})
	}
	for i := range tables {
		next <- i
	}
	close(next)
	wg.Wait()
	for _, err := range errs {
		must(t, err)
	}
	return out
}

// raceWatch notes what happens in a game as it is played.
type raceWatch struct {
	g    *Game
	out  raced
	by   map[string]*racer
	turn int // whose notes these are

	dreamed bool // whoever's turn it is had their dream when it began
	did     bool // and has done something with their money since
	tempted bool // they had idle cash, and something they own could be worked on
	rungs   map[string]int
	plan    map[string]int // rungs that somebody could have reached on their last turn
	atDream map[string]int
	runners [quarterCount]string
}

func newRaceWatch(g *Game) *raceWatch {
	w := &raceWatch{g: g, by: map[string]*racer{}, turn: -1, rungs: map[string]int{}, plan: map[string]int{}, atDream: map[string]int{}}
	w.out.reached = map[int]int{}
	for i, p := range g.state.Players {
		w.by[p.ID] = &racer{id: p.ID, job: p.Profession, seat: i, terms: termsOf(*g.dream(p.DreamID))}
	}
	return w
}

func (w *raceWatch) before(p *Player) {
	g := w.g
	if g.state.TurnNo == w.turn || g.state.Phase != phaseRoll || p.ID != g.state.TurnID {
		return
	}
	w.endTurn()
	w.turn, w.dreamed, w.did, w.tempted = g.state.TurnNo, p.hasDream(), false, false
	if g.state.Race.Second && !g.hasRoundAlone(p) { // that one is not for being last in The Grind
		w.by[p.ID].seconds++
	}
	if w.dreamed && !g.closing() {
		w.out.idle = append(w.out.idle, p.Cash*10/max(1, p.Scale))
		if p.Cash >= idlePaydays*p.Scale {
			w.out.rich++
			for i := range p.Holdings {
				w.tempted = w.tempted || len(g.waysFor(p, &p.Holdings[i])) > 0
			}
		}
	}
	if g.lastLap() {
		w.rungs[p.ID] = rungsAt(p.empireToCome())
		pays := p.empireToCome()
		for _, j := range g.lastJobs(p) {
			pays += j.adds
		}
		w.plan[p.ID] = rungsAt(pays)
	}
}

// choice notes a decision to buy, grow or mend something. Work that was paid for on an earlier turn is not one.
func (w *raceWatch) choice(p *Player, a Action) {
	c := w.g.state.Card
	if p.ID != w.g.state.TurnID || !w.dreamed {
		return
	}
	switch a.Type {
	case "improve":
		w.did = true
	case "buy":
		w.did = w.did || c.Kind == kindVenture || c.Sayso || c.Kind == kindCompany && c.Effect != effectFloat
	case "answer":
		w.did = w.did || c != nil && c.Kind == kindRepair && a.Option != mendLeave
	}
}

// after looks at the table once a move has been made. The points on it are as they stand after the move, and the round is the one it was made in.
func (w *raceWatch) after(p *Player, round int) {
	g, s := w.g, &w.g.state
	if len(s.Scores) > 0 && g.inPlay() {
		top := s.Scores[0].Total
		for f := 50; f <= 150; f += flagStep {
			if top >= f && w.out.reached[f] == 0 {
				w.out.reached[f] = round
			}
		}
		if w.out.halfway == "" && top*2 >= s.Race.Planted {
			w.out.halfway = s.Scores[0].PlayerID
		}
	}
	for _, p := range s.Players {
		r := w.by[p.ID]
		if p.Ring == ringOuter && !r.out {
			r.out, r.firstPayday, r.outRound = true, p.Carried.Paid, round
			shares := 0
			for _, h := range p.Holdings {
				if h.Kind == kindShares {
					shares += h.Cashflow
				}
			}
			r.dividends = shares*halfShares > p.thingsPay()
		}
		if p.hasDream() && !r.dreamed {
			r.dreamed = true
			w.atDream[p.ID] = pointsForName(p.Fame.Reputation)
			if w.out.dreamRound == 0 {
				w.out.dreamRound, w.out.firstDream = round, p.ID
			}
		}
		if p.Craze != nil {
			w.out.fame = true
		}
	}
	if c := s.Closing; c != nil && w.out.callRound == 0 {
		w.out.callRound, w.out.caller, w.out.why = round, c.FirstID, c.Why
		w.out.ahead = withHands(g.standings())
		for _, at := range g.standings() {
			w.out.atCall = append(w.out.atCall, at.Score)
		}
	}
	if g.lastQuestion() && w.out.aheadLast == "" {
		w.out.aheadLast = withHands(g.standings())
	}
	for i := range w.runners {
		if now := g.runnerOf(i + 1); g.inPlay() && now != w.runners[i] {
			if now != "" && w.runners[i] != "" {
				w.out.taken++
			}
			w.runners[i] = now
		}
	}
	if s.World != nil && s.World.round >= worldArrives {
		w.out.event = true
	}
	if s.Race.Flag < s.Race.Planted {
		w.out.walked = true
	}
	if c := s.Card; c != nil && s.Phase == phaseCard && c.unanswered() && p.ID == s.TurnID && w.dreamed {
		switch c.Kind {
		case kindProblem:
			w.out.problems++
		case kindPublicity:
			w.out.news++
		}
	}
}

// withHands is whoever is in front once everybody's quarters in hand are counted, by the same rules as at the end.
func withHands(order []placed) string {
	for i := range order {
		order[i].Total += order[i].InHand
	}
	return slices.MinFunc(order, func(a, b placed) int {
		_, c := toldApart(a, b)
		return c
	}).PlayerID
}

func (w *raceWatch) endTurn() {
	if w.turn < 0 || !w.dreamed || w.g.closing() && w.g.state.Closing.Left == 1 {
		return
	}
	w.out.spare++
	switch {
	case w.did:
		w.out.busy++
	case w.tempted:
		w.out.slept++
	}
}

func (w *raceWatch) finish() raced {
	g, out := w.g, w.out
	s := g.state
	out.rounds, out.turns, out.over = s.Race.Round, s.TurnNo, s.Phase == phaseOver
	for _, l := range s.Landmarks {
		out.parts += len(l.Parts)
		if l.Done > 0 {
			out.finished = append(out.finished, l.ID)
		}
	}
	if s.Result != nil {
		for _, o := range s.Result.Quarters {
			if o.WasID != "" && o.RunnerID != "" && o.WasID != o.RunnerID {
				out.reopened++
			}
		}
		out.winners = s.Result.WinnerIDs
		out.shared = len(s.Scores) > 1 && s.Scores[0].Total == s.Scores[1].Total
	}
	caller := g.indexOf(out.caller)
	for i, p := range s.Players {
		r, score := w.by[p.ID], p.score(g)
		r.total, r.pays = score.Total, p.empire()
		for i, part := range parts {
			r.sources[i] = part.points(score)
			if n := part.points(score); n > r.biggest {
				r.biggest, r.by = n, part.name
			}
		}
		if caller >= 0 {
			r.afterCaller = (i - caller + len(s.Players)) % len(s.Players)
		}
		if r.dreamed {
			r.nameAfterDream = score.Reputation - w.atDream[p.ID]
		}
		for _, c := range p.Comebacks {
			r.lost++
			if c.Back {
				r.comebacks = append(r.comebacks, c.Kind)
			}
		}
		if at, had := w.rungs[p.ID]; had {
			r.lastRungs = rungsAt(p.empire()) - at
			r.missedRung = w.plan[p.ID] > at && rungsAt(p.empire()) <= at
		}
		out.racers = append(out.racers, *r)
	}
	return out
}

func (r raced) won(id string) bool { return slices.Contains(r.winners, id) }
