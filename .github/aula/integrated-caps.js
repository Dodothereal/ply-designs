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
    function aulaSd(x,y,hw,hh,r) {
      const a=Math.abs(x)-hw+r, b=Math.abs(y)-hh+r
      return Math.hypot(Math.max(0,a),Math.max(0,b))+Math.min(Math.max(a,b),0)-r
    }
    function aulaProfile(k) {
      // Numeric pad belongs to physical rows, irrespective of its data bank.
      return k.y<.5?0:Math.min(5,Math.round(k.y-.26))
    }
    // A PBT cap is not a padded button. Its cylindrical crown, tapered
    // shoulders, lightly radiused heel and mount have distinct geometries.
    // These dimensions are photographic proportions expressed in 19.05 mm
    // key pitch, not claimed caliper measurements or manufacturing CAD.
    function aulaMould(k) {
      const mat=aulaGroup(k.code), row=aulaProfile(k), space=k.code==='Space'
      const slug=[mat,row,k.w,k.h,+space].join(':')
      if(aulaMoulds.has(slug)) return aulaMoulds.get(slug)
      const u=184, W=Math.max(.25,k.w-.058), H=Math.max(.25,k.h-.064)
      const L=.090, R=.101
      const N=[.085,.087,.078,.073,.065,.060][row],
        S=[.153,.143,.124,.116,.108,.107][row]
      const cw=W-L-R,ch=H-N-S, radius=.066
      const cv=document.createElement('canvas')
      cv.width=Math.ceil(cw*u);cv.height=Math.ceil(ch*u)
      const ctx=cv.getContext('2d'), image=ctx.createImageData(cv.width,cv.height)
      const {width:pw,height:ph}=cv
      const stepx=cw/pw,stepy=ch/ph, hw=cw*.5,hh=ch*.5
      const tilt=[-.022,-.025,-.012,.013,.043,.066][row]
      const hash=(x,y)=>{
        let n=(Math.imul(x+1103,73856093)^Math.imul(y+621,19349663))|1
        n=Math.imul(n^(n>>>13),1274126177)
        return ((n^(n>>>16))>>>0)/4294967295-.5
      }
      const height=(x,y)=>{
        // Cylindrical contact well. Rounded face edge rolls over just inside
        // the crown instead of the broad embossed rim of a plastic badge.
        const X=x/hw,Y=y/hh,d=aulaSd(x,y,hw,hh,radius)
        const scooped=space?.038*(1-Y*Y):-.038*(1-X*X)
        const e=clamp(1+d/.042)
        const edge=.030*(1-Math.sqrt(Math.max(0,1-e*e)))
        return scooped+Y*tilt*.5-edge
      }
      const albedo=aulaPBT[mat].map(v=>Math.pow(v/255,2.2))
      for(let j=0;j<ph;j++)for(let i=0;i<pw;i++){
        const x=(i+.5)*stepx-hw, y=(j+.5)*stepy-hh
        const base=(j*pw+i)*4,sdf=aulaSd(x,y,hw,hh,radius)
        const alpha=clamp(.5-sdf*u)
        if(!alpha)continue
        const nx=(height(x-stepx,y)-height(x+stepx,y))/(2*stepx)
        const ny=(height(x,y-stepy)-height(x,y+stepy))/(2*stepy)
        const h1=hash(i,j), h2=hash(i+1,j+37)
        const ax=nx+h1*.10,ay=ny+h2*.10, inv=1/Math.hypot(ax,ay,1)
        // Large softbox + opposing bounce. Lighting accumulates in linear
        // color; the PBT lobe is broad, almost matte, with no glassy hot rim.
        const key=Math.max(0,(-.423*ax-.405*ay+.811)*inv)
        const bounce=Math.max(0,(.677*ax+.298*ay+.675)*inv)
        const lighting=.43+.53*key+.12*bounce
        const half=Math.max(0,(-.222*ax-.209*ay+.952)*inv)
        const spec=Math.pow(half,8)*.0085
        const grain=1+.022*h1+.014*hash(i>>1,j>>1)
        for(let c=0;c<3;c++){
          const linear=Math.max(0,albedo[c]*lighting*grain+spec)
          image.data[base+c]=255*Math.pow(linear,1/2.2)
        }
        image.data[base+3]=255*alpha
      }
      ctx.putImageData(image,0,0)
      const tile={cv,mat,crown:[L/W,N/H,cw/W,ch/H], row, radius}
      aulaMoulds.set(slug,tile)
      return tile
    }

    // Corresponding ring geometry. A convex projection of each nested
    // ring closes the shoulder with a continuous radius, rather than
    // individual shiny polygon faces. Three blended shoulder contours and
    // the analytic rough-surface crown share one matte material.
    function aulaRing(x,y,w,h,r,dx=0,dy=0) {
      const corners=[[x+r,y+r,Math.PI],[x+w-r,y+r,-Math.PI/2],
        [x+w-r,y+h-r,0],[x+r,y+h-r,Math.PI/2]]
      return corners.flatMap(([cx,cy,a])=>Array.from({length:5},(_,i)=>{
        const t=a+i*Math.PI/8
        return [cx+dx+r*Math.cos(t),cy+dy+r*Math.sin(t)]
      }))
    }
    function aulaPolygon(ctx,points) {
      ctx.beginPath();ctx.moveTo(points[0][0],points[0][1])
      for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1])
      ctx.closePath()
    }
    function aulaHull(points) {
      const a=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
      const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
      function half(points) {
        const h=[]
        for(const p of points){while(h.length>1&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}
        h.pop();return h
      }
      return half(a).concat(half(a.slice().reverse()))
    }
    function aulaTint(mat,f,lift=0) {
      return 'rgb('+mat.map(c=>Math.round(clamp((c*f+lift)/255)*255)).join(',')+')'
    }
    function aulaSleeve(ctx,g,tile) {
      const {w,h,p,k}=g, u=p.ux
      const [x,y,cw,ch]=tile.crown.map((v,i)=>v*(i%2?h:w))
      const [W,H]=[w,h], mat=aulaPBT[tile.mat]
      const denom=Math.max(.60,1-p.shear*p.tilt)
      const stock=Math.max(0,(g.stockZ??g.z)/denom)
      const total=Math.max(0,g.z/denom)
      // Account for bottom-out and keep a small actual contact clearance.
      const rise=Math.max(0,total-(g.dataZ||0)/denom)
      const heel=Math.min(total,Math.max(0,rise-stock*.17))
      const skirt=total-heel
      const shift=d=>[-p.shear*d,d]
      const [sx,sy]=shift(heel)
      const [ex,ey]=shift(total)
      const r=Math.min(w,h)*.068
      if(skirt>stock*.26+.6) {
        // Relief is a visual statistic, not an implausibly tall mechanical
        // switch. A quiet inset data pedestal lives below the physical heel.
        const pad=u*.064
        const depth=ctx.createLinearGradient(0,h+sy,ex,h+ey)
        const low=aulaTint(mat,.31,8), high=aulaTint(mat,.59,3)
        depth.addColorStop(0,high);depth.addColorStop(.24,aulaTint(mat,.45,8));depth.addColorStop(1,low)
        const a=[sx+pad,sy+h-pad], b=[sx+w-pad,sy+h-pad]
        const c=[ex+w-pad,ey+h-pad], d=[ex+pad,ey+h-pad]
        const shell=new Path2D()
        shell.roundRect(ex+pad,ey+pad,w-pad*2,h-pad*2,r)
        shell.roundRect(sx+pad,sy+pad,w-pad*2,h-pad*2,r)
        ctx.fillStyle=depth;ctx.fill(shell)
        aulaPolygon(ctx,[a,b,c,d]);ctx.fill()
        aulaPolygon(ctx,[[sx+w-pad,sy+pad],b,c,[ex+w-pad,ey+pad]]);ctx.fill()
      }
      const crownR=Math.min(u*.065,cw*.18,ch*.18)
      const crown=aulaRing(x,y,cw,ch,crownR)
      // Convex orthographic outlines of concentric mould sections. All
      // fills stay under the true crown; no alpha seams between triangles.
      const rings=[[1,.79],[.54,.84],[.19,.90],[.055,.946]]
      const led=p.ledAt?.(k.x+k.w*.5,k.y+k.h*.81) || [122,143,190]
      const power=p.ledPower??0
      for(const [t,tone] of rings){
        // Tooling rounds the shoulder into a longer gently tapering skirt.
        const e=t<.30?Math.sin(t*Math.PI*.5)*.8:t
        const a=x*(1-e), b=y*(1-e)
        const ring=aulaRing(a,b,cw+(W-cw)*e,ch+(H-ch)*e,
          mix(crownR,r,e),sx*t,sy*t)
        const profile=aulaHull([...crown,...ring])
        const lowY=y+ch+(H-(y+ch))*e+sy*t
        const grad=ctx.createLinearGradient(0,b+sy*t*.15,w*.18+sx*t,Math.max(b+1,lowY))
        grad.addColorStop(0,aulaTint(mat,tone+.055,1))
        grad.addColorStop(.36,aulaTint(mat,tone+.016,1))
        grad.addColorStop(.81,aulaTint(mat,tone-.028,1))
        const foot=mat.map((v,c)=>Math.round(v*Math.max(.2,tone-.10)+led[c]*power*.12*t))
        grad.addColorStop(1,'rgb('+foot.join(',')+')')
        aulaPolygon(ctx,profile);ctx.fillStyle=grad;ctx.fill()
      }
      return {x,y,cw,ch,heel,dx:sx,dy:sy}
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
      ctx.lineWidth=1.25; ctx.lineCap='square'; ctx.lineJoin='round'
      const path = new Path2D()
      if (type === 'shift') {
        path.moveTo(6,.7); path.lineTo(11.45,6.35); path.lineTo(8.35,6.35)
        path.lineTo(8.35,11.3); path.lineTo(3.65,11.3); path.lineTo(3.65,6.35)
        path.lineTo(.55,6.35); path.closePath()
      } else if (type === 'return') {
        path.moveTo(10.3,1.9);path.lineTo(10.3,7.8);path.lineTo(1.5,7.8)
        path.moveTo(5.1,4.2);path.lineTo(1.5,7.8);path.lineTo(5.1,11.4)
      } else if (type === 'tab-L'||type === 'tab-R') {
        if(type==='tab-L'){ctx.translate(12,0);ctx.scale(-1,1)}
        path.moveTo(.9,6);path.lineTo(10.1,6)
        path.moveTo(6.7,2.8);path.lineTo(10.1,6);path.lineTo(6.7,9.2)
        path.moveTo(11.25,2.6);path.lineTo(11.25,9.4)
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
      const {k,p,w,h}=g, c=k.code, u=Math.min(p.ux,p.uy*(1+.25*p.r))
      const [left,top,width,height] = tile.crown
      const Fx=left*w,Fy=top*h,Fw=width*w,Fh=height*h
      const x=Fx+u*.043, y=Fy+u*.046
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
          const [a,b]=aulaPairs[c], fs=Math.min(u*.241,Fh*.39)
          type(a,x,y,fs,610); type(b,x,y+fs*1.10,fs,610)
        } else if (/^Numpad\d$/.test(c)||c==='NumpadDecimal') {
          const number=c==='NumpadDecimal'?'.':c.at(-1), alt=c==='NumpadDecimal'?'Del':aulaNav[+number]
          const fs=Math.min(u*.282,Fh*.42)
          type(number,x,y,fs,650)
          if (alt&&alt.length===1) {
            // ↑/↓ sit alongside their numeral. ←/→ sit below the numeral
            // and face outwards on the 4 and 6, as on the top-print set.
            const vertical=alt==='↑' || alt==='↓'
            const d=vertical ? fs*1.17 : fs*1.11
            aulaMark(ctx,alt,vertical?Fx+Fw*.60:x+u*.065,vertical?Fy+Fh*.38:y+fs*.99,d)
          } else if (alt) type(alt,x,y+fs*1.12,fs*.72,650)
        } else if (/^Key[A-Z]$/.test(c)) {
          type(c.slice(3),x,y,u*.313,650)
        } else if (aulaArrow[c]) {
          const d=u*.348
          aulaMark(ctx,aulaArrow[c],Fx+Fw*.5-d/2,Fy+Fh*.44-d/2,d)
        } else if (c==='LaunchApp2') {
          const d=u*.255;aulaMark(ctx,'calc',Fx+Fw*.39-d*.5,Fy+Fh*.42-d*.5,d)
        } else if (c==='Tab') {
          const d=u*.218
          aulaMark(ctx,'tab-L',x,y-u*.012,d);type('Tab',x,y+d*.79,d*.91)
          aulaMark(ctx,'tab-R',x,y+d*1.62,d)
        } else if (c.startsWith('Shift')) {
          const d=u*.29, sy=Fy+Fh*.48-d/2
          aulaMark(ctx,'shift',x,sy,d); type('Shift',x+d*1.14,sy+d*.16,u*.202)
        } else if (c==='Enter'||c==='Backspace') {
          const d=u*.24, yy=Fy+Fh*.45
          aulaMark(ctx,c==='Enter'?'return':'←',x,yy-d/2,d);type(c==='Enter'?'Enter':'Backspace',x+d*1.13,yy-u*.084,u*.191,650,Fw-d-u*.12)
        } else if (c==='NumpadEnter') {
          const fs=u*.203
          type('Enter',x,Fy+Fh*.46,fs);aulaMark(ctx,'return',x,Fy+Fh*.46+fs,fs*1.35)
        } else if (c!=='Space') {
          const txt=aulaShort[c] || (/^F\d+$/.test(c)?c:shortKey(c))
          const fs=u*(txt.length===1?.281:txt.length>6?.180:.207)
          type(txt,x,Fy+Fh*.43-fs*.46,fs,640)
        }
      }
      ctx.restore()
    }

    function aulaPaintCap(ctx,g,raw,emphasis,press,fade) {
      const {w,h,p,k,level}=g
      if (w<1||h<1) return
      const u=p.ux,q=clamp(level||0), tile=aulaMould(k)
      ctx.save();ctx.transform(1,p.tilt,p.shear,1,g.a,g.b)
      const face=aulaSleeve(ctx,g,tile)
      const {x,y,cw,ch,heel,dx,dy}=face
      const outline=new Path2D()
      outline.roundRect(x,y,cw,ch,Math.min(cw/2,ch/2,.065*u))
      ctx.drawImage(tile.cv,x,y,cw,ch)
      // The material and the data are distinct. Backlight comes from the
      // switch wells; usage is a recessed amber witness with a linear
      // length and a brighter fill for heavier usage, not emissive PBT.
      const shade=(1-Math.sqrt(q))*.235+press*.12+fade*.52
      if(shade>.005) {
        ctx.fillStyle='rgba(20,21,24,'+shade+')';ctx.fill(outline)
      }
      if(q>0 && u>10 && (g.digits||0)<.5) {
        // The OEM legends stay visually dominant in the canonical map.
        // A quiet amber inlay tracks usage while the native numeric toggle
        // provides exact values. No decorative meter on unused switches.
        const barW=Math.min(cw*.70,1.30*u), x0=x+(cw-barW)/2
        const y0=y+ch-u*.041, thick=Math.max(.65,u*.021)
        const alpha=1-smooth(clamp((g.digits||0)*2))
        ctx.save();ctx.globalAlpha*=alpha*(1-fade*.7)
        ctx.fillStyle=tile.mat===2?'rgba(181,151,102,.20)':'rgba(64,53,35,.20)'
        ctx.beginPath();ctx.roundRect(x0-u*.010,y0-u*.007,barW+u*.020,thick+u*.014,thick*.68);ctx.fill()
        const a=Math.sqrt(q), rr=Math.round(mix(181,243,a)),gg=Math.round(mix(151,217,a)),bb=Math.round(mix(102,150,a))
        const visualW=q*barW
        ctx.fillStyle='rgba('+rr+','+gg+','+bb+','+(.48+.52*q)+')'
        ctx.beginPath();ctx.roundRect(x0,y0,visualW,thick,Math.min(thick*.50,visualW*.5));ctx.fill()
        ctx.restore()
      }
      if(emphasis>.005||press>.005) {
        const a=Math.max(emphasis,press)
        ctx.lineWidth=clamp(u*.032,.9,2.8)
        // Like the original Ply Mac board, focus/press is a neutral outline.
        // The inner dark trace makes it readable on a porcelain cap.
        ctx.strokeStyle='rgba(20,21,24,'+(a*(tile.mat===2?.18:.55))+')';ctx.stroke(outline)
        ctx.lineWidth=clamp(u*.019,.7,1.7)
        ctx.strokeStyle='rgba(248,248,248,'+(a*.94)+')';ctx.stroke(outline)
      }
      const ink = tile.mat===2?'#f7f6f0':'#181b1e'
      const inlaid=k.code==='Space'?inlay(ctx,g,243):0
      if(inlaid<1){
        ctx.globalAlpha*=(1-.20*fade)*(1-inlaid)
        aulaPrint(ctx,g,tile,ink,raw)
      }
      if (/^(KeyF|KeyJ|Numpad5)$/.test(k.code) && u>20) {
        const bx=x+cw*.5-u*.065, by=y+ch*.83
        const ridge=ctx.createLinearGradient(0,by-u*.013,0,by+u*.02)
        ridge.addColorStop(0,'rgba(255,255,255,.82)');ridge.addColorStop(.45,'rgba(226,226,217,.76)')
        ridge.addColorStop(1,'rgba(42,40,38,.44)')
        ctx.fillStyle=ridge;ctx.beginPath()
        ctx.roundRect(bx,by-u*.010,u*.13,u*.025,u*.007);ctx.fill()
      }
      ctx.restore()
    }
