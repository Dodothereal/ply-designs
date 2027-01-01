    // Injection-moulded upper/lower shells, switch-plate apertures and the
    // separate aluminium rotary encoder. All paths are authored geometry.
    function caseSurface(ctx, p) {
      const {ux:u,uy,tilt,shear,r,columns:C,levels:H,insetX:bx,insetY:by}=p
      const [x,y]=p.xy(0,0)
      ctx.save()
      ctx.transform(u,u*tilt,uy*shear,uy,x,y)
      const depth=p.depth*u/uy
      const round=(x,y,w,h,rad,fill)=>{
        ctx.beginPath();ctx.roundRect(x,y,w,h,rad);ctx.fillStyle=fill;ctx.fill()
      }
      const grad=(x0,y0,x1,y1,stops)=>{
        const g=ctx.createLinearGradient(x0,y0,x1,y1)
        for(const [t,col] of stops)g.addColorStop(t,col)
        return g
      }
      const body=(inset,offset,radius,fill)=>round(-bx+inset,-by+inset+offset,
          C+2*bx-2*inset,H+2*by-2*inset,radius,fill)
      // Rubber shadow, lower side wall, mould parting line and shell chamfer.
      const radius=.49
      ctx.save()
      ctx.shadowOffsetY=Math.min(u*.09,5);ctx.shadowBlur=Math.min(u*.20,12)
      ctx.shadowColor='rgba(0,0,0,.49)';body(.07,depth+.022,radius,'#534f49');ctx.restore()
      body(.015,depth,radius,grad(0,0,C,H,[[0,'#a5a29b'],[.47,'#d7d4cb'],[.64,'#bab5aa'],[1,'#858382']]))
      body(.01,depth*.79,radius,'#96938e')
      body(0,depth*.65,radius,'#cbc7c0')
      body(0,depth*.52,radius,'#aca8a0')
      body(0,depth*.39,radius,'#e1dfd7')
      body(0,0,radius,grad(-bx,-by,C,H,[[0,'#faf9f4'],[.28,'#e7e5df'],[.70,'#faf9f4'],[1,'#c4c0b9']]))
      body(.043,0,radius-.043,grad(0,0,C*.2,H,[[0,'#fcfbf7'],[.26,'#eeede8'],[.72,'#e5e3dd'],[1,'#d7d4cb']]))
      body(.102,0,radius-.09,grad(0,-by,C,H,[[0,'#e9e7e1'],[.42,'#e7e5df'],[.78,'#eeece6'],[1,'#e1ded7']]))
      // Diffused light is INSIDE the apertures, not a rainbow painted onto the shell.
      const illumination=aulaDial.light/100
      const plate=aulaRGBPlate()
      const glow=(path)=>{
        ctx.fillStyle='#48474c';ctx.fill(path)
        if(illumination>0){
          ctx.save();ctx.clip(path);ctx.globalAlpha*=Math.pow(illumination,.45)
          ctx.drawImage(plate,-.15,-.1,20.8,6.65);ctx.restore()
        }
        ctx.lineWidth=.014;ctx.strokeStyle='#66645f';ctx.stroke(path)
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
      // The clear perimeter light guide is narrow: just a glancing reflection
      // along the mould seam, never a painted rainbow around the white housing.
      if(illumination>0){
        ctx.save();ctx.globalAlpha*=illumination*.46
        const edge=grad(0,0,C,0,[[0,'#83bbc6'],[.11,'#c7bea9'],[.28,'#9b95e3'],
          [.41,'#81d1de'],[.65,'#d9b2df'],[.87,'#e7d4a0'],[1,'#93b7a5']])
        round(.02,H+by+depth*.66,C-.04,.022,.01,edge)
        ctx.restore()
      }
      const slit=(cx,cy,w,h,halo,ink)=>{
        round(cx-w/2-.022,cy-h/2-.018,w+.044,h+.036,w*.48,'#cccac4')
        round(cx-w/2,cy-h/2,w,h,w*.47,halo)
        round(cx-w*.26,cy-h/2+.035,w*.52,h-.07,w*.23,ink)
      }
      slit(1.51,.49,.134,.88,illumination?'#a1edd6':'#a9b5b2',illumination?'#e4ffef':'#bfc9c5')
      round(16.76,1.11,.16,.068,.034,'#d24d42')
      round(-.15,3.56,.058,.13,.025,lockLamp?'#b9edbc':'#555650')
      drawAulaEncoder(ctx,p,19.86,.445)
      ctx.restore()
    }
    // A cached, high-density image of the translucent switch plate, not an
    // image of the keyboard. Per-switch south-facing LED pools share one
    // contiguous light guide. Its aperture clip and cap shadows are live.
    let aulaPlateMaterial=null
    function aulaRGBPlate(){
      if(aulaPlateMaterial)return aulaPlateMaterial
      const img=document.createElement('canvas'),res=36
      img.width=Math.ceil(20.8*res);img.height=Math.ceil(6.65*res)
      const g=img.getContext('2d')
      g.setTransform(img.width/20.8,0,0,img.height/6.65,.15*img.width/20.8,.1*img.height/6.65)
      const palette=[[0,[66,229,125]],[1.2,[163,228,100]],[2.5,[255,199,62]],
        [3.7,[255,111,102]],[4.9,[253,101,206]],[6.4,[174,126,255]],
        [8,[106,132,255]],[9.8,[119,150,255]],[11.3,[165,128,255]],
        [13,[237,115,254]],[14.5,[255,92,176]],[15.6,[254,97,96]],
        [16.8,[255,167,84]],[18.2,[217,236,118]],[19.9,[90,227,144]],[22,[87,235,174]]]
      const color=n=>{
        const i=palette.findIndex(([x])=> x>=n)
        if(i<=0)return palette[i===0?0:palette.length-1][1]
        const [x,a]=palette[i-1],[x1,b]=palette[i],t=(n-x)/(x1-x)
        return a.map((v,j)=>Math.round(v+(b[j]-v)*t))
      }
      const c=(rgb,alpha=1)=>'rgba('+rgb.join(',')+','+alpha+')'
      const gradient=g.createLinearGradient(-.2,.9,21.5,1.3)
      palette.forEach(([n,rgb])=>gradient.addColorStop(n/22,c(rgb)))
      g.fillStyle=gradient;g.fillRect(-.15,-.1,20.8,6.65)
      for(const k of caps){
        const x=k.x+k.w*.52,y=k.y+k.h*.81
        const rgb=color(x-.42*k.y),core=rgb.map(v=>Math.round(v*.35+255*.65))
        g.save();g.translate(x,y);g.scale(k.w,Math.min(1.4,k.h))
        const b=g.createRadialGradient(0,.06,.02,0,.06,.84)
        b.addColorStop(0,c(core,.98));b.addColorStop(.28,c(core,.82))
        b.addColorStop(.6,c(rgb,.72));b.addColorStop(1,c(rgb,0))
        g.fillStyle=b;g.fillRect(-.86,-.80,1.72,1.72);g.restore()
      }
      return aulaPlateMaterial=img
    }
    function drawAulaEncoder(ctx,p,cx,cy) {
      const r=p.r, rad=.59, z=.043+r*.40
      const disk=(x,y,R,fill,ry=R)=>{
        ctx.beginPath();ctx.ellipse(x,y,R,ry,0,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill()
      }
      const spin=aulaDial.turn*.115
      const sweep=(cx,cy,angle,stops)=>{
        const g=ctx.createConicGradient(angle,cx,cy)
        for(const [t,s] of stops)g.addColorStop(t,s)
        return g
      }
      const metalStops=[[0,'#999a98'],[.12,'#f9f8f3'],[.22,'#cdcdca'],
        [.34,'#f3f4f1'],[.47,'#90928f'],[.59,'#5a5a57'],[.71,'#e6e5df'],
        [.83,'#fcfcf8'],[.92,'#adafae'],[1,'#999a98']]
      ctx.save()
      disk(cx,cy+.022,rad+.051,'#c2bfb7')
      disk(cx,cy,rad+.025,'#6d6c68')
      disk(cx,cy+.014,rad,'#c2c2bd')
      const lift=z*p.ux/(p.uy*(1-p.tilt*p.shear))
      const top=cy-lift, dx=lift*p.uy*p.shear/p.ux
      // A continuous, polished cylindrical wall, rather than two floating discs.
      const wall=ctx.createLinearGradient(cx-rad,cy,cx+rad,cy)
      ;[[0,'#7c7d7a'],[.13,'#dcddda'],[.27,'#f4f3ec'],[.52,'#b1b1ad'],[.73,'#838581'],[.9,'#ededeb'],[1,'#8e908d']].forEach(([t,s])=>wall.addColorStop(t,s))
      ctx.beginPath();ctx.moveTo(cx+dx-rad,top);ctx.lineTo(cx-rad,cy)
      ctx.ellipse(cx,cy,rad,rad,0,Math.PI,0,true)
      ctx.lineTo(cx+dx+rad,top);ctx.ellipse(cx+dx,top,rad,rad,0,0,Math.PI,true)
      ctx.closePath();ctx.fillStyle=wall;ctx.fill()
      ctx.translate(dx,0)
      disk(cx,top+.016,rad,sweep(cx,top,.64,metalStops))
      disk(cx,top,rad-.018,sweep(cx,top,.98,metalStops))
      const face=ctx.createLinearGradient(cx-rad,top-rad,cx+rad,top+rad)
      ;[[0,'#d7d7d4'],[.28,'#f6f6f3'],[.58,'#dedfdd'],[.82,'#f2f2ef'],[1,'#bfc1bf']].forEach(([t,s])=>face.addColorStop(t,s))
      disk(cx,top,rad*.865,'#acada8');disk(cx,top,rad*.825,face)
      // Fine radial lathe marks are legible close up without a false cap legend.
      ctx.lineWidth=.008
      for(let j=0;j<7;j++){
        ctx.strokeStyle=j%2?'rgba(246,246,242,.5)':'rgba(107,107,105,.18)'
        ctx.beginPath();ctx.arc(cx,top,rad*(.836+j*.017),spin+.67,spin+5.9);ctx.stroke()
      }
      ctx.restore()
      const pos=p.xy(cx,cy,z*p.ux)
      const size=(rad+.065)*2
      const bw=size*p.ux, bh=size*p.uy
      const style=`position:absolute;z-index:2;display:block;left:${pos[0]-bw/2}px;top:${pos[1]-bh/2}px;width:${bw}px;height:${bh}px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;touch-action:manipulation`
      if(aulaDialBtn.getAttribute('style')!==style) aulaDialBtn.setAttribute('style',style)
    }
