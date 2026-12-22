// Sounding natural notes in standard tuning, low E to high E.
// A null fret is a chromatic note outside these C-major exercises.
const guitarFrets = [
    ['E2','F2',null,'G2'],
    ['A2',null,'B2','C3'],
    ['D3',null,'E3','F3'],
    ['G3',null,'A3',null],
    ['B3','C4',null,'D4'],
    ['E4','F4',null,'G4']
]
const guitarPositions = new Map()
guitarFrets.forEach((string, i) => string.forEach((name, fret) => {
    if (name) guitarPositions.set(name, {string:6-i, fret})
}))

// Each group represents one string, low to high. Slots are fingers 1–4,
// with a dash where a finger falls on an accidental outside these exercises.
function bowedPosition(strings, groups, openStrings = []) {
    const map = new Map()
    groups.forEach((group,i) => {
        group.split(' ').forEach((name,index) => {
            if (name !== '-') map.set(name,{string:strings[i], finger:index+1})
        })
    })
    for (const note of openStrings) map.set(note,{string:note[0],finger:0})
    return map
}

function fiveFinger(notes) {
    return new Map(notes.split(' ').map((name,i) => [name,{finger:i+1}]))
}

function fretPosition(first) {
    const map = new Map()
    const open = [0,5,10,15,19,24] // Semitones above low E
    for (const [name,base] of guitarPositions) {
        open.forEach((offset,i) => {
            const fret = open[6-base.string] + base.fret - offset
            if (fret >= first && fret < first+4) map.set(name,{string:6-i, fret})
        })
    }
    return map
}

const positions = {
    Cello: {
        'First position': bowedPosition('CGDA',['D2 - E2 F2','A2 - B2 C3','E3 F3 - G3','B3 C4 - D4'], ['C2','G2','D3','A3']),
        'Low second position': bowedPosition('CGDA',['- E2 F2 -','- B2 C3 -','F3 - G3 -','C4 - D4 -']),
        'Third position': bowedPosition('CGDA',['F2 - G2 -','C3 - D3 -','G3 - A3 -','D4 - E4 F4']),
        'Fourth position': bowedPosition('CGDA',['G2 - A2 -','D3 - E3 F3','A3 - B3 C4','E4 F4 - G4'])
    },
    Violin: {
        'First position': bowedPosition('GDAE',['A3 B3 C4 D4','E4 F4 G4 A4','B4 C5 D5 E5','F5 G5 A5'], ['G3','D4','A4','E5']),
        'Second position': bowedPosition('GDAE',['B3 C4 D4 E4','F4 G4 A4 B4','C5 D5 E5 F5','G5 A5']),
        'Third position': bowedPosition('GDAE',['C4 D4 E4 F4','G4 A4 B4 C5','D5 E5 F5 G5','A5']),
        'Fourth position': bowedPosition('GDAE',['D4 E4 F4 G4','A4 B4 C5 D5','E5 F5 G5 A5'])
    },
    Guitar: {
        'First position': guitarPositions,
        'Third position': fretPosition(3),
        'Fifth position': fretPosition(5)
    },
    Piano: {
        'C position': fiveFinger('C4 D4 E4 F4 G4'),
        'F position': fiveFinger('F4 G4 A4 B4 C5'),
        'G position': fiveFinger('G4 A4 B4 C5 D5')
    }
}

