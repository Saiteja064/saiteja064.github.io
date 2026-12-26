// A pair of translucent surfaces frames the portrait. Each is drawn once
// at display resolution. Scrolling only moves the composited layers.
(() => {
  const canvases = document.querySelectorAll('.landscape');
  const portrait = document.querySelector('.portrait');
  const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
  const {sin, cos, exp, PI} = Math;
  function draw(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!ctx || !w || !h) return;
    const mobile = w <= 740;
    const contact = canvas.parentElement.id === 'contact';
    const front = canvas.parentElement.classList.contains('front');
    const scale = Math.min(devicePixelRatio, mobile ? 1.2 : 1.5, Math.sqrt((mobile ? 900000 : 1800000)/(w*h)));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    ctx.scale(scale,scale);

    const portraitY = mobile ? portrait.offsetTop + portrait.parentElement.offsetTop :
      portrait.offsetTop + portrait.parentElement.offsetTop - portrait.offsetHeight/2;
    const span = portrait.offsetHeight;
    const axis = portraitY + .94*span;
    const low = h - (mobile ? 48 : 65);
    const mix = (a,b,t) => a + (b-a)*t;
    const gaussian = (x,c,r) => exp(-(((x-c)/r)**2));
    const ground = x => mix(.92*h,axis,clamp((x-.21)*3.2,0,1));
    const rim = x => mobile ?
      axis + span*(.024*cos(7*x+1.85)-.10*gaussian(x,1,.23)-.025) :
      ground(x) + span*(.029*sin(14*x-4.8)-.185*gaussian(x,1.055,.17));
    const tint = (stops,start=0,end=w) => {
      const g = ctx.createLinearGradient(start,0,end,0);
      for (const [at,color] of stops) g.addColorStop(at,color);
      return g;
    };
    function trace(fn) {
      ctx.beginPath();
      const steps = mobile ? 100 : 156;
      for (let i=0; i<=steps; i++) ctx.lineTo(i*w/steps,fn(i/steps));
    }
    function fill(fn,paint) {
      trace(fn);
      ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.closePath();
      ctx.fillStyle = paint;
      ctx.fill();
    }
    function filaments(a,b,count,color,width,alpha) {
      ctx.strokeStyle=color;
      count = Math.max(1,Math.round(count*(mobile?.62:.82)));
      for(let i=0;i<count;i++) {
        const t=i/count;
        trace(x=>mix(a(x),b(x),t));
        ctx.lineWidth=width;
        ctx.globalAlpha=alpha*(.45+.55*cos(t*PI/2));
        ctx.stroke();
      }
      ctx.globalAlpha=1;
    }
    if (contact) {
      const left=x=>h*(.78+.17*sin(4*x-1.4)+.09*sin(13*x));
      const right=x=>h*(.8-.24*cos(6.5*x+.2)+.06*cos(15*x));
      fill(right,tint([[0,'#87aecb77'],[.4,'#fff0'],[.62,'#fff0'],[1,'#759bb877']]));
      filaments(left,right,46,'#fff',.85,.67);
      filaments(right,x=>h*(.4+.53*sin(PI*x)),33,'#678dab',.55,.5);
    } else if (front) {
      const shore = ctx.createLinearGradient(0, Math.min(axis,h*.85)-span*.16,0,h);
      shore.addColorStop(0,'#aec7dc');
      shore.addColorStop(.4,'#deebf6');
      shore.addColorStop(.68,'#f3f8fc');
      shore.addColorStop(1,'#f4f8fc');
      fill(rim,shore);
      const bevel = x=>rim(x)+span*(.08+.07*cos(12*x));
      const curve = x=>mobile ? low+13*sin(x*8-2): low + span*(.037*sin(11*x)-.118*gaussian(x,1.03,.19));
      const reflection = tint([[0,'#fbfdff88'],[.25,'#ffffffcc'],[.42,'#f7faff95'],[.65,'#86adc675'],[.83,'#f1faffc2'],[1,'#6091bd9c']]);
      fill(bevel,reflection);
      filaments(rim,bevel,45,'white',.74,.73);
      filaments(rim,curve,22,'#6291b3',.55,.42);
      fill(curve,tint([[0,'#ffffff87'],[.25,'#f6faffc8'],[.58,'#f7fbfddd'],[1,'#f4f9ffd9']]));
      filaments(curve,x=>curve(x)+2,1,'white',1.6,.95);
      filaments(rim,x=>rim(x)+3,1,'white',1.8,.97);
      // Preserve the foreground occlusion under the portrait on wide screens.
      if (!mobile) {
        ctx.globalCompositeOperation='destination-in';
        ctx.fillStyle=tint([[0,'#0002'],[.24,'#0000'],[.55,'#000'],[1,'#000']]);
        ctx.fillRect(0,0,w,h);
      }
    } else {
      const a=x=>mobile ? axis+span*(-.305+.115*sin(5*x-.71)) :
        ground(x)+span*(-.15+.15*cos(9*x-2.4)-.22*gaussian(x,1,.21));
      const b=x=>mobile ? axis+span*(-.17-.16*cos(6*x)) :
        ground(x)+span*(-.156+.113*cos(8*x-2.95)-.30*gaussian(x,1.08,.18));
      const c=x=>mobile ? axis+span*(-.10+.12*sin(6*x)) :
        ground(x)+span*(-.08+.145*sin(12*x-2.6)-.06*x);
      fill(a,tint([[0,'#dbe6ee30'],[.28,'#fff2'],[.54,'#80a8ca8c'],[.73,'#e4fffebb'],[1,'#4575a8ae']]));
      filaments(a,b,54,'#fff',1,.68);
      filaments(a,x=>mix(a(x),b(x),.9),16,'#578ab5',.6,.32);
      fill(b,tint([[0,'#fff5'],[.52,'#effbffac'],[.83,'#749fc5a9'],[1,'#8fbddf77']]));
      fill(c,tint([[0,'#dceaf586'],[.45,'#d1e4f9af'],[.67,'#83b5cb99'],[1,'#6996bca8']]));
      filaments(b,c,30,'white',.8,.7);
      filaments(c,rim,56,'white',.75,.55);
      filaments(c,x=>c(x)+1,1,'white',1.8,.95);
      if (!mobile) {
        ctx.globalCompositeOperation='destination-in';
        ctx.fillStyle=tint([[0,'#0003'],[.18,'#0000'],[.32,'#0000'],[.53,'#000'],[1,'#000']]);
        ctx.fillRect(0,0,w,h);
      }
    }
  }

  const watch = canvas => {
    let timer;
    if (!('ResizeObserver' in window)) {
      draw(canvas);
      window.addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(()=>draw(canvas),150)});
      return;
    }
    let lastW=0,lastH=0;
    new ResizeObserver(()=>{
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!lastW) {lastW=w;lastH=h;draw(canvas);return;}
      if(Math.abs(w-lastW)<4 && Math.abs(h-lastH)<28) return;
      clearTimeout(timer);
      timer=setTimeout(()=>{lastW=canvas.clientWidth;lastH=canvas.clientHeight;draw(canvas);},220);
    }).observe(canvas);
  };
  if (!('IntersectionObserver' in window)) return canvases.forEach(watch);
  const approach=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      watch(entry.target);
      approach.unobserve(entry.target);
    }
  },{rootMargin:'300px'});
  canvases.forEach(canvas=>approach.observe(canvas));
})();
