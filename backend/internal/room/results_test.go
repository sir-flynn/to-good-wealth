package room

import (
	"math/rand/v2"
	"testing"
	"testing/synctest"
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// asked puts a public question to whoever's turn it is, and returns the card.
func asked(r *Room) *game.Card {
	state := r.game.State()
	state.Phase, state.Waiting = "card", []string{state.TurnID}
	state.Card = &game.Card{ID: "card-asked", Kind: "publicity", Publicity: &game.Publicity{Answers: []string{"Yes", "No", "Maybe"}}}
	r.commit()
	return state.Card
}

func TestALateAnswerLeavesTimeToReadTheResult(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, _, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		var card *game.Card
		must(t, host.room.locked(func() error {
			card = asked(host.room)
			return nil
		}))
		time.Sleep(3*time.Minute - 2*time.Second)
		must(t, host.room.locked(func() error {
			card.Publicity.Outcome = &game.Outcome{Text: "It went well."}
			host.room.commit()
			return nil
		}))
		synctest.Wait()
		deadline := view.state().Deadline
		if left := time.Until(time.UnixMilli(deadline)); left < 25*time.Second || left > 35*time.Second {
			t.Fatalf("%v to read the result", left)
		}
		time.Sleep(5 * time.Second)
		must(t, host.room.locked(func() error {
			host.room.commit()
			return nil
		}))
		synctest.Wait()
		if view.state().Card == nil || view.state().Deadline != deadline {
			t.Fatal("the time to read a result is given once, and in full")
		}
		time.Sleep(30 * time.Second)
		synctest.Wait()
		if c := view.state().Card; c != nil && c.ID == card.ID {
			t.Fatal("the table is still waiting")
		}
	})
}

func TestAnEarlyAnswerKeepsTheRestOfTheTime(t *testing.T) {
	synctest.Test(t, func(t *testing.T) {
		host, _, view, _ := table(t, NewManager(DefaultTimings(), 5))
		must(t, host.Start())
		must(t, host.room.locked(func() error {
			card := asked(host.room)
			before := host.room.game.State().Deadline
			card.Publicity.Outcome = &game.Outcome{}
			host.room.commit()
			if host.room.game.State().Deadline != before {
				t.Error("answering moved the deadline")
			}
			return nil
		}))
		if view.state().Card == nil {
			t.Fatal("no card")
		}
	})
}

func TestTheGarageTheMinistryAndAHobbyAreGivenTheSameTime(t *testing.T) {
	for _, card := range []*game.Card{{Car: &game.Mending{}}, {Tax: &game.Mending{}}, {Hobby: &game.HobbyCard{}}} {
		before := resultsOn(card)
		for _, m := range []*game.Mending{card.Car, card.Tax} {
			if m != nil {
				m.Outcome = &game.MendingOutcome{}
			}
		}
		if card.Hobby != nil {
			card.Hobby.Outcome = &game.MendingOutcome{}
		}
		if resultsOn(card) <= before {
			t.Errorf("an answer to %+v is not a result", card)
		}
	}
}

func TestATurnOfFameIsGivenTheSameTime(t *testing.T) {
	card := &game.Card{Craze: &game.CrazeCard{}}
	before := resultsOn(card)
	card.Craze.Outcome = &game.CrazeOutcome{}
	if after := resultsOn(card); before != 0 || after != 1 {
		t.Errorf("%d results before the answer and %d after it", before, after)
	}
	r := &Room{timings: DefaultTimings(), game: game.New("FAME", rand.New(rand.NewPCG(1, 2)))}
	if wait := r.nextTime(card); wait != r.timings.BotAnswer {
		t.Errorf("a bot's answer is up for %v", wait)
	}
}

func TestARepairIsGivenTimeToo(t *testing.T) {
	card := &game.Card{Repair: &game.Mending{}}
	before := resultsOn(card)
	card.Repair.Outcome = &game.MendingOutcome{}
	if after := resultsOn(card); before != 0 || after != 1 {
		t.Errorf("%d results before the answer and %d after it", before, after)
	}
}

func TestABotsPublicAnswerCanBeRead(t *testing.T) {
	for bots, least := range map[int]time.Duration{1: 3500 * time.Millisecond, 4: 2 * time.Second} {
		synctest.Test(t, func(t *testing.T) {
			host, err := NewManager(DefaultTimings(), 5).Create("Ada", &fakeClient{}, func() {})
			must(t, err)
			for range bots {
				must(t, host.AddBot())
			}
			must(t, host.Start())
			must(t, host.room.locked(func() error {
				r := host.room
				bot := ""
				for _, p := range r.game.State().Players {
					if p.Bot {
						bot = p.ID
					}
				}
				r.game.State().TurnID = bot
				asked(r).Publicity.Outcome = &game.Outcome{}
				r.step.movedAt[bot] = time.Now()
				if wait := time.Until(r.autoDue(bot)); wait < least {
					t.Errorf("%d bots: the answer is up for %v", bots, wait)
				}
				return nil
			}))
		})
	}
}

// Letters and problems are answered as the press is, and so are given the same time to be read.
func TestWhatCameOfALetterOrAProblemCanBeRead(t *testing.T) {
	for _, kind := range []string{"letter", "problem"} {
		card := &game.Card{Kind: kind, Publicity: &game.Publicity{Answers: []string{"Pay", "Leave it"}, Costs: []int{200_000, 0}, Problem: &game.Problem{}}}
		before := resultsOn(card)
		card.Publicity.Outcome = &game.Outcome{Because: "There was nothing in it, and it is closed."}
		if after := resultsOn(card); before != 0 || after != 1 {
			t.Errorf("%s: %d results before the answer and %d after it", kind, before, after)
		}
	}
}

func TestEverySpinAtTheCasinoCanBeSeen(t *testing.T) {
	c := &game.CasinoCard{Spins: game.CasinoSpins}
	card := &game.Card{Kind: "casino", Casino: c}
	if n := resultsOn(card); n != 0 {
		t.Errorf("%d results before a bet", n)
	}
	for c.Spins > 0 {
		c.Spins, c.Last = c.Spins-1, &game.CasinoSpin{}
		if n := resultsOn(card); n != game.CasinoSpins-c.Spins {
			t.Errorf("%d results with %d spins left", n, c.Spins)
		}
	}
	c.Lesson = "The same bets lose £100 on average."
	if n := resultsOn(card); n != game.CasinoSpins+1 {
		t.Errorf("%d results on going home", n)
	}
	r := &Room{timings: DefaultTimings(), game: game.New("SPIN", rand.New(rand.NewPCG(1, 2)))}
	if wait := r.nextTime(card); wait != r.timings.BotAnswer {
		t.Errorf("a bot's spin is up for %v", wait)
	}
}
