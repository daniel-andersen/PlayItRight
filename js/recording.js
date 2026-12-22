async function prepareMicrophone(run) {
    const stream = await navigator.mediaDevices.getUserMedia({
        audio: {echoCancellation:false, noiseSuppression:false, autoGainControl:false}
    })
    if (session !== run) {
        stream.getTracks().forEach(track => track.stop())
        return
    }
    run.stream = stream
    stream.getAudioTracks()[0].onended = () => {
        if (session === run) stopSession()
    }
}

function listen(run) {
    progressText.textContent = 'Listening…'
    run.bpm = Number(tempo.value)
    run.events = []
    const analyzer = context.createAnalyser()
    analyzer.fftSize = 2 ** Math.ceil(Math.log2(context.sampleRate * .04))
    const frame = new Float32Array(analyzer.fftSize)
    run.source = context.createMediaStreamSource(run.stream)
    run.source.connect(analyzer)
    function sample() {
        analyzer.getFloatTimeDomainData(frame)
        collect(run.events, pitch(frame, context.sampleRate), performance.now())
        run.timer = setTimeout(sample, 24)
    }
    sample()
}
