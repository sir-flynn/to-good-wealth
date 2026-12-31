package game

import (
	"cmp"
	"encoding/json"
	"math/rand/v2"
	"slices"
	"strings"
	"testing"
)

const (
	longestTitle = 31 // letters, which a phone still shows on two lines
	longestStory = 115
)

// ways are all the titles and stories of a deal, its first ones first.
func (d deal) ways() []moment { return append([]moment{{d.Title, d.Body}}, d.Others...) }

func grindDeals() []deal { return slices.Concat(content().small, content().big) }

func TestEveryDealCanBeToldInOtherWords(t *testing.T) {
	for _, d := range grindDeals() {
		if d.Kind == kindShares {
			equal(t, "a share company keeps its name", len(d.Others), 0)
			continue
		}
		if len(d.Others) < 2 || len(d.Others) > 3 {
			t.Errorf("%s has %d more ways to be told, want two or three", d.Title, len(d.Others))
		}
		for _, w := range d.ways() {
			if w.Title == "" || w.Body == "" || len([]rune(w.Title)) > longestTitle || len([]rune(w.Body)) > longestStory {
				t.Errorf("%q is empty or too long: %q", w.Title, w.Body)
			}
		}
	}
}

// giveaways are what should make a careful reader stop, in each way that a deal is told: the first one's words first. Every deal whose figures
// are bad is here, and so are the ones that pay little or whose own words say how much the seller needs the sale. After changing a story,
// read the others beside it: the sign has to be as plain in each as in the first.
var giveaways = map[string][]string{
	// what is wrong with it
	"Off-plan flat":                {"not in the car park", "there is a puddle", "The field outside"},
	"Flat with a service charge":   {"always extra", "on the bill", "The bill grows"},
	"Garage in a prime location":   {"So is the roof", "from above", "the rain, which gets in"},
	"Timeshare fortnight":          {"for ever", "none on leaving", "nothing on how to stop"},
	"Bargain at auction":           {"The back wall", "offered a hard hat", "You can see the wallpaper from the street"},
	"Six-figure course reseller":   {"the person at the end", "what is in lesson two", "The only happy customer is the seller"},
	"Soup van":                     {"Bought in June", "Bought in November", "Bought in May"},
	"Flat with a loft room":        {"coming soon", "have yet to be told", "the council has written twice"},
	"Extra-long garage":            {"The rent has gone", "The tenant has gone", "took one look, and left"},
	"Beach hut, inland":            {"set out early", "crossed two borders", "It last came in 2009"},
	"Exclusive vending territory":  {"The machines are extra", "things to buy", "Somebody else's machines"},
	"House miles from campus":      {"By helicopter", "packed you a lunch", "nearly sure which day"},
	"Flats with a cladding letter": {"does not run to the repairs", "The rent does not cover it", "The rent would pay for the first"},
	"Historic guest house":         {"mostly damp", "one is for the wall", "mushrooms"},
	"Clifftop cottage":             {"closer every winter", "longer last year", "The shed went in March"},
	"Concept cafe":                 {"moving abroad quite quickly", "leaving the country", "off abroad on Sunday"},
	"Robot car wash":               {"the only man who can mend it", "one man, and he is on holiday", "there are not many left"},
	"Laundrette by the river":      {"Ask why every machine is new", "Ask why all the sockets", "Ask what became of the old ones"},
	"Flats with a roof garden":     {"It began as a gutter", "runs down the stairs", "on the inside as well"},
	"Guest house by the old road":  {"goes round", "The new bridge", "goes straight past"},
	"Riverside storage":            {"has been in twice", "every winter", "got out by themselves"},
	"Cafe with a famous cake":      {"a place of her own, over the road", "has rented the shop next door", "it goes over the road"},
	// sound, but it pays little for its price or is not in its best clothes
	"Flat with potential":      {"It barely pays", "It barely pays", "It barely pays"},
	"Flat over a dance school": {"The rent is low", "The rent is low", "The rent is low"},
	"Tired guest house":        {"The price has noticed", "The price allows for both", "The price has owned up"},
	"Half-finished flats":      {"ran out of money", "ran out of money", "money ran out"},
	// how much the seller needs it
	"One-bed flat":            {"moves on Friday", "leaves on Friday", "goes on Saturday"},
	"Three terraces in a row": {"is retiring", "has bought a small boat", "is moving in with a sister"},
}

