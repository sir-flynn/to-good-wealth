# What holds for all of the jobs after the first real game

Base: `origin/life/next`. Each job has a branch of its own, `claude/<name>`, and several run at the same time: **stay within what your task names**, and leave files of the others alone as far as you can. Small, separate commits, pushed often. Never push to another branch, never merge into `main`, publish nothing.

The owner has played the whole game on a laptop (1368x912, 2 dots a point, integrated graphics, graphics on Auto) and gave these points. The direction stays "things on the table": paper, plum, one sun-orange, flat shapes with hard edges, the two typefaces there are. What a point asks for is the aim; how is yours to design, and it has to look designed, not patched.

- **See it first.** Reproduce the point in the built page with the real server (`frontend/tools/serve.mjs`, `player.mjs`, `table.mjs`, `studio.mjs`), take a picture, and find the cause before you change anything. Then look at your own pictures critically, as a designer would, and go round again until they are good. At least three rounds for anything that is to be seen.
- All layouts: laptop 1368x912, 1366x768 and 1920x1080, upright phone 390x844 and 320x568, phone on its side 844x390. Keyboard, screen reader words, less movement, Low graphics, no graphics card.
- Words: short, plain, British, dry, and no dashes as punctuation. Neutral about gender. Nothing is said only by colour.
- Nothing private to one player may reach another: `frontend/src/ui/table/private.test.tsx` and what the server sends stay as strict as they are.
- The repository is public. No secrets, no personal details, no quotes from whoever plays, no real position of a private home.
- A test for each point that fails first. Types, lint, all frontend tests, `npm run budget` and `npm run table -- --keys` pass; `go vet` and `go test` for what you touch in the server. Then a green Check (`gh workflow run check.yml --ref claude/<name>`) if you can start one. Starting a second cancels the first.
- Have your finished work reviewed once, by an agent that looks for faults as an engineer and one that looks for leaks as a security auditor, if you can start any; otherwise do both yourself. Fix what is real.
- End with `design/reports/<name>.md`, pushed only once it is final, with pictures before and after in `design/reports/<name>/` (JPEG, without metadata, at most 200 KB each): cause, what you chose and why, what was checked, what is left.
