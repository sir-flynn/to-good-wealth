package room

import (
	"testing"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

// How well somebody chose is told to them once the game is over, and to nobody else.
func TestEachIsToldOnlyHowTheyChoseThemselves(t *testing.T) {
	people, views := atTheLastQuestion(t, 3)
	for _, v := range views {
		if v.told(`"chose":{`) {
			t.Fatal("somebody was told before the end")
		}
	}
	must(t, people[1].GoToBed())
	for _, s := range []*Session{people[0], people[2]} {
		must(t, s.Act(game.Action{Type: "done"}))
	}
	must(t, people[0].room.locked(func() error {
		for _, id := range people[0].room.game.Pending() {
			must(t, people[0].room.game.PlayFor(id))
		}
		people[0].room.commit()
		return nil
	}))
	mine := func(v *fakeClient) *game.Choosing {
		v.mu.Lock()
		defer v.mu.Unlock()
		if v.mine == nil {
			return nil
		}
		return v.mine.Chose
	}
	back := &fakeClient{}
	_, err := people[0].room.manager.Rejoin(views[0].state().Code, views[1].token, back)
	must(t, err)
	views[1] = back // who slept through the end
	for i, v := range views {
		if v.state().Result == nil || mine(v) == nil {
			t.Fatalf("player %d was told nothing", i)
		}
		for j, other := range views {
			if i != j && other.told(mine(v).ID) {
				t.Fatalf("player %d was told about player %d", j, i)
			}
		}
	}
	if err := people[0].Act(game.Action{Type: "showChoosing"}); err == nil {
		t.Fatal("there was no score to show")
	}
}
