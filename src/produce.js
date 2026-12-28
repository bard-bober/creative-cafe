// Geometry is in fruit coordinates. Turning the fruit changes its pose,
// while cuts and icing stay attached to the same spots on its surface.
const Produce=(()=>{
  const T=THREE,V=T.Vector3,tau=Math.PI*2;
  const citrus=f=>['Orange','Kumquat'].includes(f.name);
  const inside=(p,plane)=>p.x*plane[0]+p.y*plane[1]+p.z*plane[2]<=plane[3]+.00001;
  function point(name,a,b,peeled){
    const y=Math.sin(b),r=Math.cos(b),x=r*Math.sin(a),z=r*Math.cos(a);
    switch(name){
      case 'Strawberry': return new V(x*(.78+.29*y),y,z*(.73+.27*y));
      case 'Blueberry': return new V(x,.88*y-.08*Math.max(y,0)**24,z);
      case 'Apple': return new V(x*(1+.1*y),.92*y-.23*y**15,z*(1+.1*y));
      case 'Mint':return new V(x*.59*(1+.049*Math.cos(28*b)),y,z*.055+.2*y*y-.12*Math.abs(x));
      case 'Raspberry':{
        const row=Math.round(b*3.6), n=Math.max(2,Math.round(20*Math.cos(row/3.6)));
        const k=.95+.077*Math.cos(tau*b*3.6)+.06*Math.cos(a*n+row*Math.PI);
        return new V(x*(.85+.22*y)*k,y*k,z*(.85+.22*y)*k);
      }
      default:{
        const k=(name==='Kumquat'?.66:1)*(peeled?.935-.026*Math.cos(10*a):1);
        return new V(x*k,y*(peeled?.94:1),z*k);
      }
    }
  }
  const shapes=new Map();
  function surface(f){
    const key=f.name+f.peeled;
    if(shapes.has(key))return shapes.get(key);
    const geo=new T.SphereGeometry(1,f.name==='Raspberry'?96:64,48);
    const pos=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const p=point(f.name,uv.getX(i)*tau,(uv.getY(i)-.5)*Math.PI,f.peeled);
      pos.setXYZ(i,p.x,p.y,p.z);
    }
    geo.computeVertexNormals();
    const vertices=Array.from({length:pos.count},(_,i)=>{
      const p=new V().fromBufferAttribute(pos,i);
      p.shading=new V().fromBufferAttribute(geo.attributes.normal,i);
      return p;
    });
    // The left and right edges of the sphere share one lighting direction.
    const stride=geo.parameters.widthSegments+1;
    for(let i=0;i<vertices.length;i+=stride){
      const a=vertices[i],b=vertices[i+stride-1];
      a.shading.add(b.shading).normalize();b.shading.copy(a.shading);
    }
    const faces=[];
    for(let i=0;i<geo.index.count;i+=3)faces.push({points:[0,1,2].map(j=>vertices[geo.index.getX(i+j)])});
    shapes.set(key,faces);
    return faces;
  }
  function geometry(f){
    let faces=surface(f);
    for(const plane of f.planes)faces=Sculpt.clip(faces,plane);
    for(const face of faces){
      if(!face.normal)continue;
      const n=face.normal;
      face.u=new V().crossVectors(Math.abs(n.y)>.95?new V(0,0,1):new V(0,1,0),n).normalize();
      face.v=n.clone().cross(face.u);
    }
    const geo=new T.BufferGeometry(),pos=[],normals=[],uv=[];
    function vertex(p,face){
      pos.push(p.x,p.y,p.z);
      const n=face.normal||p.shading;
      normals.push(n.x,n.y,n.z);
      if(face.normal)uv.push(.5+.48*p.dot(face.u),.5+.48*p.dot(face.v));
      else uv.push(.5+.46*p.x,.5+.46*p.y);
    }
    for(const cap of [false,true]){
      const start=pos.length/3;
      for(const face of faces){
        if(!!face.normal!==cap)continue;
        const pts=face.points;
        if(cap){
          const loop=pts.map(p=>new T.Vector2(face.u.dot(p),face.v.dot(p)));
          for(const tri of T.ShapeUtils.triangulateShape(loop,[])){
            for(const i of tri)vertex(pts[i],face);
          }
          continue;
        }
        for(let i=1;i<pts.length-1;i++){
          vertex(pts[0],face);vertex(pts[i],face);vertex(pts[i+1],face);
        }
      }
      geo.addGroup(start,pos.length/3-start,Number(cap));
    }
    for(const [name,data,size] of [['position',pos,3],['normal',normals,3],['uv',uv,2]])
      geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
    return geo;
  }
  const materials=new Map();
  function material(f,cut){
    const key=[f.name,f.color,cut,f.peeled].join();
    if(materials.has(key))return materials.get(key);
    const map=Models.paint(512,512,c=>{
      const random=Models.random(142);
      const oval=(x,y,w,h,color,a=0)=>{
        c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill();
      };
      c.fillStyle='#fff';c.fillRect(0,0,512,512);
      if(cut){
        const flesh={Apple:'#fff2bf',Blueberry:'#b6ce91',Strawberry:'#ff9089',Mint:'#a8da69',Raspberry:'#fc7481'};
        c.fillStyle=flesh[f.name]||'#fff3bf';c.fillRect(0,0,512,512);
        if(citrus(f)){
          c.save();c.translate(256,256);
          if(f.name==='Kumquat')c.scale(.66,.88);
          for(let j=0;j<10;j++){
            c.rotate(tau/10);c.beginPath();c.moveTo(15,4);c.arc(0,0,226,.017,.61);c.closePath();
            c.fillStyle=j%2?'#ffac29':'#ff9222';c.fill();
            for(let k=0;k<95;k++){
              const angle=.07+random()*.48,r=35+random()*172;
              oval(r*Math.cos(angle),r*Math.sin(angle),11,3,'#fff6b342',angle);
            }
          }
          c.restore();
        }
        if(f.name==='Apple')for(const s of [-1,1])oval(256+31*s,256,11,24,'#764124',s*.34);
        if(f.name==='Strawberry')oval(256,225,83,151,'#ffc6a5');
      }else if(f.name==='Mint'){
        c.strokeStyle='#d5f8ba';c.lineWidth=5;c.beginPath();c.moveTo(256,0);c.lineTo(256,512);
        for(let i=0;i<8;i++)for(const s of [-1,1]){c.moveTo(256,i*57+110);c.lineTo(256+s*155,i*57+6);}
        c.stroke();
      }
      for(let i=0;i<3200;i++)oval(random()*512,random()*512,random()*2+.4,1.6,cut?'#91352413':'#74222616');
    });
    const mat=new T.MeshStandardMaterial({map,roughness:.48,side:T.DoubleSide});
    if(!cut)Paint.tint(mat,f.peeled&&f.color===Fruit.fruit[f.name]?'#ffb037':f.color);
    materials.set(key,mat);
    return mat;
  }
  function details(body,f){
    const keep=p=>f.planes.every(plane=>inside(p,plane));
    if(f.name==='Strawberry'){
      for(let j=-4;j<=4;j++){
        const count=Math.round(15*Math.cos(j*.26));
        for(let i=0;i<count;i++){
          const a=tau*(i+(j%2)*.5)/count;
          const p=point(f.name,a,j*.26);
          if(keep(p)){
            const seed=Models.ball(body,'#ffdb7e',p.x,p.y,p.z,.026,.057,.024,8);
            seed.rotation.order='YXZ';seed.rotation.y=a;seed.rotation.x=-j*.26;
          }
        }
      }
      if(keep(new V(0,1,0)))for(let i=0;i<7;i++){
        const leaf=Models.group(body,0,1,0);leaf.rotation.y=i*tau/7;
        Models.ball(leaf,i%2?'#69b041':'#89c643',0,-.045,.26,.125,.047,.31).rotation.x=.26;
      }
    }
    if(f.name==='Apple'&&keep(new V(0,.71,0))){
      Models.tube(body,'#895135',[[0,.65,0],[.03,.96,0],[.14,1.19,0]],.057,10);
      Models.ball(body,'#73bc51',-.21,1.045,0,.32,.073,.15).rotation.z=-.42;
    }
    if(f.name==='Blueberry')for(let i=0;i<5;i++){
      const a=i*tau/5,p=new V(.14*Math.sin(a),.83,.14*Math.cos(a));
      if(keep(p))Models.ball(body,'#393668',p.x,p.y,p.z,.09,.055,.15).rotation.y=a;
    }
  }
  function icing(parent,line){
    const r=line.width/150;
    const pts=line.points;
    if(!pts.length)return;
    if(pts.length>1)Models.tube(parent,line.color,pts,r,pts.length*2,8);
    Models.ball(parent,line.color,...pts[0],r,r,r,10);
    if(pts.length>1)Models.ball(parent,line.color,...pts.at(-1),r,r,r,10);
  }
  function build(parent,f){
    const body=new T.Mesh(geometry(f),[material(f,false),material(f,true)]);
    if(parent)parent.add(body);
    body.castShadow=body.receiveShadow=true;
    details(body,f);
    for(const l of f.lines)icing(body,l);
    Paint.prepare(body);
    body.quaternion.fromArray(f.pose);
    return body;
  }
  function model(g,f){
    const body=build(null,f);
    body.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-Math.PI/2));
    body.scale.setScalar(({Blueberry:.2,Raspberry:.27,Kumquat:.28,Mint:.33})[f.name]||.39);
    const box=new T.Box3().setFromObject(body,true),center=box.getCenter(new V());
    g.add(body);
    body.position.set(-center.x,-box.min.y,-center.z);
  }
  return {build,model,icing,inside,geometry};
})();
