    // This is a local simulation; no system volume, hardware or devices are accessed.
    const aulaDial = { mode:'volume', volume:60, light:74, muted:false, turn:0 }
    const aulaDialBtn = $k('[data-aula-dial]')
    const aulaDialStatus = $k('[data-aula-status]')
    let dialTimer=0, statusTimer=0, dragDial=null, suppressClick=false
    const dialValue=()=>aulaDial.mode==='volume'?(aulaDial.muted?'Muted':aulaDial.volume+'%'):aulaDial.light+'%'
    const dialText=()=> (aulaDial.mode==='volume'?'Volume':'Backlight')+' · '+dialValue()
    function revealDial(note=dialText()){
      aulaDialStatus.textContent=note
      aulaDialStatus.hidden=false
      clearTimeout(statusTimer)
      statusTimer=setTimeout(()=>{aulaDialStatus.hidden=true},1500)
      aulaDialBtn.setAttribute('aria-label','Demo dial: '+dialText()+'. Arrows adjust, press toggles, M changes mode.')
      announce(note)
      requestBoard()
    }
    function dialMode(){
      aulaDial.mode=aulaDial.mode==='volume'?'light':'volume'
      revealDial()
    }
    function dialAdjust(step){
      if(!step)return
      aulaDial.turn+=step
      if(aulaDial.mode==='volume'){
        aulaDial.volume=clamp(aulaDial.volume+step*4,0,100)
        aulaDial.muted=aulaDial.volume===0
      }else aulaDial.light=clamp(aulaDial.light+step*5,0,100)
      revealDial()
    }
    function dialLight(){
      aulaDial.light=aulaDial.light?0:74
      revealDial('Backlight · '+aulaDial.light+'%')
      studio.press($a('numpad'),!!aulaDial.light)
    }
    aulaDialBtn.title='Demo dial: click to mute, scroll or drag to turn, hold to switch modes'
    aulaDialBtn.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0)return
      e.stopPropagation()
      aulaDialBtn.setPointerCapture(e.pointerId)
      dragDial={x:e.clientX,y:e.clientY,last:0}
      suppressClick=false
      clearTimeout(dialTimer)
      dialTimer=setTimeout(()=>{suppressClick=true;dialMode()},650)
    })
    aulaDialBtn.addEventListener('pointermove',e=>{
      e.stopPropagation()
      if(!dragDial)return
      const d=(e.clientX-dragDial.x)-(e.clientY-dragDial.y)
      if(Math.abs(d)<4 && !dragDial.last)return
      clearTimeout(dialTimer)
      const ticks=Math.trunc(d/5), diff=ticks-dragDial.last
      if(diff){suppressClick=true;dragDial.last=ticks;dialAdjust(diff)}
    })
    for(const kind of ['pointerup','pointercancel','lostpointercapture']){
      aulaDialBtn.addEventListener(kind,e=>{
        e.stopPropagation();clearTimeout(dialTimer);dragDial=null
        if(kind==='pointercancel')suppressClick=true
      })
    }
    aulaDialBtn.addEventListener('click',e=>{
      e.stopPropagation()
      if(suppressClick){suppressClick=false;return}
      if(aulaDial.mode==='light'){dialLight();return}
      aulaDial.muted=!aulaDial.muted
      revealDial()
    })
    aulaDialBtn.addEventListener('wheel',e=>{
      if(e.ctrlKey || !e.deltaY)return
      e.preventDefault();e.stopPropagation()
      dialAdjust(e.deltaY<0?1:-1)
    },{passive:false})
    aulaDialBtn.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const key=e.key.toLowerCase()
      if(!['arrowleft','arrowright','arrowup','arrowdown','m','enter',' '].includes(key))return
      e.stopPropagation()
      if(key==='enter'||key===' '){suppressClick=false;return}
      e.preventDefault()
      if(key==='m'){if(!e.repeat)dialMode();return}
      dialAdjust(key==='arrowleft'||key==='arrowdown'?-1:1)
    })
