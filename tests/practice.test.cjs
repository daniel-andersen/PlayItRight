const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')
const root = path.join(__dirname, '..')
const sources = ['instruments', 'random-measures', 'analyzer', 'sounds'].map(file =>
    fs.readFileSync(path.join(root, 'js', file + '.js'), 'utf8'))
const {instruments, positions, fingerTendencies, staffKey, exercises, generateBars, frequency, pitch, collect, analyze, sampleSource} =
    vm.runInThisContext(sources.join('\n') + '\n;({instruments, positions, fingerTendencies, staffKey, exercises, generateBars, frequency, pitch, collect, analyze, sampleSource})')

test('each exercise fits its instrument and every measure fills 4/4', () => {
    for (const [instrument, {range}] of Object.entries(instruments)) {
        for (const [title, {bars:pool, fixed}] of Object.entries(exercises(instrument))) {
            for (const bar of pool) {
                let beats = 0
                for (const {name, denominator} of bar) {
                    assert.ok(range.split(' ').includes(name), instrument + ' ' + name)
                    beats += 4 / denominator
                }
                assert.equal(beats, 4)
            }
            assert.equal(fixed,title==='Warmup')
            if (!fixed) {
                assert.equal(new Set(pool.map(bar => JSON.stringify(bar))).size,pool.length)
                const bars = generateBars(pool,32)
                assert.equal(new Set(bars.map(b => JSON.stringify(b))).size,32)
            }
        }
    }
})

test('silence, low and high pitches at different sample rates', () => {
    assert.equal(pitch(new Float32Array(2048),48000),null)
    for (const rate of [44100,48000,96000]) {
        for (const hz of [65.406,110,440,880]) {
            const frame = Float32Array.from({length:rate > 48000 ? 4096 : 2048},
                (_,i) => .3 * Math.sin(2*Math.PI*hz*i/rate))
            assert.ok(Math.abs(1200*Math.log2(pitch(frame,rate)/hz)) < 2)
        }
    }
})

test('bundled 48 kHz mono cello recordings including decays', () => {
    for (const name of instruments.Cello.range.split(' ')) {
        const wav = fs.readFileSync(path.join(root,sampleSource('Cello',name).url))
        const start = wav.indexOf('data') + 8
        const source = new Int16Array(wav.buffer,wav.byteOffset+start,wav.readUInt32LE(start-4)/2)
        const {rate} = sampleSource('Cello',name)
        const data = Float32Array.from({length:Math.floor(source.length/rate)},(_,i)=>source[Math.floor(i*rate)]/32768)
        const events = []
        for (let i=0; i+2048<data.length; i+=1200) {
            collect(events, pitch(data.subarray(i,i+2048),48000), i/48)
        }
        assert.deepEqual(analyze([name],events), {results:['In tune'], extra:0}, name)
    }
})

function event(name, cents=0) {
    return {start:0,end:120,values:Array(5).fill(frequency(name) * 2 ** (cents/1200))}
}
test('median and a consistent 20 cent threshold', () => {
    const low = event('C2',-34)
    low.values[0] = frequency('C2')
    assert.deepEqual(analyze(['C2','A5','C4'],[low,event('A5',20),event('C4',21)]).results,
        ['Flat','In tune','Sharp'])
})
test('substitutions, omissions, extras, noise and separated repetitions', () => {
    const a=event('A3'), b=event('B3'), c=event('C4')
    assert.deepEqual(analyze(['A3','B3','C4'],[a,c,c]).results,['In tune','Wrong','In tune'])
    assert.deepEqual(analyze(['A3','C4'],[a,b,c]).extra,1)
    assert.deepEqual(analyze(['A3','A3'],[a,{...a,end:30}]).results,['In tune','Missed'])
    const events = []
    for (const t of [0,30,60,90,250,280,310,340]) collect(events,220,t)
    assert.deepEqual(analyze(['A3','A3'],events).results,['In tune','In tune'])
    assert.deepEqual(analyze(['A3'],[]).results,['Missed'])
})

function timed(name,start,duration,cents=0) {
    return {...event(name,cents), start, end:start+duration}
}
const timing = {bpm:120, denominators:[4,4,4,4], rhythm:true, lengths:true}

