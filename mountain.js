// A seeded mountainside in world meters. Distance grows downhill along -Z.
// Everything, including the collision surface, is sampled in world coordinates.
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const mix=(a,b,t)=>a+(b-a)*t;
const TILE=48;
const tileX=x=>Math.floor((x+24)/TILE), tileD=d=>Math.floor(d/TILE);
const tileKey=(i,j)=>i+','+j;
function rng(a,b,c) {
  let seed=Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791);
  return ()=>{
    seed=(seed+0x6D2B79F5)|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=(t+Math.imul(t^t>>>7,61|t))^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
function snowY(x,d) {
  return -.305*d + 1.62*Math.sin(x*.047+d*.028) + 1.08*Math.sin(d*.061-.43) +
    .62*Math.sin(x*.098+d*.053)*Math.cos(d*.094) + .44*Math.cos(x*.134-d*.061);
}
const slope=(x,d)=>(snowY(x,d+1)-snowY(x,d-1))*.5;
const bank=(x,d)=>(snowY(x+1,d)-snowY(x-1,d))*.5;

// Both lips follow the same piecewise linear contour as the rendered triangles.
function lip(q,x) {
  const u=clamp((x-q.left)*.5,0,q.edge.length-1);
  const i=Math.min(Math.floor(u),q.edge.length-2);
  return q.start+mix(q.edge[i],q.edge[i+1],u-i);
}
function inGap(q,x,d) {
  if(!q || x<=q.left || x>=q.right)return false;
  const start=lip(q,x);
  return d>=start && d<start+q.length;
}

function generateTile(i,j,seed) {
  const x0=i*TILE-24,d0=j*TILE;
  const random=rng(i,j,seed);
  const items=[];
  let cut=null;
  const add=(kind,x,d,size=1,rot=0,alt=0)=>{
    items.push({kind,x,d,size,rot,alt,hit:false});
  };
  const star=(x,d,alt=0)=>add('star',x,d,1,0,alt);
  const pine=(x,d,scale)=>add(random()<.5?'fir':'fir2',x,d,scale,random()*6.28);
  function ravine(left,right,start,length) {
    const edge=[];
    for(let x=left;x<=right;x+=2) {
      const fade=Math.min(1,(x-left)/4,(right-x)/4);
      edge.push(fade*(Math.sin(x*.41)*.67+Math.cos(x*.8+start)*.32));
    }
    cut={left,right,start,length,edge,large:length>12};
    for (const x of [left,right]) {
      add('flag',x,start-1,1.08,x<right?Math.PI:0);
      add('flag',x,start+length,1,x<right?Math.PI:0);
    }
    if(cut.large) {
      // Beacon chevrons sit on the near corners. Either side remains open.
      add('board',left+3,start-3.1,.95,0);
      add('board',right-3,start-3.1,.95,Math.PI);
      for(const side of [-1,1]) for(let k=0;k<5;k++) {
        const x=side<0?left:right;
        star(x+side*(2.5-Math.max(0,2-k)*2),start-12+k*5);
      }
    } else {
      const x=(left+right)/2;
      star(x,start-7);star(x,start-3);
      star(x,start+length*.5,1.37);star(x,start+length+3,.5);
    }
  }

  // One small clearing introduces the mechanics. It is surrounded by the same
  // continuous mountain as the rest of the map; there's no course boundary.
  if(i===0 && j===0) {
    for(const d of [8,14,20,26])star(0,d);
    add('ramp',0,35);
    add('log',0,43,1.15,.09);
    for(const d of [39,44,48])star(0,d,2.23);
    pine(-6,9,1.34);pine(-8.7,14,1.1);pine(-11,8.5,1.68);
    pine(8,7,1.58);pine(11,12,1.2);pine(12.3,9,1.7);
    add('cabin',-14,21,1.23,.48);
    add('rock',3.7,17,1.18,.25);add('rock',5.3,18,.67,-.37);
    pine(-3.7,23,.95);pine(-5.9,25,.78);
    add('snowman',7.6,24,1,-.4);
    add('flag',-2.44,34,1,Math.PI);add('flag',2.44,34);
    pine(11.7,33,1.8);pine(15,31,1.32);pine(12,38,1);
    pine(-17.8,37,1.5);pine(-21,42,.9);
    add('rock',-8.7,39,1.4,.26);add('rock',7.5,44,1.12,.33);
    pine(-5,46,1.18);
    add('flag',4.8,5.8,1.14);
  } else if(i===0&&j===1) {
    ravine(-10,12,80,8);
    add('rock',-4,61,1.2,-.2);
    pine(6.7,57,1.3);pine(8.8,61,.87);
    pine(17.8,78,1.25);pine(-18,66,1.27);
    add('log',-14,53,1.1,.16);
    add('snowman',-7,92);
  } else if(i===0&&j===2) {
    pine(-7,107,1.7);pine(-10,112,1.25);pine(-6.7,114,.93);
    add('rock',6,101,1.2,.33);add('rock',8.8,104,.72);
    add('log',-3.4,137,1.3,-.1);
    for(let n=0;n<6;n++)star(-1.7*n,116+n*5);
    pine(13,135,1.38);pine(16.5,131,1.52);
    add('cabin',-18,126,1.28,.22);
  } else if(i===0&&j===3) {
    ravine(-10,18,154,32);
    pine(-20,173,1.2);
    pine(-22,178,1.35);
  } else {
    // Irregular glades, isolated hazards and groves. No shared rows or
    // prescribed lateral positions. Keep clear approaches around ravines.
    const difficulty=clamp(d0/1250,0,1);
    if(j>0 && random()<.29) {
      const wide=random()<.46;
      const width=(wide?26:14)+Math.floor(random()*5)*2;
      const left=x0+6+Math.floor(random()*(36-width)/2)*2;
      ravine(left,left+width,d0+(wide?10:14+Math.floor(random()*7)*2),wide?32:8);
    }
    const nearGap=(x,d)=>cut && x>cut.left-6 && x<cut.right+6 &&
      d>cut.start-(cut.large?20:11) && d<cut.start+cut.length+7;
    const clear=(x,d,r)=>!nearGap(x,d) && !items.some(o=>Math.hypot(x-o.x,d-o.d)<r);
    const glade=random()<.24;
    for(let k=0;k<(glade?1:2+Math.floor(random()*3));k++) {
      const x=x0+6+random()*36,d=d0+7+random()*34;
      if(!clear(x,d,8))continue;
      const n=1+Math.floor(random()*5);
      for(let t=0;t<n;t++) {
        const a=t*2.4, r=t===0?0:2.4+random()*3.8;
        const px=x+Math.cos(a)*r,pd=d+Math.sin(a)*r;
        if(clear(px,pd,2))pine(px,pd,.85+random()*1.08);
      }
    }
    if(!cut && random()<.12) {
      const x=x0+10+random()*28,d=d0+23;
      if(clear(x,d,10))add('cabin',x,d,1+random()*.3,(random()-.5)*.9);
    }
    if(!cut && random()<.38) {
      const x=x0+7+random()*34,d=d0+14+random()*11;
      if(clear(x,d,8)&&clear(x,d+10,8)) {
        add('ramp',x,d);add('flag',x-2.4,d,1,Math.PI);add('flag',x+2.4,d);
        star(x,d-9);star(x,d+5,2);star(x,d+10,2.5);star(x,d+15,1.8);
      }
    }
    for(let k=0;k<(glade?2:4+Math.floor(difficulty*5));k++) {
      const x=x0+3+42*random(),d=d0+4+40*random();
      if(!clear(x,d,6.4)) continue;
      const p=random();
      add(p<.51?'rock':p<.76?'log':'snowman',x,d,.86+random()*.5,(random()-.5)*.85);
    }
    if(!cut && random()<.8) {
      const x=x0+10+28*random(),d=d0+4+random()*12;
      const drift=(random()-.5)*3.6;
      for(let k=0;k<6;k++) {
        const px=x+drift*k,pd=d+k*5;
        if(clear(px,pd,2.8))star(px,pd);
      }
    }
  }
  // Assign the shared strip to its eastern tile. These positions straddle
  // the seam so a grid-aligned line isn't a permanent safe route.
  if(j>=5 && random()<.64) {
    const x=x0+(random()-.5)*5, d=d0+random()*48;
    if(random()<.52)pine(x,d,1+random()*.55);
    else add(random()<.6?'rock':'log',x,d,1+random()*.3,random()-.5);
  }
  return {i,j,x0,d0,items,cut,key:tileKey(i,j),terrainKey:JSON.stringify(cut)};
}

function createCourse(seed,emit) {
  let cx=null,cd=null,buffer=0,late=0,fallen=0;
  const tiles=new Map();
  const g={
    seed,tiles,x:0,distance:0,y:0,vy:0,vx:0,lean:0,speed:16,
    stars:0,dead:false,falling:false,reason:'',ahead:null,rampHeight:0,
    get score(){return Math.floor(g.distance)+25*g.stars;},
    get height(){return snowY(g.x,g.distance)+g.y+g.rampHeight;},
    jump(){if(!g.falling)buffer=.14;},advance
  };
  function stream(){
    const i=tileX(g.x),j=tileD(g.distance);
    if(i===cx&&j===cd)return;
    cx=i;cd=j;
    for(const [key,c] of tiles)if(Math.abs(c.i-i)>4||c.j<j-1||c.j>j+4)tiles.delete(key);
    for(let a=i-4;a<=i+4;a++)for(let b=j-1;b<=j+4;b++){
      const key=tileKey(a,b);
      if(!tiles.has(key))tiles.set(key,generateTile(a,b,seed));
    }
    g.near=[];
    for(const c of tiles.values())if(Math.abs(c.i-i)<=1&&Math.abs(c.j-j)<=1)g.near.push(c);
  }
  function launch(power,name) {
    g.y+=g.rampHeight;
    g.rampHeight=0;buffer=0;late=0;
    g.vy=power;emit(name);
  }
  function crash(reason) {
    g.reason=reason;g.dead=true;emit('crash');
  }
  function advance(dt,dir) {
    if(g.dead)return;
    if(g.falling){
      fallen+=dt;g.vy-=26*dt;g.y+=g.vy*dt;
      g.distance+=dt*5;
      if(fallen>.62)crash('ravine');
      return;
    }
    const prev=g.distance;
    const speed=(16+16*(1-Math.exp(-prev/670)))*clamp(1-.48*(slope(g.x,prev)+.305),.89,1.12);
    g.speed=mix(g.speed,speed,1-Math.exp(-2.5*dt));
    const sideways=10+g.speed*.24;
    g.vx=mix(g.vx,dir*sideways,1-Math.exp(-(g.y>.02?5.6:12)*dt));
    g.lean=mix(g.lean,g.vx/sideways,1-Math.exp(-11*dt));
    g.x+=g.vx*dt;
    g.distance+=g.speed*(1-.15*g.lean**2)*dt;
    stream();
    const x=g.x,d=g.distance;
    g.ahead=null;
    let gap=null, ramp=null;
    for(const c of g.near) {
      const q=c.cut;
      if(q) {
        if(inGap(q,x,d))gap=q;
        const ahead=lip(q,x)-d;
        if(x>q.left-.35 && x<q.right+.35 && ahead>=0 &&
           ahead<g.speed*(q.large?2.05:1.55) && (!g.ahead||ahead<g.ahead.distance))
          g.ahead={distance:ahead,large:q.large,jumpNow:ahead+q.length<g.speed*.85};
      }
      for(const o of c.items)if(o.kind==='ramp' && !o.hit && d>=o.d-5.2 && prev<=o.d && Math.abs(x-o.x)<1.72)ramp=o;
    }
    if(g.y<=0 && !gap)late=.084;
    if(buffer>0 && late>0 && g.vy<=0)launch(9.5,'jump');
    buffer-=dt;late-=dt;
    const prevRamp=g.rampHeight;
    g.rampHeight=0;
    if(ramp && g.y<=0 && g.vy<=0) {
      g.rampHeight=clamp((d-ramp.d+5.2)/5.2,0,1)*1.05;
      if(d>=ramp.d){ramp.hit=true;launch(9.95,'ramp');}
    } else if(prevRamp>0&&g.y===0)g.y=prevRamp;
    if(g.y>0 || g.vy!==0 || gap) {
      const wasAir=g.y>0 || g.vy>0;
      g.vy-=21*dt;
      g.y+=g.vy*dt;
      if(g.y<=0) {
        if(gap && (wasAir || late<=0 || g.vy<-2)) {
          g.falling=true;emit('fall');return;
        }
        if(!gap) {
          if(g.vy < -2)emit('land');
          g.vy=g.y=0;
        }
      }
    }
    const high=g.y+g.rampHeight;
    for(const c of g.near)for(const o of c.items){
      const dz=o.d-d,dx=x-o.x;
      if(o.hit||Math.abs(dz)>6||Math.abs(dx)>7)continue;
      if(o.kind==='star'){
        if(Math.abs(dz)<1.34 && Math.abs(dx)<1.14 && Math.abs(high-o.alt)<1.38){
          g.stars++;o.hit=true;emit('coin',o);
        }
      } else if(o.kind==='cabin') {
        const a=Math.cos(o.rot),b=Math.sin(o.rot);
        if(Math.abs(dx*a-dz*b)<3.4*o.size+.35 && Math.abs(dx*b+dz*a)<2.7*o.size+.5)return crash('cabin');
      } else if(hitbox[o.kind]) {
        const [rx,rz,top]=hitbox[o.kind];
        const a=Math.cos(o.rot),b=Math.sin(o.rot);
        const u=(dx*a-dz*b)/(rx*o.size+.39);
        const v=(dx*b+dz*a)/(rz*o.size+.58);
        if(high<top*o.size && u*u+v*v<1)return crash(o.kind);
      }
    }
    if(Math.floor(prev/250)!==Math.floor(d/250))emit('milestone');
  }
  const hitbox={fir:[.49,.49,5],fir2:[.49,.49,5],rock:[.75,.64,1.02],snowman:[.5,.5,1.67],log:[1.28,.35,.68]};
  stream();
  return g;
}