func TestEveryWayOfTellingADealKeepsItsClue(t *testing.T) {
	seen := 0
	for _, d := range grindDeals() {
		if d.Kind == kindShares {
			continue
		}
		signs, listed := giveaways[d.Title]
		if bad := d.Worth > 0 || d.Cashflow <= 0; bad && !listed {
			t.Errorf("nothing says what gives %s away", d.Title)
		}
		if !listed {
			continue
		}
		seen++
		ways := d.ways()
		if len(signs) != len(ways) {
			t.Errorf("%s is told in %d ways, and %d have a sign", d.Title, len(ways), len(signs))
			continue
		}
		for i, w := range ways {
			if !strings.Contains(w.Body, signs[i]) {
				t.Errorf("%s no longer says %q: %q", w.Title, signs[i], w.Body)
			}
		}
	}
	equal(t, "every sign belongs to a deal", seen, len(giveaways))
}

// A seller whose words already say how much they need the sale has a line of their own, and VAT looks at who the customers are. Both go by
// the title, so they have to know all of them.
func TestTheRulesKnowADealByAnyOfItsTitles(t *testing.T) {
	own := func(title string) string {
		clues := content().haggling.Clues
		if i := slices.IndexFunc(clues, func(c sellerClue) bool { return c.Deal == title }); i >= 0 {
			return clues[i].Mood
		}
		return ""
	}
	bodies := map[string]bool{}
	for _, c := range content().haggling.Clues {
		if bodies[c.Body] {
			t.Errorf("two sellers say %q", c.Body)
		}
		bodies[c.Body] = true
	}
	for _, d := range grindDeals() {
		for _, w := range d.Others {
			equal(t, "the seller of "+w.Title, own(w.Title), own(d.Title))
			equal(t, "the customers of "+w.Title, content().vat.Named[w.Title], content().vat.Named[d.Title])
		}
	}
}

func TestOnlyTheWordsDiffer(t *testing.T) {
	g := table(t, 2)
	for _, d := range grindDeals() {
		first := d.card()
		for i, w := range d.ways() {
			g.words.now = map[string]int{d.Title: i}
			card := g.cardFor(d)
			equal(t, "title", card.Title, w.Title)
			equal(t, "story", card.Body, w.Body)
			card.Title, card.Body = first.Title, first.Body
			equal(t, "the rest of "+w.Title, string(encoded(t, card)), string(encoded(t, first)))
		}
	}
}

// worded is a table whose deals change their words from game to game, as in a real room.
func worded(t *testing.T, seed uint64, players int) *Game {
	t.Helper()
	g := lobby(t, players)
	g.VaryWords(rand.New(rand.NewPCG(seed, 11)))
	return started(t, g)
}

func TestARematchTellsEachDealInOtherWords(t *testing.T) {
	g := worded(t, 1, 2)
	heard := map[string]map[int]bool{}
	for game := range 3 {
		for _, d := range grindDeals() {
			if len(d.Others) == 0 {
				continue
			}
			way := g.words.now[d.Title]
			if way < 0 || way > len(d.Others) {
				t.Fatalf("%s is told in way %d", d.Title, way)
			}
			if heard[d.Title] == nil {
				heard[d.Title] = map[int]bool{}
			}
			if heard[d.Title][way] {
				t.Errorf("game %d tells %s as before, with other words left", game+1, d.Title)
			}
			heard[d.Title][way] = true
		}
		again(t, g)
	}
	other := worded(t, 2, 2)
	same := 0
	for title, way := range worded(t, 1, 2).words.now {
		if other.words.now[title] == way {
			same++
		}
	}
	if same > len(heard)/2 {
		t.Errorf("another table hears %d of %d deals in the same words", same, len(heard))
	}
}

// One thing has one name for a whole game, whichever deck it comes from, however often, and after the end too.
func TestADealKeepsItsWordsForTheGame(t *testing.T) {
	g := worded(t, 3, 2)
	p := current(g)
	names := map[string]moment{}
	for _, d := range grindDeals() {
		card := g.cardFor(d)
		names[d.Title] = moment{card.Title, card.Body}
	}
	known := func(c *Card) {
		t.Helper()
		for _, w := range names {
			if w == (moment{c.Title, c.Body}) {
				return
			}
		}
		if c.Kind != kindShares {
			t.Errorf("%q is not what it is called in this game", c.Title)
		}
	}
	for range 2 * len(content().small) {
		for _, size := range []string{sizeSmall, sizeBig} {
			g.state.Phase = phaseChoose
			must(t, g.choose(p, size))
			known(g.state.Card)
		}
		p.Holdings = nil
		g.landCompany(p)
		known(g.state.Card)
	}
}

