package room

import (
	"slices"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"

	"golang.org/x/text/unicode/norm"

	"github.com/sir-flynn/to-good-wealth/backend/internal/game"
)

const (
	maxNameLength = 20
	nonJoiner     = '\u200c'
	joiner        = '\u200d'
	blackFlag     = '\U0001F3F4' // England, Scotland and Wales spell their names after it in invisible tags
)

// shapes says whether an invisible character has a job after what comes before it: joining letters or emoji, choosing the
// form of one, or spelling out a flag. Many languages need these, so they are kept; names are compared without them.
func shapes(r rune, before []rune) bool {
	if len(before) == 0 {
		return false
	}
	last := before[len(before)-1]
	switch {
	case r == joiner || r == nonJoiner:
		return last != ' ' && last != joiner && last != nonJoiner
	case unicode.Is(unicode.Variation_Selector, r):
		return !invisible(last) && last != ' '
	}
	return isFlagTag(r) && (last == blackFlag || isFlagTag(last))
}

func isFlagTag(r rune) bool { return r >= '\U000E0020' && r <= '\U000E007F' }

// cleanName drops characters that cannot be seen and have no job, then tidies spaces and checks the length.
func cleanName(raw string) (string, error) {
	kept := []rune{}
	visible := false
	for _, r := range norm.NFC.String(strings.ToValidUTF8(raw, "")) {
		switch {
		case unicode.IsSpace(r):
			kept = append(kept, ' ')
		case !invisible(r):
			kept = append(kept, r)
			visible = visible || !unicode.IsMark(r)
		case shapes(r, kept):
			kept = append(kept, r)
		}
	}
	name := strings.TrimRight(strings.Join(strings.Fields(string(kept)), " "), string([]rune{joiner, nonJoiner}))
	if !visible || utf8.RuneCountInString(name) > maxNameLength {
		return "", errBadName
	}
	return name, nil
}

func nameTaken(state *game.State, name string) bool {
	return slices.ContainsFunc(state.Players, func(p *game.Player) bool { return alike(p.Name, name) })
}

// uniqueName numbers a name that is already at the table, so nobody can pass for somebody else.
func uniqueName(state *game.State, name string) string {
	unique := name
	for n := 2; nameTaken(state, unique); n++ {
		suffix := " " + strconv.Itoa(n)
		letters := []rune(name)
		unique = strings.TrimSpace(string(letters[:min(len(letters), maxNameLength-len(suffix))])) + suffix
	}
	return unique
}
