package room

import "time"

// Timings are the waits a room uses; tests shorten them.
type Timings struct {
	BotThink    time.Duration // before a bot rolls or chooses a deal
	BotRead     time.Duration // before a bot answers a card, once its piece has arrived
	BotReadMany time.Duration // the same with a table full of bots
	BotNext     time.Duration // before each further move in the same step
	SkipBoard   bool          // do not wait for the dice and pieces, for tests with nobody watching
	Absent      time.Duration // before a disconnected human is played for at the pace of a bot
	Turn        time.Duration // before moving for a connected human
	LobbyGone   time.Duration // before an absent player loses their lobby seat
	Empty       time.Duration // before a room with no connected humans is deleted
	Idle        time.Duration // before a room where no human has done anything is deleted
	ShowBurst   int           // updates a table may be sent at once
	ShowEvery   time.Duration // the steady rate after that; 0 sends every one
}

func DefaultTimings() Timings {
	return Timings{
		BotThink:    600 * time.Millisecond,
		BotRead:     1800 * time.Millisecond,
		BotReadMany: 1200 * time.Millisecond,
		BotNext:     800 * time.Millisecond,
		Absent:      20 * time.Second,
		Turn:        90 * time.Second,
		LobbyGone:   time.Minute,
		Empty:       10 * time.Minute,
		Idle:        time.Hour,
		ShowBurst:   15,
		ShowEvery:   500 * time.Millisecond,
	}
}
