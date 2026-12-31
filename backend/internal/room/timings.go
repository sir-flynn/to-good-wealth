package room

import "time"

// Timings are the waits a room uses; tests shorten them.
type Timings struct {
	BotThink      time.Duration // before a bot rolls or chooses a deal
	BotRead       time.Duration // before a bot answers a card, once its piece has arrived
	BotReadMany   time.Duration // the same with a table full of bots
	BotNext       time.Duration // before each further move in the same step
	BotAnswer     time.Duration // before a bot moves on from what came of its answer in public, which is longer than most cards
	BotAnswerMany time.Duration // the same with a table full of bots
	SkipBoard     bool          // do not wait for the dice and pieces, for tests with nobody watching
	Absent        time.Duration // how long in a game the table waits for a disconnected human, all told, before playing for them at the pace of a bot
	AbsentAgain   time.Duration // the same each time they drop once that has run out
	Turn          time.Duration // before moving for a connected human
	TurnMany      time.Duration // the same with enough people waiting for them
	TurnAlone     time.Duration // the same when everybody else is a bot, so nobody is kept waiting
	ReadResult    time.Duration // the least a connected human has to read what came of a choice, however late they made it
	LobbyGone     time.Duration // before an absent player loses their lobby seat
	Empty         time.Duration // before a room with no connected humans is deleted
	Idle          time.Duration // before a room where no human has done anything is deleted
	PauseAsk      time.Duration // how long the others have to agree to a pause
	PauseAgain    time.Duration // before somebody turned down may ask again
	PauseMost     time.Duration // before a pause ends by itself
	Finale        time.Duration // how long the table waits for everybody to be shown how it ended; 0 is not at all
	CarryOn       time.Duration // how long everybody has to say whether they will play on after that; 0 is no time
	ShowBurst     int           // updates a table may be sent at once
	ShowEvery     time.Duration // the steady rate after that; 0 sends every one
}

func DefaultTimings() Timings {
	return Timings{
		BotThink:      600 * time.Millisecond,
		BotRead:       1800 * time.Millisecond,
		BotReadMany:   1200 * time.Millisecond,
		BotNext:       800 * time.Millisecond,
		BotAnswer:     4 * time.Second,
		BotAnswerMany: 2500 * time.Millisecond,
		Absent:        150 * time.Second,
		AbsentAgain:   20 * time.Second,
		Turn:          3 * time.Minute,
		TurnMany:      90 * time.Second,
		TurnAlone:     10 * time.Minute,
		ReadResult:    30 * time.Second,
		LobbyGone:     time.Minute,
		Empty:         10 * time.Minute,
		Idle:          time.Hour,
		PauseAsk:      time.Minute,
		PauseAgain:    2 * time.Minute,
		PauseMost:     30 * time.Minute,
		Finale:        90 * time.Second,
		CarryOn:       time.Minute,
		ShowBurst:     15,
		ShowEvery:     500 * time.Millisecond,
	}
}
