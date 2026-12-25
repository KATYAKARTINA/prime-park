'use strict';

// Positions are independent of asset names and comparison partners.
for (const r of rooms) {
  r.originals = r.views;
  r.views = groupedViews(r, presentationOrder[r.folder]).map(group => group.view);
}
const el = id => document.getElementById(id);
const stage = el('stage');
const slider = el('slider');
const modes = [...document.querySelectorAll('[data-mode]')];
const switchPair = el('switchPair');
const full = el('full');
const tabs = el('rooms');
const gallery = el('gallery');
const savedViews = new Map();
const savedPositions = new Map();
const thumbs = el('thumbs');
let loadedRoom = null;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const fmt = n => String(n).padStart(2, '0');
// Keep the same viewport for both lighting states.
function setFrame(view) {
  const frame = view.pair?.sunset ? view.pair.left : view;
  stage.style.setProperty('--aspect',frame.w + ' / ' + frame.h);
}
const light = view => view.lightLabel ?? (view.sunset ? 'Закат' : 'День');
const title = view => {
  const pair = view.pair;
  if (pair) return view.name + ' · ' + pair.labels[pair.left === view ? 0 : 1];
  return view.name + (isStill(view) && room.folder !== 'bedroom' ? ' · ' + light(view) : '');
};
let labels = ['День', 'Вечер'];
let room = rooms[0], index = 0, selected = 0, position = 50;
let activePointer = null, offset = 0, animation = 0, request = 0, waitTimer;
let dragFrame = 0, target = 50;
let lastSplit = 50;
let activePair, showingDetail = false;
let expanded = false;

function setPosition(value) {
  position = Math.max(0, Math.min(100, value));
  const mode = position === 100 ? 'day' : position === 0 ? 'evening' : 'compare';
  stage.style.setProperty('--pos', position + '%');
  stage.classList.toggle('single', mode !== 'compare');
  const number = mode === 'compare' ? Math.min(99,Math.max(1,Math.round(position))) : position;
  slider.setAttribute('aria-valuenow', number);
  slider.setAttribute('aria-valuetext', mode === 'compare'
    ? labels[0] + ' ' + number + ' %, ' + labels[1].toLowerCase() + ' ' + (100-number) + ' %'
    : mode === 'day' ? labels[0] : labels[1]);
  modes.forEach(b => {
    const pressed = String(!showingDetail && b.dataset.mode === mode);
    if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
  });
}

