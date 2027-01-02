package server

import (
	"time"

	"github.com/sir-flynn/to-good-wealth/backend/internal/room"
)

// handle carries out one client message. The returned error goes back to that client only.
func (c *conn) handle(data []byte) error {
	m, err := parse(data)
	if err != nil {
		return err
	}
	switch m.Type {
	case "create", "join", "rejoin":
		return c.enter(m)
	}
	if c.session == nil {
		return errNotSeated
	}
	switch m.Type {
	case "letters":
		if !c.letters.take(time.Now(), c.server.limits.LettersBurst, c.server.limits.LettersPerS) {
			return errRateLimited
		}
		if c.outbox.behind() {
			return nil // each answer may hold 40 letters, and the page asks again
		}
		return c.session.SendLetters()
	case "leave":
		err := c.session.Leave()
		c.session = nil
		c.stop(statusLeft, "left") // tells the client that the seat really is given up
		return err
	case "goToBed":
		if err := c.session.GoToBed(); err != nil {
			return err
		}
		c.session = nil
		c.stop(statusAsleep, "asleep")
		return nil
	case "tellUs":
		return c.session.TellUs(m.Question, m.Option)
	case "setDream":
		if !c.dreams.take(time.Now(), c.server.limits.DreamBurst, c.server.limits.DreamsPerS) {
			return errRateLimited
		}
		return c.session.SetDream(m.DreamID)
	case "setPiece":
		return c.session.SetPiece(m.Piece, m.Colour)
	case "setReady":
		return c.session.SetReady(m.Ready)
	case "setLength":
		return c.session.SetLength(m.Length)
	case "setHeadStart":
		return c.session.SetHeadStart(m.On)
	case "addBot":
		return c.session.AddBot()
	case "removePlayer":
		return c.session.RemovePlayer(m.PlayerID)
	case "start":
		if len(m.Without) > 0 {
			return c.session.StartWithout(m.Without)
		}
		return c.session.Start()
	case "rematch":
		return c.session.Rematch()
	case "pause":
		return c.session.Pause()
	case "agreePause":
		return c.session.AgreePause()
	case "resume":
		return c.session.Resume()
	case "here":
		return c.session.Here()
	case "roll", "choose", "buy", "sell", "borrow", "repay", "invest", "divest", "insure", "settle", "haggle", "check", "fix", "remortgage", "pension", "checkout", "giveUp", "fly", "goHome", "marry", "part", "answer", "done", "setAside", "sendReturn", "registerVat", "tellMinistry", "comeHome",
		"improve", "quickSale", "sue", "forgive", "plead", "gift", "receive", "buyDream", "bet",
		"callTime", "vote", "lastChoice", "buildPart", "backQuarter", "answerHonour", "answerInvitation", "answerDinner", "carryOn", "stopHere", "watched", "showChoosing":
		return c.session.Act(m.Action)
	}
	return errBadRequest
}

func (c *conn) enter(m inbound) error {
	if c.session != nil {
		return errSeated
	}
	if !c.server.visitors.mayEnter(c.from, m.Type == "create") {
		return errRateLimited
	}
	var session *room.Session
	var err error
	switch m.Type {
	case "create":
		session, err = c.create(m.Name)
	case "join":
		session, err = c.server.rooms.Join(m.Code, m.Name, c)
	case "rejoin":
		session, err = c.server.rooms.Rejoin(m.Code, m.Token, c)
	}
	if err != nil {
		return err
	}
	c.session = session
	return nil
}

// create opens a room that counts towards this visitor until it closes, even if they have left it by then. A visitor with
// too many gives up one that nobody is in.
func (c *conn) create(name string) (*room.Session, error) {
	visitors := c.server.visitors
	place, abandoned := visitors.claimRoom(c.from)
	if abandoned != nil {
		abandoned.CloseIfAbandoned()
		place, _ = visitors.claimRoom(c.from)
	}
	if place == nil {
		return nil, errManyRooms
	}
	session, err := c.server.rooms.Create(name, c, place.release)
	if err != nil {
		place.release()
		return nil, err
	}
	place.opened(session.Room())
	return session, nil
}
