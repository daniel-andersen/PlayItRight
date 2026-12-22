const samples = new Map()
const loading = new Map()
let context, voice

async function ready() {
    context ??= new AudioContext()
    await context.resume()
}

function sampleSource(instrumentName, name) {
    const part = instruments[instrumentName]
    const root = part.roots?.[name] ?? name
    const correction = part.cents?.[root] ?? 0
    return {
        url: part.files?.[root] ?? 'sounds/' + instrumentName.toLowerCase() + '/' + root + '.mp3',
        rate: frequency(name) / frequency(root) * 2 ** (-correction / 1200)
    }
}

async function decodeSample(url) {
    const response = await fetch(url)
    if (!response.ok) throw new Error('Sample unavailable: ' + url)
    const buffer = await context.decodeAudioData(await response.arrayBuffer())
    if (url.endsWith('.wav')) return {buffer, level:.8, offset:0}

    // Skip encoder padding while retaining a few milliseconds of attack.
    // Balance the first half-second against the quieter cello recordings.
    const data = buffer.getChannelData(0)
    const onset = data.findIndex(x => Math.abs(x) > .008)
    const offset = Math.max(0, onset / buffer.sampleRate - .004)
    const length = Math.min(data.length, Math.floor(buffer.sampleRate / 2))
    let energy = 0
    for (let i=0; i<length; i++) energy += data[i] * data[i]
    const level = Math.min(.8, .045 / Math.sqrt(energy / length))
    return {buffer, level, offset}
}

function loadSample(name) {
    const {url} = sampleSource(instrument.value, name)
    // Share an in-flight decode across notes that use the same recording.
    if (samples.has(url)) return
    if (!loading.has(url)) {
        const pending = decodeSample(url).then(sample => {
            samples.set(url, sample)
        }).catch(() => {
            // Use synthesis for this attempt and retry next time.
        }).finally(() => {
            loading.delete(url)
        })
        loading.set(url, pending)
    }
    return loading.get(url)
}

function sound(name, duration) {
    voice?.stop()
    const {url, rate} = sampleSource(instrument.value, name)
    const sample = samples.get(url)
    const gain = context.createGain()
    gain.connect(context.destination)
    const now = context.currentTime
    const {bowed, decay, harmonics} = instruments[instrument.value]
    const level = sample?.level ?? .16
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(level, now + (sample ? .002 : bowed ? .04 : .005))
    if (!sample && !bowed) {
        gain.gain.exponentialRampToValueAtTime(level * Math.exp(-decay * duration * .88), now + duration * .88)
    } else {
        gain.gain.setValueAtTime(level, now + duration * .88)
    }
    gain.gain.linearRampToValueAtTime(0, now + duration)
    if (sample) {
        voice = context.createBufferSource()
        voice.buffer = sample.buffer
        voice.playbackRate.value = rate
        voice.start(now, sample.offset)
    } else {
        voice = context.createOscillator()
        voice.setPeriodicWave(context.createPeriodicWave(new Float32Array(harmonics.length), harmonics))
        voice.frequency.value = frequency(name)
        voice.start(now)
    }
    voice.connect(gain)
    voice.stop(now + duration)
}
