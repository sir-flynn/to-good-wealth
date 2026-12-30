package game

// repair is something that needs mending. Its versions call for different answers, and the words say which one it is.
type repair struct {
	Title    string          `json:"title"`
	Kind     string          `json:"kind"`    // property or hotel
	Answers  []string        `json:"answers"` // mend the cause, mend what shows, leave it
	Versions []repairVersion `json:"versions"`
}

type repairVersion struct {
	Deep    bool     `json:"deep"`
	Body    string   `json:"body"`
	Results []string `json:"results"` // of each answer
}

// repair puts something of the player's that needs mending on the table. It reports false if they own nothing that could.
func (g *Game) repair(_ *Player) bool { return false }