func TestWhatSomebodyBeginsWithHasItsWordsToo(t *testing.T) {
	others := 0
	for seed := range uint64(5) {
		g := newBotGame(t, seed, 4) // with a head start, which a plain table goes without
		g.VaryWords(rand.New(rand.NewPCG(seed, 11)))
		must(t, g.Start("p0"))
		for _, p := range g.state.Players {
			for _, h := range p.Holdings {
				i := slices.IndexFunc(grindDeals(), func(d deal) bool { return g.cardFor(d).Title == h.Name })
				if i < 0 {
					t.Fatalf("%s is not what it is called in this game", h.Name)
				}
				if h.Name != grindDeals()[i].Title {
					others++
				}
			}
		}
	}
	if others == 0 {
		t.Error("everybody begins with the first words")
	}
}

// inFirstWords puts back the first words of every deal and of its seller, wherever they are told.
func inFirstWords(t *testing.T) *strings.Replacer {
	t.Helper()
	quoted := func(s string) string { return strings.Trim(string(encoded(t, s)), `"`) }
	line := func(title string) string {
		clues := content().haggling.Clues
		if i := slices.IndexFunc(clues, func(c sellerClue) bool { return c.Deal == title }); i >= 0 {
			return clues[i].Body
		}
		return ""
	}
	var pairs [][2]string
	for _, d := range grindDeals() {
		for _, w := range d.Others {
			pairs = append(pairs, [2]string{quoted(w.Title), quoted(d.Title)}, [2]string{quoted(w.Body), quoted(d.Body)})
			if says := line(w.Title); says != "" {
				pairs = append(pairs, [2]string{quoted(says), quoted(line(d.Title))})
			}
		}
	}
	slices.SortStableFunc(pairs, func(a, b [2]string) int { return cmp.Compare(len(b[0]), len(a[0])) })
	var flat []string
	for _, p := range pairs {
		flat = append(flat, p[0], p[1])
	}
	return strings.NewReplacer(flat...)
}

// The same dice have to tell the same game, move for move, whatever the deals are called, and in the rematch as well.
func TestTheWordsNeverChangeTheGame(t *testing.T) {
	t.Parallel()
	first := inFirstWords(t)
	for seed := range uint64(6) {
		players := 2 + int(seed)%4
		plain, varied := newBotGame(t, seed, players), newBotGame(t, seed, players)
		varied.VaryWords(rand.New(rand.NewPCG(seed, 11)))
		told, weighed := false, false
		for range 2 {
			for _, g := range []*Game{plain, varied} {
				everybodyReady(t, g)
				must(t, g.Start("p0"))
			}
			for move := 0; plain.inPlay() && plain.state.TurnNo <= players*simTurnsPerPlayer; move++ {
				id := plain.Pending()[0]
				a, b := plain.BotAction(id), varied.BotAction(id)
				if string(encoded(t, a)) != string(encoded(t, b)) {
					t.Fatalf("seed %d, move %d: %+v became %+v", seed, move, a, b)
				}
				must(t, plain.Apply(id, a))
				must(t, varied.Apply(id, b))
				if move%20 == 0 || !plain.inPlay() {
					was, is := string(encoded(t, plain.State())), string(encoded(t, varied.State()))
					told = told || was != is
					if first.Replace(was) != first.Replace(is) {
						t.Fatalf("seed %d, move %d: more than the words has changed", seed, move)
					}
				}
			}
			equal(t, "both have ended", varied.inPlay(), plain.inPlay())
			equal(t, "the next throw", varied.rng.Uint64(), plain.rng.Uint64())
			for i, p := range plain.state.Players {
				was, is := p.chose.judged, varied.state.Players[i].chose.judged
				equal(t, "as many choices are judged", len(is), len(was))
				for n := range min(len(was), len(is)) {
					weighed = weighed || was[n].title != is[n].title
					a, b := was[n], is[n]
					a.title, b.title = "", ""
					equal(t, "the verdict on "+was[n].title, b, a)
				}
			}
			if plain.inPlay() {
				break
			}
			for _, g := range []*Game{plain, varied} {
				g.StopWatching()
				must(t, g.Rematch("p0"))
			}
		}
		equal(t, "it was told in other words", told, true)
		equal(t, "and a deal was judged in them", weighed, true)
	}
}

// Without a generator, as in every simulation, the first words are the only ones.
func TestTheFirstWordsAreTheUsualOnes(t *testing.T) {
	g := table(t, 2)
	again(t, g)
	for _, d := range grindDeals() {
		equal(t, "title", g.cardFor(d).Title, d.Title)
	}
}

func encoded(t *testing.T, v any) []byte {
	t.Helper()
	raw, err := json.Marshal(v)
	must(t, err)
	return raw
}
