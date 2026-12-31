package room

// DropReason says why a room no longer wants to talk to a client.
type DropReason int

const (
	DropReplaced DropReason = iota // the same player connected from somewhere else
	DropRoomClosed
	DropRemoved // the host took the player out
)

// Client is one live connection. Its methods are called with the room locked, so they must never block.
type Client interface {
	Send(message []byte)
	// SendState is for the state. Shared is the same bytes for the whole table, and mine is only for this client, or nil. A client that keeps
	// them has to keep them apart, and join them with WithMine as it writes: a queue of whole states for every seat fills the server.
	SendState(shared, mine []byte)
	Drop(reason DropReason)
}
