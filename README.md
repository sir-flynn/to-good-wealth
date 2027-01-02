<h2 align="center"><a href="https://togoodwealth.com">Play now at togoodwealth.com</a></h2>

<p align="center">
  <img src="docs/images/hero.jpg" alt="The To Good Wealth board on still water at dusk, beside a lit modern house and a yacht" width="100%">
</p>

<h3 align="center">The board game about money, and what it is for.</h3>

<p align="center">
  Two to six players, or just you and some bots.<br>
  Free, in the browser, on a laptop or a phone.<br>
  New to it? <a href="https://togoodwealth.com/about">Watch how it works</a>, on the board itself, in a little over a minute.
</p>

<p align="center">
  <a href="#how-it-plays">How it plays</a> &nbsp;&nbsp;
  <a href="#what-you-pick-up-along-the-way">What you learn</a> &nbsp;&nbsp;
  <a href="#thirty-one-dreams">Dreams</a> &nbsp;&nbsp;
  <a href="#play-it-on-your-own-computer">Run it</a> &nbsp;&nbsp;
  <a href="docs/RULES.md">Full rules</a>
</p>

---

<p align="center">
  <a href="https://youtu.be/sl8w3z043pQ">
    <img src="https://img.youtube.com/vi/sl8w3z043pQ/maxresdefault.jpg" alt="Watch the To Good Wealth demo" width="100%">
  </a>
</p>
<p align="center">
  <a href="https://youtu.be/sl8w3z043pQ">Watch the official demo on YouTube</a>
</p>

You start in **The Grind**: a salary, some loans and not much left on payday. Build enough income to leave it, and you reach
**The Good Life**. Then buy your dream, and race the others
to a flag.

There is one catch. Money alone does not win. You also need a passport full of stamps from places worth going, so somebody who only
ever saved will lose to somebody who also went out for dinner.

<p align="center">
  <img src="docs/images/day.webp" alt="A whole day passing over the board, from night through sunrise and noon to dusk" width="100%">
</p>
<p align="center"><em>A day lasts 90 seconds, and everyone at the table sees the same sky.</em></p>

## How it plays

<img src="docs/images/deal.jpg" alt="A concept cafe for sale at £120,000 when similar ones sell for £65,000" width="100%">

1. **Pick a dream.** A castle in the Alps, a research ship, a children's library, a box at the stadium.
2. **Escape The Grind.** Buy property, businesses and shares until they earn more than you spend. About a third of the deals are bad ones, and
   it is up to you to read the card and notice. The cafe above costs nearly twice what it is worth, and loses money every month.
3. **Go places.** The board is filled from more than 150 real restaurants, hotels, harbours and airfields. Each one you visit is a stamp.
   We named them because we like them. None is connected with the game or endorses it, and every price and offer is invented.
4. **Live The Good Life.** Bigger money, bigger problems, and your dream waiting across the water.
5. **Look after your name.** Once you have your dream, people know who you are. While the others catch up, you face interviews, leaks, awards and your own family.
   How you played decides what sort of public figure you are.
6. **Race to the flag.** Freedom, your dream, what you built and your good name all bring points, and everybody can see everybody's. Once somebody reaches
   the flag there is a last lap, with one more turn each. Then any secrets come out, and there is a podium, and a look at how it all turned out ten years on. Most points wins.

## What you pick up along the way

Every lesson is a decision with your own money on the table. Afterwards, the game often shows what the other choice would have been worth.

<img src="docs/images/decisions.jpg" alt="Three decisions: an investor report, an insurance quote and a fixed rate offer" width="100%">

| | You decide | You learn |
| --- | --- | --- |
| **The stock market** | Hold, sell or buy more | A headline moves the price. The figures under it matter more |
| **Haggling** | How low to offer | Everything has a lowest price, and pushing too hard can lose it |
| **Scams** | Trust a stranger, or check first | One warning sign settles nothing. Several do |
| **Letters about tax** | Pay, ask for time, or bin a false one | A seal can be copied. Read the words |
| **Insurance** | Which risks to cover | What you could pay for yourself may not need a policy |
| **Interest rates** | Fix, or stay variable | What a forecast is worth, and what certainty costs |
| **Borrowing** | How much, and from whom | A loan you cannot carry each month is paid for out of your savings, while they last |
| **Credit score** | When to borrow and repay | How habits change the price of a loan |
| **Hotel residency** | Move in, and when to leave | A good reason pays for a month or two. After that it is only comfort |
| **Marriage** | Who to marry, if anybody | What people do tells you more than how you met |
| **Fifteen minutes of fame** | What to do while everybody is looking | Attention passes. What you make of it may not |
| **Reputation** | What to say, and when to say nothing | Answer first, then steer. The same words work differently for different people |
| **Pension** | How much to put away | Why starting five paydays later costs so much |

It is a game, not financial advice, and it takes itself about that seriously.

