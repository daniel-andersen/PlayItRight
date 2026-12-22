function draw() {
    const { Renderer, Stave, StaveNote, Formatter, Beam, Barline } = Vex.Flow
    const width = Math.max(240, Math.floor(output.clientWidth))
    const perLine = Math.max(1, Math.min(4, Math.floor(width / (bars.some(b => b.length > 5) ? 250 : 208))))
    const rows = Math.ceil(bars.length / perLine)
    const timing = [
        ['Rhythm', analysis?.rhythm, 'On time'],
        ['Length', analysis?.lengths, 'Good']
    ].filter(([,grades]) => grades)
    const {clef, octave} = instruments[instrument.value]
    const showFingering = Boolean(currentExercise.fingering)
    const rowHeight = 150 + 21 * (timing.length + Number(showFingering))
    const height = rows * rowHeight
    output.replaceChildren()
    const renderer = new Renderer(output, Renderer.Backends.SVG)
    renderer.resize(width, height)
    const ctx = renderer.getContext()
    const svg = output.querySelector('svg')
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height)
    let index = 0
    const labels = []
    bars.forEach((bar, i) => {
        const col = i % perLine
        const y = Math.floor(i / perLine) * rowHeight
        const lead = y && !timing.length ? 40 : 70
        const span = (width - lead - 6) / Math.min(perLine, bars.length - i + col)
        const stave = new Stave(3 + col * span + (col ? lead : 0), y, span + (col ? 0 : lead))
        if (!col) stave.addClef(clef, 'default', octave ? '8vb' : undefined)
        if (!i) stave.addTimeSignature('4/4')
        if (i === bars.length-1) stave.setEndBarType(Barline.type.END)
        stave.setContext(ctx).draw()
        ctx.setFont('Arial', 11).setFillStyle('#907d70').fillText(String(i+1), stave.getX()+3, y+21)
        ctx.setFillStyle('#28231f')
        const notes = bar.map(({name, denominator}) => new StaveNote({
            clef, keys:[staffKey(instrument.value, name)], duration:String(denominator), auto_stem:true
        }))
        const beams = Beam.generateBeams(notes)
        Formatter.FormatAndDraw(ctx, stave, notes)
        beams.forEach(beam => beam.setContext(ctx).draw())
        for (const note of notes) {
            const position = index++
            const group = note.getSVGElement()
            const label = document.createElementNS(svg.namespaceURI, 'text')
            label.setAttribute('x', note.getAbsoluteX()+6)
            label.setAttribute('y', y+140)
            label.setAttribute('text-anchor','middle')
            label.setAttribute('font-size','13')
            svg.append(label)
            let fingering
            if (showFingering) {
                fingering = label.cloneNode()
                fingering.setAttribute('y', y+159)
                fingering.setAttribute('font-size','12')
                fingering.setAttribute('fill','#765748')
                svg.append(fingering)
            }
            timing.forEach(([title, grades, good], row) => {
                const grade = grades[position]
                const mark = label.cloneNode()
                mark.setAttribute('class','timing-mark')
                mark.setAttribute('y', y+161+21*(row+Number(showFingering)))
                const compact = span / bar.length < 50
                mark.textContent = !grade ? '–' : grade === good ? '✓' : compact ? grade[0] : grade
                mark.setAttribute('fill', !grade ? '#907d70' : grade === good ? '#287453' : '#a23530')
                svg.append(mark)
                if (!col && note === notes[0]) {
                    const heading = mark.cloneNode()
                    heading.setAttribute('x', 0)
                    heading.setAttribute('text-anchor','start')
                    heading.setAttribute('fill','#716861')
                    heading.textContent = title
                    svg.append(heading)
                }
            })
            labels.push({group, label, fingering, compact:span / bar.length < 50})
            group.setAttribute('pointer-events','bounding-box')
            group.onclick = () => preview(position)
        }
    })
    graphics = labels
    highlight()
}

function highlight() {
    const map = currentExercise.fingering
    const symbols = {'In tune':'✓', Flat:'↓', Sharp:'↑', Wrong:'×', Missed:'–'}
    graphics.forEach(({group,label,fingering,compact}, i) => {
        const result = session ? null : analysis?.results[i]
        const color = i === active ? '#ac5520' : result === 'In tune' ? '#287453' :
            result ? '#a23530' : '#28231f'
        group.setAttribute('fill', color)
        group.setAttribute('stroke', color)
        label.setAttribute('fill',color)
        const showName = showNames || i === active
        label.textContent = showName ? names[i] : compact && result ? symbols[result] : result || ''
        let position
        if (fingering) {
            const {string, fret, finger} = map.get(names[i])
            let hint
            if (fret !== undefined) {
                hint = String.fromCodePoint(0x245f + string) + ' ' + fret
                position = 'string ' + string + ', fret ' + fret
            } else {
                hint = string ? string + '·' + finger : finger
                position = (string ? string + ' string, ' : '') + (finger ? 'finger ' + finger : 'open')
            }
            fingering.textContent = showName ? hint : ''
        }
        group.setAttribute('aria-label', [names[i],position,result,analysis?.rhythm?.[i],analysis?.lengths?.[i]].filter(Boolean).join(' '))
    })
}
