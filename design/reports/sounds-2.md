# sounds-2: the three takes that the owner chose

Branch `claude/sounds-2`, from `origin/claude/sounds` at `f1ddf09`. Its report came while this was being made, and only adds that one file. All three points are done. **Nobody here can hear**: everything below was measured, and the last part says what wants a pair of ears.

## What is done

1. `honour-touch-2`, `honour-applause` and `honour-letter` are mastered from the new recordings and listed. Every other sound is byte for byte as on `claude/sounds`. No raw file is in git.
2. What `audio/master.py` now does to them:
   - **Applause:** comes in over 0.35 s and fades over the last 1.2 s to nothing.
   - **Letter:** fades over 0.6 s. The paper is loudest at the very end of the recording, so the fade also slows down at its end: a straight one still dropped by some 30 dB in its last 20 ms.
   - **Second touch:** the recording is a slide of cloth of about 0.17 s, and then the pat. The slide is taken off, as the rustle was before the first touch, so that the pat falls with the sword. It is brought to the same loudness as the first touch over short stretches, for which its target is 1 dB lower.
3. `honours.ts` is unchanged: the ceremony held against it needs nothing else. `design/reports/sounds/ceremony.mp3` is rendered anew in Chromium from the cues that `honourCues` itself gives, through the same gains and limiter as the game's desk, at the usual volumes. The old files rendered this way come out at the level of the former `ceremony.mp3`, within 0.2 dB.

## Figures

The two touches. Loudness is weighted as the ear weighs it, at its loudest over each stretch:

| | 400 ms | 125 ms | 50 ms | 20 ms | Peak of the pat | Half its energy by | Length |
|---|---|---|---|---|---|---|---|
| First (unchanged) | -21.3 | -16.2 | -12.6 | -9.9 | 27 ms | 28 ms | 0.32 s |
| Second | -21.4 | -16.4 | -12.6 | -10.3 | 26 ms | 30 ms | 0.32 s |

| | Length | Loudness | Peak | First and last 5 ms |
|---|---|---|---|---|
| Applause | 6.44 s | -20.5 LUFS | -10.7 dBFS | -95 and -120 dB |
| Letter | 1.93 s | -20.0 LUFS | -8.8 dBFS | -60 and -120 dB |

None clips, and none has a click to be seen at either end.

The ceremony:

- Each touch stands 4.6 to 4.7 dB over the music for its 50 ms, at 1.5 and 2.9 s. The former second touch stood 5.7 dB over it.
- The applause begins at 4.8 s, as the sword goes. It swells more slowly than the former one: some 2 to 3 dB quieter for the first second and a half, and then the same. It never drowns the music, which is 1 to 2 dB louder until the last chord dies away.
- From 8.5 s the two go down together, and both are below -75 dB by 11.0 s. Nothing is cut off. The whole is at -21.1 LUFS, as before, and its peak at -6.3 dBFS.

## Checks

- `npm run typecheck`, `npm test` (3,782), `npm run build` and `npm run budget` (the board 409.0 KB of 461.7) pass here, and `go vet ./...` too. Of `go test ./...`, only `TestEveryOtherRace` fails.
- Check ran on `headSha` `777427dbb7a470fdfedbeb3883255ac876d7ed1a`, the last commit before this report ([run 53132661697](https://github.com/sir-flynn/to-good-wealth/actions/runs/53132661697)). Every job is green but `simulations (every other race)`, where `TestEveryOtherRace` fails as expected, and so the run as a whole is marked as failed.
- Nothing on the screen has changed, so no pictures were taken. `speech.mp3` stays as it was: the speech has an applause of its own, `win-applause`.

## What wants a pair of ears

- **The second touch without its slide of cloth.** The owner chose the whole recording. If the slide was what pleased, it can come back by lowering `LEAD` in `audio/master.py`, but the pat then falls up to 0.17 s after the sword.
- **The two touches together.** They are equally loud and equally quick, but the second has 5 to 8 dB less above 2.5 kHz, so it is a little duller. I left that as recorded.
- **The beginning of the applause.** This recording swells by itself over some two seconds, and did not begin at nearly full strength, as the task has it. With the soft beginning on top, it can hardly be heard under the music for its first half second. If the hall should answer the sword sooner, start it some 0.3 s earlier in `honours.ts`.
- **The end of the letter.**

Nothing else is left.