function rememberPosition() {
  if (position > 5 && position < 95) lastSplit = position;
}
function goTo(value) {
  cancelAnimationFrame(animation);
  if (reducedMotion.matches || value === position) return setPosition(value);
  const start = performance.now(), from = position;
  function tick(now) {
    const t = Math.max(0, Math.min(1, (now-start)/340));
    const k = t*t*(3-2*t);
    setPosition(t === 1 ? value : from + (value-from) * k);
    if (t < 1) animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
}
for (const button of modes) {
  button.onclick = () => {
    rememberPosition();
    const mode = button.dataset.mode;
    const next = mode === 'day' ? 100 : mode === 'evening' ? 0
      : showingDetail || position === 0 || position === 100 ? lastSplit : (activePair?.split ?? 50);
    if (showingDetail) show(index, {position:next, lastSplit});
    else goTo(next);
  };
}
switchPair.onclick = () => {
  if (activePair?.detail) {
    rememberPosition();
    show(index, {position, lastSplit, detail:!showingDetail});
    return;
  }
  const next = activePair?.switchTo?.view;
  if (next) show(index, {pair: next.pair, position: next.pair.split, lastSplit: next.pair.split});
};

function queueDrag(event) {
  const box = stage.getBoundingClientRect();
  target = (event.clientX - box.left - offset) * 100 / box.width;
  if (!dragFrame) dragFrame = requestAnimationFrame(() => {
    setPosition(target);
    dragFrame = 0;
  });
}
slider.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0 || activePointer !== null) return;
  cancelAnimationFrame(animation);
  const box = stage.getBoundingClientRect();
  const dx = event.clientX - box.left - box.width * position / 100;
  offset = Math.abs(dx) < 26 && position > 0 && position < 100 ? dx : 0;
  activePointer = event.pointerId;
  slider.setPointerCapture(activePointer);
  document.body.classList.add('dragging');
  queueDrag(event);
};
slider.onpointermove = event => {
  if (event.pointerId === activePointer) queueDrag(event);
};
function finishDrag(event) {
  if (event.pointerId !== activePointer) return;
  if (event.type === 'pointerup') queueDrag(event);
  cancelAnimationFrame(dragFrame);
  dragFrame = 0;
  setPosition(target < 1 ? 0 : target > 99 ? 100 : target);
  rememberPosition();
  activePointer = null;
  document.body.classList.remove('dragging');
}
slider.onpointerup = slider.onpointercancel = slider.onlostpointercapture = finishDrag;
slider.onkeydown = event => {
  const step = event.shiftKey ? 10 : 2;
  const keys = { ArrowRight: position+step, ArrowLeft: position-step,
    ArrowUp: position+step, ArrowDown: position-step, Home: 0, End: 100, ' ': activePair?.split ?? 50 };
  if (!Object.hasOwn(keys, event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  cancelAnimationFrame(animation);
  setPosition(keys[event.key]);
  rememberPosition();
};

function loadImage(path, className, description) {
  const image = new Image();
  image.className = className;
  image.alt = description;
  image.draggable = false;
  image.decoding = 'async';
  image.fetchPriority = 'high';
  image.src = path;
  return image.decode().then(() => image);
}
function revealThumb() {
  if (expanded || !gallery.classList.contains('many-views')) return;
  const active = thumbs.querySelector('[aria-current]');
  if (!active) return;
  const box = active.getBoundingClientRect();
  const rail = thumbs.getBoundingClientRect();
  const shift = (a,b,low,high) => a < low-1 ? a-low : b > high+1 ? b-high : 0;
  const dx = shift(box.left,box.right,rail.left+5,rail.right-5);
  const dy = shift(box.top,box.bottom,rail.top+5,rail.bottom-5);
  if (dx || dy) thumbs.scrollBy({left:dx, top:dy, behavior:'instant'});
}
new ResizeObserver(revealThumb).observe(thumbs);

function markCurrent(n) {
  [...thumbs.children].forEach((b,k) => {
    if (n === k) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
  });
  el('current').textContent = fmt(n+1);
  el('caption').textContent = showingDetail ? activePair.detail.view.name : title(room.views[n]);
  revealThumb();
}

function displayIndex(n, saved) {
  const view = room.views[n];
  const still = Boolean(isStill(view));
  const pair = saved?.pair ?? view.pair;
  activePair = pair;
  showingDetail = Boolean(pair?.detail && saved?.detail);
  if (saved) {
    position = saved.position;
    lastSplit = saved.lastSplit;
  }
  switchPair.hidden = !pair?.switchTo && !pair?.detail;
  switchPair.removeAttribute('aria-pressed');
  if (pair?.detail) {
    switchPair.querySelector('span').textContent = pair.detail.label;
    switchPair.title = showingDetail ? 'Вернуться к сравнению' : pair.detail.view.name;
    switchPair.setAttribute('aria-pressed',String(showingDetail));
  } else if (pair?.switchTo) {
    switchPair.querySelector('span').textContent = pair.switchTo.label;
    switchPair.title = 'Сравнить варианты — ' + pair.switchTo.view.pair.labels.join(' / ');
  }
  labels = pair?.labels ?? ['День', 'Вечер'];
  slider.hidden = still || showingDetail;
  gallery.classList.toggle('day-only',still);
  el('dayLabel').hidden = !still;
  const bedroom = room.folder === 'bedroom';
  el('dayLabel').querySelector('span').textContent = bedroom ? view.name : light(view);
  el('dayLabel').querySelector('svg').toggleAttribute('hidden',bedroom);
  el('dayLabel').querySelector('use').setAttribute('href',view.sunset ? '#sunset' : '#sun');
  el('modes').inert = still;
  el('modes').classList.toggle('variants',Boolean(pair && !pair.sunset));
  modes[0].querySelector('span').textContent = labels[0];
  modes[2].querySelector('span').textContent = labels[1];
  modes[2].querySelector('use').setAttribute('href',pair?.sunset ? '#sunset' : '#moon');
  slider.setAttribute('aria-label',room.name + ', ' + (pair
    ? pair.sunset ? view.name + '. ' + labels.join(' и ') : pair.left.name + ' и ' + pair.right.name
    : view.name + '. Доля дневного света'));
  markCurrent(n);
  if (!saved) lastSplit = pair?.split ?? 50;
  setPosition(saved?.position ?? lastSplit);
}

async function show(n, saved) {
  if (!room.views.length) return;
  const currentRequest = ++request;
  selected = (n + room.views.length) % room.views.length;
  const view = room.views[selected];
  clearTimeout(waitTimer);
  el('error').hidden = true;
  el('loading').hidden = true;
  el('canvas').setAttribute('aria-busy','true');
  waitTimer = setTimeout(() => {
    el('status').textContent = 'Загрузка. ' + view.name;
    el('loading').hidden = false;
  }, 300);
  try {
    // Replace both images together, even when requests finish out of order.
    const pair = saved?.pair ?? view.pair;
    const detail = saved?.detail && pair?.detail?.view;
    const still = isStill(view) || Boolean(detail);
    const left = detail || pair?.left || view;
    const right = pair?.right ?? view;
    const [day, evening, aligned] = await Promise.all([
      loadImage(src(room,left,'day'),still ? 'still' : 'day',detail ? detail.name : left.ext ? title(left) : left.name + ' днём'),
      still ? null : loadImage(src(room,right,'evening'),'evening',right.ext ? title(right) : right.name + ' вечером'),
      right.aligned ? loadImage('assets/' + right.aligned + '.webp?v=2','aligned','').catch(() => null) : null
    ]);
    if (currentRequest !== request) return;
    cancelAnimationFrame(animation);
    index = selected;
    loadedRoom = room;
    savedViews.set(room, index);
    setFrame(view);
    el('pair').replaceChildren(...[evening,aligned,day].filter(Boolean));
    stage.classList.remove('pending');
    displayIndex(index, saved);
  } catch {
    if (currentRequest !== request) return;
    el('error').hidden = false;
    el('retry').onclick = () => show(selected, saved);
  } finally {
    if (currentRequest === request) {
      clearTimeout(waitTimer);
      el('canvas').setAttribute('aria-busy','false');
      el('loading').hidden = true;
      el('status').textContent = '';
    }
  }
}

function openRoom(r, focusTab = false, linkedView, compare = false) {
  const linkedIndex = r.views.indexOf(linkedView?.parent ?? linkedView?.pair?.left ?? linkedView);
  const active = tabs.children[rooms.indexOf(r)];
  if (focusTab) active.focus({preventScroll:true});
  revealTab(active);
  if (!linkedView && active.getAttribute('aria-selected') === 'true') return;

  // An image request that finishes late must never change another room.
  ++request;
  cancelAnimationFrame(animation);
  if (loadedRoom === room) savedPositions.set(room,{position,lastSplit,pair:activePair,detail:showingDetail});
  clearTimeout(waitTimer);
  el('loading').hidden = el('error').hidden = true;
  el('status').textContent = '';
  el('canvas').setAttribute('aria-busy','false');
  room = r;
  if (!linkedView && (location.hash || room !== rooms[0])) history.replaceState(null,'','#' + room.folder);
  el('roomName').textContent = room.name;
  document.title = el('projectName').textContent + ' · ' + room.name;
  el('canvas').setAttribute('aria-labelledby',active.id);
  [...tabs.children].forEach(button => {
    button.setAttribute('aria-selected', String(button === active));
    button.tabIndex = button === active ? 0 : -1;
  });
  const empty = room.views.length === 0;
  gallery.classList.toggle('empty',empty);
  stage.hidden = empty;
  el('emptyRoom').hidden = !empty;
  el('canvas').tabIndex = empty ? 0 : -1;
  if (empty) return;

  selected = index = linkedView ? linkedIndex : (savedViews.get(room) ?? 0);
  if (!linkedView && loadedRoom === room && !stage.classList.contains('pending')) {
    revealThumb();
    return;
  }
  const split = linkedView?.pair?.split ?? 50;
  const start = linkedView?.pair && !compare ? (linkedView === linkedView.pair.left ? 100 : 0) : split;
  const saved = linkedView ? {pair: linkedView.pair, position: start, lastSplit: split, detail: Boolean(linkedView.parent)} : savedPositions.get(room);
  position = saved?.position ?? 50;
  lastSplit = saved?.lastSplit ?? 50;
  el('total').textContent = fmt(room.views.length);
  const buttons = room.views.map((view,k) => {
    const button = document.createElement('button');
    const preview = new Image();
    button.className = 'thumb';
    preview.alt = '';
    preview.src = src(room,view,'thumb');
    preview.draggable = false;
    button.title = view.pair
      ? view.name + ' · ' + [...view.pair.labels,view.pair.switchTo?.label ?? view.pair.detail?.label].filter(Boolean).join(' / ')
      : title(view);
    if (view.w > view.h) button.classList.add('landscape');
    button.setAttribute('aria-label',fmt(k+1) + '. ' + button.title);
    button.append(preview);
    button.onclick = () => show(k);
    return button;
  });
  gallery.classList.toggle('eight-views', buttons.length === 8);
  gallery.classList.toggle('two-views', buttons.length === 2);
  gallery.classList.toggle('many-views', buttons.length >= 5);
  thumbs.replaceChildren(...buttons);
  thumbs.scrollTo(0,0);
  stage.classList.add('pending');
  setFrame(room.views[index]);
  el('pair').replaceChildren(buttons[index].firstChild.cloneNode());
  displayIndex(index,saved);
  show(index,saved);
}

function horizontalTabs() {
  return getComputedStyle(tabs).flexDirection === 'row';
}
function scrollTabs(left, smooth = true) {
  tabs.scrollTo({left, behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant'});
}
function revealTab(button, smooth = true) {
  if (!button || !horizontalTabs()) return;
  const box = button.getBoundingClientRect();
  const strip = tabs.getBoundingClientRect();
  if (box.left < strip.left + 18 || box.right > strip.right - 18) {
    scrollTabs(tabs.scrollLeft + box.left - strip.left - (strip.width - box.width)/2, smooth);
  }
}
function updateScrollButtons() {
  const end = tabs.scrollWidth - tabs.clientWidth;
  el('earlier').disabled = tabs.scrollLeft <= 1;
  el('later').disabled = tabs.scrollLeft >= end - 1;
}
function layoutTabs() {
  if (expanded) return;
  const row = horizontalTabs();
  tabs.setAttribute('aria-orientation',row ? 'horizontal' : 'vertical');
  const contentWidth = [...tabs.children].reduce((sum,b) => sum + b.getBoundingClientRect().width, 0)
    + (tabs.children.length-1) * (parseFloat(getComputedStyle(tabs).columnGap) || 0);
  const overflow = row && contentWidth > tabs.parentElement.clientWidth + 1;
  el('earlier').hidden = el('later').hidden = !overflow;
  if (overflow) revealTab(tabs.querySelector('[aria-selected=true]'),false);
  else tabs.scrollLeft = 0;
  updateScrollButtons();
}
rooms.forEach(r => {
  const button = document.createElement('button');
  button.id = 'tab-' + r.folder;
  button.setAttribute('role','tab');
  button.setAttribute('aria-controls','canvas');
  button.textContent = r.name;
  button.onclick = () => openRoom(r);
  tabs.appendChild(button);
});
tabs.onkeydown = event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const i = rooms.indexOf(room);
  const keys = {Home:0, End:rooms.length-1, ArrowLeft:i-1, ArrowUp:i-1, ArrowRight:i+1, ArrowDown:i+1};
  if (!Object.hasOwn(keys,event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  openRoom(rooms[(keys[event.key]+rooms.length)%rooms.length], true);
};
el('earlier').onclick = () => scrollTabs(tabs.scrollLeft - tabs.clientWidth * .78);
el('later').onclick = () => scrollTabs(tabs.scrollLeft + tabs.clientWidth * .78);
tabs.onscroll = updateScrollButtons;
new ResizeObserver(layoutTabs).observe(tabs.parentElement);
el('prev').onclick = () => show(selected-1);
el('next').onclick = () => show(selected+1);

function setFocusMode(on) {
  expanded = on;
  document.body.classList.toggle('focus',on);
  full.title = on ? 'Выйти из полноэкранного режима' : 'На весь экран';
  full.setAttribute('aria-label', full.title);
  full.querySelector('use').setAttribute('href',on ? '#close' : '#expand');
  document.querySelector('meta[name=theme-color]').content = on ? '#050504' : '#080807';
}
const nativeFull = () => document.fullscreenElement || document.webkitFullscreenElement;
async function toggleFull() {
  if (!room.views.length) return;
  const host = gallery;
  if (expanded) {
    setFocusMode(false);
    if (nativeFull()) {
      const quit = document.exitFullscreen || document.webkitExitFullscreen;
      try { await quit?.call(document); } catch { setFocusMode(Boolean(nativeFull())); }
    }
  } else {
    setFocusMode(true);
    const enter = host.requestFullscreen || host.webkitRequestFullscreen;
    try { await enter?.call(host); } catch { /* Keep the edge-to-edge layout on iOS and in embedded browsers. */ }
  }
}
full.onclick = toggleFull;
for (const name of ['fullscreenchange','webkitfullscreenchange']) {
  document.addEventListener(name, () => setFocusMode(Boolean(nativeFull())));
}
window.addEventListener('keydown', event => {
  if (!room.views.length || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
  switch (event.key) {
    case 'ArrowRight': case 'PageDown': show(selected+1); break;
    case 'ArrowLeft': case 'PageUp': show(selected-1); break;
    case 'Escape': if (expanded) toggleFull(); else return; break;
    default:
      if (event.code !== 'KeyF' || event.repeat) return;
      toggleFull();
  }
  event.preventDefault();
});
function openLinkedRoom() {
  let [folder, route, key] = location.hash.slice(1).split('/');
  if (folder === 'kitchen-living') {
    // Older links continue to open the corresponding current view.
    if (route === 'compare') key = ({ windows:'screens', 'hall-sunset':'hall' })[key] ?? key;
    if (route === 'view') key = ({ '23':'04', '24':'11', '27':'31' })[key] ?? key;
    if (route === 'view' && key === '26') key = '30';
  }
  const linked = rooms.find(r => r.folder === folder) ?? rooms[0];
  const linkedView = key ? linked.originals.find(view =>
    route === 'compare' ? view.compareKey === key : route === 'view' && view.id === key
  ) : undefined;
  openRoom(linked, false, linkedView, route === 'compare');
}
window.addEventListener('hashchange', openLinkedRoom);
openLinkedRoom();
layoutTabs();
