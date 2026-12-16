// Powderbound's course models, in meters. +Z faces uphill, toward the player.
function makeModels() {
  const T=THREE, PI=Math.PI, half=PI/2, sin=Math.sin, cos=Math.cos;
  const snow=0xf6fcff, ice=0x9cc9ec, blue=0x15304a, red=0xef3428;
  const materials=new Map();
  const group=()=>new T.Group();
  function part(g, geometry, color, x=0,y=0,z=0,rx=0,ry=0,rz=0) {
    if(!materials.has(color)) materials.set(color,new T.MeshLambertMaterial({color,flatShading:true}));
    const mesh=new T.Mesh(geometry,materials.get(color));
    mesh.position.set(x,y,z);
    mesh.rotation.set(rx,ry,rz);
    g.add(mesh);
    return mesh;
  }
  const box=(g,c,x,y,z,w,h,d,rx,ry,rz)=>part(g,new T.BoxGeometry(w,h,d),c,x,y,z,rx,ry,rz);
  const drum=(g,c,x,y,z,r,h,n=8,top=r,rx=0,rz=0)=>part(g,new T.CylinderGeometry(top,r,h,n),c,x,y,z,rx,0,rz);
  function facets(g,c,points) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    geo.computeVertexNormals();
    return part(g,geo,c);
  }
  // Rings run clockwise as viewed from above. A single point caps a ring.
  function join(g,c,lower,upper) {
    const tri=[], n=Math.max(upper.length,lower.length);
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      const a=lower[i]||lower[0],b=upper[i]||upper[0];
      if(upper.length>1) tri.push(a,b,upper[j]);
      if(lower.length>1) tri.push(a,upper[j]||upper[0],lower[j]);
    }
    facets(g,c,tri);
  }

  function pine(second) {
    const g=group(), n=second?8:10;
    drum(g,0x623f35,0,.76,0,.188,1.52,6,.115);
    if(second)drum(g,ice,0,.08,0,.37,.16,7,.24);
    const tiers=second?
      [[.67,1.17,2.77],[1.42,1.01,3.48],[2.19,.79,4.15],[2.94,.58,5]]:
      [[.79,1.25,2.79],[1.58,1.05,3.45],[2.34,.84,4.19],[3.05,.65,5]];
    tiers.forEach(([base,r,tip],k)=>{
      const ring=(rise,width,drop)=>{
        const points=[];
        for(let i=0;i<n;i++) {
          const a=2*PI*i/n+.62*k+(second?.39:0);
          const lobe=i%2===0;
          const radius=r*width*(lobe?1:.79);
          const y=base+r*(rise+(lobe?-drop:.06)+.065*sin(i*7+k*4));
          points.push([radius*cos(a),y,radius*sin(a)]);
        }
        return points;
      };
      const bough=ring(.05,1,.16), edge=ring(.39,.74,.14);
      const drift=ring(.36,.87,.13), lip=ring(.53,.79,.10);
      join(g,0x10374a,[[0,base+.19,0]],bough);
      join(g,second?0x136356:0x155363,bough,edge);
      join(g,0x588eb1,edge,drift);
      join(g,ice,drift,lip);
      join(g,snow,lip,[[0,tip,0]]);
    });
    return g;
  }

  function boulder() {
    const g=group();
    const shape=[[.77,.16],[.38,.61],[-.24,.68],[-.82,.26],[-.78,-.37],[-.32,-.58],[.58,-.54],[.83,-.29]];
    const ring=(scale,dx,y,bumps)=>shape.map(([x,z],i)=>[x*scale+dx,y+(bumps?bumps[i]:0),z*scale]);
    const base=ring(.86,0,0), shoulder=ring(1,0,.45,[-.04,.11,-.12,-.08,.24,.04,-.04,.12]);
    const peak=ring(.63,-.08,.88,[-.07,-.19,-.01,-.06,.02,.05,-.04,.08]);
    const rim=ring(.71,-.08,.9,[-.1,-.2,-.06,-.09,0,.05,-.09,.04]);
    const cap=ring(.56,-.10,1.03,[-.03,-.09,.015,-.01,.03,.01,0,.04]);
    join(g,0x34445e,[[0,0,0]],base);
    join(g,0x40526d,base,shoulder);
    join(g,0x60718b,shoulder,peak);
    join(g,0x7192b4,peak,rim);
    join(g,ice,rim,cap);
    join(g,snow,cap,[[-.19,1.15,.08]]);
    return g;
  }

  function fallenLog() {
    const g=group(), y=.35;
    const bark=drum(g,0x733624,0,y,0,.35,2.57,10,.33,0,half);
    bark.rotateY(.105);
    for(let i=0;i<8;i++) {
      const a=i*PI/4+.08;
      box(g,i%2?0x954525:0x542c24,0,y+.329*cos(a),.329*sin(a),2.5,.035,.081,a);
    }
    for(const sign of [-1,1]) {
      [0xf0b76d,0xb96c3f,0xf5be75,0xcb7547,0xffcc83].forEach((c,i)=>{
        drum(g,c,sign*(1.286+i*.003),y,0,.284-i*.055,.005,10,undefined,0,half);
      });
    }
    // A prism of snow draped over the bark, with uneven soft edges.
    box(g,ice,-.02,.638,0,2.45,.098,.426);
    box(g,snow,-.02,.699,0,2.41,.102,.38);
    for(const [x,r] of [[-.88,.12],[.17,.09],[.68,.15]]) {
      const clump=part(g,new T.IcosahedronGeometry(r),snow,x,.657,.162);
      clump.scale.set(1.8,.72,1);
    }
    return g;
  }

  function snowman() {
    const g=group();
    function ball(c,x,y,z,r,detail=0) {
      return part(g,new T.IcosahedronGeometry(r,detail),c,x,y,z);
    }
    ball(snow,0,.49,0,.54,1).scale.set(1,.96,1);
    ball(0xfaffff,0,1.15,0,.355,1);
    for(const sign of [-1,1]) {
      ball(blue,sign*.123,1.206,.321,.045);
      drum(g,0x754335,sign*.565,.82,0,.039,.56,5,.025,0,-sign*.91);
      drum(g,0x754335,sign*.712,1,0,.015,.164,5,.023,0,sign*.22);
    }
    drum(g,0xff7815,0,1.123,.465,.072,.305,7,.008,half);
    for(let j=-2;j<=2;j++) ball(blue,j*.047,1.018+j*j*.008,.321,.017);
    for(let j=-1;j<=1;j++) ball(blue,0,.487+j*.17,j===0?.531:.502,.04);
    drum(g,red,0,.902,0,.372,.154,10,.34);
    box(g,red,.2,.73,.421,.16,.441,.09,-.36,0,.22);
    box(g,0xffc42b,.225,.638,.48,.16,.056,.073,-.36,0,.22);
    const hat=group();
    hat.position.y=1.412;
    hat.rotation.z=-.115;
    g.add(hat);
    drum(hat,blue,0,.018,0,.421,.065,10);
    drum(hat,0x142642,0,.197,0,.269,.306,10,.303);
    drum(hat,red,0,.097,0,.28,.071,10,.29);
    drum(hat,snow,0,.348,0,.304,.027,10,.284);
    return g;
  }

  function pickup() {
    const g=group(), top=[], side=[], back=[], bright=[], dark=[];
    const point=(i,z,scale=1)=>{
      const a=half+i*PI/5,r=(i%2?.317:.575)*scale;
      return [cos(a)*r,sin(a)*r,z];
    };
    for(let i=0;i<10;i++) {
      const j=i+1,a=point(i,-.082),b=point(j,-.082),c=point(j,.082),d=point(i,.082);
      side.push(a,b,c, a,c,d);
      const e=point(i,.133,.86),f=point(j,.133,.86);
      top.push(d,c,f,d,f,e);
      (i%2?bright:dark).push([0,0,.186],e,f);
      back.push([0,0,-.163],b,a);
    }
    facets(g,0xf8820a,side);
    facets(g,0xffc012,back);
    facets(g,0xfff29a,top);
    facets(g,0xffd229,bright);
    facets(g,0xffae0b,dark);
    return g;
  }

  function kicker() {
    const g=group(), length=5.2, h=1.05;
    function wedge(lo,hi,paint) {
      const a=[lo,0,length],b=[hi,0,length],c=[hi,h,0],d=[lo,h,0],e=[lo,0,0],f=[hi,0,0];
      facets(g,paint,[a,b,c,a,c,d]);
      facets(g,0x0c4579,[a,e,b,b,e,f, e,d,c,e,c,f]);
      if(lo< -1.7) facets(g,paint,[a,d,e]);
      if(hi>1.7) facets(g,paint,[b,f,c]);
    }
    wedge(-1.725,-1.49,0xff6415);
    wedge(-1.49,1.49,0x008aca);
    wedge(1.49,1.725,0xff6415);
    const p=(x,z)=>[x,h*(1-z/length)+.017,z];
    for(const z of [.48,1.94,3.4]) {
      const tip=p(0,z),low=p(0,z+.55);
      const lt=p(-1.09,z+.58),lb=p(-1.09,z+1.13);
      const rt=p(1.09,z+.58),rb=p(1.09,z+1.13);
      facets(g,0xffffff,[lt,lb,tip,lb,low,tip, tip,low,rb,tip,rb,rt]);
    }
    facets(g,0x52fbef,[p(-1.49,0),p(-1.49,.18),p(1.49,.18),p(-1.49,0),p(1.49,.18),p(1.49,0)]);
    return g;
  }

  function banner() {
    const g=group();
    drum(g,blue,0,1.145,0,.048,2.29,7);
    drum(g,0xffbf29,0,2.293,0,.072,.114,7,.05);
    const cloth=(x,y)=>[x,y-.1*x*x,.068*sin(8*x)];
    for(const [bottom,top,c] of [[.91,1.05,red],[1.05,1.14,snow],[1.14,1.97,red],[1.97,2.09,snow],[2.09,2.25,red]]) {
      const faces=[];
      for(let j=0;j<4;j++) {
        const x=-.164*j, x1=x-.164;
        const a=cloth(x,bottom),b=cloth(x,top),d=cloth(x1,bottom),e=cloth(x1,top);
        faces.push(a,b,e,a,e,d, a,e,b,a,d,e);
      }
      facets(g,c,faces);
    }
    return g;
  }

  function board() {
    const g=group();
    for(const x of [-.78,.78])box(g,0x593a2d,x,.65,0,.144,1.3,.138);
    box(g,0x854329,0,1.331,0,2.58,1.02,.16);
    box(g,blue,0,1.331,0,2.48,.918,.206);
    box(g,snow,0,1.852,0,2.6,.135,.26);
    // Both faces display the arrows. Rotating the board 180° reverses the turn.
    for(const x of [-.76,0,.76]) {
      const arrow=[[-.31,0],[.093,-.37],[.298,-.25],[.012,0],[.298,.25],[.093,.37]];
      const rim=z=>arrow.map(([u,v])=>[x+u,1.33+v,z]);
      const front=rim(.14),back=rim(-.14),faces=[];
      for(const i of [0,1,2,0,2,3,0,3,4,0,4,5]) faces.push(front[i]);
      faces.push(...faces.slice().reverse().map(([u,v])=>[u,v,-.14]));
      for(let i=0;i<6;i++){
        const j=(i+1)%6;
        faces.push(back[i],back[j],front[i],front[i],back[j],front[j]);
      }
      facets(g,0xff9819,faces);
    }
    return g;
  }

  function chalet() {
    const g=group(), oak=0x954b2b, beam=0x542f2b, honey=0xffcd57;
    box(g,0x687289,0,.23,0,5.93,.46,4.98);
    box(g,oak,0,1.845,0,5.8,2.98,4.9);
    for(const s of [-1,1]) {
      const points=[[-2.9,3.335,s*2.45],[2.9,3.335,s*2.45],[0,5.26,s*2.45]];
      facets(g,oak,s===1?points:points.reverse());
      box(g,beam,0,3.193,s*2.473,6.02,.187,.13);
      box(g,beam,0,4.13,s*2.477,.189,1.76,.11);
      for(const t of [-1,1]) box(g,beam,s*2.818,1.79,t*2.366,.323,3.2,.328);
      const slant=-s*.59;
      box(g,beam,s*1.69,4.126,0,4.103,.226,5.895,0,0,slant);
      box(g,snow,s*1.806,4.333,0,4.183,.324,6.03,0,0,slant);
    }
    box(g,snow,0,5.41,0,.34,.224,6.03);
    box(g,0x9c4834,1.722,4.962,-1.213,.641,1.84,.736);
    box(g,beam,1.722,5.79,-1.213,.777,.187,.872);
    box(g,snow,1.722,5.944,-1.213,.801,.164,.923);
    function windowAt(x,y,z,angle) {
      const pane=group();
      pane.position.set(x,y,z);pane.rotation.y=angle;g.add(pane);
      box(pane,beam,0,0,0,1.065,1.231,.168);
      box(pane,honey,0,0,.104,.889,1.014,.055);
      box(pane,beam,0,0,.148,.064,1.079,.048);
      box(pane,beam,0,0,.148,.911,.08,.048);
      box(pane,snow,0,-.596,.124,1.195,.11,.303);
    }
    for(const s of [-1,1]) {
      windowAt(s*1.737,1.853,2.45,0);
      for(const z of [-1.16,1.16])windowAt(s*2.9,1.853,z,s*half);
    }
    box(g,beam,0,1.487,2.5,1.35,2.4,.21);
    box(g,0xac6239,0,1.423,2.626,1.082,2.21,.06);
    box(g,honey,0,2.112,2.67,.71,.52,.042);
    box(g,0xf3a32f,.36,1.33,2.71,.104,.104,.08);
    box(g,beam,0,.184,2.836,1.825,.368,.788);
    box(g,snow,0,.368,2.921,1.855,.073,.729);
    drum(g,beam,0,3.953,2.538,.455,.131,8,undefined,half);
    drum(g,honey,0,3.953,2.61,.352,.042,8,undefined,half);
    return g;
  }
  return {fir:pine(false),fir2:pine(true),rock:boulder(),log:fallenLog(),
    snowman:snowman(),star:pickup(),ramp:kicker(),flag:banner(),board:board(),cabin:chalet()};
}
