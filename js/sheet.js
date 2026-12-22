const byId = id => document.getElementById(id)
const instrument = byId('instrument'), exercise = byId('sheets'), count = byId('measureCount')
const output = byId('output'), message = byId('status'), tempo = byId('tempo')
const progressText = byId('progress')
const countdown = byId('countdown'), labelsButton = byId('labels')
const play = byId('playSheetButton'), record = byId('recordButton'), stopButton = byId('stopButton')
let currentInstrument, pools, currentExercise, bars, names, denominators, take, analysis, graphics
let active = -1, showNames = false

let randomCount = count.value

function generate() {
    previewId++
    voice?.stop()
    active = -1
    take = null
    analysis = null
    message.textContent = ''
    currentExercise = pools[exercise.value]
    const {bars:pool, fixed} = currentExercise
    count.value = fixed ? pool.length : randomCount
    controls(false)
    bars = fixed ? pool : generateBars(pool, Number(count.value))
    const notes = bars.flat()
    names = notes.map(note => note.name)
    denominators = notes.map(note => note.denominator)
    byId('title').textContent = exercise.value
    const details = [instrument.value, bars.length + ' measures', '4/4 time', instruments[instrument.value].details]
    byId('details').textContent = details.filter(Boolean).join(' · ')
    draw()
}

function controls(busy) {
    instrument.disabled = exercise.disabled = countdown.disabled = tempo.disabled = busy
    byId('generateSheetButton').disabled = count.disabled = busy || currentExercise.fixed
    play.parentElement.classList.toggle('busy', busy)
    byId('rhythm').disabled = busy
    byId('lengths').disabled = busy || !instruments[instrument.value].bowed
    stopButton.hidden = !busy
}

function changeInstrument() {
    if (!instrument.value) instrument.selectedIndex = 0
    currentInstrument = instrument.value
    const part = instruments[currentInstrument]
    byId('lengths').closest('label').hidden = !part.bowed
    const previous = exercise.value
    pools = exercises(currentInstrument)
    exercise.replaceChildren(...Object.keys(pools).map(name => new Option(name,name)))
    exercise.value = pools[previous] ? previous : Object.keys(part.positions)[0]
    generate()
}

function reviewTake() {
    if (!take) return
    analysis = analyze(names, take.events, {
        bpm: take.bpm,
        denominators,
        rhythm: byId('rhythm').checked,
        lengths: instruments[instrument.value].bowed && byId('lengths').checked
    })
    const tally = type => analysis.results.filter(r => r === type).length
    const summary = [tally('In tune') + ' of ' + names.length + ' in tune']
    for (const type of ['Flat','Sharp','Wrong','Missed']) {
        if (tally(type)) summary.push(tally(type) + ' ' + type.toLowerCase())
    }
    if (analysis.extra) summary.push(analysis.extra + ' extra')
    if (instruments[instrument.value].bowed) {
        summary.push(...fingerTendencies(names, analysis.results, currentExercise.fingering))
    }
    message.textContent = summary.join(' · ')
    for (const [grades, title, good] of [
        [analysis.rhythm, 'Rhythm', 'On time'],
        [analysis.lengths, 'Note lengths', 'Good']
    ]) {
        if (!grades) continue
        const total = grades.filter(Boolean).length
        const correct = grades.filter(g => g === good).length
        const line = document.createElement('div')
        line.textContent = title + ' at ' + take.bpm + ' BPM · ' +
            (total ? correct + ' of ' + total + ' correct' : 'Too few notes to assess')
        message.append(line)
    }
    draw()
}

for (const name of Object.keys(instruments)) instrument.add(new Option(name,name))
instrument.onchange = changeInstrument
exercise.onchange = byId('generateSheetButton').onclick = generate
count.onchange = () => {
    randomCount = count.value
    generate()
}
byId('help').onclick = () => document.querySelector('dialog').showModal()
labelsButton.onclick = () => {
    showNames = !showNames
    updateLabels()
    highlight()
}
function updateLabels() {
    labelsButton.setAttribute('aria-pressed',showNames)
    labelsButton.textContent = showNames ? 'Hide note names' : 'Show note names'
}
tempo.onchange = () => tempo.value = Math.max(40, Math.min(160, Math.round(tempo.valueAsNumber || 72)))
byId('rhythm').onchange = byId('lengths').onchange = reviewTake
play.onclick = () => startSession(false)
record.onclick = () => startSession(true)
stopButton.onclick = stopSession
window.addEventListener('pagehide', stopSession)
// A browser may restore form state after the initial scripts have run.
window.addEventListener('pageshow', () => {
    if (session || !pools) return
    if (pools[exercise.value] !== currentExercise || currentInstrument !== instrument.value) {
        changeInstrument()
    } else {
        controls(false)
    }
})
changeInstrument()
let lastWidth = output.clientWidth
new ResizeObserver(() => {
    if (lastWidth !== output.clientWidth) {
        lastWidth = output.clientWidth
        // Rendering changes the observed height. Finish the resize cycle first.
        requestAnimationFrame(draw)
    }
}).observe(output)
