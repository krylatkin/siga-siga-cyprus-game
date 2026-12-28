/* Responsive board viewport; independent of rules, saved game and themes. */
(() => {
  'use strict';
  const mobile = matchMedia('(max-width: 950px)');
  const viewport = document.getElementById('boardViewport');
  const boardEl = document.getElementById('board');
  const sidebar = document.getElementById('gameSidebar');
  const dock = document.getElementById('turnDock');
  const boardFoot = document.querySelector('.boardfoot');
  const minus = document.getElementById('zoomOut');
  const plus = document.getElementById('zoomIn');
  const fit = document.getElementById('zoomReset');
  const locate = document.getElementById('focusPlayer');
  const full = document.getElementById('fullScreen');
  const tabs = Array.from(document.querySelectorAll('[data-mobile-tab]'));
  if (!viewport || !boardEl || !dock) return;
  let scale = 1, current = null, pinch = null, suppressClickUntil = 0, compact = false;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const bounds = () => viewport.getBoundingClientRect();
  const tilted = () => boardEl.dataset.graphics === '2.5d';
  const actualWidth = () => (tilted() ? boardEl.parentElement : boardEl).getBoundingClientRect().width || viewport.clientWidth || 1;
  function paintZoom() {
    viewport.dataset.zoom = String(scale);
    viewport.style.setProperty('--stage-width', (scale * 100) + '%');
    boardEl.style.setProperty('--board-width', (scale * 100) + '%');
    minus.disabled = scale <= 1;
    plus.disabled = scale >= 3;
    fit.setAttribute('aria-pressed', String(scale === 1));
    fit.title = translate('game:fitBoardHint');
    fit.textContent = scale === 1 ? translate('game:fitBoard') : Math.round(scale * 100) + '%';
  }
  let frame = 0;
  function stopZoom() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
  }
  function smooth() {
    return window.requestAnimationFrame && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
      document.body.dataset.animation !== 'off';
  }
  function zoomTo(target, point, after) {
    stopZoom();
    target = clamp(target, 1, 3);
    const start = scale;
    const duration = document.body.dataset.animation === 'fast' ? 100 : 220;
    function tick(time) {
      const t = Math.min(1, (time - began) / duration);
      setZoom(start + (target - start) * (1 - (1 - t) ** 3), point);
      if (t < 1) frame = window.requestAnimationFrame(tick);
      else { frame = 0; after?.(); }
    }
    if (!smooth() || start === target) { setZoom(target, point); after?.(); return; }
    const began = performance.now();
    frame = window.requestAnimationFrame(tick);
  }
  function setZoom(value, point, anchor) {
    const rect = bounds(), oldW = actualWidth();
    const local = point || {x:rect.width / 2,y:rect.height / 2};
    const normalized = anchor || {x:(viewport.scrollLeft + local.x) / oldW, y:(viewport.scrollTop + local.y) / oldW};
    scale = Math.round(clamp(value, 1, 3) * 100) / 100;
    paintZoom();
    if (scale === 1) {viewport.scrollLeft = 0; viewport.scrollTop = 0; return;}
    const newW = actualWidth();
    viewport.scrollLeft = normalized.x * newW - local.x;
    viewport.scrollTop = normalized.y * newW - local.y;
  }
  function follow(index, force = false) {
    if (!force && typeof preferences !== 'undefined' && !preferences.follow) return;
    if (scale === 1 || pinch || !Number.isInteger(index)) return;
    const [x,y] = tileCenter(index);
    const w = actualWidth();
    let left = x*w/100, top = y*w/100;
    if (tilted()) {
      // The perspective shortens the far edge. Follow the projected hit target.
      const cell = boardEl.querySelector('[data-cell="' + index + '"]');
      if (!cell) return;
      const rect = cell.getBoundingClientRect(), view = bounds();
      left = viewport.scrollLeft + rect.left + rect.width / 2 - view.left;
      top = viewport.scrollTop + rect.top + rect.height / 2 - view.top;
    }
    // Leave the token visible, only moving the camera when it approaches an edge.
    const inset = Math.min(35,viewport.clientWidth * .12);
    if (!force && left >= viewport.scrollLeft+inset && left <= viewport.scrollLeft+viewport.clientWidth-inset &&
        top >= viewport.scrollTop+inset && top <= viewport.scrollTop+viewport.clientHeight-inset) return;
    const x0 = left - viewport.clientWidth / 2, y0 = top - viewport.clientHeight / 2;
    if (smooth() && viewport.scrollTo) viewport.scrollTo({left:x0, top:y0, behavior:'smooth'});
    else { viewport.scrollLeft = x0; viewport.scrollTop = y0; }
  }
  function onRender(index) {
    const changed = index !== current;
    current = index;
    locate.disabled = index === null;
    if (changed) follow(index);
  }
  function setTab(key, reveal = false) {
    const selected = tabs.find(b => b.dataset.mobileTab === key);
    if (!selected) return;
    sidebar.dataset.tab = key;
    tabs.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mobileTab === key)));
    if (key === 'board') {
      if (reveal) window.scrollTo(0, 0);
      return;
    }
    if (reveal && window.getComputedStyle(dock).position === 'fixed') {
      const panel = document.getElementById(selected.getAttribute('aria-controls'));
      const heading = panel.querySelector('.panelhead');
      if (heading.getBoundingClientRect().bottom > dock.getBoundingClientRect().top) {
        panel.scrollIntoView({ block: 'start' });
      }
    }
  }
  minus.onclick = () => zoomTo(scale-.5);
  plus.onclick = () => zoomTo(scale+.5);
  fit.onclick = () => zoomTo(1);
  locate.onclick = () => {
    if (current !== null) zoomTo(Math.max(scale, 2), null, () => follow(current, true));
  };
  let drag = null;
  viewport.addEventListener('pointerdown', e => {
    if (scale === 1 || e.pointerType !== 'mouse' || e.button !== 0) return;
    stopZoom();
    drag = { id:e.pointerId, x:e.clientX, y:e.clientY, left:viewport.scrollLeft, top:viewport.scrollTop };
  });
  viewport.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    if (!(e.buttons & 1)) { drag = null; return; }
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
    if (!drag.moving && Math.hypot(dx,dy) < 5) return;
    if (!drag.moving) {
      viewport.setPointerCapture(e.pointerId);
      viewport.dataset.dragging = 'true';
      drag.moving = true;
    }
    viewport.scrollLeft = drag.left + dx;
    viewport.scrollTop = drag.top + dy;
  });
  function endDrag(e) {
    if (drag?.id !== e.pointerId) return;
    if (drag.moving) suppressClickUntil = Date.now() + 120;
    delete viewport.dataset.dragging;
    drag = null;
  }
  viewport.addEventListener('pointerup', endDrag);
  viewport.addEventListener('pointercancel', endDrag);
  viewport.addEventListener('lostpointercapture', endDrag);
  viewport.addEventListener('dragstart', e => e.preventDefault());
  tabs.forEach(b => b.onclick = () => setTab(b.dataset.mobileTab, true));
  setTab('board');
  const distance = (a,b) => Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  function midpoint(a,b) {const r=bounds();return {x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top};}
  viewport.addEventListener('touchstart', e => {
    if (e.touches.length !== 2) return;
    stopZoom();
    const [a,b]=e.touches,p=midpoint(a,b),w=actualWidth();
    pinch={distance:Math.max(distance(a,b),1),scale,anchor:{x:(viewport.scrollLeft+p.x)/w,y:(viewport.scrollTop+p.y)/w}};
    suppressClickUntil=Date.now()+1000;
    if(e.cancelable)e.preventDefault();
  },{passive:false});
  viewport.addEventListener('touchmove',e=>{
    if(!pinch || e.touches.length!==2)return;
    const [a,b]=e.touches;
    if(e.cancelable)e.preventDefault();
    setZoom(pinch.scale*distance(a,b)/pinch.distance,midpoint(a,b),pinch.anchor);
  },{passive:false});
  function endPinch(e){if(pinch&&e.touches.length<2){pinch=null;suppressClickUntil=Date.now()+350;}}
  viewport.addEventListener('touchend',endPinch);
  viewport.addEventListener('touchcancel',endPinch);
  viewport.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  function paintFull() {
    const active=!!document.fullscreenElement||compact;
    const label=translate(active ? 'game:exitFullScreen' : document.fullscreenEnabled ? 'game:fullScreen' : 'game:compactView');
    full.setAttribute('aria-label',label);full.setAttribute('title',label);full.setAttribute('aria-pressed',String(active));full.textContent=active?'✕':'⛶';
    if (!mobile.matches) full.textContent += ' ' + label;
  }
  function toggleCompact(){compact=!compact;document.body.classList.toggle('compact-view',compact);paintFull();}
  full.onclick=async()=>{
    if(compact){toggleCompact();return;}
    if(document.fullscreenElement){try{await document.exitFullscreen();}catch{}return;}
    if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen();return;}catch{}}
    toggleCompact();
  };
  document.addEventListener('fullscreenchange',paintFull);
  document.addEventListener('keydown', e => {
    if (compact && e.key === 'Escape' && !document.querySelector('dialog[open]')) toggleCompact();
  });
  function sizeDock(){
    const root=document.documentElement;
    const { height, top: dockTop } = dock.getBoundingClientRect();
    root.style.setProperty('--dock-height', height + 'px');
    // Fit the portrait overview above the whole dock, including the tab bar.
    const boardTop = bounds().top + window.scrollY;
    const available = Math.max(220, dockTop - boardTop - boardFoot.offsetHeight - 12);
    root.style.setProperty('--fit-board',available+'px');
  }
  function layoutChange(){
    stopZoom();
    scale=1;paintZoom();viewport.scrollLeft=0;viewport.scrollTop=0;

    paintFull();sizeDock();
  }
  if(mobile.addEventListener)mobile.addEventListener('change',layoutChange);else mobile.addListener(layoutChange);
  if('ResizeObserver' in window)new ResizeObserver(sizeDock).observe(dock);
  window.addEventListener('resize',sizeDock);
  document.body.classList.add('mobile-ready');
  window.SigaMobile={follow,onRender};
  onLanguageChange(() => { paintZoom(); paintFull(); sizeDock(); });
  layoutChange();onRender(typeof engine!=='undefined'&&engine.state?P().pos:null);
})();
