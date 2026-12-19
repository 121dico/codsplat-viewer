(() => {
  'use strict'
  // Each board contains the seven renders, a reference photo and the two matched crops.
  const cases = [
    {"key":"cur","name":"Curasao","mode":"dry","peak":60,"original":0,"rect":[128,0,696,324],"path":["MTN_1296","MTN_1304"],"motion":["左转 5° · 上仰 6°","Left 5° · up 6°"],"point":["上方礁脊","Upper reef ridge"],"sample":["抬头时，WaterSplatting 的浅色亮带横过礁脊，回摆时缩短。CoDSplat 的礁脊仍可辨认，远处偏暗。","As the camera tilts up, a pale band crosses the ridge in WaterSplatting and shortens on the return. The CoDSplat ridge stays visible but looks darker in the distance."],"alt":["有水时，两侧的礁脊都偏暗。留意上沿的亮带，再切换到无水观察它的长度。","The ridge looks dark on both sides with water. Compare the band at the top with the same frame without water."]},
    {"key":"iui","name":"IUI3-RedSea","mode":"dry","peak":60,"original":-1,"rect":[148,58,812,378],"path":["MTN_5903","MTN_5903"],"motion":["右转 10°","Right 10°"],"point":["右侧水域","Right edge"],"sample":["右转时，WaterSplatting 画面右边出现青黑色竖带。观察它如何进入水域，再随回摆退出。","Watch a dark teal band enter the right edge of WaterSplatting during the turn, then recede on the return."],"alt":["有水时，右缘的明暗变化较弱。切换到同帧无水画面，竖带更容易辨认。","The change at the right edge is subtle with water. Switch to the same frame without water to see the vertical band."]},
    {"key":"jp","name":"Japanese Gardens","mode":"dry","peak":45,"original":1,"rect":[68,0,696,324],"path":["MTN_1098","MTN_1106"],"motion":["右转 6° · 上仰 4°","Right 6° · up 4°"],"point":["远处礁尖","Distant reef tip"],"sample":["WaterSplatting 的黑色块面随转向压向礁尖，再向上退出。CoDSplat 的远景也偏柔。","A dark patch in WaterSplatting presses down towards the reef tip, then retreats. Distant detail is also soft in CoDSplat."],"alt":["有水时，两侧的远处礁尖都被蓝色水体部分遮住。可切换无水查看轮廓。","Blue water obscures part of the distant tip in both views. Switch off the medium to compare the outline."]},
    {"key":"pan","name":"Panama","mode":"dry","peak":60,"original":0,"rect":[0,0,638,297],"path":["MTN_1529","MTN_1529"],"motion":["左转 8° · 上仰 4°","Left 8° · up 4°"],"point":["左上方礁群","Upper left reef"],"sample":["转向时，WaterSplatting 的蓝白和紫红色长纹在礁石上方交叉。CoDSplat 也有较淡的条纹。","Blue-white and magenta streaks cross above the rocks in WaterSplatting. Fainter streaks are also visible in CoDSplat."],"alt":["水体减弱了两侧的色彩差异。留意礁石上方的斜纹随转向如何变化。","Color differences are smaller with water. Follow the diagonal streaks above the rocks through the turn."]},
    {"key":"1","name":"Clam Garden","mode":"wet","peak":60,"original":-1,"rect":[380,232,580,270],"path":["0168","0200"],"motion":["右转 15° · 俯视 4°","Right 15° · down 4°"],"point":["右侧珊瑚边缘","Right coral edge"],"sample":["WaterSplatting 的右缘出现大片暗区，粉色珊瑚被拉成长条。CoDSplat 的右缘也模糊，暗区较小。","A dark area covers the right edge in WaterSplatting as the pink coral stretches. CoDSplat also blurs at the edge, with a smaller dark patch."],"alt":["无水时，右缘的遮挡仍然可见。两侧亮度不同，可沿着珊瑚边缘比较拉伸的范围。","The occlusion at the right edge persists without water. Compare the extent of the stretched coral despite the brightness difference."]},
    {"key":"2","name":"Bluewater Reef","mode":"dry","peak":30,"original":1,"rect":[0,250,580,270],"path":["0008","0040"],"motion":["左转 12° · 上仰 9°","Left 12° · up 9°"],"point":["鱼群与礁坡","Fish and reef slope"],"sample":["WaterSplatting 中鱼身上方的暗色斜纹向水域延伸。沿着鱼和礁坡的轮廓看，区分条纹变化与色调差异。","A dark diagonal streak extends above the fish in WaterSplatting. Follow the fish and the reef edge to separate motion from differences in color."],"alt":["两侧都能看到鱼群。有水时斜纹较淡，可在同一帧切换无水观察。","The fish are visible in both views. The diagonal streak is fainter with water. Inspect the same frame without it."]},
    {"key":"3","name":"Coral Patch","mode":"wet","peak":60,"original":-1,"rect":[492,318,464,216],"path":["0024","0032"],"motion":["右转 15° · 俯视 4°","Right 15° · down 4°"],"point":["右下方沙地","Sand at lower right"],"sample":["WaterSplatting 在小块珊瑚周围出现多条放射状拖影。CoDSplat 的沙地也偏糊，条纹较少。","Radial trails extend from a small coral on the sand in WaterSplatting. The sand in CoDSplat looks soft, with fewer streaks."],"alt":["两侧色调差别较大。沿着小块珊瑚的边缘看放射状条纹随转向的变化。","The colors differ substantially. Trace the small coral and compare the radial streaks as the camera turns."]},
    {"key":"4","name":"Shallow Lagoon","mode":"dry","peak":45,"original":-1,"rect":[30,0,754,351],"path":["0048","0072"],"motion":["左转 13° · 上仰 2°","Left 13° · up 2°"],"point":["近水面区域","Near the surface"],"sample":["WaterSplatting 画面上方的红绿色块随转向移动。对照远处礁顶的位置，观察色块边界的变化。","Red and green patches move along the top of WaterSplatting. Track their edges against the distant reef."],"alt":["有水时，两侧近水面的色调接近。切换到同一帧的无水结果，观察礁顶上方的变化。","The water near the surface looks similar on both sides. Switch off the medium to inspect the area above the distant reef."]}
  ]
  const $ = id => document.getElementById(id)
  const en = new URLSearchParams(location.search).get('lang') === 'en'
  const tr = (zh, english) => en ? english : zh
  const lang = Number(en)
  const pad = (n,width=2) => String(n).padStart(width,'0')
  const frameNumber = value => Math.max(0,Math.min(120,Math.round(Number(value) || 0)))
  const player = $('player'), stage = $('stage'), video = $('clip'), seek = $('seek')
  const render = [$('ws'),$('ours')].map(canvas => canvas.getContext('2d',{alpha:false}))
  const fullPlayer = tr('viewer.html','viewer-en.html')
  const labels = {wet:tr('有水','With water'),dry:tr('无水','Without water')}
  const views = ['pair','swipe','grid']
  const shotButtons = [], stillButtons = []
  const markLabel = tr('观察帧','Key frame')
  let index=0, scene=cases[0], mode=scene.mode, frame=scene.peak, view='pair'
  let pending=null, token=0, playing=false, startAtZero=false, drawn=-1
  let tick=0, timer=0, noticeTimer=0, source='', follow=false
  function label(el,text) {
    el.setAttribute('aria-label',text)
    el.title=text
  }
  if (en) {
    document.documentElement.lang='en'
    document.title='WaterSplatting & CoDSplat · Camera turns'
    document.querySelector('meta[name=description]').content=document.querySelector('meta[property="og:description"]').content
    document.querySelectorAll('[data-en]').forEach(el => el.textContent=el.dataset.en)
    document.querySelectorAll('[data-label]').forEach(el => el.setAttribute('aria-label',el.dataset.label))
    $('home').href=$('return').href='./?lang=en'
    $('lang').textContent='中文'
    $('lang').lang='zh-Hans'
    label($('lang'),'切换到中文')
  }
  label(document.querySelector('.reel'),tr('下载八场景合集，约 23 MB','Download the eight scenes, 23 MB'))
  for (const id of ['back','next','prev','forward','rate']) $(id).title=$(id).getAttribute('aria-label')
  label($('mark'),tr('暂停在观察帧 · K','Pause at the key frame · K'))
  for (const [i,c] of cases.entries()) {
    const b=document.createElement('button')
    const img=document.createElement('img'), num=document.createElement('span'), name=document.createElement('b')
    num.textContent=pad(i+1)
    img.src='images/'+num.textContent+'.webp'
    img.alt=''
    img.decoding='async'
    name.textContent=c.name
    b.append(img,num,name)
    label(b,num.textContent+' '+c.name+' · '+c.point[lang]+' · '+labels[c.mode])
    b.id='scene-'+c.key
    b.onclick=()=>choose(i)
    $('shots').append(b)
    shotButtons.push(b)
  }
  for (const [i,title] of [tr('起点','Start'),markLabel,tr('终点','End')].entries()) {
    const b=document.createElement('button')
    b.id='still'+i
    const header=document.createElement('div'), name=document.createElement('b')
    name.textContent=title
    header.append(name,document.createElement('span'))
    const picture=document.createElement('i')
    picture.style.backgroundPosition=i*50+'% center'
    b.append(header,picture)
    b.onclick=()=>{
      pauseAt([0,scene.peak,120][i])
      if (!player.classList.contains('max')) player.scrollIntoView({block:'start'})
    }
    $('stills').append(b)
    stillButtons.push(b)
  }
  function notice(text) {
    clearTimeout(noticeTimer)
    $('message').textContent=text
    noticeTimer=setTimeout(()=>$('message').textContent='',2500)
  }
  function currentHash() {
    const p = new URLSearchParams({scene:scene.key,mode,f:frame})
    if (view!=='pair') p.set('view',view)
    if (view==='swipe') p.set('split',$('cut').value)
    return '#'+p
  }
  function updateLinks() {
    const hash=currentHash()
    $('lang').href=tr('turns.html?lang=en','turns.html')+hash
    const p=new URLSearchParams({scene:scene.key,mode})
    if (scene.original!==-1) {
      p.set('f',String(202*scene.original+frame))
      p.set('view','duo')
      p.set('pair','4')
    }
    $('original').href=fullPlayer+'#'+p
    $('viewer').href=fullPlayer+'#scene='+scene.key+'&mode='+mode+(scene.original<0?'':'&f='+(scene.original*202+frame))
    if (!playing && location.hash!==hash) {
      try { history.replaceState(null,'',hash) } catch {}
    }
  }
  function update(n) {
    frame=frameNumber(n)
    seek.value=frame
    seek.style.setProperty('--p',frame/1.2+'%')
    $('count').textContent=pad(frame+1,3)+' / 121'
    seek.setAttribute('aria-valuetext',tr('第 '+(frame+1)+' 帧，共 121 帧','Frame '+(frame+1)+' of 121'))
    for (let i=0;i<3;i++) stillButtons[i].setAttribute('aria-current',[0,scene.peak,120][i]===frame)
    $('prev').disabled=frame===0
    $('forward').disabled=frame===120
    if (!playing) updateLinks()
  }
  function prepare() {
    const id=pad(index+1)
    source='media/turns/'+id+'-'+mode
    $('number').textContent=id
    $('scene').textContent=scene.name
    $('motion').textContent=scene.motion[lang]
    $('point').textContent=scene.point[lang]
    $('note').textContent=(mode===scene.mode ? scene.sample : scene.alt)[lang]
    $('route').textContent=scene.motion[lang]+'  /  '+scene.rect[2]+' × '+scene.rect[3]+' px'
    $('route').title=scene.path.join(' → ')
    $('original').querySelector('span').textContent=scene.original<0 ? tr('主播放器 · 同场景其他轨迹','Other paths in this scene') : tr('主播放器 · 同一轨迹同一帧','Same frame in the main player')
    $('manual').hidden=true
    $('file').href=source+'.mp4'
    $('issue').hidden=true
    for (const kind of ['wet','dry']) {
      $(kind).setAttribute('aria-pressed',mode===kind)
      $(kind).dataset.sample=String(scene.mode===kind)
      $(kind).title=labels[kind]+(kind===scene.mode?tr(' · 本段观察版本',' · Featured version'):'')
    }
    shotButtons.forEach((b,i)=>b.setAttribute('aria-current',i===index))
    const rail=$('shots'), btn=shotButtons[index]
    const left=btn.offsetLeft-rail.offsetLeft
    if (left<rail.scrollLeft || left+btn.offsetWidth>rail.scrollLeft+rail.clientWidth-4) {
      rail.scrollLeft=left-(rail.clientWidth-btn.offsetWidth)/2
    }
    seek.parentElement.style.setProperty('--anchor',scene.peak/1.2+'%')
    for (let i=0;i<3;i++) {
      const n=[0,scene.peak,120][i]
      const b=stillButtons[i]
      b.querySelector('i').style.backgroundImage='url("'+source+'-strip.webp")'
      b.querySelector('span').textContent=pad(n+1,3)
      label(b,b.querySelector('b').textContent+' · '+tr('第 '+(n+1)+' 帧','Frame '+(n+1)))
    }
  }
  // Source rectangles are the lower panels of the verified 1920×1080 frame.
  // Both canvases always draw from the very same decoded image, with no color filters.
  function draw(src) {
    render[0].drawImage(src,24,624,928,432,0,0,928,432)
    render[1].drawImage(src,968,624,928,432,0,0,928,432)
  }
  function showLoading() {
    clearTimeout(timer)
    $('loading').hidden=true
    timer=setTimeout(()=>{
      if (!$('issue').hidden) return
      $('loading').textContent=tr('正在载入画面…','Loading frame…')
      $('loading').hidden=false
    },400)
  }
  function loaded() {
    clearTimeout(timer)
    $('loading').hidden=true
  }
  function setPlaying(status) {
    playing=status
    $('play').querySelector('use').setAttribute('href',status?'#pauseIcon':'#playIcon')
    label($('play'),status ? tr('暂停 · 空格','Pause · Space') : startAtZero ? tr('从起点播放 · 空格','Play from start · Space') : tr('播放 · 空格','Play · Space'))
    if (!status) cancelAnimationFrame(tick)
  }
  const position=()=>frameNumber(Math.floor(video.currentTime*24+.0001))
  function showFrame(force=false) {
    if (video.readyState<2 || video.seeking || pending!==null) return
    const n=position()
    if (!force && n===drawn) return
    draw(video)
    drawn=n
    update(n)
    loaded()
  }
  function animate() {
    showFrame()
    if (playing) tick=requestAnimationFrame(animate)
  }
  function playMedia() {
    const stamp=token
    video.playbackRate=Number($('rate').value)
    video.play().catch(error=>{
      if (token!==stamp || error.name==='AbortError') return
      setPlaying(false)
      notice(tr('请点击播放继续','Press play to continue'))
    })
  }
  function move() {
    if (pending===null || video.readyState<1) return
    // Seek inside the requested 24 fps interval to avoid boundary rounding.
    const time=(pending+.08)/24
    if (video.seeking && Math.abs(video.currentTime-time)<.0005) return
    if (video.readyState>=2 && !video.seeking && position()===pending) {
      pending=null
      showFrame(true)
    } else video.currentTime=time
  }
  function pauseAt(n) {
    startAtZero=false
    video.pause()
    setPlaying(false)
    pending=frameNumber(n)
    update(pending)
    move()
  }
  function toggle() {
    if (playing) {
      video.pause()
      setPlaying(false)
      showFrame(true)
      updateLinks()
      return
    }
    if (startAtZero || frame===120) pauseAt(0)
    startAtZero=false
    setPlaying(true)
    playMedia()
  }
  function load(i,kind,n,run=false) {
    const epoch=++token
    video.pause()
    setPlaying(false)
    index=i
    scene=cases[i]
    mode=kind||scene.mode
    startAtZero=!run && n==null
    pending=frameNumber(n??(run ? 0 : scene.peak))
    drawn=-1
    prepare()
    setPlaying(run)
    update(pending)
    updateLinks()
    for (const c of render) c.clearRect(0,0,928,432)
    const still=new Image()
    still.onload=()=>{
      if (token!==epoch || drawn!==-1 || pending!==scene.peak) return
      draw(still)
    }
    if (pending===scene.peak) {
      still.src=source+'.webp'
      video.poster=still.src
    } else video.removeAttribute('poster')
    video.src=source+'.mp4'
    video.preload='auto'
    video.load()
    showLoading()
    if (run) playMedia()
  }
  function choose(i) {
    const dest=(i+cases.length)%cases.length
    load(dest,null,null,playing)
  }
  function setView(kind,refresh=true) {
    view=views.includes(kind)?kind:'pair'
    stage.dataset.view=view
    for (const name of views) $(name).setAttribute('aria-pressed',view===name)
    if (source && refresh) {
      showFrame(true)
      updateLinks()
    }
  }
  function changeMode(kind) {
    if (kind===mode) return
    const restart=startAtZero
    load(index,kind,frame,playing)
    startAtZero=restart
    setPlaying(playing)
  }
  function readHash() {
    const p=new URLSearchParams(location.hash.slice(1))
    const i=Math.max(0,cases.findIndex(c=>c.key===p.get('scene')))
    const kind=['wet','dry'].includes(p.get('mode'))?p.get('mode'):null
    $('cut').value=p.get('split')??50
    stage.style.setProperty('--cut',$('cut').value+'%')
    setView(p.get('view'),false)
    load(i,kind,p.has('f')?frameNumber(p.get('f')):null)
  }
  video.addEventListener('loadedmetadata',()=>{
    if (video.videoWidth!==1920 || video.videoHeight!==1080) return
    video.playbackRate=Number($('rate').value)
    move()
  })
  video.addEventListener('loadeddata',move)
  video.addEventListener('seeked',()=>{
    if (video.seeking) return
    if (pending!==null && position()!==pending && video.paused) { move(); return }
    pending=null
    showFrame(true)
  })
  video.addEventListener('canplay',()=>{
    if (pending!==null) move()
    else showFrame()
  })
  video.addEventListener('playing',()=>{
    startAtZero=false
    setPlaying(true)
    loaded()
    cancelAnimationFrame(tick)
    animate()
  })
  video.addEventListener('waiting',showLoading)
  video.addEventListener('pause',()=>{
    if (!video.paused || video.ended || pending!==null) return
    setPlaying(false)
    showFrame(true)
    updateLinks()
  })
  video.addEventListener('ended',()=>{
    if (follow) load((index+1)%cases.length,null,0,true)
    else { setPlaying(false);showFrame(true) }
  })
  video.addEventListener('error',()=>{
    if (!video.error) return
    setPlaying(false)
    loaded()
    $('issue').hidden=false
  })
  $('retry').onclick=()=>load(index,mode,frame)
  $('back').onclick=()=>choose(index-1)
  $('next').onclick=()=>choose(index+1)
  $('prev').onclick=()=>pauseAt(frame-1)
  $('forward').onclick=()=>pauseAt(frame+1)
  $('play').onclick=toggle
  $('mark').onclick=()=>pauseAt(scene.peak)
  seek.oninput=()=>pauseAt(seek.value)
  $('rate').onchange=()=>video.playbackRate=Number($('rate').value)
  for (const kind of views) $(kind).onclick=()=>setView(kind)
  for (const kind of ['wet','dry']) $(kind).onclick=()=>changeMode(kind)
  $('cut').oninput=()=>{
    stage.style.setProperty('--cut',$('cut').value+'%')
    updateLinks()
  }
  stage.addEventListener('click',e=>{
    if (view!=='swipe' && $('issue').hidden && e.target.closest('canvas,figure,video,figcaption')) toggle()
  })
  function repeat(single) {
    follow=!single
    video.loop=single
    $('repeat').setAttribute('aria-pressed',single)
    $('repeat').querySelector('span').textContent=single?tr('单段循环','Loop'):tr('顺序连播','Play all')
    label($('repeat'),single?tr('正在单段循环，点击顺序连播','Looping this scene. Click to play all scenes.'):tr('正在顺序连播，点击单段循环','Playing all scenes. Click to loop this scene.'))
  }
  $('repeat').onclick=()=>{
    repeat(follow)
    notice(follow ? tr('已切换为八场景顺序连播','Playing scenes in order') : tr('已切换为单段循环','Looping this scene'))
  }
  function maximize(yes) {
    player.classList.toggle('max',yes)
    document.body.classList.toggle('locked',yes)
    $('full').querySelector('use').setAttribute('href',yes?'#shrink':'#expand')
    label($('full'),yes?tr('退出全屏','Exit full screen'):tr('全屏','Full screen'))
  }
  async function fullscreen() {
    if (player.classList.contains('max')) {
      if (document.fullscreenElement) await document.exitFullscreen().catch(()=>{})
      maximize(false)
    } else {
      maximize(true)
      if (player.requestFullscreen) await player.requestFullscreen().catch(()=>{})
    }
  }
  document.addEventListener('fullscreenchange',()=>maximize(document.fullscreenElement===player))
  $('full').onclick=fullscreen
  for (const id of ['viewer','original','lang']) {
    for (const event of ['pointerdown','focus','contextmenu','click']) $(id).addEventListener(event,updateLinks)
  }
  $('copy').onclick=async()=>{
    const url=new URL(location.href)
    url.hash=currentHash()
    try {
      await navigator.clipboard.writeText(url.href)
      notice(tr('已复制此帧链接','Frame link copied'))
    } catch {
      $('manual').hidden=false
      const field=$('manual').querySelector('input')
      field.value=url.href
      field.focus()
      field.select()
    }
  }
  $('closeManual').onclick=()=>{ $('manual').hidden=true;$('copy').focus() }
  document.addEventListener('keydown',e=>{
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key==='Escape' && player.classList.contains('max')) {fullscreen();return}
    if (e.target.matches('input,select,textarea')) return
    if (/^[1-8]$/.test(e.key)) choose(+e.key-1)
    else if (e.key==='ArrowLeft') pauseAt(frame-1)
    else if (e.key==='ArrowRight') pauseAt(frame+1)
    else if (e.key.toLowerCase()==='k') pauseAt(scene.peak)
    else if (e.code==='Space' && !e.target.closest('button,summary,a')) toggle()
    else return
    e.preventDefault()
  })
  window.addEventListener('hashchange',readHash)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden && playing) video.pause() })
  repeat(true)
  maximize(false)
  readHash()
})()
