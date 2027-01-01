    // Schematic of a generic MX-compatible spring switch, not a cutaway of a
    // claimed stock switch SKU. One optical system for all three PBT blends.
    // The full mould, socket and stem travel together; the spring is fixed to
    // the same 71.4px datum as the native Ply hold replay.
    function aulaSwitchDrawing(code) {
      const blend=aulaGroup(code), stock=aulaPBT[blend], wide=code==='Space'
      const name='f99-cut-'+code.replace(/[^A-Za-z0-9]/g,'')
      const tone=(s,b=0)=>'rgb('+stock.map(v=>Math.max(0,Math.min(255,Math.round(v*s+b)))).join(',')+')'
      const pitch=byCode.get(code)?.w || 1
      const L=wide?5:Math.max(12,21-(pitch-1)*6.8), R=102-L
      const dst=wide?-1.35:2.05, stabilized=pitch>=2
      const col=blend===2?'#f4f3ed':'#181b1e'
      const label=code==='NumpadAdd'?'+':aulaArrow[code]||aulaShort[code]||
        (aulaPairs[code]?aulaPairs[code].join(' '):
        /^Key[A-Z]$/.test(code)?code.slice(3):/^Numpad\d$/.test(code)?code.at(-1):shortKey(code))
      const glyph=wide?'':code==='LaunchApp2'
        ? '<g fill="none" stroke="'+col+'" stroke-width="1.15"><rect x="46.4" y="12.2" width="9.2" height="12" rx="1.4"/><path d="M48.5 16h5m-4.9 3.1h1m2.8 0h1m-4.8 2.4h1m2.8 0h1"/></g>'
        : '<text x="51" y="23.2" text-anchor="middle" fill="'+col+'" font-family="Geist,Arial,sans-serif" font-size="'+(label.length===1?14:label.length<5?11:8.5)+'" font-weight="620">'+esc(label)+'</text>'
      // Stabilized keys widen the section diagram. The stem, sockets and
      // stabilizer plungers remain attached to the cap during all replays.
      const guideBody=stabilized?[15,87].map(x=>
        '<path d="M'+(x-3.5)+' 52h7v19h-7z" fill="#404749" stroke="#828d8f" stroke-width=".8"/>').join(''):''
      const guideStem=stabilized?[15,87].map(x=>
        '<path d="M'+(x-1.6)+' 29h3.2v31h-3.2z" fill="#949fa1" stroke="#c4cece" stroke-width=".65"/>').join(''):''
      let coil=''
      for(let i=0;i<5;i++){
        const y=45+i*5.25
        coil+='<path d="M59.8 '+y+'Q57.4 '+(y+1.35)+' 43 '+(y+2.55)+'" stroke="#718286" stroke-width="1.25"/>'
        coil+='<path d="M43 '+(y+2.55)+'Q46 '+(y+4.08)+' 59.8 '+(y+5.25)+'" stroke="url(#'+name+'-wire)" stroke-width="1.95"/>'
      }
      return `<svg viewBox="0 0 102 83" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <defs>
          <linearGradient id="${name}-cap" x2=".28" y2="1" gradientUnits="objectBoundingBox">
            <stop stop-color="${tone(1.00,1)}"/><stop offset=".48" stop-color="${tone(.97)}"/>
            <stop offset=".82" stop-color="${tone(.84)}"/><stop offset="1" stop-color="${tone(.70)}"/>
          </linearGradient>
          <linearGradient id="${name}-wire"><stop stop-color="#81949b"/><stop offset=".28" stop-color="#f0f3f2"/><stop offset=".68" stop-color="#c1ccca"/><stop offset="1" stop-color="#8d9394"/></linearGradient>
          <linearGradient id="${name}-stem"><stop stop-color="#787f80"/><stop offset=".28" stop-color="#c2c8c6"/><stop offset=".53" stop-color="#9aa5a5"/><stop offset="1" stop-color="#687273"/></linearGradient>
        </defs>
        <path d="M9.5 77.1h83v3H9.5z" fill="#323c3d" stroke="#758283" stroke-width=".75"/>
        <path d="M17 81.8h68" stroke="#4a5355" stroke-width=".75"/>
        <path d="M35 78.4h10m12 0h10" stroke="#b89960" stroke-width=".75"/>
        <path d="M19.7 73.7h62.6v3.7H19.7z" fill="#373d3e" stroke="#8e9999" stroke-width=".8"/>
        <path d="M25 51h9.5V67q0 4.5 4.4 4.5h24.2q4.4 0 4.4-4.5V51H77v18.5h3v3.8H22v-3.8h3z" fill="#394245" stroke="#9aa7a7" stroke-width="1"/>
        <path d="M24.7 53h10.2m32.2 0h10.2M28.7 55v11m44.6-11v11m-32.4 6.1h20.2" stroke="#778586" stroke-width=".8"/>
        <path d="M31.2 51.2v-3.9h7v4m25.6 0v-4h7v3.9" stroke="#9ba5a4" stroke-width="1.15"/>
        ${guideBody}
        <!-- Visible section of the fixed switch leaf and south-side emitter,
             not a wiring diagram or a claim about a supplied switch model. -->
        <path d="M65.9 69h3v-8.8q0-2.9-4-3.6l-2.4-1.3" stroke="#bda475" stroke-width="1.15"/>
        <path d="M71.2 69v-8.5" stroke="#bda475" stroke-width="1.15"/>
        <path d="M42 70.7h18" stroke="#c0c6c6" stroke-width=".7"/>
        <path d="M46 74h10v2.5H46z" fill="#a2c6c3" opacity=".8" stroke="#697f82" stroke-width=".60"/>
        <g class="kd-spring">${coil}</g>
        <g class="kd-stem"><g>
          ${guideStem}
          <path d="M42 29.8h18v7.5h3.1v7.8H38.9v-7.8H42z" fill="url(#${name}-stem)" stroke="#cdd1cd" stroke-width=".8"/>
          <path d="M46 34v6.8m10-6.8v6.8m-14.4 1.8h19" stroke="#626e70" stroke-width="1"/>
          <path d="M${L} 9q.9-5.8 6.5-5.3Q51 ${3.7+dst*2.7} ${R-6.5} 3.7q5.6-.5 6.5 5.3l4.7 18.5q1 4.1-3.2 4.1H${L-1.5}q-4.2 0-3.2-4.1Z" fill="url(#${name}-cap)" stroke="${blend===2?'#878985':tone(.87)}" stroke-width=".8"/>
          <path d="M${L+2} 8.6q.4-2.7 3.6-2.7Q51 ${5.9+dst*2.6} ${R-5.6} 5.9" stroke="${tone(1.025,3)}" stroke-width=".7"/>
          <path d="M${L-2} 29h${R-L+4}" stroke="${tone(.59)}" stroke-width=".7"/>
          ${glyph}
        </g></g>
      </svg>`
    }
