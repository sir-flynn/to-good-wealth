package game

import (
	"go/ast"
	"go/build/constraint"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// checksFile says which tests GitHub plays in which part of the job for simulations.
const checksFile = "../../../.github/workflows/check.yml"

// checkPart is one job of the simulations: the tests that match its pattern, or with skip all the others.
type checkPart struct {
	name    string
	pattern *regexp.Regexp
	skip    bool
}

func (p checkPart) plays(test string) bool { return p.pattern.MatchString(test) != p.skip }

// partsIn reads the parts out of the file for GitHub.
func partsIn(t *testing.T, checks string) []checkPart {
	t.Helper()
	const step = "- run: go test ${{ matrix.tests }} ./internal/game\n"
	if strings.Count(checks, step) != 1 {
		t.Fatalf("no job, or more than one, says %q", step)
	}
	names := regexp.MustCompile(`(?m)^ +- part: `).FindAllString(checks, -1)
	found := regexp.MustCompile(`(?m)^ +- part: (.+)\n +tests: -(run|skip) '([^'/]+)'$`).FindAllStringSubmatch(checks, -1)
	if len(found) == 0 || len(found) != len(names) {
		t.Fatalf("%d parts, of which %d could be read", len(names), len(found))
	}
	parts := make([]checkPart, 0, len(found))
	for _, f := range found {
		pattern, err := regexp.Compile(f[3])
		must(t, err)
		parts = append(parts, checkPart{name: f[1], pattern: pattern, skip: f[2] == "skip"})
	}
	return parts
}

// testsHere lists the tests of this package that a plain go test plays, which leaves out those behind a build tag of their own.
func testsHere(t *testing.T) []string {
	t.Helper()
	files, err := filepath.Glob("*_test.go")
	must(t, err)
	var tests []string
	for _, name := range files {
		file, err := parser.ParseFile(token.NewFileSet(), name, nil, parser.ParseComments|parser.SkipObjectResolution)
		must(t, err)
		if !plain(t, file) {
			continue
		}
		for _, d := range file.Decls {
			if f, ok := d.(*ast.FuncDecl); ok && f.Recv == nil && strings.HasPrefix(f.Name.Name, "Test") && f.Name.Name != "TestMain" {
				tests = append(tests, f.Name.Name)
			}
		}
	}
	return tests
}

// plain tells whether a file belongs to a build without any tags.
func plain(t *testing.T, file *ast.File) bool {
	t.Helper()
	for _, group := range file.Comments {
		for _, c := range group.List {
			if c.Pos() < file.Package && constraint.IsGoBuild(c.Text) {
				tags, err := constraint.Parse(c.Text)
				must(t, err)
				return tags.Eval(func(string) bool { return false })
			}
		}
	}
	return true
}

// partsOf is how many parts play each test.
func partsOf(parts []checkPart, tests []string) map[string]int {
	times := map[string]int{}
	for _, test := range tests {
		times[test] = 0
		for _, p := range parts {
			if p.plays(test) {
				times[test]++
			}
		}
	}
	return times
}

// TestEveryTestBelongsToOnePart fails if GitHub would leave a test out, or play it twice.
func TestEveryTestBelongsToOnePart(t *testing.T) {
	checks, err := os.ReadFile(checksFile)
	must(t, err)
	parts, tests := partsIn(t, strings.ReplaceAll(string(checks), "\r\n", "\n")), testsHere(t)
	if len(tests) < 700 {
		t.Fatalf("found only %d tests", len(tests))
	}
	for test, times := range partsOf(parts, tests) {
		if times != 1 {
			t.Errorf("%s belongs to %d parts of the simulations in check.yml, want 1", test, times)
		}
	}
	for _, p := range parts { // a name left behind by a test that has gone would hide a mistake
		for _, name := range regexp.MustCompile(`Test\w+`).FindAllString(p.pattern.String(), -1) {
			if _, here := partsOf(parts, tests)[name]; !here {
				t.Errorf("the part %q names %s, which is not a test", p.name, name)
			}
		}
	}
}

func TestATestThatNoPartPlaysIsNoticed(t *testing.T) {
	const step = "      - run: go test ${{ matrix.tests }} ./internal/game\n"
	parts := partsIn(t, "          - part: slow\n            tests: -run '^(TestA|TestB)$'\n          - part: the rest\n            tests: -skip '^(TestA|TestB|TestC)$'\n"+step)
	times := partsOf(parts, []string{"TestA", "TestC", "TestD"})
	equal(t, "one in the slow part", times["TestA"], 1)
	equal(t, "one that both leave out", times["TestC"], 0)
	equal(t, "one in the rest", times["TestD"], 1)
}
