#!/usr/bin/env python3
"""Makes the speech at a gift, as no recording may have a voice in it: a muted horn that seems to talk. Then run master.py speech speech-close. Needs numpy and ffmpeg."""
import os, subprocess
import numpy as np

RATE = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw')
D3 = 146.83  # everything in the game is in D major
SECONDS = 0.8  # the show gives each phrase a little longer than this

# Each syllable: steps above D, the step it slides to, how long it is beside the others, and how far the mute opens.
PHRASES = {
    'speech-1': [(7, 7, 1, .5), (9, 7, .8, .8), (4, 4, .7, .4), (7, 2, 1.7, .9)],
    'speech-2': [(4, 5, .7, .5), (7, 7, .7, .9), (7, 9, 1.4, .7), (5, 4, 1.4, .5)],
    'speech-3': [(2, 4, 1.3, .8), (7, 7, .6, .4), (9, 7, .6, .7), (4, 4, .6, .5), (5, 7, 1.5, 1)],
    'speech-4': [(9, 11, 1.2, .9), (7, 7, .8, .5), (4, 2, 1.9, .7)],
    'speech-close': [(4, 4, .8, .5), (7, 7, .8, .7), (9, 11, 1, .8), (12, 12, 3, 1)],  # rises to the octave, and stays there
}


def syllable(start, end, length, wide):
    """One note through a mute that opens and shuts, as a hand over the bell does."""
    n = int(length * RATE)
    t = np.arange(n) / RATE
    u = t / length
    steps = start + (end - start) * np.clip((u - .25) / .5, 0, 1) + .18 * np.sin(2 * np.pi * 5.2 * t) * u
    pitch = D3 * 2 ** (steps / 12)
    phase = 2 * np.pi * np.cumsum(pitch) / RATE
    mouth = 330 + 620 * wide * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) ** 1.4  # where the tone is strongest, in Hz
    note = np.zeros(n)
    for k in range(1, 15):
        at = pitch * k
        note += np.sin(phase * k) / k ** .7 * (np.exp(-((at - mouth) / 230) ** 2) + .22 * np.exp(-at / 420))
    return note * np.minimum(1, t / .035) * np.minimum(1, (length - t) / .07)


def phrase(parts, seconds):
    whole = sum(long for *_, long, _ in parts)
    sound = np.zeros(int((seconds + .1) * RATE))
    at = 0
    for start, end, long, wide in parts:
        length = seconds * long / whole
        note = syllable(start, end, length * .96, wide)
        sound[at:at + len(note)] += note
        at += int(length * RATE)
    return sound / np.abs(sound).max() * .8


os.makedirs(OUT, exist_ok=True)
for name, parts in PHRASES.items():
    sound = phrase(parts, SECONDS * (1.6 if name == 'speech-close' else 1))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '256k', f'{OUT}/{name}.mp3'],
                   input=sound.astype('<f4').tobytes(), check=True)
print(f'{len(PHRASES)} made')
