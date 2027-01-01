# The guard reads more

Branch `claude/guard-more`, made from `life/ready`. All four points of the task are done. Each had a test that failed first. Names and positions in tests and here are made up.

## What is new

| | |
|---|---|
| **GIF** | Walked block by block, so `21 FE` among its colours or in what is drawn no longer matters. Refused: a comment, plain text, a program's block other than the one for looping (and that one if it says more than how often), and anything after the end. |
| **PNG, JPEG** | Only listed chunks and parts pass. Anything between the parts, after the end, or a picture that is cut short is refused too. |
| **Other files** | Refused by how they begin: ICO and cursors, JPEG XL, JPEG 2000, TIFF, PDF, MP4, MOV, M4A, 3GP, WebM, AVI, WAV, Ogg, FLAC, AIFF, CAF, WMV, FLV, MPEG, AAC. One may be let by in `APPROVED` in `guard.mjs`, by name and SHA-256 together, as the stills are. |
| **Sounds** | An MP3 is read piece by piece. It passes if it has nothing but the sound and the name of the program that wrote it (`Lavf` and its version). |
| **Pictures inside text** | `data:image/...;base64,` is read in every text file, also over several lines, with signs written in another way, and one SVG inside another. The line is said. |
| **Tags and branches** | The hook and `guard.yml` pass `--ref`. The name is always read, and so are the words of a tag and of a tag that it stands on, even where `main` has the commit. The owner's own list of names is looked for there too. |
| **Private list** | `Allowed:` in any case. The baker says "Line 3 of the private list allows an id that belongs to no dream", and goes on. |
| **`import_places.py`** | Tested with a made-up list and map, in `importing.test.mjs`, which Check runs. |

## Found on the way and mended

- **A private name could have reached the public list** through `import_places.py` in three ways: the first name of a file saved by Windows Notepad, a name with a space before its comma, and a name whose position could not be read. The first two are left out now. The third stops the script, which says only the line.
- The baker did not count empty lines, so the number it gave for a wrong line could be too low.
- Of two lightweight tags on one commit, only one name was read.

## What was looked at

- **Every picture and sound in git passes, and none had to be approved by name.** The 4 PNG have only `IHDR`, `IDAT` and `IEND`. Of the 21 JPEG, 15 say that they are JFIF and seven have a colour profile, and none has anything else besides its drawing. The 209 MP3 have only the name of the program.
- `tIME` stays allowed in a PNG, as an older test wants it. It says when a picture was changed and not where. None of ours has it.
- Files written by ffmpeg, which are not in git: GIF, PNG, moving PNG and MP3 of four sorts pass. A JPEG with its comment, MP3 with a title, and all the films and other sounds are refused.
- The new hook stopped this branch once, for a made-up map in a test, before it was pushed. The test is written otherwise now.
- Nothing here is on a screen, so no browser was used.

## Tests

**Check on the last commit of code, `14e51635`, is red for one job, and not from here** ([run 53170640818](https://github.com/sir-flynn/to-good-wealth/actions/runs/53170640818)): `simulations (every other race)`, `TestEveryOtherRace`, where whoever reaches the flag wins 80.4% of the time and at most 80% is allowed. `life/ready` fails in the same way with the same figure ([run 53167283941](https://github.com/sir-flynn/to-good-wealth/actions/runs/53167283941)), and nothing in `backend` was changed. Every other job passes, Chromium, Firefox and WebKit among them, and so does *Guard the maps* on that commit.

Here the types, the build, the budget, the folders and the tests in `frontend/tools/world` pass. The one full run of all 4,963 tests failed twice, both times for that made-up map in a test; those tests pass since it was mended, and the full run on the last commit is the one in Check. Go was not touched, so its tests ran on GitHub only. The guard passes over the whole tree and with `--since origin/main`, where it warns, as before, of old positions in this history: **it must come to `main` as one new commit, never by a merge.** No test was skipped or weakened. One older test expects more: the hook now also says what is pushed.

## What is left

- **No tag was pushed to GitHub**, as only this branch may be pushed to. The hook was tried with real pushes of tags to a repository beside it; of `guard.yml` only the words are tested, and a push of a branch.
- GitHub starts nothing when more than three tags are pushed at once, and for a tag on an old commit it runs the guard as it was then. Only the hook sees those, so each clone needs `git config core.hooksPath .githooks`.
- WebP and AVIF still have a list of what is refused and not of what is allowed, as the task named only PNG and JPEG.
- A picture inside a text is read for what it carries. That it stands outside the folders of our own pictures is not held against it.
- `import_places.py` leaves out a name only if it is written just as the map has it, accents and capitals too. The baker also finds a part of a name.
- On a computer without Python the two tests of the script are left out; on GitHub they always run.
