// Indexed world meters become depth-tested triangle meshes. Snow and
// ravine collision share the same world height function and lip samples.
function facets() {
  const positions=[], colors=[];
  const c=new THREE.Color();
  const tri=(a,b,d,color)=>{
    positions.push(...a,...b,...d);
    if(typeof color==='number')c.setHex(color);
    else c.copy(color);
    for(let i=0;i<3;i++)colors.push(c.r,c.g,c.b);
  };
  const quad=(a,b,c,d,color)=>{tri(a,b,c,color);tri(a,c,d,color);};
  function geometry(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    return geo;
  }
  return {tri,quad,geometry};
}

function mountainTile(tile,material) {
  const {x0,d0,cut:q}=tile;
  const {tri,quad,geometry}=facets();
  const random=rng(tile.i,tile.j,429);
  const color=new THREE.Color();
  const grid=[];
  for(let i=0;i<=24;i++) {
    const row=[];
    const x=x0+2*i;
    for(let j=0;j<=24;j++) {
      let d=d0+j*2;
      if(q && x>=q.left && x<=q.right && d>=q.start && d<=q.start+q.length)
        d+=lip(q,x)-q.start;
      row.push([x,snowY(x,d),-d]);
    }
    grid.push(row);
  }
  const deep=p=>[p[0],p[1]-14,p[2]];
  function wall(a,b) {
    const drop=(p,t)=>[p[0],p[1]-t,p[2]];
    const frost=.36+random()*.55;
    const topA=drop(a,frost),topB=drop(b,.38+random()*.7);
    const middleA=drop(a,3+random()*2),middleB=drop(b,3+random()*2);
    quad(a,b,topB,topA,0x7ac4e4);
    tri(topA,topB,middleA,random()<.5?0x3084ad:0x4d99bf);
    tri(middleA,topB,middleB,0x2c6487);
    tri(middleA,middleB,deep(a),0x1b4168);
    tri(deep(a),middleB,deep(b),0x102644);
  }
  for(let i=0;i<24;i++)for(let j=0;j<24;j++) {
    const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
    const x=x0+2*i,z=d0+2*j;
    const overX=q&&x>=q.left&&x<q.right;
    const overD=q&&z>=q.start&&z<q.start+q.length;
    if(overX&&overD) {
      if(z===q.start)wall(a,b);
      if(z+2===q.start+q.length)wall(c,d);
      if(x===q.left)wall(d,a);
      if(x+2===q.right)wall(b,c);
      quad(deep(a),deep(b),deep(c),deep(d),0x072044);
      continue;
    }
    const ice=q && ((overX && (z+2===q.start || z===q.start+q.length)) ||
      (overD&&(x+2===q.left||x===q.right)));
    const v=.5+.25*Math.sin(x*.39+z*.043)+.25*Math.cos(z*.16-x*.19);
    color.setHex(ice?0x84c7dc:0xe4f3ff).multiplyScalar(.913+v*.074+random()*.028);
    tri(a,b,c,color);
    tri(a,c,d,color.multiplyScalar(.981+random()*.039));
    // Raised white streaks break up the untracked powder at speed.
    if(random()<.27&&!ice) {
      const u=x+.3+1.3*random(),v=z+.35,w=.05+random()*.13,len=.35+1.23*random();
      const p=(x,d)=>[x,snowY(x,d)+.021,-d];
      tri(p(u,v),p(u+w,v+.11),p(u+.08,v+len),random()<.6?0xf8feff:0xbed9ec);
    }
  }
  const mesh=new THREE.Mesh(geometry(),material);
  mesh.receiveShadow=true;
  return mesh;
}

// The distant skyline uses a second range of large triangular mountain
// ridges. It moves slowly with the camera and has its own atmospheric colors.
function skyline(scene) {
  const T=THREE;
  const panorama=new T.Group();
  const sky=new T.Mesh(new T.SphereGeometry(550,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        float r=distance(dir,normalize(vec3(-.48,.075,-1.)));
        vec3 shade=mix(vec3(.86,.955,1.),vec3(.14,.58,.93),smoothstep(-.24,.22,dir.y));
        shade=mix(shade,vec3(.10,.38,.79),smoothstep(.22,.7,dir.y));
        shade+=vec3(.28,.16,.04)*exp(-6.*r);
        shade=mix(shade,vec3(1.,.996,.875),1.-smoothstep(.052,.056,r));
        gl_FragColor=vec4(shade,1.);
      }`
  }));
  sky.renderOrder=-10;
  panorama.add(sky);
  const random=rng(16,82,655);
  const {geometry,tri}=facets();
  for(let layer=0;layer<3;layer++) {
    const count=layer===0?17:layer===1?14:12;
    const radius=415-layer*81;
    const point=(a,r,y)=>[r*Math.sin(a),y,-r*Math.cos(a)];
    const spacing=2*Math.PI/count;
    for(let i=0;i<count;i++){
      const a=i*spacing+layer*.123+(random()-.5)*.11;
      const span=spacing*(1.31+random()*.57);
      const h=radius*((layer===0?-.065:layer===1?-.145:-.227)+
        (random()-.5)*.14+Math.abs(Math.sin(a*2))*.085);
      const top=point(a,radius,h);
      const low=-radius*.55;
      const light=[0xabceeb,0x97c3e3,0x90bbda][layer];
      const dark=[0x90bedd,0x7ba8ce,0x6d9dbe][layer];
      const left=point(a-span,radius,low),right=point(a+span,radius,low);
      const ridge=point(a+.12*(random()-.44),radius*.72,low);
      const mid=(b,t,k=1)=>top.map((n,i)=>mix(n,b[i],t)*(i===1?1:k));
      const shoulder=mid(left,.46,.965);
      const ridgeBreak=mid(ridge,.36,.982);
      const side=mid(right,.38,.95);
      const lit=layer===2?0xafd6ed:0xf2fcff;
      const shade=layer===2?0x81b2d5:0xbadff6;
      tri(top,shoulder,ridgeBreak,lit);
      tri(top,ridgeBreak,side,shade);
      tri(shoulder,left,ridge,light);
      tri(shoulder,ridge,ridgeBreak,light);
      tri(side,ridgeBreak,ridge,dark);tri(side,ridge,right,dark);
      tri(top,shoulder,left,shade);tri(top,right,side,light);
      const p=mid(shoulder,.51,.994);
      tri(p,mid(left,.7,.933),ridgeBreak,lit);
      tri(ridgeBreak,mid(ridge,.69,.984),mid(side,.79,.993),shade);
    }
  }
  panorama.add(new T.Mesh(geometry(),new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,fog:false
  })));
  scene.add(panorama);
  return panorama;
}

// Bake all parts, names and pivots into one static geometry per object type.
// This lets hundreds of individually placed meshes share a few draw calls.
function bakeModel(group) {
  const positions=[],normals=[],colors=[];
  group.updateMatrixWorld(true);
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);geo.computeVertexNormals();
    const p=geo.getAttribute('position'),n=geo.getAttribute('normal');
    const c=mesh.material.color;
    for(let i=0;i<p.count;i++) {
      positions.push(p.getX(i),p.getY(i),p.getZ(i));
      normals.push(n.getX(i),n.getY(i),n.getZ(i));
      colors.push(c.r,c.g,c.b);
    }
    geo.dispose();
  });
  const g=new THREE.BufferGeometry();
  for(const [name,data] of [['position',positions],['normal',normals],['color',colors]])
    g.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
  return g;
}
