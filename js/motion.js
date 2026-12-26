(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const header = document.querySelector('.site-header');
  const hero = document.querySelector('.hero');
  const portrait = document.querySelector('.portrait');
  const progress = document.querySelector('.progress');
  const chapters = [...document.querySelectorAll('main > section')].map(section => ({
    section, link: header.querySelector('a[href="#'+section.id+'"]:not(.brand)')
  }));
  const timelines = [...document.querySelectorAll('.timeline')];
  const clamp = v => Math.max(0, Math.min(1,v));
  let lines = [];
  let scrollRange = 1;
  let height = 0;
  let current;
  let scrolledState;
  const compact = matchMedia('(max-width: 920px), (pointer: coarse)');
  let frame = 0;
  let remeasure = true;

  // Geometry is read on resize, font load and disclosure changes. Scroll
  // updates work with cached values and only affect visible sections.
  function measure(y) {
    height = innerHeight;
    scrollRange = Math.max(1,document.documentElement.scrollHeight-height);
    for (const item of chapters) {
      const rect = item.section.getBoundingClientRect();
      item.top = rect.top+y;
      item.height = rect.height;
    }
    lines = timelines.map(element => {
      const rect = element.getBoundingClientRect();
      return {element, top: rect.top+y, length: rect.height};
    });
    remeasure = false;
  }

  function render() {
    frame = 0;
    const y = Math.max(0,scrollY);
    if (remeasure) measure(y);
    const scrolled = y>12;
    if (scrolled !== scrolledState) { header.classList.toggle('scrolled',scrolled); scrolledState=scrolled; }
    progress.style.transform = 'scaleX('+(y >= scrollRange - 3 ? 1 : clamp(y/scrollRange))+')';
    let active = chapters[0];
    for (const chapter of chapters) {
      if (chapter.top <= y + height*.34 || y >= scrollRange-2) active = chapter;
      if (reduced.matches || chapter.top > y+height || chapter.top+chapter.height < y) continue;
      const t = clamp((y+height-chapter.top)/(height+chapter.height));
      // Only move composited art layers; never repaint chapter-wide gradients on scroll.
      if (!compact.matches && (chapter.section.id==='about'||chapter.section.id==='contact')) chapter.section.style.setProperty('--shift', ((.5-t)*54).toFixed(1)+'px');
    }
    if (active !== current) {
      for (const {link} of chapters) {
        if (link === active.link) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      }
      current = active;
    }
    if (reduced.matches) return;
    if (y <= chapters[0].height) {
      const ratio = clamp(y/chapters[0].height);
      hero.style.setProperty('--depth',(ratio*(compact.matches?30:52)).toFixed(1)+'px');
      hero.style.setProperty('--rise',(-ratio*(compact.matches?12:20)).toFixed(1)+'px');
    }
    for (const l of lines) {
      const amount = clamp((y+height*.8-l.top)/l.length);
      const draw = amount.toFixed(3);
      if (l.amount !== draw) l.element.style.setProperty('--draw',draw);
      l.amount = draw;
    }
  }
  function schedule() {if (!frame) frame = requestAnimationFrame(render)}
  function resize() {remeasure = true; schedule()}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',resize);
  addEventListener('pageshow',resize);
  addEventListener('load',resize);
  if ('ResizeObserver' in window) {
    let lastHeight=0,lastWidth=0,timer;
    new ResizeObserver(([entry])=>{
      const {width,height}=entry.contentRect;
      if (Math.abs(height-lastHeight)<2 && Math.abs(width-lastWidth)<2) return;
      lastHeight=height;lastWidth=width;clearTimeout(timer);timer=setTimeout(resize,80);
    }).observe(document.body);
  }
  document.querySelector('.experience-details').addEventListener('toggle',resize);
  document.fonts?.ready.then(resize);
  render();

  // One frame loop for live pointer springs. Once an element has settled
  // it leaves the set and consumes no animation frames.
  const springs = new Set();
  let tickFrame, lastTime;
  function tick(time) {
    // Evaluate the damped spring analytically. This remains stable even
    // after dropped frames, unlike a frame-count-based approximation.
    const dt = Math.max(0,(time-lastTime)/1000);
    const damping = 12, frequency = 8;
    const fade = Math.exp(-damping*dt);
    const c = Math.cos(dt*frequency)*fade, s = Math.sin(dt*frequency)*fade;
    lastTime = time;
    for (const state of springs) {
      let settled = true;
      for (const key of ['x','y']) {
        const v = 'v'+key;
        const target = state['t'+key];
        const offset = state[key]-target;
        const phase = (state[v]+damping*offset)/frequency;
        state[key] = target + offset*c + phase*s;
        state[v] = state[v]*c - (damping*phase+frequency*offset)*s;
        if (Math.abs(state[v])>.008 || Math.abs(target-state[key])>.001) settled=false;
      }
      if (settled) {
        state.x=state.tx; state.y=state.ty;
        state.vx=state.vy=0; springs.delete(state);
      }
      const {x,y,node,strength} = state;
      node.style.setProperty('--ry',(x*strength).toFixed(2)+'deg');
      node.style.setProperty('--rx',(-y*strength).toFixed(2)+'deg');
      if (node !== portrait) {
        node.style.setProperty('--px',(50+x*50).toFixed(1)+'%');
        node.style.setProperty('--py',(50+y*50).toFixed(1)+'%');
      }
    }
    tickFrame = springs.size ? requestAnimationFrame(tick) : 0;
  }
  function track(surface,node,strength) {
    const state = {node,strength,x:0,y:0,vx:0,vy:0,tx:0,ty:0};
    let bounds;
    function set(x,y) {
      state.tx=x; state.ty=y;
      springs.add(state);
      if (!tickFrame) {
        lastTime = performance.now();
        tickFrame = requestAnimationFrame(tick);
      }
    }
    function reset() {
      if (!bounds) return;
      bounds=null;
      set(0,0);
    }
    surface.addEventListener('pointermove',e=>{
      if (reduced.matches || !fine.matches || e.pointerType==='touch') return;
      bounds ??= surface.getBoundingClientRect();
      set(2*clamp((e.clientX-bounds.x)/bounds.width)-1,2*clamp((e.clientY-bounds.y)/bounds.height)-1);
    },{passive:true});
    for (const type of ['pointerleave','pointercancel','focusout']) surface.addEventListener(type,reset);
    for (const type of ['blur','resize','scroll']) window.addEventListener(type,reset,{passive:true});
    reduced.addEventListener('change',reset);
  }
  track(hero,portrait,2.55);
  document.querySelectorAll('.skill-grid li').forEach(el => track(el,el,3.4));
  document.querySelectorAll('.project').forEach(el => track(el,el,5.2));

  // Do not keep out-of-view elements hidden. Reveal only on entry, so
  // anchor jumps, printing and keyboard access always have readable content.
  if (!('IntersectionObserver' in window)) return;
  const reveals = new IntersectionObserver(entries=>{
    let order=0;
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      if (!reduced.matches && !target.matches(':focus-within')) {
        target.style.setProperty('--wait',Math.min(198,62*order++)+'ms');
        target.classList.add('revealed');
      }
      reveals.unobserve(target);
    }
  }, {rootMargin:'0px 0px 0px 0px'});
  document.querySelectorAll('[data-reveal]').forEach(el=>reveals.observe(el));
  const visibility = new IntersectionObserver(entries=>{
    for (const entry of entries) entry.target.classList.toggle('offscreen',!entry.isIntersecting);
  });
  document.querySelectorAll('.hero,.project,#contact').forEach(el=>visibility.observe(el));
  reduced.addEventListener('change',()=>{
    document.querySelectorAll('.revealed').forEach(el=>el.classList.remove('revealed'));
    resize();
  });
})();