const celloFiles = {
    "A2": "sounds/cello/357911__mtg__cello-a2.wav",
    "A#2": "sounds/cello/357912__mtg__cello-a2.wav",
    "A3": "sounds/cello/357923__mtg__cello-a3.wav",
    "A#3": "sounds/cello/357924__mtg__cello-a3.wav",
    "B2": "sounds/cello/357913__mtg__cello-b2.wav",
    "B3": "sounds/cello/357925__mtg__cello-b3.wav",
    "C2": "sounds/cello/357902__mtg__cello-c2.wav",
    "C#2": "sounds/cello/357903__mtg__cello-c2.wav",
    "C3": "sounds/cello/357914__mtg__cello-c3.wav",
    "C#3": "sounds/cello/357915__mtg__cello-c3.wav",
    "C4": "sounds/cello/357926__mtg__cello-c4.wav",
    "C#4": "sounds/cello/357927__mtg__cello-c4.wav",
    "D2": "sounds/cello/357904__mtg__cello-d2.wav",
    "D#2": "sounds/cello/357905__mtg__cello-d2.wav",
    "D3": "sounds/cello/357916__mtg__cello-d3.wav",
    "D#3": "sounds/cello/357917__mtg__cello-d3.wav",
    "D4": "sounds/cello/357928__mtg__cello-d4.wav",
    "D#4": "sounds/cello/357929__mtg__cello-d4.wav",
    "E2": "sounds/cello/357906__mtg__cello-e2.wav",
    "E3": "sounds/cello/357918__mtg__cello-e3.wav",
    "E4": "sounds/cello/357930__mtg__cello-e4.wav",
    "F2": "sounds/cello/357907__mtg__cello-f2.wav",
    "F#2": "sounds/cello/357908__mtg__cello-f2.wav",
    "F3": "sounds/cello/357919__mtg__cello-f3.wav",
    "F#3": "sounds/cello/357920__mtg__cello-f3.wav",
    "F4": "sounds/cello/357931__mtg__cello-f4.wav",
    "F#4": "sounds/cello/357932__mtg__cello-f4.wav",
    "G2": "sounds/cello/357909__mtg__cello-g2.wav",
    "G#2": "sounds/cello/357910__mtg__cello-g2.wav",
    "G3": "sounds/cello/357921__mtg__cello-g3.wav",
    "G#3": "sounds/cello/357922__mtg__cello-g3.wav",
    "G4": "sounds/cello/357933__mtg__cello-g4.wav",
    "G#4": "sounds/cello/357934__mtg__cello-g4.wav",
}

// Use the nearest recorded violin note for intervening scale degrees.
const violinRoots = {
    G3:'A3', B3:'C4', D4:'C4', F4:'E4', B4:'C5', D5:'C5', F5:'E5'
}

// Median offsets measured in the sustained portion of these recordings.
const violinCents = { A4:12, E5:15 }


const bowedHarmonics = [0,1,.65,.52,.45,.28,.22,.15,.13,.09]
const instruments = {
    Cello: {
        clef:'bass', range:'C2 D2 E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4 D4 E4 F4 G4',
        positions:positions.Cello, bowed:true, harmonics:bowedHarmonics,
        files:celloFiles, cents:{E4:22},
        warmup:['A3 D4','D3','D3 A3','A2','G2 C3','G2']
    },
    Piano: {
        clef:'treble', range:'C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5',
        positions:positions.Piano, harmonics:[0,1,.35,.15,.04,.05], decay:1.5,
        warmup:['C4 D4 E4 F4','G4 E4','F4 E4 D4 C4','D4 G4','E4 D4','C4']
    },
    Guitar: {
        clef:'treble', octave:1, range:[...guitarPositions.keys()].join(' '),
        positions:positions.Guitar, harmonics:[0,1,.7,.25,.08,.14], decay:3,
        details:'Standard tuning',
        warmup:['E2 A2','D3 G3','B3 E4','E4 B3 G3 D3','A2 B2','E2']
    },
    Violin: {
        clef:'treble', range:'G3 A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5',
        positions:positions.Violin, bowed:true, harmonics:bowedHarmonics,
        roots:violinRoots, cents:violinCents,
        warmup:['G3 D4','A4 E5','E5 D5 C5 B4','A4 E4','D4 A3','G3']
    }
}

function staffKey(instrument, name) {
    return name[0] + '/' + (Number(name[1]) + (instruments[instrument].octave ?? 0))
}