test('skipping and replaying preserves later matches and resets rhythm locally', () => {
    const names = ['A3','B3','C4','D4']
    const played = ['A3','A3','C4','D4'].map((name,i) => timed(name,i*500,450))
    const report = analyze(names,played,timing)
    assert.deepEqual(report.results,['In tune','Missed','In tune','In tune'])
    assert.equal(report.repeats,1)
    assert.equal(report.extra,0)
    assert.deepEqual(report.rhythm,[null,null,null,'On time'])
    assert.deepEqual(report.lengths,['Good',null,'Good','Good'])
    const shifted = analyze(names, ['B3','C4','C4','D4'].map(n=>event(n)))
    assert.deepEqual(shifted.results,['Missed','In tune','In tune','In tune'])
    assert.equal(shifted.extra,0)
    const retry = analyze(names, ['A3','B3','B3','C4','D4'].map((n,i)=>timed(n,i*500,450)), timing)
    assert.deepEqual(retry.results,Array(4).fill('In tune'))
    assert.deepEqual(retry.rhythm,[null,'On time',null,'On time'])
    assert.equal(retry.extra,0)
})

test('prioritizes the best pitch sequence across a restart and an improved retry', () => {
    const notes = ['A3','B3','C4','D4']
    const restart = ['A3','B3','A3','B3','C4','D4'].map(n=>event(n))
    assert.deepEqual(analyze(notes,restart).results,Array(4).fill('In tune'))
    const retry = [event('A3',33),event('A3'),event('B3')]
    assert.equal(analyze(notes.slice(0,2),retry).extra,0)
    assert.deepEqual(analyze(notes.slice(0,2),retry).results,['In tune','In tune'])
    const shift = ['B3','C4','D4','E4'].map(n=>event(n))
    assert.deepEqual(analyze(notes,shift).results,['Missed','In tune','In tune','In tune'])
})

test('onsets and held lengths are independent, optional and never affect pitch', () => {
    const names = ['A3','B3','C4','D4']
    const events = [timed('A3',3200,200), timed('B3',3700,700),
        timed('C4',4500,300), timed('D4',4840,500)]
    const pitchOnly = analyze(names,events)
    assert.deepEqual(pitchOnly,{results:Array(4).fill('In tune'),extra:0})
    for (const rhythm of [false,true]) for (const lengths of [false,true]) {
        const report = analyze(names,events,{...timing,rhythm,lengths})
        assert.deepEqual(report.results,pitchOnly.results)
        assert.deepEqual(report.rhythm,rhythm ? [null,'On time','Late','Early'] : undefined)
        assert.deepEqual(report.lengths,lengths ? ['Short','Long','Short','Good'] : undefined)
    }
})

test('written durations scale with tempo and the last note is assessed', () => {
    const names = ['A3','B3','C4','D4']
    for (const bpm of [60,120,160]) {
        let start = 1700
        const denominators = [1,2,8,4]
        const events = names.map((name,i) => {
            const duration = 240000/(denominators[i]*bpm)
            const note = timed(name,start,duration*.9)
            start += duration
            return note
        })
        const report = analyze(names,events,{...timing,bpm,denominators})
        assert.deepEqual(report.rhythm,[null,'On time','On time','On time'])
        assert.deepEqual(report.lengths,Array(4).fill('Good'))
    }
    const empty = analyze(names,[],timing)
    assert.deepEqual(empty.rhythm,Array(4).fill(null))
    assert.deepEqual(empty.lengths,Array(4).fill(null))
})

test('all sounding pitches fit practice registers and transpose only on guitar', () => {
    const bounds = {Cello:[36,67], Piano:[60,79], Guitar:[40,67], Violin:[55,81]}
    const openMidi = [64,59,55,50,45,40] // high E to low E
    for (const [instrument,[low,high]] of Object.entries(bounds)) {
        const pitches = new Set()
        for (const [title,{bars,fingering}] of Object.entries(exercises(instrument))) {
            for (const {name} of bars.flat()) {
                const midi = Math.round(69 + 12*Math.log2(frequency(name)/440))
                assert.ok(midi >= low && midi <= high, instrument + ' ' + name)
                pitches.add(midi)
                const written = staffKey(instrument,name).replace('/','')
                assert.equal(written[0],name[0])
                assert.equal(Number(written[1]), Number(name[1]) + (instrument === 'Guitar' ? 1 : 0))
                if (instrument === 'Guitar') {
                    const {string,fret} = fingering.get(name)
                    const first = {'Third position':3,'Fifth position':5}[title] ?? 0
                    assert.ok(fret >= first && fret <= first+3)
                    assert.equal(openMidi[string-1]+fret,midi)
                    if (title === 'Open strings') assert.equal(fret,0)
                }
            }
        }
        assert.equal(Math.min(...pitches),low)
        assert.equal(Math.max(...pitches),high)
    }
})

