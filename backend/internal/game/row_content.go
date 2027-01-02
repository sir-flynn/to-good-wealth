package game

import "strings"

type rowsContent struct {
	Countries  []string   `json:"countries"`
	Terms      string     `json:"terms"`
	Sign       string     `json:"sign"`
	Refuse     string     `json:"refuse"`
	Signed     string     `json:"signed"`
	Refused    string     `json:"refused"`
	Wait       string     `json:"wait"`
	Lapsed     string     `json:"lapsed"`     // of a card on the table when the last lap is called
	Lost       string     `json:"lost"`       // of a notice that never reached anybody
	Unanswered string     `json:"unanswered"` // of one that the last lap came before
	Untested   string     `json:"untested"`   // the papers never spoke
	Undecided  string     `json:"undecided"`  // they did, and nobody had answered
	Unsigned   string     `json:"unsigned"`
	Stories    []rowStory `json:"stories"`
	Said       struct {
		Nothing string `json:"nothing"`
		Away    string `json:"away"`
	} `json:"said"`
}

// rowStory is one contract and the trouble that may come of it. {here} and {other} are the two countries, which either may be.
type rowStory struct {
	ID       string      `json:"id"`
	Things   string      `json:"things"` // what its owner makes
	Pays     string      `json:"pays"`   // what the money is for
	Row      string      `json:"row"`    // and what the costs are for
	Contract moment      `json:"contract"`
	Papers   string      `json:"papers"`
	Notice   moment      `json:"notice"`
	Strong   []string    `json:"strong"` // something has been done
	Weak     []string    `json:"weak"`   // something has been said
	Answers  []rowChoice `json:"answers"`
	Silent   rowChoice   `json:"silent"`
	Away     int         `json:"away"` // the answer given for somebody who is away
	Came     string      `json:"came"`
	Passed   string      `json:"passed"`
	Lesson   string      `json:"lesson"`
	More     []string    `json:"more"`
}

// rowChoice is an answer, with what it costs in percent of a best payday: now, and as much more if it happens.
type rowChoice struct {
	Label string `json:"label"`
	Now   int    `json:"now"`
	If    int    `json:"if"`
	Comes string `json:"comes"`
	Not   string `json:"not"`
}

// cast puts the two countries in their parts.
func (s rowStory) cast(here, other string) rowStory {
	say := strings.NewReplacer("{here}", here, "{other}", other).Replace
	all := func(lines []string) []string {
		out := make([]string, len(lines))
		for i, line := range lines {
			out[i] = say(line)
		}
		return out
	}
	choice := func(c rowChoice) rowChoice {
		c.Label, c.Comes, c.Not = say(c.Label), say(c.Comes), say(c.Not)
		return c
	}
	s.Pays, s.Row, s.Papers, s.Came, s.Passed, s.Lesson = say(s.Pays), say(s.Row), say(s.Papers), say(s.Came), say(s.Passed), say(s.Lesson)
	s.Contract, s.Notice = moment{say(s.Contract.Title), say(s.Contract.Body)}, moment{say(s.Notice.Title), say(s.Notice.Body)}
	s.Strong, s.Weak, s.More, s.Silent = all(s.Strong), all(s.Weak), all(s.More), choice(s.Silent)
	answers := make([]rowChoice, len(s.Answers))
	for i, c := range s.Answers {
		answers[i] = choice(c)
	}
	s.Answers = answers
	return s
}

// trouble is about what a row costs somebody who cannot tell what the words say, in percent of a best payday: the best answer at even odds.
func (s *rowStory) trouble() int {
	least := s.Answers[0].Now + s.Answers[0].If/2
	for _, a := range s.Answers {
		least = min(least, a.Now+a.If/2)
	}
	return least
}

// choice is an answer to the notice, with silence among them.
func (s *rowStory) choice(option int) rowChoice {
	if option == rowSilent {
		return s.Silent
	}
	return s.Answers[option]
}
