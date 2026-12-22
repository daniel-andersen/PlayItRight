// This page supplies the selection normally provided by sheet.js.
const instrument = {value:''}
const sampleRate = 48000
const frames = ms => Math.round(ms * sampleRate / 1000)
const tempos = [60,90,120]
const scenarios = ['Clean','Mixed','Substitutions','Semitone','Timing','Moderate','Detuned']
const progressText = document.getElementById('progress')
const button = document.getElementById('run')

// Fixed passages from Mixed practice. Pool edits must not change benchmark inputs.
const mixedPassages = {
    Cello: [
        'D2/4 E2/4 D2/2 A3/4 D3/4 E3/4 G3/4 A2/2 D2/4 F2/4 D2/4 E2/4 F2/8 E2/8 D2/8 C2/8',
        'G2/2 A2/4 G2/4 F2/4 C3/4 B2/4 G2/4 C3/4 F2/2 A2/4 G2/8 A2/8 B2/8 A2/8 G2/4 F2/4',
        'B2/4 C3/2 B2/4 F3/4 C4/4 B3/4 G3/4 E3/4 A2/4 C3/2 B2/4 C3/8 D3/8 C3/4 B2/8 A2/8',
    ],
    Piano: [
        'F4/4 G4/4 A4/4 B4/8 C5/8 F4/4 A4/4 G4/2 D5/4 E5/2 G5/4 C4/8 D4/8 E4/8 F4/8 G4/4 A4/4',
        'B4/8 C5/8 D5/4 E5/4 F5/4 B4/2 D5/4 C5/4 D5/4 C5/4 D5/4 B4/4 E4/8 F4/8 G4/8 A4/8 B4/4 C5/4',
        'A4/4 F4/4 D4/4 A4/4 D5/4 F5/2 E5/4 E4/4 F4/4 E4/4 G4/4 A4/8 B4/8 C5/8 D5/8 E5/4 F5/4',
    ],
    Guitar: [
        'B2/4 D3/4 B2/4 C3/4 D4/4 G4/4 D4/2 E3/4 A3/4 E3/4 G3/8 E3/8 B2/4 E3/8 B2/8 F3/4 B2/8 G3/8',
        'B3/4 D4/4 B3/4 C4/4 G3/4 F3/4 D3/4 G3/4 A3/8 D4/8 A3/4 C4/4 A3/4 D3/4 G3/4 D3/8 A3/8 D3/8 B3/8',
        'B2/2 F2/4 B2/4 G4/4 F4/4 D4/4 G4/4 C4/4 F4/8 C4/8 E4/4 C4/4 G3/8 C4/8 G3/8 D4/8 G3/4 E4/4',
    ],
    Violin: [
        'A4/2 E4/4 G4/4 D5/4 E5/4 D5/4 G5/4 F4/4 G4/4 A4/4 B4/8 F4/8 F5/4 C5/8 D5/8 B4/4 E5/8 C5/8',
        'C5/4 G4/2 B4/4 A4/4 E4/4 F4/4 G4/4 B4/8 C5/8 D5/4 E5/4 B4/4 A5/4 E5/4 F5/8 D5/8 G5/8 E5/8',
        'E5/4 B4/4 D5/2 A5/4 E5/4 F5/4 G5/4 D5/4 E5/8 F5/8 G5/4 D5/4 B3/8 E4/8 D4/8 F4/8 C4/4 E4/4',
    ],
}

// Ground truth comes from the scheduled score, never from detected frequencies.
function makeTake(range, scenario, round) {
    const bpm = tempos[round]
    const names = round === 1 ? [...range].reverse() : [...range]
    let tokens = names.map((name,i) => name + '/' + (scenario === 'Clean' ? [4,8,2][(i+round)%3] : 4))
    if (scenario === 'Mixed') {
        tokens = mixedPassages[instrument.value][round].split(' ')
    }
    return tokens.map((token,i) => {
        const [name, value] = token.split('/')
        const denominator = Number(value)
        const duration = 240000 / (bpm * denominator)
        const note = {name, played:name, denominator, duration, interval:duration,
            cents:0, results:'In tune', lengths:'Good', next:'On time'}
        if (scenario === 'Substitutions' && (i+round)%3 === 0) {
            // Use another real recording, distinct from both neighbors.
            note.played = names[(i+4)%names.length]
            note.results = 'Wrong'
        }
        if (scenario === 'Semitone' && (i+round)%3 === 0) {
            note.cents = (i+round)%2 ? 100 : -100
            note.results = 'Wrong'
        }
        if (scenario === 'Detuned') {
            note.cents = (i+round)%2 ? 35 : -35
            note.results = note.cents > 0 ? 'Sharp' : 'Flat'
        }
        if (scenario === 'Moderate') {
            const [hold, spacing, length, next] = [
                [.65,1,'Short','On time'],
                [1,1.24,'Good','Late'],
                [.65,.76,'Short','Early'],
                [1.35,1.4,'Long','Late'],
                [1,1,'Good','On time']
            ][(i+round)%5]
            note.duration *= hold
            note.interval *= spacing
            note.lengths = length
            note.next = next
        }
        if (scenario === 'Timing') {
            // Each onset interval must accommodate the preceding note.
            // Include short holds with on-time starts and late starts after good holds.
            const [hold, spacing, length, next] = [
                [.55,1,'Short','On time'],
                [1,1.4,'Good','Late'],
                [.55,.65,'Short','Early'],
                [1.5,1.6,'Long','Late'],
                [1,1,'Good','On time']
            ][(i+round)%5]
            note.duration *= hold
            note.interval *= spacing
            note.lengths = length
            note.next = next
        }
        return note
    })
}

