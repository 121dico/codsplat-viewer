(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const scenes = window.scenes
  const english = new URLSearchParams(location.search).get('lang') === 'en'
  const tr = (zh, en) => english ? en : zh
  const player = tr('viewer.html','viewer-en.html')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const pad = n => String(n).padStart(2,'0')
  const bounded = (n, last, def = 0) => n == null || !Number.isFinite(+n) ? def : Math.max(0, Math.min(last, Math.round(+n)))
  const setIcon = (id, name, label) => {
    $(id).querySelector('use').setAttribute('href','#i-' + name)
    $(id).setAttribute('aria-label',label)
    $(id).title = label
  }
  if (english) {
    document.documentElement.lang = 'en'
    document.title = 'CoDSplat · Underwater Novel View Synthesis'
    document.querySelector('meta[name="description"]').content = document.querySelector('meta[property="og:description"]').content
    document.querySelectorAll('[data-en]').forEach(el => el.textContent = el.dataset.en)
    document.querySelectorAll('[data-aria]').forEach(el => el.setAttribute('aria-label', el.dataset.aria))
    document.querySelectorAll('[data-viewer]').forEach(el => el.href = player)
    document.querySelectorAll('[data-turns]').forEach(el => el.search='?lang=en')
    $('lang').querySelector('span').textContent = '中文'
    $('lang').setAttribute('aria-label','切换到中文')
  }
  const card = (key, mode, f) => player + '#scene=' + encodeURIComponent(key) + '&mode=' + mode + '&f=' + f
  const sceneHash = (key, s, n, cut) => 'scene=' + encodeURIComponent(key) + '&shot=' + (s+1) + '&f=' + n + '&split=' + cut
  const frameOf = (v, last = 120) => bounded(Math.floor(v.currentTime * 24 + .001),last)

  // The cover and the main comparison never need to stream at the same time.
  const cover = $('cover'), movie = $('source'), film = $('film'), reel = $('overview')
  let autoCover = !reduced.matches && !navigator.connection?.saveData
  let inHero = false, coverTick = 0
  function coverUi() {
    const start = cover.paused
    setIcon('coverPlay', start ? 'start' : 'pause', start ? tr('播放封面','Play cover') : tr('暂停封面','Pause cover'))
    cancelAnimationFrame(coverTick)
    function tick() {
      const n = cover.readyState >= 2 ? frameOf(cover) : 60
      $('coverProgress').style.transform = 'scaleX(' + (cover.readyState >= 2 ? n/120 : 0) + ')'
      $('coverTime').textContent = pad(cover.readyState >= 2 ? Math.floor(n/24) : 0) + ' / 05'
      $('coverLink').href = '#' + sceneHash('2',0,n,50)
      if (!cover.paused && !document.hidden) coverTick = requestAnimationFrame(tick)
    }
    tick()
  }
  function syncCover() {
    if (!autoCover || !inHero || document.hidden || film.open || !movie.paused) {
      cover.pause()
      return
    }
    if (!cover.getAttribute('src') || cover.error) cover.src = 'media/bluewater.mp4'
    cover.muted = true
    cover.play().catch(() => coverUi())
  }
  cover.onplay = cover.onpause = cover.onloadeddata = coverUi
  coverUi()
  $('coverPlay').onclick = () => {
    autoCover = cover.paused
    if (autoCover) movie.pause()
    syncCover()
  }
  const observe = (el, f) => {
    if (!('IntersectionObserver' in window)) { f(true); return }
    new IntersectionObserver(([entry]) => f(entry.isIntersecting && entry.intersectionRatio >= .02), {threshold:[0,.02]}).observe(el)
  }
  observe($('top'), visible => { inHero = visible; syncCover() })
  reduced.addEventListener?.('change', () => { if (reduced.matches) { autoCover = false; syncCover() } })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { movie.pause(); reel.pause() }
    syncCover()
  })

  let index = 0, shot = 0, frame = 60, cut = 50, serial = 0, rate = 1
  let route = [], geometry = [], current = '', pending = -1, painted = -1, timer = 0
  const canvas = $('stage'), ctx = canvas.getContext('2d',{alpha:false}), pair = $('pair')
  const list = $('sceneList')
  const picks = scenes.map(({name},i) => {
    if (i === 0 || i === 4) {
      const group = document.createElement('div')
      group.className = 'group-head'
      group.textContent = i === 0 ? 'SeaThru-NeRF' : 'IHUS'
      list.append(group)
    }
    const button = document.createElement('button')
    button.className = 'scene'
    button.innerHTML = '<small>' + pad(i+1) + '</small><img width="75" alt="" src="images/' + pad(i+1) +
        '.webp"><span></span><svg aria-hidden="true"><use href="#i-arr"/></svg>'
    button.querySelector('span').textContent = name
    button.setAttribute('aria-label',pad(i+1) + ' ' + name + ' · ' + (i<4 ? 'SeaThru-NeRF':'IHUS'))
    button.onclick = () => { if (index !== i) choose(i,0,60,cut) }
    list.append(button)
    return button
  })
  function revealPick(instant) {
    if (list.scrollWidth <= list.clientWidth) return
    const btn = picks[index]
    const x = btn.getBoundingClientRect().left - list.getBoundingClientRect().left
    if (x < 8 || x + btn.offsetWidth > list.clientWidth - 8) {
      list.scrollBy({left:x - 0.05*innerWidth,behavior:instant || reduced.matches ? 'instant':'smooth'})
    }
  }
  // Decode the packed 3D camera's X, Z and heading. Use the same scale on both axes.
  function readPath(track) {
    const data = new DataView(Uint8Array.from(atob(track.rail), x => x.charCodeAt(0)).buffer)
    const raw = Array.from({length:121},(_,i) =>
      [data.getInt16(i*6),data.getInt16(i*6+2),data.getInt16(i*6+4)/100])
    const xs = raw.map(p => p[0]), zs = raw.map(p => p[1])
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
    const scale = Math.min(446 / Math.max(1,x1-x0), 88 / Math.max(1,z1-z0))
    route = raw.map(([x,z,deg]) => [
      +(270 + scale*(x - (x0+x1)/2)).toFixed(2), +(94 - scale*(z - (z0+z1)/2)).toFixed(2), deg
    ])
    geometry = route.map(([x,z]) => x + ' ' + z)
    $('rail').setAttribute('d','M' + geometry.join(' L'))
    $('start').setAttribute('cx',route[0][0])
    $('start').setAttribute('cy',route[0][1])
    $('stop').setAttribute('x',route[120][0]-4.5)
    $('stop').setAttribute('y',route[120][1]-4.5)
    $('stop').style.display = track.returning ? 'none' : ''
    $('camType').textContent = track.returning ? tr('返回起点','Round trip') : tr('移至另一机位','Between poses')
    $('camScene').textContent = scenes[index].name + tr(' · 镜头 ',' · Shot ') + pad(shot+1)
  }
  function showPosition(n) {
    frame = n
    const s = scenes[index], track = s.tracks[shot], [x,y,a] = route[n]
    $('cameraPoint').setAttribute('transform','translate(' + x + ' ' + y + ') rotate(' + a + ')')
    $('past').setAttribute('d','M' + geometry.slice(0,n+1).join(' L'))
    const k = n === 120 ? 0 : Math.sin(Math.PI*n/120)**2
    const angle = d => (d*k >= .05 ? '+' : '') + (Math.abs(d*k) < .05 ? 0 : d*k).toFixed(1) + '°'
    $('yaw').textContent = tr('附加偏航 ','Δ yaw ') + angle(track.yaw)
    $('pitch').textContent = tr('附加俯仰 ','Δ pitch ') + angle(track.pitch)
    for (const id of ['arc','seek']) {
      $(id).value = n
      $(id).style.setProperty('--progress',n/1.2 + '%')
      $(id).setAttribute('aria-valuetext',tr('帧 ','Frame ') + n + ' / 120')
    }
    $('arcN').textContent = String(n).padStart(3,'0') + ' / 120'
    $('stamp').textContent = (n/24).toFixed(2) + ' / 5.00'
    $('all').href = card(s.key,cut === 0 ? 'dry':'wet',202*shot+n)
    $('routeLink').href = $('all').getAttribute('href') + '&track=1'
  }
  function setCut(n) {
    cut = n
    $('split').value = cut
    $('split').setAttribute('aria-valuetext',cut + tr('% 有水，','% with water, ') + (100-cut) + tr('% 无水','% without water'))
    pair.style.setProperty('--cut',cut + '%')
    const width = pair.clientWidth || 360
    for (const [cls,el,v] of [['left','.wet',cut],['right','.dry',100-cut]]) {
      pair.classList.toggle(cls, v*width/100 < pair.querySelector(el).offsetWidth + 24)
    }
    if (!canvas.hidden && movie.readyState >= 2 && !movie.seeking) draw(true)
    if (route.length) showPosition(frame)
  }
  $('split').oninput = e => setCut(+e.target.value)
  window.addEventListener('resize', () => { setCut(cut); revealPick(true) })

  // A single decoded frame contains both views side by side. Exclude the codec's
  // padding row on odd-height images. There are no independent playback clocks.
  function draw(force = false) {
    if (!current || movie.readyState < 2 || movie.seeking || movie.error) return
    const f = frameOf(movie)
    if (pending >= 0 && f !== pending && movie.paused) return
    if (!force && painted === f && !canvas.hidden) return
    const {w,h} = scenes[index]
    if (movie.videoWidth !== 2*w || movie.videoHeight < h) return
    const x = Math.round(w*cut/100)
    if (x) ctx.drawImage(movie,0,0,x,h,0,0,x,h)
    if (x<w) ctx.drawImage(movie,w+x,0,w-x,h,x,0,w-x,h)
    painted = f
    pending = -1
    $('buffer').textContent = ''
    canvas.hidden = false
    $('stills').hidden = true
    showPosition(f)
  }
  function tick() {
    draw()
    if (!movie.paused) timer = requestAnimationFrame(tick)
  }
  function playUi() {
    const paused = movie.paused
    for (const id of ['play','arcPlay']) {
      setIcon(id,paused ? 'start':'pause',paused ? tr('播放','Play') : tr('暂停','Pause'))
    }
    cancelAnimationFrame(timer)
    if (!paused) { cover.pause(); tick() }
    else { draw(); syncCover() }
  }
  const busy = () => { if (current && !movie.error) $('buffer').textContent = tr('正在载入…','Loading…') }
  const failed = () => {
    if (!current) return
    $('buffer').textContent = tr('视频载入失败，点击播放重试','Video unavailable. Press play to retry.')
  }
  function seekReady() {
    if (pending < 0 || !current || movie.readyState < 1) return
    movie.currentTime = (pending + .1)/24
    movie.playbackRate = rate
  }
  movie.onloadedmetadata = seekReady
  movie.onplay = movie.onpause = movie.onended = playUi
  movie.onwaiting = busy
  movie.onplaying = movie.onseeked = movie.onloadeddata = movie.oncanplay = () => draw(true)
  movie.onerror = failed
  function load(n) {
    pending = n
    if (!current || movie.error) {
      busy()
      current = 'media/' + pad(index+1) + '-' + (shot+1) + '.mp4'
      movie.muted = true
      movie.src = current
      movie.preload = 'auto'
      movie.load()
      busy()
    } else seekReady()
  }
  function seek(n) {
    movie.pause()
    showPosition(n)
    load(n)
  }
  function toggle() {
    if (!movie.paused && !movie.error) return movie.pause()
    if (!current || movie.error || frame === 120) load(frame === 120 ? 0 : frame)
    movie.playbackRate = rate
    const token = serial
    movie.play().catch(err => {
      if (token === serial && err.name !== 'AbortError') { playUi(); failed() }
    })
  }
  $('play').onclick = $('arcPlay').onclick = toggle
  $('seek').oninput = $('arc').oninput = e => seek(+e.target.value)
  $('speed').onclick = () => {
    rate = rate === 1 ? .5 : rate === .5 ? .25 : 1
    movie.playbackRate = rate
    $('speed').textContent = rate + '×'
    $('speed').setAttribute('aria-label',tr('速度 ','Speed ') + rate + '×')
  }
  async function posters(key,token) {
    const pics = ['wet','dry'].map(type => {
      const img = new Image()
      img.src = 'images/' + key + '-' + type + '.webp'
      return img
    })
    try {
      await Promise.all(pics.map(p => p.decode()))
      if (token !== serial || !canvas.hidden || frame !== 60 || pending >= 0) return
      $('wetImage').src = pics[0].src
      $('dryImage').src = pics[1].src
      $('stills').hidden = false
      $('buffer').textContent = ''
    } catch {
      if (token === serial && !current) load(60)
    }
  }
  function choose(i, j, n = 60, p = 50, instant = false) {
    const token = ++serial
    movie.pause()
    current = ''
    if (movie.hasAttribute('src')) { movie.removeAttribute('src'); movie.load() }
    painted = pending = -1
    canvas.hidden = $('stills').hidden = true
    index = i
    shot = j
    const s = scenes[i]
    const track = s.tracks[j]
    canvas.width = s.w
    canvas.height = s.h
    pair.style.setProperty('--aspect',s.w+' / '+s.h)
    pair.style.setProperty('--ratio',s.w/s.h)
    picks.forEach((button,k) => button.setAttribute('aria-current',i===k))
    $('mobileNumber').textContent = pad(i+1) + ' / 08'
    $('sceneTitle').textContent = s.name
    $('turnForScene').hash = 'scene=' + encodeURIComponent(s.key)
    $('focus').textContent = track.focus[english?1:0]
    $('take1').setAttribute('aria-pressed',!j)
    $('take2').setAttribute('aria-pressed',!!j)
    $('buffer').textContent = tr('正在载入…','Loading…')
    readPath(track)
    frame = n
    setCut(p)
    if (n === 60) posters(pad(i+1) + '-' + (j+1),token)
    else load(n)
    revealPick(instant)
  }
  $('take1').onclick = () => { if (shot !== 0) choose(index,0,60,cut) }
  $('take2').onclick = () => { if (shot !== 1) choose(index,1,60,cut) }
  $('backScene').onclick = () => choose((index+7)%8,0,60,cut)
  $('nextScene').onclick = () => choose((index+1)%8,0,60,cut)

  const screen = $('screen')
  const full = () => !!(document.fullscreenElement || document.webkitFullscreenElement || screen.classList.contains('full'))
  function fullUi() {
    setIcon('expand',full() ? 'min':'max', full() ? tr('退出全屏','Exit full screen') : tr('全屏','Full screen'))
    requestAnimationFrame(() => setCut(cut))
  }
  $('expand').onclick = async () => {
    try {
      if (screen.classList.contains('full')) screen.classList.remove('full')
      else if (full()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      else if (screen.requestFullscreen || screen.webkitRequestFullscreen) {
        await (screen.requestFullscreen || screen.webkitRequestFullscreen).call(screen)
      } else screen.classList.add('full')
    } catch { screen.classList.toggle('full') }
    fullUi()
  }
  document.addEventListener('fullscreenchange',fullUi)
  document.addEventListener('webkitfullscreenchange',fullUi)
  document.addEventListener('keydown', e => {
    if (film.open || $('urlFallback').open || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'Escape' && screen.classList.contains('full')) { screen.classList.remove('full'); fullUi() }
    if (!full() || ['BUTTON','INPUT'].includes(e.target.tagName)) return
    if (e.key === ' ') toggle()
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') seek(bounded(frame + (e.key === 'ArrowLeft' ? -1 : 1),120))
    else return
    e.preventDefault()
  })

  const frameLink = () => {
    const u = new URL(location.href)
    u.hash = sceneHash(scenes[index].key,shot,frame,cut)
    return u
  }
  let timeout
  $('share').onclick = async () => {
    const url = frameLink().href
    try {
      await navigator.clipboard.writeText(url)
      $('status').textContent = tr('已复制此帧链接','Frame link copied')
      clearTimeout(timeout)
      timeout = setTimeout(() => $('status').textContent = '',2200)
    } catch {
      $('urlValue').value = url
      $('urlFallback').showModal()
      $('urlValue').select()
    }
  }
  $('urlClose').onclick = () => $('urlFallback').close()
  $('lang').onclick = () => {
    const u = new URL(location.href)
    if (english) u.searchParams.delete('lang')
    else u.searchParams.set('lang','en')
    if (u.hash.startsWith('#scene=') || u.hash === '#scenes') u.hash = frameLink().hash
    location.assign(u.href)
  }
  function openLink(first = false) {
    const q = new URLSearchParams(location.hash.slice(1))
    const i = scenes.findIndex(s => s.key === q.get('scene'))
    if (i < 0) {
      if (first) choose(0,0,60,50,true)
      if (location.hash === '#top') movie.pause()
      return
    }
    choose(i,q.get('shot') === '2' ? 1 : 0,bounded(q.get('f'),120,60),bounded(q.get('split'),100,50),true)
    requestAnimationFrame(() => $('scenes').scrollIntoView({block:'start',behavior:first ? 'instant':'smooth'}))
  }
  window.addEventListener('hashchange',() => openLink())
  $('coverLink').onclick = () => { if (location.hash === $('coverLink').hash) openLink() }

  // The reel has 162 frames per scene: two 81-frame crops of frames 20–100.
  const chapterBtns = scenes.map(({name},i) => {
    const btn = document.createElement('button')
    btn.textContent = name
    btn.onclick = () => {
      const t = (i*162 + .1)/24
      reel.currentTime = t
      updateChapter()
    }
    $('chapters').append(btn)
    return btn
  })
  let reelTick = 0
  function updateChapter() {
    const n = frameOf(reel,1295), i = Math.floor(n/162), dry = n%162 >= 81, s = scenes[i]
    $('chapter').textContent = pad(i+1) + '  ' + s.name + ' · ' + (dry ? tr('无水','Without water') : tr('有水','With water'))
    $('jump').href = card(s.key,dry ? 'dry':'wet',202*s.pick+(n%81)+20)
    chapterBtns.forEach((b,k) => {
      if (b.getAttribute('aria-current') !== String(k === i)) b.setAttribute('aria-current',k === i)
    })
  }
  function reelUi() {
    cancelAnimationFrame(reelTick)
    updateChapter()
    if (!reel.paused && film.open) reelTick = requestAnimationFrame(reelUi)
  }
  reel.onplay = reel.onpause = reel.onseeked = reel.onloadedmetadata = reelUi
  reel.onerror = () => $('direct').hidden = false
  $('reel').onclick = e => {
    if (!film.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    film.showModal()
    movie.pause()
    cover.pause()
    if (!reel.getAttribute('src') || reel.error) reel.src = $('reel').getAttribute('href')
    if (reel.ended) reel.currentTime = 0
    updateChapter()
    reel.play().catch(() => { if (reel.error) $('direct').hidden = false })
  }
  $('dismiss').onclick = () => film.close()
  film.onclose = () => {
    reel.pause()
    cancelAnimationFrame(reelTick)
    syncCover()
  }
  for (const d of [film,$('urlFallback')]) {
    d.addEventListener('click', e => {
      if (e.target !== d) return
      const r = d.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close()
    })
  }
  window.addEventListener('pagehide', () => { cover.pause(); movie.pause(); reel.pause() })
  window.addEventListener('pageshow', syncCover)
  openLink(true)
  playUi()
  fullUi()
})()
