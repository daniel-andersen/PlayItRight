// Handwritten cello bars. Each token gives a sounding pitch and duration.
const firstPositionBars = [
    'G2/2 D3/2', 'G2/2 C3/2', 'B2/2 F2/2',
    'A3/2 D4/2', 'D3/2 A3/2', 'E3/2 C3/4 F3/4',
    'A2/2 C3/4 B2/4', 'D3/4 F3/4 E3/2', 'B3/2 G3/4 A3/4',
    'C3/4 B2/4 C3/2', 'D4/2 B3/4 A3/4', 'B3/4 C4/2 A3/4',
    'B3/4 C4/2 D4/4', 'D3/2 F3/4 E3/4', 'B2/2 A2/4 B2/4',
    'G3/2 A3/4 F3/4', 'D3/4 E3/4 C3/2', 'A3/4 G3/4 F3/4 E3/4',
    'F3/4 E3/4 F3/4 A3/4', 'D3/4 B2/4 C3/4 A2/4', 'C2/4 E2/4 G2/4 B2/4',
    'F2/4 E2/4 D2/4 C2/4', 'C2/4 E2/4 D2/4 F2/4', 'D3/4 E3/4 G2/4 F2/4',
    'A3/4 F3/4 G3/4 E3/4', 'D4/4 C4/4 D4/4 B3/4', 'D3/4 C3/4 E3/4 F3/4',
    'E3/4 F3/4 G3/4 A3/4', 'E2/4 D2/4 F2/4 G2/4', 'A2/4 G2/4 B2/4 C3/4',
    'B2/4 C3/4 G2/4 A2/4', 'B2/4 C3/4 E3/4 F3/4', 'C2/4 G2/4 D3/4 A3/4',
    'A3/4 D3/4 G2/4 C2/4',
]
const intonationBars = [
    'A3/2 B3/2', 'B3/2 A3/2', 'B3/2 C4/2',
    'C4/2 B3/2', 'B3/2 D4/2', 'D4/2 B3/2',
    'B3/4 A3/4 B3/4 A3/4', 'B3/4 C4/4 B3/4 C4/4', 'C4/4 B3/4 C4/4 B3/4',
    'B3/4 D4/4 B3/4 D4/4', 'D4/4 B3/4 D4/4 B3/4', 'D3/2 E3/2',
    'E3/2 D3/2', 'E3/2 F3/2', 'F3/2 E3/2',
    'E3/2 G3/2', 'G3/2 E3/2', 'D3/4 E3/4 D3/4 E3/4',
    'E3/4 D3/4 E3/4 D3/4', 'E3/4 F3/4 E3/4 F3/4', 'F3/4 E3/4 F3/4 E3/4',
    'E3/4 G3/4 E3/4 G3/4', 'G3/4 E3/4 G3/4 E3/4', 'G2/2 A2/2',
    'A2/2 G2/2', 'A2/2 B2/2', 'B2/2 A2/2',
    'A2/2 C3/2', 'C3/2 A2/2', 'G2/4 A2/4 G2/4 A2/4',
    'A2/4 G2/4 A2/4 G2/4', 'A2/4 B2/4 A2/4 B2/4', 'B2/4 A2/4 B2/4 A2/4',
    'A2/4 C3/4 A2/4 C3/4', 'C3/4 A2/4 C3/4 A2/4', 'C2/2 D2/2',
    'D2/2 C2/2', 'D2/2 E2/2', 'E2/2 D2/2',
    'D2/2 F2/2', 'F2/2 D2/2', 'C2/4 D2/4 C2/4 D2/4',
    'D2/4 C2/4 D2/4 C2/4', 'D2/4 E2/4 D2/4 E2/4', 'E2/4 D2/4 E2/4 D2/4',
    'D2/4 F2/4 D2/4 F2/4', 'F2/4 D2/4 F2/4 D2/4',
]

// Scale-degree offsets. Reflecting each pattern gives both directions.
const celloPatterns = {
    'Stepwise motion': [[0,1,2,3], [0,1,2,1], [0,1,0,-1], [0,1,0], [0,1,2], [0,1]],
    'Intervals': [[0,2,1,3], [0,3,2], [0,4,3,1], [0,2,4,2], [0,5,4], [0,7]],
    'Arpeggios': [[0,2,4,2], [0,2,4,7], [0,4,2,4], [0,2,4], [0,4,2]],
}
const eighthShapes = [[0,1,2,3,2], [0,2,1,2,3], [0,1,2,1,0,-1], [0,2,4,3,2,1], [0,1,2,3,4,3,2,1]]
const rhythms = {
    2: ['22'], 3: ['244','424','442'], 4: ['4444'],
    5: ['88444','48844','44488'], 6: ['888844','488488','448888'], 8: ['88888888']
}

