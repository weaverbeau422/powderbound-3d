// Powderbound's carved runners, hand-painted racing livery and winter kit.
// Dimensions are in metres. The front of the sled points along -Z.
function buildSled() {
  const T = THREE;
  const root = new T.Group(), cockpit = new T.Group();
  const surface = new T.MeshLambertMaterial({vertexColors:true, flatShading:true});
  const up = new T.Vector3(0,1,0);
  const V = (x,y,z) => new T.Vector3(x,y,z);
  const red = 0xe3222e, ruby = 0x9b142d, cherry = 0xff4331;
  const navy = 0x172940, blue = 0x2c4660, ice = 0xbfdbe6;
  const gold = 0xffad0b, sun = 0xffc625, ivory = 0xfff4d6;
  const brass = 0xf59a42, maple = 0xe7984c, pine = 0xffc272, walnut = 0x853e28;
  const both = fn => { fn(-1); fn(1); };

  // Bake each articulated part into a single vertex-coloured buffer.
  let positions = [], colors = [];
  function add(g, tint, x=0, y=0, z=0, q) {
    if (q) g.applyQuaternion(q);
    g.translate(x,y,z);
    const rgb = new T.Color(tint), p = g.attributes.position, idx = g.index;
    for (let i=0; i<(idx ? idx.count : p.count); ++i) {
      const j = idx ? idx.getX(i) : i;
      positions.push(p.getX(j),p.getY(j),p.getZ(j));
      colors.push(rgb.r,rgb.g,rgb.b);
    }
    g.dispose();
  }
  function finish(parent, name) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    positions = []; colors = [];
    const mesh = new T.Mesh(g,surface);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
  function box(t,x,y,z,w,h,d,angle=0) {
    add(new T.BoxGeometry(w,h,d).rotateX(angle),t,x,y,z);
  }
  function puff(t,x,y,z,w,h,d,n=12) {
    add(new T.SphereGeometry(1,n,Math.floor(n/2)).scale(w,h,d),t,x,y,z);
  }
  function rod(t,a,b,r,s=r,n=8) {
    const v = b.clone().sub(a);
    const p = a.clone().lerp(b,.5);
    add(new T.CylinderGeometry(s,r,v.length(),n),t,p.x,p.y,p.z,
      new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  // Turn a sequence of [height,radius] points into a shaped band.
  function band(t, x, y, z, profile, depth=1, sides=16) {
    const path = profile.map(([h,r]) => new T.Vector2(r,h));
    add(new T.LatheGeometry(path,sides).scale(1,1,depth),t,x,y,z);
  }
  function peak(t,x,y,z,w,h) {
    const shape = new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute([
      x-w,y,z, x+w,y,z, x,y+h,z
    ],3));
    add(shape,t);
  }

  // Swept, rectangular runner with a polished steel base and a curled nose.
  // The pivots use a separate set of brass bushings to pick up the sunlight.
  const rail = [
    [1.065,.091],[1.00,.072],[-.80,.072],[-.937,.075],[-1.058,.135],
    [-1.149,.245],[-1.195,.375],[-1.185,.489],[-1.128,.580],[-1.035,.622],
    [-.952,.614],[-.875,.565],[-.838,.487]
  ];
  function runner(x, offset, w, thickness, tint) {
    const g = new T.BufferGeometry(), vertices = [], indices = [];
    rail.forEach(([z,y],i) => {
      const a=rail[Math.max(0,i-1)], b=rail[Math.min(i+1,rail.length-1)];
      const angle=Math.atan2(b[1]-a[1],a[0]-b[0]);
      for (const [dx,dh] of [[-w,-1],[w,-1],[w,1],[-w,1]]) {
        const h=offset+dh*thickness/2;
        vertices.push(x+dx/2,y+Math.cos(angle)*h,z+Math.sin(angle)*h);
      }
      if (i) for (let j=0;j<4;j++) {
        const start=4*(i-1), a=start+j, b=start+(j+1)%4;
        indices.push(a,a+4,b,b,a+4,b+4);
      }
    });
    const n=vertices.length/3-4;
    indices.push(0,1,2,0,2,3,n,n+2,n+1,n,n+3,n+2);
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    add(g,tint);
  }
  both(s=>{
    const x=s*.55;
    runner(x,-.041,.125,.022,0x547794);
    runner(x,-.056,.108,.012,cherry);
    runner(x,-.064,.044,.006,ivory);
    runner(x,-.069,.016,.005,red);
    runner(x,.005,.117,.077,red);
    runner(x,.045,.102,.012,cherry);
    for (const z of [-.665,.135,.79]) {
      box(ruby,x,.165,z,.093,.202,.105);
      box(red,x,.23,z,.116,.095,.132);
      box(brass,x,.121,z,.096,.027,.12);
      rod(ice,V(x,.23,z),V(x+s*.07,.23,z),.025);
    }
    box(red,x,.29,.09,.128,.083,1.714);
    box(ivory,x,.333,.11,.058,.006,1.604);
    box(cherry,x,.337,.09,.028,.005,1.393);
    box(ruby,x,.292,.919,.137,.1,.083);
  });

  // A varnished ash deck with contrasting slats and a rear kick plate.
  for (const z of [-.665,.135,.79]) box(walnut,0,.256,z,1.14,.065,.136);
  for (let i=-3;i<=3;i++) {
    const width = .12;
    box(i%2?maple:pine,i*.132,.307,.052,width,.054,1.57);
    box(walnut,i*.132,.30,.84,width,.038,.012);
    for (const z of [-.66,.79]) rod(walnut,V(i*.132,.333,z),V(i*.132,.34,z),.012);
  }
  box(ruby,0,.254,.849,.985,.086,.105);
  box(red,0,.272,.883,1.035,.096,.082);
  box(cherry,0,.32,.88,1.025,.015,.079);
  box(ivory,0,.272,.926,.42,.038,.006);
  both(s=>{
    box(ruby,.452*s,.27,.923,.085,.096,.018);
    rod(ice,V(.452*s,.27,.91),V(.452*s,.27,.944),.021);
    box(ivory,s*.287,.272,.926,.043,.038,.006);
  });

  // The steering yoke and looped pull cord sit directly below the horizon.
  box(walnut,0,.412,-.916,1.235,.104,.183);
  box(maple,0,.434,-.918,1.253,.108,.184);
  box(pine,0,.489,-.917,1.226,.012,.144);
  box(0xb95c2b,0,.455,-.819,.96,.014,.012);
  box(red,0,.495,-.917,.088,.012,.179);
  both(s=>{
    box(ivory,.067*s,.495,-.917,.022,.012,.179);
    box(ivory,.067*s,.434,-.823,.022,.105,.01);
    box(0x773718,s*.545,.413,-.92,.125,.09,.189);
    box(ruby,s*.547,.452,-.917,.148,.094,.196);
    box(red,s*.547,.485,-.917,.139,.036,.187);
    rod(brass,V(s*.547,.5,-.917),V(s*.547,.523,-.917),.028);
    rod(red,V(s*.55,.266,-.65),V(s*.55,.409,-.916),.045);
    const grommet=V(.28*s,.498,-.912);
    const hand=V(.395*s,.582,-.386);
    rod(walnut,V(.28*s,.492,-.912),V(.28*s,.507,-.912),.05);
    rod(brass,grommet,V(.28*s,.511,-.912),.04);
    rod(navy,grommet,hand,.021);
    rod(navy,hand,V(.29*s,.55,-.168),.021);
    for (let i=0;i<4;i++) {
      const u=.09+i*.133;
      rod(ivory,grommet.clone().lerp(hand,u),grommet.clone().lerp(hand,u+.066),.023);
    }
    // Boots with a rubber toe, lugged sole and crossed laces.
    box(navy,.208*s,.372,-.626,.214,.078,.382);
    box(0x53647a,.208*s,.404,-.624,.22,.037,.38);
    puff(blue,.208*s,.457,-.632,.115,.103,.193);
    puff(navy,.208*s,.463,-.731,.114,.086,.113);
    band(blue,.208*s,.435,-.55,[[0,.10],[.071,.118],[.109,.112],[.115,.099],[.115,0]],1.07,10);
    rod(navy,V(.208*s,.544,-.55),V(.208*s,.57,-.55),.121);
    for (const dz of [0,.064]) {
      for(const turn of [-1,1]) {
        rod(brass,V(.208*s-.069*turn,.583,-.615+dz),V(.208*s+.069*turn,.583,-.552+dz),.012);
      }
    }
    // Bright mittens with padded thumbs and striped knitted cuffs.
    puff(red,.397*s,.582,-.388,.109,.093,.128);
    puff(cherry,.328*s,.601,-.419,.061,.066,.074,10);
    rod(ruby,V(.395*s,.579,-.319),V(.395*s,.582,-.234),.105,.094,10);
    rod(ivory,V(.395*s,.58,-.305),V(.395*s,.58,-.278),.106,.104,10);
    rod(navy,V(.395*s,.58,-.241),V(.391*s,.586,-.174),.099,.106,10);
  });
  box(red,0,.434,-.821,.088,.108,.014);
  const sled = finish(root,'Curled ash sled');
  cockpit.add(sled.clone());

  // Short sleeves at the edges of the first-person view.
  both(s=>{
    rod(gold,V(.393*s,.586,-.182),V(.48*s,.607,.099),.113,.166,12);
    rod(sun,V(.438*s,.59,-.055),V(.447*s,.591,-.028),.151,.157,12);
  });
  finish(cockpit,'Jacket cuffs');

  // Seated rider. The knees are raised so the boots can brace on the bow.
  puff(navy,0,.473,.206,.359,.156,.29);
  both(s=>{
    const hip=V(s*.163,.462,.148), knee=V(s*.204,.69,-.306);
    rod(navy,hip,knee,.153,.134,10);
    rod(blue,knee,V(s*.205,.537,-.541),.132,.089,10);
    puff(blue,s*.204,.687,-.306,.136,.133,.145);
  });
  finish(root,'Snow pants');

  const torso = new T.Group();
  torso.position.set(0,.518,.177);
  root.add(torso);
  for (let i=0;i<3;i++) {
    const r = [.344,.331,.349][i];
    band(i===2?sun:gold,0,.143*i,0,[
      [-.034,0],[-.03,r*.83],[.007,r*.969],[.057,r],[.108,r*.988],
      [.141,r*.937],[.155,r*.81],[.155,0]
    ],.746);
  }
  band(0xee7d0b,0,0,0,[[-.024,.26],[-.012,.326],[.019,.339],[.035,.332]],.735);
  puff(sun,0,.419,0,.311,.082,.229);
  peak(0xb5401c,-.026,.333,.265,.081,.073);
  peak(0xb5401c,.034,.333,.266,.075,.09);
  peak(ivory,.034,.381,.267,.035,.042);
  peak(ivory,-.026,.37,.267,.04,.036);
  band(red,0,.464,0,[[-.035,0],[-.03,.258],[.009,.293],[.054,.26],[.058,0]],.93);
  band(cherry,0,.5,0,[[-.015,0],[-.012,.238],[.011,.282],[.049,.274],[.08,.218],[.08,0]],.94);
  puff(ruby,-.16,.491,.196,.107,.083,.093);
  finish(torso,'Down jacket and scarf');

  const head = new T.Group();
  head.position.y = .51;
  torso.add(head);
  puff(navy,0,.117,0,.235,.19,.228,16);
  both(s=>{
    puff(blue,.23*s,.112,0,.064,.097,.082);
    rod(ice,V(.282*s,.112,0),V(.297*s,.112,0),.039);
    puff(0x74b3c0,.086*s,.127,-.2,.115,.069,.054);
  });
  band(red,0,0,0,[[.142,.231],[.197,.254],[.294,.239],[.344,.213],
    [.394,.149],[.423,.079],[.424,0]],.963);
  band(ivory,0,0,0,[[.255,.252],[.299,.246],[.322,.233]],.963);
  band(ruby,0,0,0,[[.139,.224],[.14,.252],[.176,.268],[.204,.265]],.963);
  band(cherry,0,0,0,[[.154,.26],[.18,.276],[.225,.276],[.246,.256],[.246,.243]],.963);
  for (let i=0;i<24;i++) {
    const angle=(i+.5)*Math.PI/12;
    rod(red,V(.275*Math.sin(angle),.181,.265*Math.cos(angle)),
      V(.275*Math.sin(angle),.228,.265*Math.cos(angle)),.008,.008,5);
  }
  add(new T.DodecahedronGeometry(.088,1),ivory,-.02,.45,.026);
  finish(head,'Pom hat and goggles');

  // Each sleeve stretches between two joints; the hands always grip the rope.
  const arms = [];
  both(s=>{
    band(sun,0,0,0,[[-.28,0],[-.25,.087],[-.106,.134],[.189,.125],
      [.281,.106],[.303,0]],1,10);
    band(gold,0,0,0,[[.26,.09],[.321,.13],[.66,.126],[.81,.114],[1,.084],[1,0]],1,10);
    const upper = finish(root,'Upper sleeve');
    band(gold,0,0,0,[[-.188,0],[-.15,.096],[.046,.125],[.392,.119],[.472,.102],
      [.511,.118],[.913,.106],[1,.099],[1,0]],1,10);
    const lower = finish(root,'Lower sleeve');
    arms.push({s,upper,lower,shoulder:V(.282*s,.364,0),hand:V(.391*s,.588,-.193)});
  });
  const a=V(0,0,0), b=V(0,0,0), direction=V(0,0,0);
  function pose(mesh,start,end) {
    mesh.position.copy(start);
    direction.subVectors(end,start);
    mesh.scale.y = direction.length();
    mesh.quaternion.setFromUnitVectors(up,direction.normalize());
  }

  // Double-sided scarf ribbon streamed behind the left shoulder.
  const cloth = new T.BufferGeometry();
  const sections = 18, ribbon = new T.BufferAttribute(new Float32Array((sections+1)*6),3);
  ribbon.setUsage(T.DynamicDrawUsage);
  const stripes = [], faces = [];
  for(let i=0;i<=sections;i++){
    const c = new T.Color([12,13,15,16].includes(i) ? ivory : red);
    stripes.push(c.r,c.g,c.b,c.r,c.g,c.b);
    if (i) {
      const k=i*2;
      faces.push(k-2,k,k+1,k-2,k+1,k-1);
    }
  }
  cloth.setIndex(faces);
  cloth.setAttribute('position',ribbon);
  cloth.setAttribute('color',new T.Float32BufferAttribute(stripes,3));
  const fabric = surface.clone();
  fabric.side=T.DoubleSide;
  const scarf = new T.Mesh(cloth,fabric);
  scarf.frustumCulled=false;
  scarf.name='Windblown scarf';
  torso.add(scarf);

  function animate(lean,air,time,speed) {
    const wind = Math.min(1,speed/30), lift = Math.min(1,air*.52);
    torso.rotation.set(-.079-.086*wind+.104*lift,-.142*lean,-.306*lean,'ZXY');
    torso.position.y=.518+.005*Math.sin(time*3.2)+.006*wind*Math.sin(time*27)+.035*lift;
    head.rotation.set(.05+.023*Math.sin(3*time),-.143*lean,-.09*lean);
    for(const {s,upper,lower,shoulder,hand} of arms){
      a.copy(shoulder).applyQuaternion(torso.quaternion).add(torso.position);
      b.set(s*(.427+.066*lift)+.07*lean,.721+.053*lift-.03*s*lean,.002);
      pose(upper,a,b);
      pose(lower,b,hand);
    }
    for(let i=0;i<=sections;i++){
      const t = i/sections, phase = 10*t-6*time;
      const x = -.152 - (.69-.19*wind+.22*lean)*t;
      const y = .49+t*(.19*wind-.208+.10*Math.sin(phase));
      const z = .218 + (.388+.42*wind)*t + .071*t*Math.cos(phase);
      const bend = t*.051*Math.cos(phase+.4);
      ribbon.setXYZ(i*2,x-bend,y+.063,z);
      ribbon.setXYZ(i*2+1,x+bend,y-.063,z);
    }
    ribbon.needsUpdate=true;
    cloth.computeVertexNormals();
  }
  animate(0,0,0,0);
  return {root,cockpit,animate};
}

