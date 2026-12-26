package room

// DropReason says why a room no longer wants to talk to a client.
type DropReason int

const (
	DropReplaced DropReason = iota // the same player connected from somewhere else
	DropRoomClosed
	DropRemoved // the host took the player out
)

// Client is one live connection. Both methods are called with the room locked, so they must never block.
type Client interface {
	Send(message []byte)
	Drop(reason DropReason)
}