test('each practice pitch has a local recording and a bounded playback rate', () => {
    const urls = new Set()
    for (const [instrument, {range}] of Object.entries(instruments)) {
        for (const name of range.split(' ')) {
            const {url, rate} = sampleSource(instrument,name)
            assert.ok(fs.statSync(path.join(root,url)).size > 10000, url)
            if (instrument === 'Violin') {
                const source = path.basename(url,'.mp3')
                const cents = 1200 * Math.log2(frequency(source)*rate/frequency(name))
                assert.ok(Math.abs(cents) <= 16 && Math.abs(1200*Math.log2(rate)) <= 201)
            } else if (instrument === 'Cello' && name === 'E4') {
                assert.ok(Math.abs(1200*Math.log2(rate)+22) < .01)
            } else assert.equal(rate,1)
            urls.add(url)
        }
    }
    assert.equal(urls.size,19+17+12+9)
})

test('fixed warmups, position fingerings and instrument-specific pools', () => {
    const warmups = new Set()
    for (const instrument of Object.keys(instruments)) {
        const pools = exercises(instrument)
        assert.equal(pools.Warmup.bars.length,6)
        warmups.add(JSON.stringify(pools.Warmup.bars))
        assert.ok(!pools.Simple)
        assert.equal(Boolean(pools['Stepwise motion']),instrument==='Cello')
        for (const title of Object.keys(positions[instrument])) assert.ok(pools[title].bars.length >= 32)
        for (const [title,{bars,fingering:map}] of Object.entries(pools)) {
            if (!map) {
                assert.equal(instrument,'Piano')
                assert.equal(title,'Mixed practice')
                continue
            }
            const pitches = new Set(bars.flat().map(n=>n.name))
            for (const name of pitches) assert.ok(map.has(name), [instrument,title,name].join(' '))
            if (positions[instrument][title]) assert.deepEqual(pitches,new Set(map.keys()))
        }
    }
    assert.equal(warmups.size,4)
    const warmup = exercises('Cello').Warmup.bars.map(bar=>bar.map(n=>n.name+'/'+n.denominator))
    assert.deepEqual(warmup,[['A3/2','D4/2'],['D3/1'],['D3/2','A3/2'],['A2/1'],['G2/2','C3/2'],['G2/1']])
})

test('bowed position changes alter finger guidance for the same pitch', () => {
    const names=['D4','D4'], grades=['Flat','Flat']
    for (const [title,finger] of [['First position',4],['Third position',1]]) {
        const map=exercises('Cello')[title].fingering
        assert.deepEqual(fingerTendencies(names,grades,map),['Finger '+finger+' often flat'])
    }
    assert.deepEqual(exercises('Violin')['Fourth position'].fingering.get('E5'),{string:'A',finger:1})
})

test('position suggestions match the fingerboard and right-hand five-finger spans', () => {
    const semitones = (name,open) => Math.round(12*Math.log2(frequency(name)/frequency(open)))
    const celloOpen = {C:'C2',G:'G2',D:'D3',A:'A3'}
    for (const [i,map] of Object.values(positions.Cello).entries()) {
        for (const [note,{string,finger}] of map) {
            assert.equal(semitones(note,celloOpen[string]),finger ? [2,3,5,7][i]+finger-1 : 0)
        }
    }
    const scale = instruments.Violin.range.split(' ')
    const violinOpen = {G:'G3',D:'D4',A:'A4',E:'E5'}
    for (const [i,map] of Object.values(positions.Violin).entries()) {
        for (const [note,{string,finger}] of map) {
            assert.equal(scale.indexOf(note)-scale.indexOf(violinOpen[string]),finger ? finger+i : 0)
        }
    }
    const piano = instruments.Piano.range.split(' ')
    for (const [title,map] of Object.entries(positions.Piano)) {
        for (const [name,{finger}] of map) {
            assert.equal(piano.indexOf(name)-piano.indexOf(title[0]+'4'),finger-1)
        }
    }
})

test('menus lead with warmup and fundamentals, then positions, and finish with mixed practice', () => {
    for (const instrument of Object.keys(instruments)) {
        const titles = Object.keys(exercises(instrument))
        const intro = instrument === 'Piano' ? [] :
            [instrument === 'Guitar' ? 'Open strings' : 'First-finger intonation']
        const start = ['Warmup', ...intro, ...Object.keys(positions[instrument])]
        assert.deepEqual(titles.slice(0,start.length),start)
        assert.equal(titles.at(-1),'Mixed practice')
    }
})
