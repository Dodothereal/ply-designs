    // The top-printed White Black Grey edition, not the gradient/side-print set.
    // These are our own orthographic moulds. There are no product photograph
    // textures. Units are switch pitch; camera projection stays in Ply.
    const aulaPBT = [
      [248, 248, 244], // porcelain alpha and num keys
      [204, 201, 193], // mushroom modifiers
      [49, 48, 48],    // graphite moulds and bar
    ]
    const aulaMoulds = new Map()
    const aulaGroup = (c) =>
      /^(Escape|Enter|Space|Arrow(Left|Right|Up|Down)|NumpadEnter)$/.test(c)
        ? 2
        : /^(F[5-8]|Control(Left|Right)|Meta(Left|Right)|Alt(Left|Right)|Fn|Shift(Left|Right)|CapsLock|Tab|Backspace|Home|PageUp|PageDown|Delete|ScrollLock|LaunchApp2|NumLock|Numpad(Divide|Multiply|Subtract|Add))$/.test(c)
          ? 1 : 0
    // Rounded distance fields for the heel and the sloped crown. The ratio
    // between both is a continuous cross section even on the radiused corners.
    function aulaSd(x, y, hw, hh, radius) {
      const a = Math.abs(x) - hw + radius, b = Math.abs(y) - hh + radius
      return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(Math.max(a, b), 0) - radius
    }
    function aulaProfile(k) {
      // Numeric pad belongs to physical rows, irrespective of its data bank.
      const row = k.i === 7 || k.i === 6 ? Math.round(k.y) : k.i
      return Math.max(0, Math.min(5, row))
    }
    // A height field separates the moulded shoulders, cylindrical well, mould
    // parting line and microtexture. Bake lighting once per physical mould;
    // key travel, usage overlays and typography stay at full canvas scale.
    function aulaMould(k) {
      const mat = aulaGroup(k.code), row = aulaProfile(k), space = k.code === 'Space'
      const slug = [mat, row, k.w, k.h, +space].join(':')
      if (aulaMoulds.has(slug)) return aulaMoulds.get(slug)
      const u = 104, W = Math.max(.25, k.w - .055), H = Math.max(.25, k.h - .055)
      const cv = document.createElement('canvas')
      cv.width = Math.ceil(W * u); cv.height = Math.ceil(H * u)
      const ctx = cv.getContext('2d'), pixels = ctx.createImageData(cv.width, cv.height)
      const {width: pw, height: ph} = cv
      const dx = W / pw, dy = H / ph, hw = W / 2, hh = H / 2
      const left = .084, right = .097
      const north = [.077,.078,.073,.071,.068,.064][row]
      const south = [.161,.155,.143,.132,.124,.116][row]
      const ww = W - left - right, he = H - north - south
      const Hx = (right - left) / 2, Hy = (south - north) / 2
      const floorRadius = .077, lipRadius = .079
      const angle = [-.025,-.03,-.015,.002,.033,.066][row]
      const rise = [.206,.20,.18,.159,.156,.168][row]
      function height(x, y, outer, inner) {
        const d0 = outer ?? aulaSd(x,y,hw,hh,floorRadius)
        const d1 = inner ?? aulaSd(x+Hx,y+Hy,ww/2,he/2,lipRadius)
        const edge = Math.max(0,Math.min(1, d1 / Math.max(.001,d1 - d0)))
        // Gently rolled edge tooling, not a sharp planar box at the rim.
        const transition = edge + .10 * Math.sin(edge * Math.PI * 2 - Math.PI)
        const xx = Math.min(1, Math.abs((x + Hx) / (ww/2)))
        const yy = Math.max(-1, Math.min(1,(y+Hy)/(he/2)))
        const dish = space
          ? .042 * (1 - yy*yy) // space bar is a convex thumb rest
          : -.046 * (1 - xx*xx) * (1 - .16*yy*yy)
        return (rise + dish + angle * yy * .5) * (1 - transition)
      }
      const c = aulaPBT[mat], xs = new Float32Array(pw*ph)
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
        xs[j*pw+i] = height((i+.5)*dx-hw, (j+.5)*dy-hh)
      }
      for (let j = 0; j < ph; j++) for (let i = 0; i < pw; i++) {
        const idx = j*pw+i, out = idx * 4
        const x = (i+.5)*dx-hw, y = (j+.5)*dy-hh
        const d0 = aulaSd(x,y,hw,hh,floorRadius)
        const alpha = clamp(.5 - d0*u)
        if (!alpha) continue
        const d1 = aulaSd(x+Hx,y+Hy,ww/2,he/2,lipRadius)
        const nx = (xs[j*pw+Math.max(0,i-1)] - xs[j*pw+Math.min(pw-1,i+1)])/(2*dx)
        const ny = (xs[Math.max(0,j-1)*pw+i] - xs[Math.min(ph-1,j+1)*pw+i])/(2*dy)
        const n = Math.hypot(nx,ny,1)
        const light = (nx*-.37 + ny*-.58 + .725)/n
        const sky = .64 + .36 * Math.max(0, Math.min(1,(light+.14)/.865))
        const ao = clamp(1 + d0/.019) * .11
        // Satin PBT: broad specular lobe, a fine positive catch at the
        // polished transition, faint granulation fixed in object space.
        const half = Math.max(0, (-.193*nx-.309*ny+.931)/n)
        const gloss = Math.pow(half,15) * (mat===2 ? 8.6 : 6.1)
        const rim = Math.exp(-Math.abs(d1+.012)*119) * (ny < .35 ? 4.2 : 1.8)
        let hash = (Math.imul(i+3,1973) ^ Math.imul(j+7,9277)) | 1
        hash = Math.imul(hash^(hash>>>13), 1274126177)
        const grain = (((hash>>>8)&255)/255-.5) * (mat===2 ? 3.8 : 3.0)
        const neutral = gloss + rim + grain
        for (let ch=0; ch<3; ch++) pixels.data[out+ch] = c[ch]*(sky-ao) + neutral + (ch===2 ? (1-sky)*2 : 0)
        pixels.data[out+3] = 255*alpha
      }
      ctx.putImageData(pixels,0,0)
      const tile = { cv, mat, crown:[left/W,north/H,ww/W,he/H], row }
      aulaMoulds.set(slug,tile)
      return tile
    }

    // Marking locations follow the stock top print: pairs in the upper left,
    // a separate numpad navigation mark, a two-line Tab, and blank space bar.
    const aulaPairs = {
      Backquote:['~','`'],Digit1:['!','1'],Digit2:['@','2'],Digit3:['#','3'],
      Digit4:['$','4'],Digit5:['%','5'],Digit6:['^','6'],Digit7:['&','7'],
      Digit8:['*','8'],Digit9:['(','9'],Digit0:[')','0'],Minus:['_','−'],Equal:['+','='],
      BracketLeft:['{','['], BracketRight:['}',']'],Backslash:['|','\\'],
      Semicolon:[':', ';'],Quote:['"',"'"],Comma:['<',','],Period:['>','.'],Slash:['?','/']
    }
    const aulaShort = {
      Escape:'Esc',ControlLeft:'Ctrl',ControlRight:'Ctrl',AltLeft:'Alt',AltRight:'Alt',
      MetaLeft:'Win',MetaRight:'Win',Fn:'Fn',CapsLock:'Caps Lock',Home:'Home',PageUp:'PgUp',
      PageDown:'PgDn',Delete:'Delete', ScrollLock:'Scroll',NumLock:'Lock',
      NumpadDivide:'÷',NumpadMultiply:'×',NumpadSubtract:'−',NumpadAdd:'+',
    }
    const aulaNav = ['Ins','End','↓','PgDn','←','','→','Home','↑','PgUp']
    const aulaArrow = {ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓'}
    // Stroked mould markings: scale-free, tight optical rectangles even on
    // platforms where the system keyboard glyphs would be emoji or boxed.
    function aulaMark(ctx, type, x, y, d) {
      ctx.save(); ctx.translate(x,y); ctx.scale(d/12,d/12)
      ctx.lineWidth=1.38; ctx.lineCap='round'; ctx.lineJoin='round'
      const path = new Path2D()
      if (type === 'shift') {
        path.moveTo(6,.7); path.lineTo(11.45,6.35); path.lineTo(8.35,6.35)
        path.lineTo(8.35,11.3); path.lineTo(3.65,11.3); path.lineTo(3.65,6.35)
        path.lineTo(.55,6.35); path.closePath()
      } else if (type === 'calc') {
        path.roundRect(2.4,.75,7.2,10.5,1.3); path.moveTo(4,4.3); path.lineTo(8,4.3)
        for (const a of [4.5,7.5]) for (const b of [6.8,9.0]) {path.moveTo(a-.25,b);path.lineTo(a+.25,b)}
      } else {
        const rot = {'←':Math.PI,'↑':-Math.PI/2,'↓':Math.PI/2,'→':0}[type] || 0
        ctx.translate(6,6);ctx.rotate(rot);ctx.translate(-6,-6)
        path.moveTo(1,6);path.lineTo(10.7,6);path.moveTo(6.7,2.4);path.lineTo(10.7,6);path.lineTo(6.7,9.6)
      }
      ctx.stroke(path);ctx.restore()
    }
    function aulaPrint(ctx,g,tile,ink,raw) {
      const {k,p,w,h}=g, c=k.code, u=Math.min(p.ux,p.uy*(1+.19*p.r))
      const [left,top,width,height] = tile.crown
      const Fx=left*w,Fy=top*h,Fw=width*w,Fh=height*h
      const x=Fx+u*.052, y=Fy+u*.054
      const digits=g.digits||0
      ctx.fillStyle = ctx.strokeStyle = ink
      ctx.textBaseline='top';ctx.textAlign='left'
      function type(t,x,y,size,weight=640,max=Fw-u*.09) {
        ctx.font=weight+' '+size+'px Geist,Arial,sans-serif'
        ctx.fillText(t,x,y,Math.max(2,max))
      }
      ctx.save()
      ctx.beginPath();ctx.roundRect(Fx,Fy,Fw,Fh,Math.min(.048*u,Fw/2,Fh/2));ctx.clip()
      if (digits > 0) {
        // Preserve the interruption-safe Ply legend/count flip.
        const pos=digits<.5?-digits:1-digits
        ctx.translate(0,pos*Fh)
      }
      if (digits>=.5) {
        ctx.globalAlpha*=smooth(clamp((digits-.5)*2))
        const v=amountText(raw,p.ux<52 || (raw>99999 && k.w<1.5))
        const fs=Math.min(u*(v.length>3?.223:.277),Fh*.67)
        ctx.textAlign='center';ctx.textBaseline='middle'
        type(v,Fx+Fw*.5,Fy+Fh*.50,fs,650,Fw*.93)
      } else {
        ctx.globalAlpha*=1-smooth(clamp(digits*2))
        if (aulaPairs[c]) {
          const [a,b]=aulaPairs[c], fs=Math.min(u*.240,Fh*.40)
          type(a,x,y,fs,630); type(b,x,y+fs*1.10,fs,630)
        } else if (/^Numpad\d$/.test(c)||c==='NumpadDecimal') {
          const number=c==='NumpadDecimal'?'.':c.at(-1), alt=c==='NumpadDecimal'?'Del':aulaNav[+number]
          const fs=Math.min(u*.287,Fh*.43)
          type(number,x,y,fs,650)
          if (alt&&alt.length===1) {
            // ↑/↓ sit alongside their numeral. ←/→ sit below the numeral
            // and face outwards on the 4 and 6, as on the top-print set.
            const vertical=alt==='↑' || alt==='↓'
            const d=vertical ? fs*1.17 : fs*1.11
            aulaMark(ctx,alt,vertical?Fx+Fw*.60:x+u*.065,vertical?Fy+Fh*.38:y+fs*.99,d)
          } else if (alt) type(alt,x,y+fs*1.12,fs*.72,650)
        } else if (/^Key[A-Z]$/.test(c)) {
          type(c.slice(3),x,y,u*.315,670)
        } else if (aulaArrow[c]) {
          const d=u*.348
          aulaMark(ctx,aulaArrow[c],Fx+Fw*.5-d/2,Fy+Fh*.44-d/2,d)
        } else if (c==='LaunchApp2') {
          const d=u*.255;aulaMark(ctx,'calc',Fx+Fw*.39-d*.5,Fy+Fh*.42-d*.5,d)
        } else if (c==='Tab') {
          const d=u*.218
          aulaMark(ctx,'←',x,y-u*.012,d);type('Tab',x,y+d*.79,d*.91)
          aulaMark(ctx,'→',x,y+d*1.62,d)
        } else if (c.startsWith('Shift')) {
          const d=u*.29, sy=Fy+Fh*.48-d/2
          aulaMark(ctx,'shift',x,sy,d); type('Shift',x+d*1.14,sy+d*.16,u*.202)
        } else if (c==='Enter'||c==='Backspace') {
          const d=u*.24, yy=Fy+Fh*.45
          aulaMark(ctx,'←',x,yy-d/2,d);type(c==='Enter'?'Enter':'Backspace',x+d*1.13,yy-u*.084,u*.191,650,Fw-d-u*.12)
        } else if (c==='NumpadEnter') {
          const fs=u*.203
          type('Enter',x,Fy+Fh*.46,fs);aulaMark(ctx,'←',x,Fy+Fh*.46+fs,fs*1.35)
        } else if (c!=='Space') {
          const txt=aulaShort[c] || (/^F\d+$/.test(c)?c:shortKey(c))
          const fs=u*(txt.length===1?.285:txt.length>6?.177:.203)
          type(txt,x,Fy+Fh*.43-fs*.46,fs,640)
        }
      }
      ctx.restore()
    }

    function aulaPaintCap(ctx,g,raw,emphasis,press,fade) {
      const {w,h,p,k,level}=g
      if (w<1||h<1) return
      const unit=p.ux,q=clamp(level||0), tile=aulaMould(k)
      ctx.save();ctx.transform(1,p.tilt,p.shear,1,g.a,g.b)
      const outline=new Path2D()
      outline.roundRect(0,0,w,h,Math.min(w/2,h/2,.063*unit))
      // Preserve the resting switch socket under the moving mould. Only the
      // taper below the cap participates in relief; it is not a second key.
      const depth=Math.max(0,g.z/(1-p.shear*p.tilt))
      if (depth>.08) {
        const off=-p.shear*depth
        const rim=ctx.createLinearGradient(0,.84*h,Math.max(.1,off*.5),h+depth)
        const mat=aulaPBT[tile.mat]
        const col=(s)=>'rgb('+mat.map(v=>Math.round(v*s)).join(',')+')'
        rim.addColorStop(0,col(.80));rim.addColorStop(.58,col(.73));rim.addColorStop(.89,col(.58));rim.addColorStop(1,col(.36))
        const l=Math.min(unit*.067,h*.16,w*.16)
        ctx.beginPath();ctx.moveTo(l,0);ctx.lineTo(w-l,0)
        ctx.quadraticCurveTo(w,0,w,l);ctx.lineTo(w+off,h+depth-l)
        ctx.quadraticCurveTo(w+off,h+depth,w+off-l,h+depth)
        ctx.lineTo(off+l,h+depth);ctx.quadraticCurveTo(off,h+depth,off,h+depth-l)
        ctx.lineTo(0,l);ctx.quadraticCurveTo(0,0,l,0);ctx.closePath()
        ctx.fillStyle=rim;ctx.fill()
      }
      ctx.drawImage(tile.cv,0,0,w,h)
      // The switch light reflects on the skirt, never through an opaque
      // top-printed cap. It fades with the instrument's real dimmer control.
      if(aulaDial.light>0){
        const hue=Math.round(188+((k.x*.115+k.y*.084)%1)*260), f=aulaDial.light/100
        const edge=ctx.createLinearGradient(0,h*.82,0,h)
        edge.addColorStop(0,'hsla('+hue+',90%,74%,0)')
        edge.addColorStop(.74,'hsla('+hue+',90%,74%,'+f*.08+')')
        edge.addColorStop(1,'hsla('+hue+',88%,71%,'+f*.26+')')
        ctx.fillStyle=edge;ctx.fill(outline)
      }
      // Slight value modulation inside each original colour group; a warmer
      // foot-light is a separate cue for heavy use on light and dark keys.
      const shade=(1-q)*.068+press*.105+fade*.53
      if(shade>.005){ctx.fillStyle='rgba(16,19,23,'+shade+')';ctx.fill(outline)}
      if(q>.07) {
        const x=w*.16, yy=h-unit*.026
        ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(w-x,yy)
        ctx.lineWidth=Math.max(.56,unit*.016);ctx.strokeStyle='rgba(209,187,154,'+(.10+q*.44)+')';ctx.stroke()
      }
      if(emphasis>.005||press>.005) {
        const a=Math.max(emphasis,press)
        ctx.lineWidth=clamp(unit*.032,1,3)
        ctx.strokeStyle='rgba(133,207,213,'+(a*.92)+')';ctx.stroke(outline)
      }
      const ink = tile.mat===2?'#f4f3ed':'#181b1e'
      const inlaid=k.code==='Space'?inlay(ctx,g,243):0
      if(inlaid<1){
        ctx.globalAlpha*=(1-.20*fade)*(1-inlaid)
        aulaPrint(ctx,g,tile,ink,raw)
      }
      if (/^(KeyF|KeyJ|Numpad5)$/.test(k.code) && unit>23) {
        const bx=w*.495-unit*.068,by=h*(tile.crown[1]+tile.crown[3]*.847)
        ctx.lineCap='round';ctx.lineWidth=Math.max(.55,unit*.019)
        ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+unit*.136,by);ctx.strokeStyle='rgba(42,40,38,.50)';ctx.stroke()
        ctx.beginPath();ctx.moveTo(bx,by+unit*.015);ctx.lineTo(bx+unit*.136,by+unit*.015);ctx.strokeStyle='rgba(255,255,255,.82)';ctx.stroke()
      }
      ctx.restore()
    }
