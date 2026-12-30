package game

import (
	"regexp"
	"testing"
)

var (
	// The press comes to anybody with their dream, and many of them have never owned a firm, held a share or let a home.
	claimsAFirm = regexp.MustCompile(`(?i)\byour (own )?(staff|deputy|office|firm|business|company|shares|tenants|margins)\b|\btenants?\b|\byou (part )?(own|built)\b|\byou let (a|the|your) (home|house)|\bthe whole team\b`)
)

func wordsOf(versions []version) []string {
	var lines []string
	for _, v := range versions {
		lines = append(lines, v.Body)
		for _, r := range v.Results {
			lines = append(lines, r.Text)
			if r.Later != nil {
				lines = append(lines, r.Later.Text)
			}
		}
	}
	return lines
}

func TestThePressFitsWhoeverItComesTo(t *testing.T) {
	for _, s := range content().publicity.Situations {
		lines := append(wordsOf(s.Versions), s.Title, s.Lesson)
		for _, a := range s.Answers {
			lines = append(lines, a.Label)
		}
		for _, line := range lines {
			if hit := claimsAFirm.FindString(line); hit != "" {
				t.Errorf("%s says %q to somebody who may have no such thing: %s", s.ID, hit, line)
			}
		}
	}
}