async function render(take) {
    let time = 150
    const waveform = new Float32Array(frames(400 + take.reduce((sum,n) => sum+n.interval,0)))
    for (const note of take) {
        // Use the real sample selection, gain envelope and transposition.
        context = new OfflineAudioContext(1,frames(note.duration),sampleRate)
        voice = null
        await loadSample(note.played)
        sound(note.played,note.duration/1000)
        if (!(voice instanceof AudioBufferSourceNode)) throw Error('Missing recording for '+note.played)
        voice.detune.value = note.cents
        const audio = await context.startRendering()
        waveform.set(audio.getChannelData(0),frames(time))
        time += note.interval
    }
    return waveform
}

function detect(take, waveform, bpm) {
    // One uninterrupted stream. The detector receives no note boundaries.
    const events = []
    const size = 2 ** Math.ceil(Math.log2(sampleRate * .04))
    for (let end=frames(48); end<=waveform.length; end+=frames(24)) {
        const hz = pitch(waveform.subarray(end-size,end),sampleRate)
        collect(events,hz,1000*end/sampleRate)
    }
    return analyze(take.map(n=>n.name), events, {
        bpm, denominators:take.map(n=>n.denominator), rhythm:true, lengths:true
    })
}

function compare(take, report, scenario, bpm) {
    const rows = []
    take.forEach((note,i) => {
        for (const field of ['results','rhythm','lengths']) {
            const expected = field === 'rhythm' ? take[i-1]?.next : note[field]
            if (!expected) continue // No interval precedes the first note.
            const actual = report[field][i] ?? 'Ungraded'
            rows.push({instrument:instrument.value, scenario,bpm,number:i+1,
                note:note.name+'/'+note.denominator, played:note.played,cents:note.cents,field,expected,actual,ok:actual===expected})
        }
    })
    return rows
}

function table(id,headers,rows) {
    const element = document.createElement('table')
    for (const [i,row] of [headers,...rows].entries()) {
        const tr = element.insertRow()
        for (const value of row) {
            const cell = document.createElement(i ? 'td' : 'th')
            cell.textContent = value
            tr.append(cell)
        }
    }
    document.getElementById(id).replaceChildren(element)
}

function display(rows) {
    const categories = ['In tune','Wrong','Flat','Sharp','On time','Early','Late','Good','Short','Long']
    table('summary',['Instrument',...categories],Object.keys(instruments).map(name => {
        const part = rows.filter(r=>r.instrument===name)
        return [name,...categories.map(label=>{
            const group = part.filter(r=>r.expected===label)
            return group.filter(r=>r.ok).length+'/'+group.length
        })]
    }))
    table('failures',['Instrument','Test','BPM','#','Score','Sample','Shift (¢)','Expected','Detected'],
        rows.filter(r=>!r.ok).map(r=>[r.instrument,r.scenario,r.bpm,r.number,r.note,r.played,r.cents,r.expected,r.actual]))
}

async function benchmark() {
    button.disabled = true
    const rows = [], takes = []
    try {
        for (const [name,part] of Object.entries(instruments)) {
            instrument.value = name
            for (const scenario of scenarios) {
                for (const [round,bpm] of tempos.entries()) {
                    progressText.textContent = name+' · '+scenario+' · '+bpm+' BPM'
                    const take = makeTake(part.range.split(' '),scenario,round)
                    const report = detect(take,await render(take),bpm)
                    rows.push(...compare(take,report,scenario,bpm))
                    takes.push({name,scenario,bpm,extra:report.extra,repeats:report.repeats??0})
                }
            }
        }
        display(rows)
        progressText.textContent = takes.length+' takes complete. Good means correct note length.'
        return {rows,takes}
    } finally {
        button.disabled = false
    }
}
button.onclick = () => benchmark().catch(error => { progressText.textContent = error.message })
