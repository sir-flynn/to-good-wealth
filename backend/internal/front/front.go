// Package front is the front desk. It keeps no games: it sends each visitor to one of two game servers on this machine, so
// that a new release can open while the games on the old one play on.
package front

import (
	"errors"
	"io/fs"
	"log/slog"
	"net"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"strings"

	"github.com/sir-flynn/to-good-wealth/backend/internal/address"
	"github.com/sir-flynn/to-good-wealth/backend/internal/originkey"
	"github.com/sir-flynn/to-good-wealth/backend/internal/slot"
)

// PlayPath is where a room's own page lives, followed by its code.
const PlayPath = "/play/"

const (
	currentFile = "current"
	socketPath  = "/ws"
)

type Config struct {
	Root       string               // holds the file "current", which names a slot, and each slot's page in <slot>/page
	Servers    map[slot.Slot]string // where each slot's game server listens
	OriginKeys []originkey.Key
	Proxies    int // in front of us that append to X-Forwarded-For
	Limits     Limits
}

type desk struct {
	root    string
	proxies map[slot.Slot]*httputil.ReverseProxy
	hops    int
	sockets *sockets
}

// New refuses to start without a current slot, since it could then serve nobody.
func New(config Config) (http.Handler, error) {
	d := newDesk(config)
	if _, err := d.current(); err != nil {
		return nil, err
	}
	return originkey.Require(config.OriginKeys, d), nil
}

func newDesk(config Config) *desk {
	d := &desk{root: config.Root, proxies: map[slot.Slot]*httputil.ReverseProxy{}, hops: config.Proxies, sockets: newSockets(config.Limits)}
	for place, server := range config.Servers {
		d.proxies[place] = d.proxyTo(place, server)
	}
	return d
}

func (d *desk) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	current, err := d.current()
	if err != nil {
		slog.Error("cannot tell which release is current", "error", err)
		http.Error(w, http.StatusText(http.StatusServiceUnavailable), http.StatusServiceUnavailable)
		return
	}
	if r.URL.Path == socketPath {
		from := address.Of(r, d.hops)
		if status := d.sockets.admit(from); status != 0 {
			http.Error(w, "Too many connections", status)
			return
		}
		defer d.sockets.leave(from) // the proxy returns when the socket ends
		w = letGo{w}
	}
	d.proxies[d.slotFor(r, current)].ServeHTTP(w, r)
}

// current is read each time, so that a release takes effect by replacing one small file.
func (d *desk) current() (slot.Slot, error) {
	raw, err := os.ReadFile(filepath.Join(d.root, currentFile))
	if err != nil {
		return "", err
	}
	place := slot.Slot(strings.TrimSpace(string(raw)))
	if d.proxies[place] == nil {
		return "", errors.New("the current slot is not one of ours")
	}
	return place, nil
}

// slotFor sends whoever names a room to where that room is. Everybody else gets the current release, except for files that
// only the other one has, which a page from it may still ask for.
func (d *desk) slotFor(r *http.Request, current slot.Slot) slot.Slot {
	code, named := strings.CutPrefix(r.URL.Path, PlayPath)
	if r.URL.Path == socketPath {
		code, named = r.URL.Query().Get("room"), true
	}
	if named {
		if place := slot.Of(code); d.proxies[place] != nil {
			return place
		}
		return current
	}
	name := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
	if path.Ext(name) == "" || d.has(current, name) {
		return current
	}
	for place := range d.proxies {
		if place != current && d.has(place, name) {
			return place
		}
	}
	return current
}

func (d *desk) has(place slot.Slot, name string) bool {
	page, err := os.OpenRoot(filepath.Join(d.root, string(place), "page"))
	if err != nil {
		return false
	}
	defer page.Close()
	info, err := fs.Stat(page.FS(), name)
	return err == nil && info.Mode().IsRegular()
}

func (d *desk) proxyTo(place slot.Slot, server string) *httputil.ReverseProxy {
	return &httputil.ReverseProxy{
		Rewrite: func(p *httputil.ProxyRequest) {
			p.SetURL(&url.URL{Scheme: "http", Host: server})
			p.Out.Host = p.In.Host // the server compares it with the page's origin
			// Passed on as it came: the server counts hops, and this machine is not one of them.
			p.Out.Header["X-Forwarded-For"] = p.In.Header["X-Forwarded-For"]
		},
		Transport: &http.Transport{
			DialContext:         (&net.Dialer{Timeout: dialTimeout}).DialContext,
			DisableCompression:  true, // whatever the visitor accepts is for the server to choose from
			MaxIdleConnsPerHost: 64,
			IdleConnTimeout:     idleTimeout,
		},
		ErrorLog: slog.NewLogLogger(slog.Default().Handler(), slog.LevelDebug), // mostly visitors who hang up
		ErrorHandler: func(w http.ResponseWriter, r *http.Request, err error) {
			// The older release has closed, so its rooms have too. The current one can say so.
			if current, wrong := d.current(); wrong == nil && current != place && isDialError(err) {
				d.proxies[current].ServeHTTP(w, r)
				return
			}
			w.Header().Set("Cache-Control", "no-store")
			http.Error(w, http.StatusText(http.StatusBadGateway), http.StatusBadGateway)
		},
	}
}

func isDialError(err error) bool {
	var failure *net.OpError
	return errors.As(err, &failure) && failure.Op == "dial"
}
