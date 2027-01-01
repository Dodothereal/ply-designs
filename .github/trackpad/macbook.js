'use strict'
register({
  id: 'macbook', name: 'MacBook', icon: 'macbook', studio: true,
  tags: 'macbook keyboard trackpad laptop gestures keys clicks heatmap',
  init(host) {
    const find = s => $(s,host)
    const ranges = [['1','Today'],['7','7D'],['30','30D'],['all','All']]
    const labels = {sample:'Sample data',saved:'My activity',session:'This session'}
    const metric = (id,glyph,label) =>
      `<button class="mb-metric hit" data-act="mb-metric" data-value="${id}"><span>${icon(glyph,16)}${label}</span><strong class="num mb-${id}">0</strong></button>`
    set(host,studio.tools(
      seg(ranges,'7','mb-days') + sep + ib('transfers','Save MacBook image','mb-save'),
      `<div class="mb-run flex">${btn('play','Start session','mb-start','solid')}
      <div class="mb-controls flex" hidden>${btn('pause','Pause','mb-pause')}${btn('square','End','mb-end','solid')}</div></div>`
    ) + `<div class="mb-page scroll slim grow" data-panel="keys">
      <div class="mb-head flex" data-ui="MacBook activity">
        ${metric('presses','keyboard','Key presses')}${metric('clicks','padclick','Clicks')}${metric('swipes','padswipe','Swipes')}
      </div>
      <div class="mb-switch flex">${seg([['keys','Keyboard'],['pad','Trackpad']],'keys','mb-panel')}</div>
      <div class="mb-k"></div><div class="mb-t"></div>
      <div class="mb-foot flex">
        ${solo?'':btn('keyboard','Keyboard','mb-keyboard','line')+btn('trackpad','Trackpad','mb-trackpad','line')}
        <span class="grow"></span>
        ${ib('play','Replay gestures','mb-replay','sm',17)}
        ${ib('expand','Toggle full view','mb-full','sm',17)}
      </div></div>`)
    const page = find('.mb-page')
    let source = 'sample', live = false, completed = false, active = false
    const bridge = {
      place(x,y,w,h) {
        Object.assign(find('.kd-instrument').style, {
          marginLeft:x+'px', marginTop:y+'px', width:w+'px', height:h+'px'
        })
      },
      keys(total) { find('.mb-presses').textContent = total.toLocaleString('en-US') },
      touch(map) {
        find('.mb-clicks').textContent = map.clicks.toLocaleString('en-US')
        find('.mb-swipes').textContent = map.swipes.toLocaleString('en-US')
      },
    }
    const kb = apps.find(a=>a.id==='keyboard').init(find('.mb-k'),bridge)
    const tp = apps.find(a=>a.id==='trackpad').init(find('.mb-t'),bridge)
    const k = kb.paired, t = tp.paired
    function resize() {
      tp.resize()
      kb.resize()
    }
    function panel(next) {
      if (page.dataset.panel===next) return
      page.dataset.panel = next
      studio.select(host,'mb-panel', next)
      resize()
    }
    function selectSurface(e) {
      if (e.target.closest('.kd-field')) panel('keys')
      if (e.target.closest('.tp-pad')) panel('pad')
    }
    page.addEventListener('pointerdown',selectSurface,true)
    page.addEventListener('focusin',selectSurface)
    function context() {
      if (!active) return
      studio.context(live ? (k.running()?'Recording':'Paused') : labels[source], button =>
        menu(button,Object.entries(labels).filter(([id])=>id!=='session'||completed)
          .map(([id,label])=>rowItem('layers',label,()=>choose(id),{active:source===id}))))
      find('.context-btn').disabled = live
    }
    function choose(next) {
      source = next
      if (next==='saved') { k.reload(); t.reload() }
      k.source(next==='saved'?'personal':next)
      t.source(next)
      studio.select(host,'mb-days',next==='sample'?'7':'all')
      context()
    }
    function controls() {
      byAct(host,'mb-start').hidden = live
      find('.mb-controls').hidden = !live
      const paused = live && !k.running()
      set(byAct(host,'mb-pause'),icon(paused?'play':'pause',16)+(paused?'Resume':'Pause'))
      for (const b of $$('[data-act="mb-days"],[data-act="mb-replay"],[data-act="mb-keyboard"],[data-act="mb-trackpad"]',host))
        b.disabled = live
      context()
    }
    function pause(value) {
      if (!live) return
      if (t.running()===value) t.pause()
      k.pause(value)
      controls()
    }
    function start() {
      if (live) return
      live = true
      source = 'session'
      t.reload()
      k.reload()
      t.start()
      k.start()
      studio.select(host,'mb-days','all')
      controls()
    }
    function end() {
      if (!live) return
      live = false
      completed = true
      k.end()
      t.end()
      choose('session')
      controls()
    }
    function sync() {
      if (live && (!t.running() || !k.running())) pause(true)
    }
    host.addEventListener('focusout',()=>queueMicrotask(sync))
    host.addEventListener('mousedown',e=>{
      if (live && e.target.closest('button')) e.preventDefault()
    },true)
    function full() {
      studio.press(byAct(host,'mb-full'),page.classList.toggle('mb-wide'))
      resize()
    }
    function save() {
      const base = find('.tp-deck').getBoundingClientRect()
      const unit = Math.min(base.width/1000,base.height/722)
      const canvas = document.createElement('canvas')
      canvas.width = 2400
      canvas.height = 1733
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#111'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.translate(canvas.width/2, canvas.height/2)
      ctx.scale(2.4/unit,2.4/unit)
      ctx.translate(-base.left-base.width/2,-base.top-base.height/2)
      for (const selector of ['.tp-deck','.kd-field canvas','.tp-glass']) {
        const part = find(selector), r = part.getBoundingClientRect()
        ctx.drawImage(part,r.left,r.top,r.width,r.height)
      }
      canvas.toBlob(blob=>saveBlob(blob,'Ply-MacBook.png'))
    }
    studio.events(host,{
      'mb-panel':(_,next)=>panel(next),
      'mb-metric':(_,id)=>panel(id==='presses'?'keys':'pad'),
      'mb-days':(_,v)=>{ k.range(v); t.range(v); studio.select(host,'mb-days',v) },
      'mb-replay':()=>t.playGestures(),
      'mb-save':save, 'mb-start':start, 'mb-pause':()=>pause(k.running()), 'mb-end':end,
      'mb-full':full,
      'mb-keyboard':()=>workspace('keyboard'), 'mb-trackpad':()=>workspace('trackpad'),
    })
    return {
      enter() {
        active = true
        tp.enter()
        kb.enter()
        window.addEventListener('blur',sync)
        if (source==='saved') choose(source)
        resize()
      },
      leave() {
        if (live) pause(true)
        active = false
        window.removeEventListener('blur',sync)
        kb.leave()
        tp.leave()
      },
      bar:context, resize,
      key(e,key,mod) {
        if (key==='escape') {
          if (live) pause(true)
          else if (page.classList.contains('mb-wide')) full()
          else { k.clear(); t.clear() }
          return true
        }
        if (e.target.closest('.kd-field') && /^(arrow|enter$| $|home$|end$)/.test(key)) return kb.key(e,key,mod)
        if (!mod && !live && key==='f') { full(); return true }
      },
      commands:()=>[rowItem('transfers','Save MacBook image',save),rowItem('expand','Toggle full view',full)],
      sources:{...kb.sources,...tp.sources},
    }
  },
})