// Offsets into each instrument's available notes, mirrored in both directions.
const drills = {
    Cello: [[0,1,0,2],[0,2,0],[0,1,3],[0,2,1,0],[0,1,2,1,0]],
    Violin: [[0,1,2,0],[0,3,1],[0,1,0,3],[0,3,2,1],[0,1,2,3,0]],
    Guitar: [[0,3,0,2],[0,2,0,1],[0,3,0],[0,1,3,0],[0,3,0,2,0]],
    Piano: [[0,1,2,3,4],[0,2,4,0],[0,2,1],[0,1,3],[0,1,0,2],[0,2,3,4]]
}

function patternBars(range, shapes) {
    const bars = []
    for (const shape of shapes) {
        for (const direction of [-1, 1]) {
            for (let start=0; start<range.length; start++) {
                const pitches = shape.map(step => range[start + step * direction])
                if (pitches.includes(undefined)) continue
                for (const rhythm of rhythms[shape.length]) {
                    bars.push(pitches.map((p,i) => p + '/' + rhythm[i]).join(' '))
                }
            }
        }
    }
    return bars
}

const mixedShapes = {
    Piano: [[0,2,4,6],[0,1,2,3,4,5],[0,4,2,5]],
    Guitar: [[0,4,0,3],[0,3,0,4,0,5],[0,5,2,4]],
    Violin: [[0,4,1,5],[0,1,2,3,4,5,6,7],[0,3,2,4,1,3]]
}

function parseBar(line) {
    return line.split(' ').map(token => {
        const [name, duration] = token.split('/')
        return {name, denominator:Number(duration)}
    })
}

function exercises(instrument) {
    const {range, positions, warmup} = instruments[instrument]
    const notes = range.split(' ')
    const [first] = Object.values(positions)
    const pools = {}
    function add(title, lines, fingering = first, fixed = false) {
        // Preserve the order and any deliberate repetitions in a fixed sequence.
        const bars = (fixed ? lines : [...new Set(lines)]).map(parseBar)
        pools[title] = {bars, fingering, fixed}
    }

    add('Warmup', warmup.map(line => {
        const pitches = line.split(' ')
        return pitches.map(n => n + '/' + pitches.length).join(' ')
    }), first, true)

    if (instrument === 'Cello') {
        add('First-finger intonation', intonationBars)
    } else if (instrument === 'Violin') {
        const groups = ['G3 A3 B3','D4 E4 F4','A4 B4 C5','E5 F5 G5']
        add('First-finger intonation', groups.flatMap(group =>
            patternBars(group.split(' '), [[0,1],[0,1,0],[0,1,0,1]])))
    } else if (instrument === 'Guitar') {
        const open = guitarFrets.map(string => string[0])
        const gaps = [1,2,3,4,5]
        add('Open strings', patternBars(open, [
            ...gaps.map(n => [0,n]), ...gaps.map(n => [0,n,0,n])
        ]))
    }

    // The original cello technique drills all use first position.
    const technique = {}
    let basics = []
    if (instrument === 'Cello') {
        const range = notes.filter(note => first.has(note))
        for (const [title, shapes] of Object.entries(celloPatterns)) {
            technique[title] = patternBars(range, shapes)
        }
        basics = Object.values(technique).flat()
        technique['Eighth notes'] = patternBars(range, eighthShapes)
    }
    for (const [title, map] of Object.entries(positions)) {
        const lines = instrument === 'Cello' && map === first
            ? [...firstPositionBars, ...basics]
            : patternBars(notes.filter(note => map.has(note)), drills[instrument])
        add(title, lines, map)
    }
    for (const [title, lines] of Object.entries(technique)) add(title, lines)
    const mixed = instrument === 'Cello'
        ? Object.values(technique).flat()
        : patternBars(notes, [...drills[instrument], ...mixedShapes[instrument]])
    add('Mixed practice', mixed, instrument === 'Piano' ? null : first)
    return pools
}

function generateBars(pool, count) {
    const remaining = pool.slice()
    const bars = []
    let previous
    while (bars.length < count) {
        const choices = remaining.filter(bar => bar[0].name !== previous)
        const options = choices.length ? choices : remaining
        const bar = options[Math.floor(Math.random() * options.length)]
        bars.push(bar)
        previous = bar.at(-1).name
        remaining.splice(remaining.indexOf(bar), 1)
    }
    return bars
}
