package game

import (
	"regexp"
	"testing"
)

var (
	// The press comes to anybody with their dream, and many of them have never owned a firm, held a share or let a home.
	claimsAFirm = regexp.MustCompile(`(?i)\byour (own )?(staff|deputy|office|firm|business|company|shares|tenants|margins)\b|\btenants?\b|\byou (part )?(own|built)\b|\byou let (a|the|your) (home|house)|\bthe whole team\b`)
	// Homes cross into The Good Life with whoever bought them, so tenants may write to somebody who has sold nothing.
	claimsASale = regexp.MustCompile(`(?i)\bold (homes?|houses?)\b|\byou sold\b|\bnew owners?\b|\bbuyers?\b|\bused to own\b`)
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

func TestTenantsFitHomesKeptAndSold(t *testing.T) {
	c := content()
	var lines []string
	for _, p := range c.problems.Problems {
		if p.Group != groupTenants {
			continue
		}
		lines = append(append(lines, wordsOf(p.Versions)...), p.Title, p.Lesson)
		for _, a := range p.Answers {
			lines = append(lines, a.Label)
		}
	}
	for _, l := range c.letters.Letters {
		if l.Group == groupTenants {
			lines = append(lines, l.Title, l.Real.Body, l.Real.Right, l.Real.Leave, l.Empty.Body, l.Empty.Right, l.Empty.Leave)
		}
	}
	for _, line := range lines {
		if hit := claimsASale.FindString(line); hit != "" {
			t.Errorf("%q is only true of a home that was sold: %s", hit, line)
		}
	}
}
