# sounds: the knighthood's own, and a speech on a real horn

Branch `claude/sounds`, from `origin/claude/table-2`. **Nobody has listened to any of it.** Everything below was measured.

To listen: [`sounds/ceremony.mp3`](sounds/ceremony.mp3) is the whole ceremony, and [`sounds/speech.mp3`](sounds/speech.mp3) a speech of six phrases with all four takes, the close and the applause. Both were rendered in Chromium by the game's own code, for the player concerned, at the sound levels a new player starts with. Background music is left out of them.

## What is done

- All twelve recordings are mastered and listed. The other 195 sounds are byte for byte as they were, and no raw file is in git.
- `speech-2` and `speech-4` are a semitone lower at the same length.
- `honour-letter` fades over its last 0.4 seconds and `honour-draw` over its last 0.6.
- `honour-touch-1` began with 0.2 seconds of rustling, so its touch came that much after the sword. 0.185 seconds are cut off its start.
- The touches, the sword, the letter and the applause began in the middle of a noise. They now come in over 10 to 50 milliseconds.
- **The applause is later and louder** (`honours.ts`): at 4.8 seconds, as the sword goes, and no longer at 3.4, with a gain of 0.7 and no longer 0.5. Before, it had died away more than a second before the music.
- `speech.py` and `standIns.ts` are gone, with what the README, `docs/DESIGN.md` and `LICENSE-ASSETS.md` said of the first. The two speech cues have their prompts. In place of the tests of the stand-ins, one now wants every cue in `spec.json` recorded in all its takes.

These settings are in `audio/master.py`, for these cues only. The semitone is not: it was taken off the raw files with ffmpeg's `rubberband`, so the originals need it again before they are mastered again.

## Figures

| | Length | In `spec.json` | Loudness | Peak |
| --- | --- | --- | --- | --- |
| `sting-honour` | 11.06 s | 12 | -18.4 LUFS | -6.4 dB |
| `sting-honour-lost` | 5.26 s | 4 | -18.5 | -9.1 |
| `honour-letter` | 2.08 s | 2 | -20.0 | -6.9 |
| `honour-draw` | 1.60 s | 1.3 | -20.1 | -4.9 |
| `honour-touch-1` | 0.32 s | 0.6 | -21.3 | -2.1 |
| `honour-touch-2` | 0.54 s | 0.6 | -22.7 | -2.2 |
| `honour-applause` | 6.23 s | 6 | -20.0 | -2.1 |
| `speech-1` to `-4` | 0.92 to 0.98 s | 0.8 | -20.4 to -20.5 | -6.0 to -9.0 |
| `speech-close` | 1.53 s | 1.3 | -20.4 | -10.0 |

The aim is -18 for music and -20 for effects. `honour-touch-2` stays 2.7 under it, as the limiter holds its one sharp peak. No sample clips, every sound starts within 10 milliseconds, and all end at -58 dB or lower.

**The ceremony**, each sound also rendered by itself:

- The touches peak at 1.54 and 2.94 seconds, some 40 milliseconds after the sword is down. Over their first tenth of a second they are stronger than the music from 500 Hz up.
- The ring of the sword comes at about 1.2 seconds. It is far under the music below 1,500 Hz and well over it above.
- The applause lies 4 to 5 dB under the music at its fullest. Both fade from about 9 seconds and are gone by 11.
- The whole peaks at -5.1 dB. With `good-life-evening` behind it, that music is some 12 dB under the ceremony from the first second to the last chord.

**The title lost** does not lie over the next sting. The engine plays one sting at a time, and a new one fades the old one out in a tenth of a second. Rendered with `sting-turn` coming in at 2.9 seconds, the two do not add up. So it keeps its length, and its last second is only the chord dying away.

**The speech**: a phrase is up to 30 milliseconds longer than the time it has, but is under -50 dB by then. The applause begins during the last note of the close, and is about 8 dB under it at first.

**Loading**: in a browser, with the real director, none of the twelve was fetched before its moment. Each was fetched when first played, and the cues came at 0, 0.2, 1.5, 2.9 and 4.8 seconds.

## What wants a pair of ears

- **`speech-1`**: by the measurement it slides up from about C sharp to G sharp, and G sharp is not in D major. The task named only 2 and 4, so it is as it was recorded.
- The pitch of `speech-2` and `speech-4`. They now end on about G and D.
- Whether the applause is right so late, as it is first really heard at about 5.3 seconds, when the sword has gone.
- Whether `honour-touch-1` sounds natural with its start cut off, and whether the two touches match.
- Whether the horn is friendly, and the lost title regretful and not comic.

## Left

- A roll clears what is still to be heard, as it always has. Somebody who rolls within 4.8 seconds of being honoured now misses the applause, where it was 3.4 before.
- Nothing on the screen has changed, so no pictures were taken. No real phone was tried.

## Tests

`npm run typecheck`, `npm test` (3,782), `npm run build`, `npm run budget` (the board 409.0 KB of 461.7) and the guard of the maps pass here. The server has not changed, so its tests were left to Check.

Check ran on `headSha` `f1ddf09b63057738ad6364dad87cc503cec4a094`, the last commit before this report ([run 53129596064](https://github.com/sir-flynn/to-good-wealth/actions/runs/53129596064)). Every job is green but `simulations (every other race)`, where `TestEveryOtherRace` fails as expected. The WebKit job needed a second attempt: in the first, installing its system packages took all of its 30 minutes, and no game was played.