## Thirty-one dreams

Each is a small sculpture, lit from inside at dusk, with a price we made up.

<img src="docs/images/dreams.jpg" alt="All thirty-one dreams, from an alpine castle to a football stadium" width="100%">

Choose one, and look closely before you start.

<img src="docs/images/dream-picker.jpg" alt="A dream seen close up before the game starts: a white hacienda on its own island, lit at dusk" width="100%">

## Made for phones too

The phone has its own layout, with every decision within reach of your thumb. Share a link or a five-letter code, and friends join from whatever they have.

<img src="docs/images/phones.jpg" alt="Four moments from a game on a phone" width="100%">

## Play it on your own computer

This is optional: the game is ready to play at [togoodwealth.com](https://togoodwealth.com). To run your own copy, you need [Go](https://go.dev/dl/) 1.26 and [Node](https://nodejs.org) 22 or later.

```sh
(cd frontend && npm ci && npm run build)
(cd backend && go build -o bin/server ./cmd/server)
STATIC_DIR=frontend/dist backend/bin/server
```

Open http://localhost:8080, create a game and add a bot or three.

<details>
<summary><strong>Play from a phone on the same network</strong></summary>

1. Start it as above.
2. Find the computer's address: `hostname -I` on Linux, `ipconfig getifaddr en0` on a Mac, `ipconfig` on Windows.
3. Open `http://<that address>:8080` on both the computer and the phone. Starting from that address, rather than `localhost`,
   makes the invite link work for everyone on the network.

If the phone cannot connect, let port 8080 through the computer's firewall.

</details>

## How it is made

| | |
| --- | --- |
| [`frontend/`](frontend/README.md) | React and three.js. Every building, boat and playing piece is modelled in code |
| [`backend/`](backend/README.md) | One Go program that holds the rules, the bots and every game in memory |
| [`infra/`](infra/README.md) | The AWS hosting behind [togoodwealth.com](https://togoodwealth.com), as CloudFormation. The reasons are in [docs/HOSTING.md](docs/HOSTING.md) |
| [`docs/`](docs) | [Rules](docs/RULES.md), [design direction](docs/DESIGN.md), and [how to build a place](docs/PLACES.md) |

The balance is tested by bots: they play 600 whole games at each table size, and the test fails if any price of dream wins too often.

<details>
<summary><strong>Develop</strong></summary>

```sh
cd backend && DEV=1 go run ./cmd/server      # the game server, port 8080
cd frontend && npm install && npm run dev    # the page, http://localhost:5173
```

Settings such as `PORT` are listed in the [backend README](backend/README.md#run).

</details>

<details>
<summary><strong>Test</strong></summary>

```sh
cd backend && go vet ./... && go test ./internal/game && go test -race ./...
cd frontend && npm run typecheck && npm test
cd frontend && npx playwright install chromium-headless-shell && npm run smoke    # a short game in a real browser
cd frontend && npm run smoke:phones    # a whole game between two people on phones, by touch alone
cd frontend && npx playwright install firefox webkit && SMOKE_BROWSER=webkit npm run smoke:bots    # the same for others, against a bot, on three screens
```

</details>

<details>
<summary><strong>Change the places</strong></summary>

The places come from a Google map. Export it as KML, then:

```sh
scripts/import_places.py --exclude private-places.txt map.kml > backend/internal/game/content/places.json
```

List any place that should stay private in `private-places.txt`, one name to a line, with a latitude and a longitude behind it if you like; git ignores that file. Rebuild both halves afterwards: the server deals the places and the globe pins them.

</details>

<details>
<summary><strong>Change the sound</strong></summary>

The finished sounds are in `frontend/public/audio/`, and `audio/spec.json` lists every cue. The raw recordings are too large for git. To replace a sound, put the new recording in `audio/raw/<cue>.mp3` and run:

```sh
python3 audio/master.py     # needs ffmpeg; writes audio/final/
scripts/sync_audio.sh       # copies them to frontend/public/audio/ and lists them; then rebuild the frontend
```

</details>

<details>
<summary><strong>Host it</strong></summary>

Every game lives in one server's memory, so run a single instance, and let CloudFront compress the files. The rest is in [docs/HOSTING.md](docs/HOSTING.md).

</details>

## Take part

Ideas, fixes and bug reports are welcome, and so are better 3D models: pick a dream or a playing piece and [improve it](CONTRIBUTING.md#improving-a-model). [CONTRIBUTING.md](CONTRIBUTING.md) says how.

## Licence

You may read, run, change and share the code for any noncommercial purpose, under the [PolyForm Noncommercial Licence](LICENSE.md). The 3D models are yours to [use for anything](LICENSE-MODELS.md), even commercially. The name, artwork, dream names, card text and sound are [all rights reserved](LICENSE-ASSETS.md). The music and sounds were generated with [ElevenLabs](https://elevenlabs.io).
