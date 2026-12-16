(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  let scene;
  const canvas=byId('scene');
  const failed=()=>{byId('unavailable').hidden=false;};
  try {scene=makeRenderer(canvas);} catch(error) {failed();console.error(error);return;}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();onBlur();failed();});
  canvas.addEventListener('webglcontextrestored',()=>{byId('unavailable').hidden=true;});
  const keys=new Set(), fingers=new Map();
  let tapLeft=0,tapRight=0;
  const store=(key,value)=>{
    try { localStorage.setItem('powderbound3d.'+key, String(value)); } catch {}
  };
  const read=key=>{
    try { return localStorage.getItem('powderbound3d.'+key); } catch { return null; }
  };
  let best=Number(read('best'))||0, muted=read('mute')==='true';
  let mode='ready', game=createCourse(1,onEvent);
  let previous=0,elapsed=0,notice=0,bestChime=0;
  const label=(el,icon,name,title=name)=>{
    el.querySelector('use').setAttribute('href','#'+icon);
    el.setAttribute('aria-label',name);
    el.title=title;
  };
  function updateSound() {
    sound.mute(muted);
    const name=muted?'Unmute sound':'Mute sound';
    label(byId('audio'),muted?'silent':'speaker',name,name+' (M)');
  }
  updateSound();
  byId('best').textContent=best.toLocaleString();
  function updateStats() {
    byId('score').textContent=game.score.toLocaleString();
    byId('stars').textContent=game.stars;
    byId('meters').textContent=Math.floor(game.distance).toLocaleString()+' m  ·  '+Math.round(game.speed*3.6)+' km/h';
    const warn=byId('warning'),q=game.ahead;
    warn.hidden=!q||mode!=='playing'||game.falling;
    if(!warn.hidden) {
      const touch=matchMedia('(pointer:coarse)').matches;
      warn.textContent=q.large?'Wide ravine · Steer around':!q.jumpNow?'Gap ahead':game.y>.1?'Clear the gap!':touch?'Jump now  ↑':'Jump now  ·  W / Space';
    }
  }
  function clearInput() {
    keys.clear();fingers.clear();
    tapLeft=tapRight=0;
    document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'));
  }
  function switchMode(next) {
    mode=next;document.body.dataset.mode=mode;
    previous=0;clearInput();notice=0;bestChime=0;
    byId('notice').style.opacity=0;
    byId('warning').hidden=true;
    if(mode!=='playing') sound.tick(0,0,0);
    const dialog=mode==='over'||mode==='paused';
    byId('panel').setAttribute('aria-hidden',!dialog);
    if(dialog) {
      const crash=mode==='over';
      byId('heading').textContent=crash?(game.reason==='ravine'?'Fell in!':'Wipeout!'):'Paused';
      byId('total').textContent=game.score.toLocaleString();
      byId('summary').textContent=Math.floor(game.distance).toLocaleString()+' m  ·  '+game.stars+' star'+(game.stars===1?'':'s')+'  ·  Best '+best.toLocaleString();
      byId('newbest').hidden=true;
      byId('again').querySelector('span').textContent=crash?'Ride again':'Resume';
      byId('again').querySelector('use').setAttribute('href',crash?'#retry':'#play');
    }
    if(document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  }
  function start() {
    sound.unlock();
    game=createCourse((Math.random()*4294967296)>>>0,onEvent);
    scene.effect('reset');
    switchMode('playing');updateStats();sound.play('start');
  }
  function pause() {
    if(mode==='playing') {switchMode('paused');sound.play('pause');}
    else if(mode==='paused') {sound.unlock();switchMode('playing');sound.play('resume');}
  }
  function show(text,seconds) {
    byId('notice').textContent=text;notice=seconds;
  }
  function onEvent(name) {
    sound.play(name);
    scene.effect(name);
    if(name==='coin'&&notice<.46) show('+25',.44);
    if(name==='milestone') show(Math.floor(game.distance/250)*250+' m!',1.25);
    if(name==='ramp') show('Big air!',.77);
    if(name==='crash') {
      const record=game.score>best;
      if(record) {
        best=game.score;
        store('best',best);
        byId('best').textContent=best.toLocaleString();
      }
      switchMode('over');
      if(record) {byId('newbest').hidden=false;bestChime=.48;}
    }
  }
  byId('start').onclick=start;
  byId('again').onclick=()=>mode==='paused'?pause():start();
  byId('pause').onclick=pause;
  byId('view').onclick=()=>{
    const first=scene.view();
    byId('view').setAttribute('aria-label',first?'Switch to chase view':'Switch to sled view');
    byId('view').blur();
  };
  byId('home').onclick=()=>{
    game=createCourse(1,onEvent);scene.effect('reset');switchMode('ready');
  };
  byId('audio').onclick=()=>{
    sound.unlock();muted=!muted;store('mute',muted);updateSound();
    byId('audio').blur();
    if(!muted) sound.play('resume');
  };
  byId('screen').hidden=!document.fullscreenEnabled;
  byId('screen').onclick=async()=>{
    byId('screen').blur();
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {byId('screen').hidden=true;}
  };
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement;
    label(byId('screen'),full?'shrink':'expand',full?'Exit full screen':'Full screen');
  });
  const steering = {ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const c=e.code;
    if(e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible') && (c==='Enter'||c==='Space')) return;
    if(!(c in steering)&&!['Space','Enter','ArrowUp','KeyW','Escape','KeyP','KeyR','KeyM','KeyC'].includes(c))return;
    e.preventDefault();if(e.repeat)return;
    if(c==='KeyM')byId('audio').click();
    else if(c==='KeyC'&&mode==='playing')byId('view').click();
    else if(c==='KeyP'||c==='Escape')pause();
    else if(c==='KeyR')start();
    else if(mode!=='playing') {
      if(c==='Space'||c==='Enter'||c==='ArrowUp'||c==='KeyW') mode==='paused'?pause():start();
    } else if(c in steering)keys.add(c);
    else if(c!=='Enter')game.jump();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  for(const id of ['left','right','jump']) {
    const button=byId(id);
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,id);button.classList.add('pressed');
      if(id==='jump')game.jump();
      // A quick tap can begin and end between two frames. Give it a nudge.
      if(id==='left') { tapLeft=.105;tapRight=0; }
      if(id==='right') { tapRight=.105;tapLeft=0; }
    });
    const release=e=>{
      fingers.delete(e.pointerId);
      if(![...fingers.values()].includes(id))button.classList.remove('pressed');
    };
    for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release);
  }
  function onBlur() {clearInput();if(mode==='playing')pause();}
  window.addEventListener('blur',onBlur);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)onBlur();});
  window.addEventListener('pagehide',onBlur);
  window.addEventListener('contextmenu',e=>e.preventDefault());

  function frame(ms) {
    const dt=previous?Math.max(0,Math.min(.08,(ms-previous)/1000)):0;
    previous=ms;elapsed+=dt;
    if(mode==='playing') {
      let left=tapLeft>0,right=tapRight>0;
      tapLeft-=dt;tapRight-=dt;
      for(const key of keys) { if(steering[key]<0)left=true;else right=true; }
      for(const id of fingers.values()) { if(id==='left')left=true; if(id==='right')right=true; }
      const dir=Number(right)-Number(left);
      // Substep collision and motion at 120 Hz or better regardless of display rate.
      let remaining=dt;
      while(remaining>0&&!game.dead) {
        const step=Math.min(1/120,remaining);
        game.advance(step,dir);remaining-=step;
      }
      if(!game.dead) sound.tick(game.speed,game.lean,Math.max(0,game.y));
      updateStats();
      if(notice>0) {
        notice=Math.max(0,notice-dt);
        byId('notice').style.opacity=Math.min(1,notice*6);
      }
    }
    if(bestChime>0) {
      bestChime-=dt;
      if(bestChime<=0)sound.play('best');
    }
    try {scene.draw(game,mode,elapsed,dt);}
    catch(error){failed();console.error(error);return;}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
