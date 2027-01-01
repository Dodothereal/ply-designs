    // Dimensioned injection-moulded enclosure, projected as a closed,
    // continuously rounded cross section. Only outward-facing wall surfaces
    // are painted, preserving the silhouette at changing camera elevations.
    function paintAulaChassis(ctx,p) {
      const {ux:u,uy,tilt,shear,columns:C,levels:H,insetX:bx,insetY:by}=p
      const x0=-bx,y0=-by,W=C+2*bx,L=H+2*by,rad=.36
      const contour=(inset,fraction)=>{
        const x=x0+inset,y=y0+inset,w=W-2*inset,h=L-2*inset,r=Math.max(.083,rad-inset*.7)
        const pts=[]
        const corners=[[x+w-r,y+r,-Math.PI/2],[x+w-r,y+h-r,0],
                       [x+r,y+h-r,Math.PI/2],[x+r,y+r,Math.PI]]
        for(const [cx,cy,a] of corners)for(let j=0;j<=10;j++){
          const t=a+j*Math.PI/20
          const X=cx+r*Math.cos(t),Y=cy+r*Math.sin(t)
          const pos=p.xy(X,Y,-u*p.depthAt(Y)*fraction)
          pts.push({pos,X,Y,normal:[Math.cos(t),Math.sin(t)]})
        }
        return pts
      }
      const polygon=(ps)=>{ctx.beginPath();for(let i=0;i<ps.length;i++)i?ctx.lineTo(...ps[i]):ctx.moveTo(...ps[i]);ctx.closePath()}
      const gradient=(x,y,x1,y1,stops)=>{
        const g=ctx.createLinearGradient(x,y,x1,y1)
        for(const [t,col] of stops)g.addColorStop(t,col)
        return g
      }
      const paint=(path,color)=>{polygon(path.map(q=>q.pos));ctx.fillStyle=color;ctx.fill()}
      const levels=[
        [.092*p.r,0,[239,237,230]], [.024*p.r,.038,[245,243,237]],
        [0,.101,[223,220,212]], [.014,.43,[217,214,206]],
        [.020,.455,[148,145,139]], [.026,.477,[177,175,168]],
        [.017,.505,[220,217,208]], [.050,.81,[207,204,196]],
        [.052,.84,[168,169,167]], [.068,.873,[211,213,210]],
        [.093,.927,[176,174,166]], [.142,1,[155,152,145]],
      ]
      const rings=levels.map(([i,f])=>contour(i,f))
      ctx.save()
      // A low contact occlusion and a broad shadow anchored to the bottom
      // surface. The penumbra shrinks naturally when viewed face-on.
      ctx.save();ctx.shadowColor='rgba(0,0,0,.62)';ctx.shadowBlur=u*.39
      ctx.shadowOffsetY=Math.min(u*.14,8);paint(rings.at(-1),'#161615');ctx.restore()
      for(let j=rings.length-2;j>=0;j--){
        const top=rings[j],bot=rings[j+1],base=levels[j][2],next=levels[j+1][2]
        for(let i=0;i<top.length;i++){
          const k=(i+1)%top.length,a=top[i],b=top[k],c=bot[k],d=bot[i]
          if(b.pos[0]>=a.pos[0]-.0001)continue
          const dx=b.X-a.X,dy=b.Y-a.Y,len=Math.hypot(dx,dy)
          if(len<.00001)continue
          // Broad studio light from camera-left, angular ambient occlusion
          // darkens the lower right shell without cartoon panel outlines.
          const nx=dy/len,ny=-dx/len
          const light=.90-.115*Math.max(0,nx)+.027*Math.max(0,ny)-.045*p.studio
          const tint=rgb=>'rgb('+rgb.map(v=>Math.round(v*light)).join(',')+')'
          const pa=[(a.pos[0]+b.pos[0])/2,(a.pos[1]+b.pos[1])/2]
          const pb=[(c.pos[0]+d.pos[0])/2,(c.pos[1]+d.pos[1])/2]
          if(Math.hypot(pb[0]-pa[0],pb[1]-pa[1])<.0001)continue
          const gr=gradient(...pa,...pb,[[0,tint(base)],[1,tint(next)]])
          polygon([a.pos,b.pos,c.pos,d.pos]);ctx.fillStyle=gr;ctx.fill()
          // Fractional stroke overlap eliminates cracks between independently
          // rasterized mesh patches on noninteger device pixel ratios.
          ctx.strokeStyle=gr;ctx.lineWidth=.25;ctx.stroke()
        }
      }
      const a=rings[0],nw=p.xy(x0,y0),se=p.xy(x0+W,y0+L)
      paint(a,gradient(...nw,...se,[[0,'#fcfbf7'],[.47,'#e9e7e1'],[.82,'#e6e3db'],[1,'#dcd8ce']]))
      ctx.restore()
      // Deck-plane moulded transitions are independent of the wedge body.
      const [x,y]=p.xy(0,0)
      ctx.save();ctx.transform(u,u*tilt,uy*shear,uy,x,y)
      const round=(x,y,w,h,r,fill)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
      round(x0+.085,y0+.085,W-.17,L-.17,rad-.05,
        gradient(x0,y0,x0+W,y0+L,[[0,'#f9f8f2'],[.41,'#eeece6'],[.75,'#e7e4dc'],[1,'#d8d5ca']]))
      round(x0+.12,y0+.12,W-.24,L-.24,rad-.07,
        gradient(x0,y0,x0+W,y0+L,[[0,'#eae8e1'],[.55,'#eeece6'],[1,'#e5e2d9']]))
      ctx.restore()
    }
    // Cache one exact device-pixel chassis image only after the same
    // projection is painted twice. While a camera is transitioning we render
    // the real mesh directly and do not allocate another backing canvas.
    // Key travel, needle/dial, indicators and RGB all remain live.
    let aulaChassis=null,aulaChassisKey='',aulaLastPose=''
    function chassisLayer(ctx,p) {
      const t=ctx.getTransform(),w=ctx.canvas.width,h=ctx.canvas.height
      // Bound the sole texture to 48 MB at RGBA8. On larger displays the
      // exact original vector path is used; there is no resolution fallback.
      // In the unlit state retain direct vectors. Repeated Canvas readbacks
      // can switch Chromium's backing to software, where the composite
      // texture antialiases differently. This preserves the dark silhouette.
      if(p.ledPower===0){paintAulaChassis(ctx,p);return}
      if(w*h>12000000){
        aulaChassis=null;aulaChassisKey='';aulaLastPose=''
        paintAulaChassis(ctx,p);return
      }
      const pose=[w,h,t.a,t.b,t.c,t.d,t.e,t.f,p.ux,p.uy,p.tilt,p.shear,
        p.r,p.studio,...p.xy(0,0)].join(':')
      if(aulaChassisKey!==pose){
        if(aulaLastPose!==pose){
          aulaLastPose=pose;paintAulaChassis(ctx,p);return
        }
        if(!aulaChassis)aulaChassis=document.createElement('canvas')
        if(aulaChassis.width!==w)aulaChassis.width=w
        if(aulaChassis.height!==h)aulaChassis.height=h
        const c=aulaChassis.getContext('2d')
        c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
        c.setTransform(t.a,t.b,t.c,t.d,t.e,t.f)
        paintAulaChassis(c,p);aulaChassisKey=pose
      }
      aulaLastPose=pose
      ctx.save();ctx.setTransform(1,0,0,1,0,0)
      ctx.drawImage(aulaChassis,0,0);ctx.restore()
    }
    function aulaCaseSurface(ctx,p) {
      chassisLayer(ctx,p)
      const {ux:u,uy,tilt,shear,columns:C,levels:H,insetY:by}=p
      const [x,y]=p.xy(0,0)
      ctx.save();ctx.transform(u,u*tilt,uy*shear,uy,x,y)
      const round=(x,y,w,h,r,fill)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill()}
      const illumination=p.ledPower
      const plate=aulaRGBPlate()
      const glow=(path)=>{
        ctx.fillStyle='#414140';ctx.fill(path)
        if(illumination>0){
          ctx.save();ctx.clip(path);ctx.globalAlpha*=Math.pow(illumination,.57)
          ctx.drawImage(plate,-.15,-.1,20.8,6.65);ctx.restore()
        }
        // Inner well side lit on the south wall; upper edge stays occluded.
        ctx.save();ctx.clip(path);ctx.lineWidth=.042
        ctx.strokeStyle='rgba(16,16,19,.49)';ctx.stroke(path)
        ctx.restore();ctx.strokeStyle='#5b5956';ctx.lineWidth=.012;ctx.stroke(path)
      }
      const well=(x,y,w,h)=>{
        const path=new Path2D();path.roundRect(x-.01,y-.004,w+.02,h+.014,.049);glow(path)
      }
      well(0,0,1,1);well(2,0,4,1);well(6.5,0,4,1);well(11,0,4,1)
      well(15.18,0,1,1);well(16.35,0,2,1)
      const floor=new Path2D()
      floor.moveTo(-.008,1.26);floor.lineTo(15.008,1.26);floor.lineTo(15.008,5.26)
      floor.lineTo(16.005,5.26);floor.lineTo(16.005,6.265);floor.lineTo(12.995,6.265)
      floor.lineTo(12.995,5.26);floor.lineTo(12.505,5.26);floor.lineTo(12.505,6.265)
      floor.lineTo(-.008,6.265);floor.closePath();glow(floor)
      well(15.18,1.26,1,3);well(16.35,1.26,4,5)
      const slit=(cx,cy,w,h,halo,ink)=>{
        round(cx-w/2-.022,cy-h/2-.018,w+.044,h+.036,w*.48,'#cccac4')
        round(cx-w/2,cy-h/2,w,h,w*.47,halo)
        round(cx-w*.26,cy-h/2+.035,w*.52,h-.07,w*.23,ink)
        round(cx-w*.09,cy-h*.39,w*.18,h*.78,w*.09,'rgba(255,255,255,.54)')
      }
      // Dedicated atmosphere/status bar is independent of per-key lighting.
      slit(1.51,.49,.134,.88,'#9bdfcb','#e3fff4')
      const num=aulaDial.num,cap=lockLamp
      round(16.76,1.11,.16,.068,.034,'#b3aea6')
      round(16.774,1.121,.132,.046,.023,num?'#ea4d45':'#67655e')
      round(-.15,3.56,.058,.13,.025,cap?'#b9edbc':'#555650')
      drawAulaEncoder(ctx,p,19.86,.445)
      ctx.restore()
      // Narrow translucent lower-side mould seam. It catches light, never
      // paints the otherwise white cabinet with a large false RGB stripe.
      if(illumination>0){
        ctx.save();ctx.lineCap='round';ctx.lineWidth=clamp(.015*u, .25, 1.15)
        for(let j=0;j<68;j++){
          const start=.02+C*j/68,end=.02+C*(j+1)/68
          const y=H+by-.07,z=-p.depthAt(y)*u*.856
          ctx.strokeStyle='rgba('+aulaLedAt(start,5.92).join(',')+','+illumination*.46+')'
          ctx.beginPath();ctx.moveTo(...p.xy(start,y,z));ctx.lineTo(...p.xy(end,y,z));ctx.stroke()
        }
        ctx.restore()
      }
    }

    // The PCB uses south-facing emitters. This procedural light-transport
    // tile models a dark switch plate, overlapping point sources, falloff,
    // adjoining diffuse wells and small white caustic cores. It is not a
    // screenshot or remote asset. Effect palettes are deliberately identified
    // as specimen previews, not claims about exact embedded firmware effects.
    const aulaPalette=[[0,[66,229,125]],[1.2,[163,228,100]],[2.5,[255,199,62]],
      [3.7,[255,111,102]],[4.9,[253,101,206]],[6.4,[174,126,255]],
      [8,[106,132,255]],[9.8,[119,150,255]],[11.3,[165,128,255]],
      [13,[237,115,254]],[14.5,[255,92,176]],[15.6,[254,97,96]],
      [16.8,[255,167,84]],[18.2,[217,236,118]],[19.9,[90,227,144]],[22,[87,235,174]]]
    const aulaEffectNames=['Spectrum','Ice','Sunset','Ocean','Amethyst','Mint',
      'Warm white','Cool white','Gold','Rose','Aurora','Cyan–violet',
      'Blue–rose','Ember','Forest','Monochrome']
    const aulaEffectColors=[null,[[79,153,255],[210,246,255]],[[255,81,114],[255,207,100]],
      [[38,96,238],[86,233,211]],[[104,68,237],[237,126,255]],[[53,182,117],[201,255,213]],
      [[255,226,176],[255,251,238]],[[196,218,249],[242,249,255]],[[240,166,43],[255,228,120]],
      [[255,64,123],[251,179,224]],[[73,232,174],[155,102,255]],[[52,222,239],[166,85,255]],
      [[76,126,253],[255,96,171]],[[199,48,30],[252,144,61]],[[48,123,74],[134,232,109]],[[148,152,166],[219,222,228]]]
    function aulaLedAt(x,y) {
      // Actual hardware flashes Caps Lock and Win green in Game mode and
      // blue in Office mode. A single reduced-duration pulse signals change.
      if(aulaDial.flash&&((x>=0&&x<1.78&&y>=3.24&&y<=4.27)||
         (x>=1.25&&x<=2.50&&y>=5.24&&y<=6.28)))
        return aulaDial.flash===1?[45,255,124]:[65,160,255]
      const effect=aulaDial.effect
      if(effect){
        const [a,b]=aulaEffectColors[effect],m=.5+.5*Math.sin(x*.29+y*.53)
        return a.map((v,j)=>Math.round(v+(b[j]-v)*m))
      }
      const n=clamp(x-.42*y+.62,0,22),i=aulaPalette.findIndex(([v])=>v>=n)
      if(i<=0)return aulaPalette[i===0?0:aulaPalette.length-1][1]
      const [at,a]=aulaPalette[i-1],[next,b]=aulaPalette[i],t=(n-at)/(next-at)
      return a.map((v,j)=>Math.round(v+(b[j]-v)*t))
    }
    let aulaPlateMaterial=null,aulaPlateEffect=-1
    function aulaRGBPlate(){
      const pose=aulaDial.effect+16*aulaDial.flash
      if(aulaPlateMaterial&&aulaPlateEffect===pose)return aulaPlateMaterial
      const img=document.createElement('canvas'),res=64
      img.width=Math.ceil(20.8*res);img.height=Math.ceil(6.65*res)
      const g=img.getContext('2d')
      g.setTransform(img.width/20.8,0,0,img.height/6.65,.15*img.width/20.8,.1*img.height/6.65)
      const rgb=(c,a=1)=>'rgba('+c.join(',')+','+a+')'
      const grad=g.createLinearGradient(0,.1,20.5,3.55)
      for(let j=0;j<=28;j++){
        const color=aulaLedAt(22*j/28,1.6)
        grad.addColorStop(j/28,rgb(color.map(v=>Math.round(28+v*.45))))
      }
      g.fillStyle=grad;g.fillRect(-.15,-.1,20.8,6.65)
      for(const k of caps){
        const count=k.w>=4?3:k.w>2?2:1
        for(let i=0;i<count;i++){
          const x=k.x+k.w*(i+.5)/count,y=k.y+k.h*.81
          const c=aulaLedAt(x,y),white=c.map(v=>Math.round(229+v*.1))
          g.save();g.translate(x,y);g.scale(Math.min(1.5,k.w/count),Math.min(1.35,k.h))
          const glow=g.createRadialGradient(0,.13,.006,0,.12,.79)
          glow.addColorStop(0,rgb(white,1));glow.addColorStop(.14,rgb(white,.88))
          glow.addColorStop(.34,rgb(c,.91));glow.addColorStop(.64,rgb(c,.54))
          glow.addColorStop(1,rgb(c,0))
          g.globalCompositeOperation='screen';g.fillStyle=glow;g.fillRect(-.87,-.68,1.74,1.74);g.restore()
        }
      }
      aulaPlateEffect=pose;return aulaPlateMaterial=img
    }

    // Turned aluminium encoder. A real cylindrical wall, brushed crown and
    // multiple fine chamfers are all projected at the deck camera angle.
    function drawAulaEncoder(ctx,p,cx,cy) {
      const rad=.59,z=p.zScale*(.56-.075*aulaDial.down)
      const disk=(x,y,r,fill)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
      const sweep=(cx,cy,angle,stops)=>{
        const g=ctx.createConicGradient(angle,cx,cy)
        for(const [t,s] of stops)g.addColorStop(t,s)
        return g
      }
      const highlights=[[0,'#80817e'],[.09,'#dbdddb'],[.17,'#fcfcf8'],[.25,'#c7c9c6'],
        [.39,'#e7e7e2'],[.51,'#8e8f8c'],[.60,'#4d4d49'],[.69,'#b8bab6'],[.81,'#f5f5ee'],
        [.89,'#fafbf8'],[.94,'#9a9c98'],[1,'#80817e']]
      ctx.save()
      disk(cx,cy+.015,rad+.063,'#cecbc4');disk(cx,cy+.006,rad+.037,'#6d6c68')
      disk(cx,cy,rad+.011,'#bebeb9')
      const lift=z*p.ux/(p.uy*(1-p.tilt*p.shear)),dx=lift*p.uy*p.shear/p.ux
      const top=cy-lift,X=cx+dx
      const wall=ctx.createLinearGradient(cx-rad,cy,cx+rad,cy)
      ;[[0,'#858681'],[.14,'#dcddda'],[.27,'#f8f7f0'],[.52,'#b8b8b2'],[.73,'#838581'],[.9,'#ededeb'],[1,'#8b8e88']].forEach(([t,s])=>wall.addColorStop(t,s))
      const A=p.shear*p.uy/p.ux,theta=Math.atan2(1,A)
      // Tangent-plane angular disk extruded toward the projected deck.
      ctx.beginPath();ctx.arc(cx,cy,rad,theta-Math.PI/2,theta+Math.PI/2)
      ctx.arc(X,top,rad,theta+Math.PI/2,theta+3*Math.PI/2)
      ctx.closePath();ctx.fillStyle=wall;ctx.fill()
      if(p.r>.08){
        const spin=aulaDial.turn*.115
        for(let j=0;j<120;j++){
          const t=j*Math.PI/60+spin
          const Y=Math.sin(t),xx=Math.cos(t)
          if(Y-A*xx<.12)continue
          const sy=rad*Y,sx=rad*xx
          ctx.beginPath();ctx.moveTo(X+sx,top+sy);ctx.lineTo(cx+sx,cy+sy)
          ctx.lineWidth=.0027;ctx.strokeStyle=j%3===0?'rgba(246,246,239,.33)':'rgba(72,74,70,.15)';ctx.stroke()
        }
      }
      disk(X,top,rad,sweep(X,top,.64,highlights))
      disk(X,top,rad*.968,'#d4d5d0')
      disk(X,top,rad*.924,sweep(X,top,.98,highlights))
      disk(X,top,rad*.866,'#8c8f89')
      const face=ctx.createLinearGradient(X-rad,top-rad,X+rad,top+rad)
      ;[[0,'#dddeda'],[.26,'#f7f7f3'],[.52,'#dddeda'],[.78,'#efefed'],[1,'#c3c6c1']].forEach(([t,s])=>face.addColorStop(t,s))
      disk(X,top,rad*.842,face)
      // Micro lathe rings and broad reflection. Their low contrast preserves
      // the blank stock knob rather than inventing a painted notch or mark.
      const spin=aulaDial.turn*.115
      ctx.lineWidth=.0026
      for(let j=0;j<36;j++){
        ctx.strokeStyle=j%2?'rgba(249,250,246,.25)':'rgba(104,106,100,.10)'
        ctx.beginPath();ctx.arc(X,top,rad*(.105+j*.0203),spin+.28,spin+5.88);ctx.stroke()
      }
      ctx.restore()
      const pos=p.xy(cx,cy,z*p.ux),size=(rad+.065)*2,bw=size*p.ux,bh=size*p.uy
      const style='position:absolute;z-index:2;display:block;left:'+(pos[0]-bw/2)+'px;top:'+(pos[1]-bh/2)+'px;width:'+bw+'px;height:'+bh+'px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;touch-action:none'
      if(aulaDialBtn.getAttribute('style')!==style) aulaDialBtn.setAttribute('style',style)
      aulaDial.center=pos
    }
