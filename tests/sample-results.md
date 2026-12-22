# Recorded instrument results

After adding position exercises, the 84-take benchmark in Chromium 161.0.8219.4
recognized all 1,041 scheduled in-tune notes (295 cello, 208 piano, 276 guitar,
262 violin). The new run includes cello E4, F4 and G4 and revised mixed measures.
The benchmark exercises length detection for all instruments even though the
practice page offers it only for cello and violin.

## Cleanup regression check

The full 84-take run in Chromium 161.0.8219.4 produced identical results
before and after the refactor. The comparison covered all 3,999 individual
grades, extra events and repeats. The mixed passages are now fixed in
`tests/samples.js` so reorganizing the exercise pools cannot change the inputs.

| Check | Before | After |
|---|---:|---:|
| Pitch | 1,346/1,361 | 1,346/1,361 |
| Rhythm | 1,214/1,277 | 1,214/1,277 |
| Note lengths | 1,216/1,361 | 1,216/1,361 |

## Original baseline before position exercises

Chromium 161.0.8219.4 rendered 84 takes using the bundled samples. The test
covered every practice pitch across four instruments, seven scenarios and
three tempos (60, 90 and 120 BPM). It scored 1,289 notes and 1,205 onset
intervals. Each fraction counts exact labels over scheduled examples.
An ungraded result counts as a failure except for the first onset of a take.

## Pitch

| Instrument | In tune | Wrong pitch | Flat | Sharp |
|---|---:|---:|---:|---:|
| Cello | 256/256 | 29/32 | 22/24 | 22/24 |
| Guitar | 269/269 | 31/34 | 26/26 | 25/25 |
| Piano | 203/203 | 22/24 | 18/18 | 18/18 |
| Violin | 256/256 | 28/32 | 24/24 | 24/24 |
| **Total** | **984/984** | **110/122** | **90/92** | **89/91** |

All 61 substitutions using another recording were labeled wrong. Of 61
single-semitone shifts, 49 were labeled wrong and 12 missed. All 12 sounded
at the same nominal pitch as an adjacent note. The matcher cannot always
distinguish a wrong note from a retry or a sustained note in that situation.

The four intonation mismatches were cello A3 shifted down 35 cents (twice
labeled in tune) and C3 shifted up 35 cents (twice labeled wrong). Shifts
are relative to the recordings. Natural tuning offsets can move a note
across the 20- or 50-cent boundary.

The alignment also reported 5 extra events and 34 repeats across all takes,
including 29 repeats on violin. The fractions above measure per-score-note
labels only. Those extra events and repeats are separate.

## Timing

| Instrument | On time | Early | Late | Correct hold | Short | Long |
|---|---:|---:|---:|---:|---:|---:|
| Cello | 245/261 | 17/18 | 36/36 | 247/278 | 40/40 | 10/18 |
| Guitar | 268/275 | 20/20 | 38/38 | 283/292 | 42/42 | 11/20 |
| Piano | 191/202 | 13/14 | 25/26 | 182/219 | 30/30 | 2/14 |
| Violin | 237/261 | 18/18 | 36/36 | 250/278 | 40/40 | 14/18 |
| **Total** | **941/999** | **68/70** | **135/136** | **962/1,067** | **152/152** | **37/70** |

Of the 58 on-time intervals without the correct label, 39 were ungraded,
15 were late and 4 were early. An interruption in matching can leave the
next interval ungraded by design.

Length was the weakest measure. Of 1,067 correct holds, 85 were labeled
short, 8 long and 12 ungraded. The detector identified 28/35 holds extended
by 50% but only 9/35 extended by 35%. Piano scored 2/7 and 0/7 respectively.
The scheduled playback duration includes attack and decay. The detector
times the stable audible pitch, which may occupy less of that interval.

## Results by scenario

| Performance | Pitch | Rhythm | Length |
|---|---:|---:|---:|
| Full range with mixed durations | 183/183 | 169/171 | 160/183 |
| Mixed practice measures | 191/191 | 175/179 | 170/191 |
| Different recorded note every third note | 183/183 | 170/171 | 177/183 |
| One-semitone shift every third note | 171/183 | 143/171 | 158/183 |
| Larger timing errors | 183/183 | 170/171 | 174/183 |
| Moderate timing errors | 183/183 | 168/171 | 155/183 |
| Alternating ±35-cent shifts | 179/183 | 149/171 | 157/183 |
| **Total** | **1,273/1,289** | **1,144/1,205** | **1,151/1,289** |

## Run the benchmark with the current exercise pools

From the repository root run `python3 -m http.server 8000`, open
[the benchmark](http://localhost:8000/tests/samples.html) and select
**Run benchmark**. Expand **Individual mismatches** to inspect specific notes.
The test uses the app's sample loader, gain envelope, tuning and playback
code in an offline Web Audio context. It assembles a continuous 48 kHz mono
stream per take, then calls the production pitch detector, event collector
and analyzer with 2,048-sample windows every 24 ms. It supplies no note
boundaries to the detector. Missing recordings stop the run.

This is a controlled playback test. Room acoustics, microphone processing,
live scheduling delays, and differences between performers are outside its
scope. The takes reuse the same recordings, so the results do not estimate
accuracy for musicians in general. Browser decoding and resampling can vary.
