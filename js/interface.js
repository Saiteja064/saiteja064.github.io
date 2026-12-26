(() => {
  const root = document.documentElement;
  const menu = document.querySelector('#navigation');
  const toggle = document.querySelector('.menu-toggle');
  const isCompact = matchMedia('(max-width: 920px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // Narrow layouts use a disclosure. Without JS, the links stay visible.
  function setOpen(open, returnFocus = false) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    if (open) {
      requestAnimationFrame(() => {
        if (menu.classList.contains('open')) menu.querySelector('a').focus({preventScroll: true});
      });
    }
    if (returnFocus) toggle.focus({preventScroll: true});
  }
  function changeLayout() {
    toggle.hidden = !isCompact.matches;
    setOpen(false);
  }
  changeLayout();
  isCompact.addEventListener('change', changeLayout);
  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) setOpen(false, true);
  });
  document.addEventListener('click', event => {
    if (menu.classList.contains('open') && !toggle.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.site-header') && menu.classList.contains('open')) setOpen(false);
  });
  root.classList.add('enhanced');

  // Copy directly from the visible address. Keep it selected if the browser
  // blocks clipboard access and announce the manual alternative.
  const copy = document.querySelector('.copy-email');
  const email = document.querySelector('.email');
  const message = document.querySelector('.copy-status');
  let clearFeedback;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    clearTimeout(clearFeedback);
    const selectEmail = () => {
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(email.firstChild);
      selection.removeAllRanges();
      selection.addRange(range);
    };
    let success = false;
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      success = true;
    } catch {
      selectEmail();
      try { success = document.execCommand('copy'); } catch { /* Manual selection stays active. */ }
      if (success) getSelection().removeAllRanges();
    }
    message.textContent = success ? 'Email copied' : 'Email selected. Use Copy on your device.';
    const icon = copy.querySelector('use');
    if (success) icon.setAttribute('href','#check');
    clearFeedback = setTimeout(() => {
      message.textContent = '';
      icon.setAttribute('href','#copy');
    }, success ? 2800 : 5400);
  });

  // Keep native disclosure semantics. Measure only when toggled and let
  // the current animation reverse from its actual height on rapid clicks.
  const experience = document.querySelector('.experience-details');
  const summary = experience.querySelector('summary');
  let expansion;
  let opening = experience.open;
  summary.addEventListener('click', event => {
    if (reduce.matches || !experience.animate) return;
    event.preventDefault();
    const startHeight = experience.offsetHeight;
    opening = expansion ? !opening : !experience.open;
    expansion?.cancel();
    experience.open = true;
    experience.classList.toggle('contracting',!opening);
    const endHeight = opening ? experience.offsetHeight : summary.offsetHeight + 2;
    experience.style.overflow = 'clip';
    expansion = experience.animate([
      {height:startHeight+'px'}, {height:endHeight+'px'}
    ],{duration:300,fill:'both',easing:'cubic-bezier(.2,.8,.22,1)'});
    const motion = expansion;
    expansion.onfinish = () => {
      if (motion !== expansion) return;
      // Hold the final height until the disclosure state has been applied.
      // Otherwise the next chapter jumps for a frame on a busy main thread.
      experience.open = opening;
      expansion.cancel();
      experience.style.removeProperty('overflow');
      experience.classList.remove('contracting');
      expansion = null;
    };
  });
  reduce.addEventListener('change', () => { if (reduce.matches) expansion?.finish(); });

  // Native details are the fallback and the single source of project copy.
  const dialog = document.querySelector('#case-study');
  if (!dialog.showModal) return;
  const content = dialog.querySelector('.dialog-content');
  const close = dialog.querySelector('button');
  let origin;
  let animation;

  function showStudy(project, trigger) {
    origin = trigger;
    const diagram = project.querySelector('.schematic').cloneNode(true);
    const heading = document.createElement('h2');
    heading.id = 'study-heading';
    heading.textContent = project.querySelector('h3').textContent;
    // The dialog starts a new heading hierarchy, one level above the card.
    const study = project.querySelector('.study').cloneNode(true);
    study.querySelectorAll('h4').forEach(label => {
      const subheading = document.createElement('h3');
      subheading.textContent = label.textContent;
      label.replaceWith(subheading);
    });
    content.classList.toggle('report',project.classList.contains('report'));
    content.replaceChildren(diagram, project.querySelector('.tags').cloneNode(true), heading,
      project.querySelector('.project-body>p').cloneNode(true), study);

    dialog.showModal();
    dialog.scrollTop = 0;
    if (!reduce.matches && dialog.animate) {
      const from = project.getBoundingClientRect();
      const target = dialog.getBoundingClientRect();
      const dx = (from.x + from.width/2 - target.x - target.width/2) * .52;
      const dy = (from.y + from.height/2 - target.y - target.height/2) * .5;
      animation = dialog.animate([
        {opacity: .25, transform: 'translate('+dx+'px,'+dy+'px) scale(.78)'},
        {opacity: 1, transform: 'none'}
      ], {duration: 480, easing: 'cubic-bezier(.18,.82,.2,1)'});
    }
  }

  function closeStudy() {
    if (dialog.classList.contains('closing-study')) return;
    animation?.cancel();
    if (reduce.matches || !dialog.animate) return dialog.close();
    dialog.classList.add('closing-study');
    const card = origin.closest('.project').getBoundingClientRect();
    const dx = (card.x+card.width/2-innerWidth/2)*.32;
    const dy = (card.y+card.height/2-innerHeight/2)*.25;
    animation = dialog.animate([{opacity:1}, {opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.86)'}],{duration:240,easing:'cubic-bezier(.4,0,.8,.4)'});
    animation.onfinish = () => dialog.close();
  }
  document.querySelectorAll('.project').forEach(project => {
    const trigger = project.querySelector('summary');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-label','View case study — '+project.querySelector('h3').textContent);
    trigger.addEventListener('click', event => {
      event.preventDefault();
      showStudy(project, trigger);
    });
    project.classList.add('has-dialog');
  });
  close.addEventListener('click',closeStudy);
  dialog.addEventListener('cancel',event => {event.preventDefault(); closeStudy()});
  dialog.addEventListener('click',event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeStudy();
  });
  dialog.addEventListener('close', () => {
    dialog.classList.remove('closing-study');
    content.replaceChildren();
    origin?.focus({preventScroll:true});
  });
})();
