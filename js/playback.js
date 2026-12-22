let previewId = 0

async function preview(i) {
    if (session) return
    const id = ++previewId
    active = i
    highlight()
    await ready()
    if (id !== previewId) return
    await loadSample(names[i])
    if (id === previewId) sound(names[i], .85)
}

function playback(run) {
    progressText.textContent = 'Playing…'
    const beat = 60 / tempo.value
    let deadline = performance.now()
    function next() {
        if (++active === names.length) return stopSession()
        const duration = beat * 4 / denominators[active]
        sound(names[active], duration)
        highlight()
        const group = graphics[active].group
        const rect = group.getBoundingClientRect()
        if (rect.bottom > window.innerHeight - 45 || rect.top < 0) {
            group.scrollIntoView({block:'center'})
        }
        deadline += duration * 1000
        run.timer = setTimeout(next, Math.max(0, deadline - performance.now()))
    }
    next()
}
