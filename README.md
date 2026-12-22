# Play It Right!

Sight-reading practice for cello, piano (right hand), guitar and violin.
Run `python3 -m http.server 8000` from the project directory and open
[localhost](http://localhost:8000). Microphone access requires localhost or HTTPS.
No build or external audio service is required.

Choose a random exercise or the fixed six-measure Warmup for each instrument. Change tempo
and countdown, tap individual notes, or listen to the score. The practice ranges are C2–G4 for cello, C4–G5 for right-hand piano,
G3–A5 for violin and E2–G4 for standard six-string guitar. The small 8 under
the guitar treble clef indicates that the written pitch is one octave above
the sound. Labels and scoring use sounding pitches. With note names visible,
the circled number is the guitar string (1 is high E) and the next number
is the fret. Open strings drills use fret 0 exclusively. Cello uses
the [bundled samples](sounds/cello/_readme_and_license.txt). The acoustic guitar, piano and violin recordings come from
[nbrosowsky’s Tone.js Instruments library](https://github.com/nbrosowsky/tonejs-instruments)
under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
See [sample credits and edits](sounds/CREDITS.md). Playback falls back to
synthesis if a recording cannot be loaded. [VexFlow 4.2.2](js/vexflow.LICENSE)
renders the notation.

## Package and deploy

Run `python3 package.py` from the project directory with Python 3.9+ and
Node.js 20+ available. No npm or pip install is needed. The command builds
`dist/play-it-right.zip`, extracts it into a temporary directory and runs
the Node test suite against that copy. A failed build leaves the last
successful ZIP intact.

Extract the ZIP into the desired directory on an HTTPS static host. Keep
the folders and license files alongside `index.html`. The app uses relative
paths and can also run under a subdirectory. To preview locally, extract
into an empty directory and serve it over HTTP.

```sh
python3 -m zipfile -e dist/play-it-right.zip dist/preview
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/preview
```

Open [the preview](http://127.0.0.1:8000/). The server and test pages stay
in the source tree. Run the audio benchmark from the project directory.

## Exercises

Every instrument has its own Warmup, position exercises and Mixed practice.
Show note names or tap a note for suggested fingerings. The microphone
checks pitch and timing only. It cannot verify string or finger choice.

| Instrument | Positions and guidance |
|---|---|
| Cello | First, low second, third and fourth. The original first-position exercises stay within C2–D4. Higher positions use the bundled E4, F4 and G4 recordings. Playback lowers the E4 sample by 22 cents to center its tuning. |
| Violin | First through fourth, plus first-finger intonation. For both bowed instruments, D·3 means third finger on the D string. Zero means an open string. |
| Guitar | First (open–3), third (3–6) and fifth (5–8), with string and fret suggestions in standard tuning. |
| Piano | C, F and G five-finger positions on white keys. Use the right thumb on the named key. Mixed practice spans multiple positions. |

## Checking a performance

Press Record, wait for the listening prompt, play one note at a time and
press Stop. Microphone audio is analyzed locally. The app estimates pitch
using a YIN-style difference function, ignores short transients and compares
the median pitch of each stable event with the score (A4 = 440 Hz).
A pitch within 20 cents is in tune.
Deviations of 50 cents or more count as wrong notes. Bowed finger hints follow the selected position.

The matcher finds the longest sequence of matching pitches in order, favoring
in-tune attempts when several alignments match equally many notes. It pairs
substitutions inside gaps after aligning the matching notes. Skips are marked
missed. A replay can be ignored without shifting the rest of the sheet or
reducing the pitch score. Separate repeated notes with a short silence so
the detector can hear two distinct events.

## Optional timing checks

Both checks default to off. Switch them independently before or after a take.
They use the BPM selected at recording time and never change pitch results.

- **Rhythm** compares the interval between consecutive note starts with the
  previous note’s written duration. The tolerance is 15% or 75 ms, whichever
  is larger. The first note and transitions across skipped or extra events
  are ungraded. An isolated delay does not shift the rest of the exercise.
- **Note lengths** (cello and violin only) compares the detected sustain of each note with its
  written duration. The tolerance is 25% or 85 ms, whichever is larger.
  Finish the last note before pressing Stop.

Timing rows use ✓ for correct and – for ungraded. On dense sheets, E/L
mean early/late for rhythm and S/L mean short/long for length.

The app measures audible pitch, so natural decay, vibrato, overlapping
strings, weak fundamentals and room noise may affect results. It cannot
determine exact key releases or distinguish chords and fingerings.

Run `node --test tests/practice.test.cjs` to check the exercise pools,
pitch detection on synthetic tones and bundled cello samples, and scoring.

For a full audio check, open [the recorded sample benchmark](http://localhost:8000/tests/samples.html)
on the local server and select **Run benchmark**. See the [results and limitations](tests/sample-results.md).
