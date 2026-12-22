let session

function stopSession() {
    if (!session) return
    clearTimeout(session.timer)
    session.stream?.getTracks().forEach(track => track.stop())
    session.source?.disconnect()
    voice?.stop()
    active = -1
    progressText.textContent = ''
    const {events, bpm} = session
    session = null
    controls(false)
    if (events) {
        take = {events, bpm}
        showNames = false
        updateLabels()
        reviewTake()
    } else {
        highlight()
    }
}

async function startSession(recording) {
    const run = session = {}
    controls(true)
    previewId++
    voice?.stop()
    active = -1
    highlight()
    progressText.textContent = recording ? 'Allow mic…' : 'Loading…'
    try {
        await ready()
        if (session !== run) return
        if (recording) {
            await prepareMicrophone(run)
        } else {
            await Promise.all([...new Set(names)].map(loadSample))
        }
        if (session !== run) return
        let seconds = Number(countdown.value)
        function tick() {
            if (seconds > 0) {
                progressText.textContent = 'Starting in ' + seconds-- + '…'
                run.timer = setTimeout(tick, 1000)
            } else if (recording) listen(run)
            else playback(run)
        }
        tick()
    } catch (error) {
        if (session !== run) return
        stopSession()
        message.textContent = recording ? 'Microphone unavailable. Check permissions and use HTTPS or localhost.' : 'Unable to start audio.'
    }
}
