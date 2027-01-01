    // Native legend on other boards is untouched. The AULA factory color
    // palette remains distinct from activity; its inset is a proportional
    // amber signal shared by dark and light caps.
    function aulaLegendPaint() {
      const el=$k('.kd-legend canvas')
      if(el.dataset.profile==='aula')return
      el.dataset.profile='aula'
      const w=102,h=8
      el.width=w*2;el.height=h*2
      const ctx=el.getContext('2d');ctx.scale(2,2)
      const steps=13
      for(let n=0;n<steps;n++){
        const q=intensity(n,steps-1), x=n*w/steps, f=Math.sqrt(q)
        const ww=w/steps-1.8
        roundPath(ctx,x,0,ww,h,1.65);ctx.fillStyle='rgba(105,91,73,.42)';ctx.fill()
        if(q){
          const rgb=[181,151,102].map((v,i)=>Math.round(mix(v,[243,217,150][i],f)))
          ctx.globalAlpha=.48+.52*q
          ctx.fillStyle='rgb('+rgb.join(',')+')'
          roundPath(ctx,x,h*(1-q),ww,h*q,Math.min(1.65,h*q*.5));ctx.fill()
          ctx.globalAlpha=1
        }
      }
    }
