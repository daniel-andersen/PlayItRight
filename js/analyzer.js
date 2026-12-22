const tolerance = 20 // cents
function frequency(name) {
    const midi = 12 * (Number(name.at(-1)) + 1) + 'C D EF G A B'.indexOf(name[0])
    return 440 * 2 ** ((midi - 69) / 12)
}

// YIN cumulative normalized difference. Use the first reliable minimum
// to avoid locking onto a multiple of the fundamental period.
function pitch(frame, rate) {
    let energy = 0
    for (const x of frame) energy += x * x
    if (energy / frame.length < 0.003 ** 2) return null
    const limit = Math.ceil(rate / 58)
    const size = frame.length - limit
    const diff = new Float32Array(limit + 1)
    let sum = 0, best = 0
    for (let lag = 1; lag <= limit; lag++) {
        let d = 0
        for (let i = 0; i < size; i++) d += (frame[i] - frame[i + lag]) ** 2
        sum += d
        diff[lag] = sum ? d * lag / sum : 1
        const t = lag - 1
        if (t < rate / 1200 || diff[t] >= 0.15 || diff[t] > diff[lag]) continue
        if (!best || diff[t] < diff[best]) best = t
        // A fading fundamental can leave a strong second harmonic.
        // Keep searching for a better period unless this one is very clear.
        if (diff[t] < 0.055) break
    }
    if (!best) return null
    const a = diff[best - 1], b = diff[best], c = diff[best + 1]
    return rate / (best + (a - c) / (2 * (a + c - 2 * b) || 1))
}

function collect(events, hz, time) {
    if (!hz) return
    const key = Math.round(69 + 12 * Math.log2(hz / 440))
    let event = events.at(-1)
    if (!event || time - event.end > 100 || event.key !== key) {
        event = { key, start: time, values: [] }
        events.push(event)
    }
    event.end = time
    event.values.push(hz)
}

function stableNotes(events) {
    return events.filter(e => e.end - e.start >= 65 && e.values.length >= 3)
        .map(e => {
            const values = [...e.values].sort((a,b) => a-b)
            const mid = Math.floor(values.length / 2)
            const hz = (values[mid] + values[(values.length - 1) >> 1]) / 2
            return { start:e.start, end:e.end, hz }
        })
}

// Longest common pitch subsequence. One additional pitch match outweighs
// every tuning bonus combined. Timing never influences this alignment.
function align(names, played) {
    const targets = names.map(frequency)
    const m = names.length, n = played.length
    const score = Array.from({length:m+1}, () => new Uint32Array(n+1))
    const result = (i,j) => {
        const cents = 1200 * Math.log2(played[j].hz / targets[i])
        if (Math.abs(cents) >= 50) return 'Wrong'
        if (Math.abs(cents) <= tolerance + 1e-8) return 'In tune'
        return cents < 0 ? 'Flat' : 'Sharp'
    }
    function matchScore(i,j) {
        const grade = result(i,j)
        return grade === 'Wrong' ? 0 : score[i+1][j+1] + m + 1 + Number(grade === 'In tune')
    }
    for (let i=m-1; i>=0; i--) {
        for (let j=n-1; j>=0; j--) {
            score[i][j] = Math.max(score[i+1][j], score[i][j+1], matchScore(i,j))
        }
    }

    const results = Array(m).fill('Missed')
    const indices = Array(m).fill(null)
    let extra = 0, repeats = 0
    let fromSheet = 0, fromPlayed = 0
    // Pair substitutions only inside gaps between established matches.
    // Replaying the previous note should never consume a skipped note.
    function gap(i,j) {
        const previous = fromSheet - 1
        for (let p=fromPlayed; p<j; p++) {
            const replay = previous >= 0 && result(previous,p) !== 'Wrong'
            const retry = i < m && fromSheet === i && result(i,p) !== 'Wrong'
            if (replay || retry) {
                repeats++
            } else if (fromSheet < i) {
                indices[fromSheet] = p
                results[fromSheet++] = 'Wrong'
            } else {
                extra++
            }
        }
        fromSheet = i+1
        fromPlayed = j+1
    }
    for (let i=0, j=0; i<m && j<n && score[i][j];) {
        if (matchScore(i,j) === score[i][j]) {
            gap(i,j)
            indices[i] = j
            results[i] = result(i,j)
            i++
            j++
        } else if (score[i][j+1] === score[i][j]) j++
        else i++
    }
    gap(m,n)
    return {results, indices, extra, repeats}
}

function analyze(names, events, options = {}) {
    const played = stableNotes(events)
    const {results, indices, extra, repeats} = align(names, played)
    const report = {results, extra}
    if (repeats) report.repeats = repeats
    if (!options.rhythm && !options.lengths) return report

    const durations = options.denominators.map(d => 240000 / (options.bpm * d))
    report.bpm = options.bpm
    if (options.rhythm) {
        // Compare adjacent onsets locally, so a pause or retry cannot shift
        // all later notes. No fixed start time is required.
        report.rhythm = indices.map((j,i) => {
            if (!i || j === null || indices[i-1] !== j-1) return null
            const expected = durations[i-1]
            const delta = played[j].start - played[j-1].start - expected
            if (Math.abs(delta) <= Math.max(75, expected * .15)) return 'On time'
            return delta < 0 ? 'Early' : 'Late'
        })
    }
    if (options.lengths) {
        report.lengths = indices.map((j,i) => {
            if (j === null) return null
            const held = played[j].end - played[j].start
            const delta = held - durations[i]
            if (Math.abs(delta) <= Math.max(85, durations[i] * .25)) return 'Good'
            return delta < 0 ? 'Short' : 'Long'
        })
    }
    return report
}

function fingerTendencies(names, results, map) {
    const hints = []
    for (let finger=1; finger<=4; finger++) {
        const tuning = results.filter((r,i) => map.get(names[i])?.finger === finger &&
            ['Flat','Sharp','In tune'].includes(r))
        if (tuning.length < 2) continue
        for (const direction of ['Flat','Sharp']) {
            if (tuning.filter(r => r === direction).length > tuning.length / 2) {
                hints.push('Finger ' + finger + ' often ' + direction.toLowerCase())
            }
        }
    }
    return hints
}
