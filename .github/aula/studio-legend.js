    // Match the common amber activity inlay drawn on every cap, including
    // black and porcelain. Factory finish itself is never a data channel.
    DRAW['aula-light'] = 'M12 2.75v2.5m0 13.5v2.5M2.75 12h2.5m13.5 0h2.5M5.45 5.45l1.77 1.77m9.56 9.56 1.77 1.77m0-13.1-1.77 1.77m-9.56 9.56-1.77 1.77M12 7.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6Z'
    function legendPaint() {
      const el=$k('.kd-legend canvas')
      if(el.dataset.profile==='amber') return
      el.dataset.profile='amber'
      const w=102, h=9
      el.width=w*2;el.height=h*2
      const ctx=el.getContext('2d')
      ctx.scale(2,2)
      const steps=10, width=w/steps-2
      for(let n=0;n<steps;n++){
        const q=intensity(n,steps-1), x=n*w/steps, f=Math.sqrt(q)
        ctx.globalAlpha=.6
        ctx.fillStyle='#695b49'
        roundPath(ctx,x,0,width,h,1.35);ctx.fill()
        if(q<=0)continue
        const hue=[181,151,102].map((v,i)=>Math.round(mix(v,[243,217,150][i],f)))
        ctx.fillStyle='rgb('+hue.join(',')+')'
        ctx.globalAlpha=.48+.52*q
        roundPath(ctx,x,h*(1-q),width,h*q,Math.min(1.35,h*q*.5));ctx.fill()
      }
      ctx.globalAlpha=1
    }
