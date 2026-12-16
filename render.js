function makeRenderer(canvas) {
  const T=THREE;
  const renderer=new T.WebGLRenderer({canvas,alpha:false,depth:true,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.095,650);
  scene.background=new T.Color(0xc6e3f6);
  scene.fog=new T.Fog(0xc6e3f6,31,152);
  const sky=skyline(scene);
  const ambient=new T.HemisphereLight(0xc1dfff,0x9abadd,1.96);
  const sun=new T.DirectionalLight(0xfff2df,2.01);
  scene.add(ambient,sun,sun.target);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const mobile=matchMedia('(pointer:coarse)').matches;
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  sun.castShadow=true;
  sun.shadow.mapSize.setScalar(mobile?1024:1536);
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:24,bottom:-20,near:2,far:105});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00035;sun.shadow.normalBias=.026;
  const terrainMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const modelMaterial=new T.MeshLambertMaterial({vertexColors:true});
  const pickupMaterial=new T.MeshLambertMaterial({vertexColors:true,emissive:0x8f4400,emissiveIntensity:.62});
  const tiles=new Map(),pools={};
  for(const [key,model] of Object.entries(makeModels())) {
    const geo=bakeModel(model);
    const pool=new T.InstancedMesh(geo,key==='star'?pickupMaterial:modelMaterial,512);
    pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
    pool.receiveShadow=true;
    pool.castShadow=key!=='star';
    pool.frustumCulled=false;
    scene.add(pool);pools[key]=pool;
  }
  const sled=buildSled();
  scene.add(sled.root,sled.cockpit);
  sled.root.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true;}});
  const dummy=new T.Object3D();
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xf9ffff}),100);
  spray.frustumCulled=false;scene.add(spray);
  const flakes=[],marks=[];
  const trackGeo=new T.BufferGeometry();
  const trackCoords=new T.BufferAttribute(new Float32Array(6*3*100*2),3);
  trackGeo.setAttribute('position',trackCoords);
  const tracks=new T.Mesh(trackGeo,new T.MeshBasicMaterial({color:0x90bed9,side:T.DoubleSide}));
  tracks.frustumCulled=false;scene.add(tracks);

  let time=0,width=0,height=0,scale=1,first=false,fall=0,kick=0,hit=0;
  let headX=0,viewSlope=0,action=0,yaw=0,grab=0,last=null;
  const target=new T.Vector3();
  function resize() {
    width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
    camera.aspect=width/height;
    const ratio=Math.min(devicePixelRatio||1,mobile?1.65:1.5,Math.sqrt(2100000/(width*height)));
    renderer.setPixelRatio(ratio*scale);
    renderer.setSize(width,height,false);
    camera.updateProjectionMatrix();
  }
  resize();
  function effect(event) {
    if(event==='reset') {
      flakes.length=marks.length=0;
      kick=fall=hit=grab=0;last=null;
    }
    if(event==='land')kick=.18;
    if(event==='crash')hit=.3;
    if(event==='ramp')grab=.8;
  }

  function populate(s,ready) {
    for(const [key,mesh] of tiles)if(!s.tiles.has(key)||mesh.userData.cut!==s.tiles.get(key).terrainKey) {
      scene.remove(mesh);mesh.geometry.dispose();tiles.delete(key);
    }
    for(const pool of Object.values(pools))pool.count=0;
    for(const tile of s.tiles.values()) {
      const dx=tile.x0+24-s.x,dz=tile.d0+24-s.distance;
      const visible=dz>=-39 && dx*dx+dz*dz<191*191;
      if(!visible&&!ready)continue;
      let surface=tiles.get(tile.key);
      if(!surface) {
        surface=mountainTile(tile,terrainMaterial);
        surface.userData.cut=tile.terrainKey;
        tiles.set(tile.key,surface);scene.add(surface);
      }
      for(const o of tile.items) {
        const pool=pools[o.kind];
        const x=o.x-s.x, d=o.d-s.distance;
        if(d < (ready?-27:-12) || d*d+x*x>153*153 || pool.count>=512)continue;
        if(o.kind==='star' && o.hit) continue;
        // Clear only foreground obstructions between the chase camera and sled.
        if(!ready&&!first&&d<-.7 && Math.abs(x)<1.8+o.size*.8 && d>-10)continue;
        let y=snowY(o.x,o.d),ry=o.rot,rx=0,rz=0;
        let size=o.size;
        if(o.kind==='star') {
          y+=1.12+o.alt+.10*Math.sin(time*3.5+o.d*.45);
          ry=Math.sin(time*2.6+o.d*.14)*.79;rz=.12*Math.sin(time*3+o.x);
        } else if(o.kind==='ramp') {
          // The wedge follows the downhill grade at both supports. A shear
          // keeps its horizontal length exactly equal to the physics surface.
          const sz=(snowY(o.x,o.d-5.2)-y)/5.2;
          const sx=bank(o.x,o.d);
          dummy.matrix.set(1,0,0,o.x, sx,1,sz,y+.018, 0,0,1,-o.d, 0,0,0,1);
          pool.setMatrixAt(pool.count++,dummy.matrix);
          continue;
        } else if(o.kind==='rock'||o.kind==='log'||o.kind==='snowman'){
          rx=Math.atan(slope(o.x,o.d));rz=Math.atan(bank(o.x,o.d));
        } else if(o.kind==='cabin'){
          y-=.68*size;
          rx=Math.atan(slope(o.x,o.d))*.5;
          rz=Math.atan(bank(o.x,o.d))*.5;
        } else y-=.065;
        dummy.position.set(o.x,y,-o.d);
        dummy.rotation.set(rx,ry,rz,'ZXY');dummy.scale.setScalar(size);
        dummy.updateMatrix();pool.setMatrixAt(pool.count++,dummy.matrix);
      }
    }
    for(const pool of Object.values(pools))pool.instanceMatrix.needsUpdate=true;
  }
  function snow(s,dt,active) {
    const x=s.x,d=s.distance;
    const down=s.y<.06 && !s.falling && !s.rampHeight;
    const lastMark=marks.at(-1);
    if(active && dt && (!lastMark || d-lastMark.d>.25)){
      marks.push({x,d,down});
      if(marks.length>98)marks.shift();
      if(down)for(let i=0;i<(kick>0?9:3);i++) {
        const side=Math.random()<.5?-1:1;
        flakes.push({x:x+side*.49,y:s.height+.11,d:d-.7,vx:side*(.56+Math.random()*3.3)-s.vx*.13,
          vy:Math.random()*(kick?4.3:1.55),vd:s.speed*(.55+Math.random()*.3),r:.017+Math.random()*.055,life:.45});
      }
    }
    let p=0;
    const mark=(m,offset)=>trackCoords.setXYZ(p++,m.x+offset,snowY(m.x+offset,m.d)+.027,-m.d);
    for(let i=1;i<marks.length;i++) {
      const a=marks[i-1],b=marks[i];
      if(!a.down||!b.down)continue;
      for(const side of [-.49,.49]) {
        mark(a,side-.052);mark(a,side+.052);mark(b,side+.052);
        mark(a,side-.052);mark(b,side+.052);mark(b,side-.052);
      }
    }
    trackGeo.setDrawRange(0,p);trackCoords.needsUpdate=true;
    spray.count=0;
    for(let i=flakes.length-1;i>=0;i--) {
      const q=flakes[i];q.life-=dt;q.vy-=11*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.d+=q.vd*dt;
      if(q.life<=0 || q.y<snowY(q.x,q.d)-.2){flakes.splice(i,1);continue;}
      if(spray.count===100)continue;
      dummy.position.set(q.x,q.y,-q.d);dummy.scale.setScalar(q.r*q.life/.45);
      dummy.updateMatrix();spray.setMatrixAt(spray.count++,dummy.matrix);
    }
    spray.instanceMatrix.needsUpdate=true;
  }
  let sample=0,slow=0;
  function draw(s,mode,elapsed,dt) {
    const ready=mode==='ready',active=mode==='playing',frozen=mode==='paused';
    if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize();
    if(!frozen)time+=dt;else dt=0;
    if(active&&dt>0) {
      sample++;if(dt>.042)slow++;
      if(sample>=30) {
        if(slow>21 && scale>.61){scale*=.8;resize();}
        sample=slow=0;
      }
    }
    const x=s.x,d=s.distance,snowLevel=snowY(x,d);
    const a=Math.atan(slope(x,d)),b=Math.atan(bank(x,d));
    const portrait=camera.aspect<.96;
    const cockpit=first&&!ready;
    const fresh=last!==s;
    if(fresh){headX=x;viewSlope=a;action=0;yaw=0;last=s;}
    const fade=(rate)=>1-Math.exp(-rate*dt);
    kick=Math.max(0,kick-dt);hit=Math.max(0,hit-dt);grab=Math.max(0,grab-dt);
    if(s.falling)fall=Math.min(1,fall+dt*1.7);
    yaw=mix(yaw,Math.atan2(s.vx,s.speed)*.62,fade(11));
    viewSlope=mix(viewSlope,Math.atan((snowY(x,d+13)-snowLevel)/13),fade(6));
    headX=mix(headX,x,fade(portrait?13:10));
    action=mix(action,Math.max(-1,s.y+s.rampHeight),fade(9));
    const crashShake=calm?0:Math.sin(time*73)*hit*.18;
    const pitch=a+(s.rampHeight>0?.16:clamp(s.vy*.023,-.14,.17))+kick*.1;
    const sledHeight=s.height+.055;
    const activeSled=cockpit?sled.cockpit:sled.root;
    sled.root.visible=!cockpit;sled.cockpit.visible=cockpit;
    activeSled.position.set(x,sledHeight,-d);
    activeSled.rotation.set(pitch-fall*.93,-yaw,b*.82-s.lean*.085+fall*.46,'YXZ');
    activeSled.scale.x=cockpit?Math.min(1,camera.aspect/.63):1;
    sled.animate(s.lean,Math.max(0,s.y),time,active?s.speed:0);
    if(ready) {
      // A low three-quarter view of the same sled and mountain used in play.
      const turn=.62+(calm?0:Math.sin(time*.32)*.13);
      const radius=portrait?4.9:4.62;
      camera.position.set(x-radius*Math.sin(turn),snowLevel+(portrait?3.2:2.7),-d+radius*Math.cos(turn));
      camera.fov=portrait?67:54;
      const side=portrait?0:-Math.min(2.25,1.17*camera.aspect);
      target.set(x+Math.cos(turn)*side,snowLevel+(portrait?1.98:1.13),-d+Math.sin(turn)*side);
      camera.lookAt(target);
    } else if(cockpit) {
      const pose=clamp(pitch-a,-.15,.12);
      camera.position.set(x-.38*Math.sin(yaw),sledHeight+1.20-.42*Math.sin(a),-d+.42*Math.cos(yaw));
      camera.rotation.set(a-.17+pose*.48-fall*.6,-yaw*.86,b*.3-s.lean*.055,'YXZ');
      camera.fov=(portrait?82:68)+grab*4;
    } else {
      const behind=(portrait?6.95:6.55)+grab*.48;
      const side=portrait?.52:1.42;
      const zoom=clamp((s.speed-16)/15,0,1);
      const cameraY=snowY(headX,d-behind)+(portrait?5.1:4.4)+action*.43-kick*.64;
      camera.position.set(headX-yaw*side+crashShake,cameraY,-d+behind);
      const look=portrait?11:13;
      target.set(x+yaw*(portrait?4.7:7.1),snowLevel+Math.tan(viewSlope)*look+.2+action*.65-fall*4,-d-look);
      camera.lookAt(target);camera.rotateZ((calm?0:-s.lean*.038)+crashShake*.22);
      camera.fov=(portrait?78:62)+zoom*7+grab*5;
    }
    camera.updateProjectionMatrix();
    sky.position.copy(camera.position);
    sky.rotation.y=Math.sin(x*.0018)*.17+Math.sin(d*.0011)*.13;
    const centerX=Math.floor(x*.5)*2,centerD=Math.floor(d*.5)*2+9;
    const level=snowY(centerX,centerD);
    sun.target.position.set(centerX,level,-centerD);
    sun.position.set(centerX-30,level+42,-centerD+16);
    populate(s,ready);
    snow(s,dt,active);
    renderer.render(scene,camera);
  }
  return {draw,effect,view(){first=!first;return first;}};
}
