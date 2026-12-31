package server

import "time"

// Limits protect the server from abuse and mishaps; tests shrink them.
type Limits struct {
	MessageBytes  int64
	MessageBurst  float64
	MessagesPerS  float64
	AddressBurst  float64 // messages per address, for everyone behind it together
	AddressPerS   float64
	SeatBurst     float64 // messages a seated player can always send, whatever others at their address are doing
	SeatPerS      float64
	DreamBurst    float64 // dreams tried out per connection: each has every player's screen build a model
	DreamsPerS    float64
	LettersBurst  float64 // times a player asks to read their letters again: each is up to 40 of them
	LettersPerS   float64
	MaxStrikes    int // over-rate messages forgiven before the connection is closed
	SendQueue     int // messages a slow client may fall behind by, besides the newest state
	WriteTimeout  time.Duration
	PingEvery     time.Duration
	PongTimeout   time.Duration
	JoinWithin    time.Duration // before a connection that has not taken a seat is closed
	MaxConns      int
	ConnsPerIP    int
	RoomsPerIP    int     // open at once, counted by who created them
	CreateBurst   float64 // new rooms per address
	CreatesPerS   float64
	EntryBurst    float64 // attempts to create, join or rejoin per address
	EntriesPerS   float64
	ShutdownGrace time.Duration
}

func DefaultLimits() Limits {
	return Limits{
		MessageBytes:  4096,
		MessageBurst:  20,
		MessagesPerS:  8,
		AddressBurst:  100,
		AddressPerS:   20,
		SeatBurst:     5,
		SeatPerS:      1,
		DreamBurst:    6,
		DreamsPerS:    1,
		LettersBurst:  10,
		LettersPerS:   0.4, // the page asks again every 3 seconds while it waits
		MaxStrikes:    50,
		SendQueue:     32,
		WriteTimeout:  10 * time.Second,
		PingEvery:     25 * time.Second,
		PongTimeout:   10 * time.Second,
		JoinWithin:    30 * time.Second,
		MaxConns:      1500, // about what the memory of a small machine allows
		ConnsPerIP:    30,
		RoomsPerIP:    5,
		CreateBurst:   10,
		CreatesPerS:   1.0 / 60,
		EntryBurst:    30,
		EntriesPerS:   0.5,
		ShutdownGrace: 10 * time.Second,
	}
}
