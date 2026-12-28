// A knife plane is [a,b,c,d]. Keep the side where a*x + b*y + c*z <= d.
// Coordinates are relative to one layer, so a saved cut moves with its sponge.
const Sculpt=(()=>{
  const T=THREE, V=T.Vector3, eps=1e-7;
  const distance=(v,[a,b,c,d])=>a*v.x+b*v.y+c*v.z-d;
  function trimLoop(points,plane,seam) {
    const out=[];
    let a=points.at(-1), da=distance(a,plane);
    for(const b of points) {
      const db=distance(b,plane);
      if((da>eps)!==(db>eps)) {
        const t=da/(da-db);
        const hit=a.clone().lerp(b,t);
        if(a.shading) hit.shading=a.shading.clone().lerp(b.shading,t).normalize();
        out.push(hit);
        if(seam && !seam.some(v=>v.distanceToSquared(hit)<eps*eps)) seam.push(hit);
      }
      if(db<=eps) out.push(b);
      a=b; da=db;
    }
    return out;
  }
  // Clip a convex solid, then join the points along the cut to close the new face.
  function clip(faces,plane,hidden=false) {
    const seam=[], kept=[];
    for(const face of faces) {
      if(face.points.every(v=>distance(v,plane)<=eps)) {kept.push(face);continue;}
      const points=trimLoop(face.points,plane,seam);
      if(points.length>=3) kept.push({...face,points});
    }
    if(seam.length>=3) {
      const normal=new V(...plane).normalize();
      const center=seam.reduce((sum,v)=>sum.add(v),new V()).divideScalar(seam.length);
      const u=seam[0].clone().sub(center).normalize(), v=normal.clone().cross(u);
      const angle=pt=>{const delta=pt.clone().sub(center);return Math.atan2(delta.dot(v),delta.dot(u));};
      seam.sort((p,q)=>angle(p)-angle(q));
      kept.push({points:seam,hidden,normal});
    }
    return kept;
  }
  function basePolygons(rings) {
    const loops=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
    const outer=loops[0];
    if(T.ShapeUtils.isClockWise(outer)) outer.reverse();
    const convex=outer.every((a,i)=>{
      const b=outer[(i+1)%outer.length], c=outer[(i+2)%outer.length];
      return b.clone().sub(a).cross(c.clone().sub(b))>=-eps;
    });
    if(loops.length===1 && convex)
      return [{path:outer,hidden:[]}];
    // Internal edges of triangulated hearts, stars and holes must stay invisible.
    const all=loops.flat(),boundary=new Set();
    let start=0;
    for(const loop of loops) {
      loop.forEach((_,i)=>{
        const a=i+start,b=start+(i+1)%loop.length;
        boundary.add(a+','+b); boundary.add(b+','+a);
      });
      start+=loop.length;
    }
    return T.ShapeUtils.triangulateShape(outer,loops.slice(1)).map(ids=>{
      const path=ids.map(i=>all[i]);
      if(T.ShapeUtils.isClockWise(path)) {path.reverse();ids.reverse();}
      return {path,hidden:ids.map((a,i)=>!boundary.has(a+','+ids[(i+1)%3]))};
    });
  }
  function prism(path,hidden,lo,hi) {
    const at=y=>path.map(p=>new V(p.x,y,p.y));
    const a=at(lo), b=at(hi);
    const faces=[{points:a},{points:b.slice().reverse()}];
    for(let i=0;i<path.length;i++) {
      const next=(i+1)%path.length;
      faces.push({points:[a[i],b[i],b[next],a[next]],hidden:hidden[i]});
    }
    return faces;
  }
  // A sphere is made of matching latitude rings, with extra rings at the
  // sponge and frosting boundaries so the colors meet without any gaps.
  function sphere(ball,lo,hi) {
    const [x,y,z,r,ry]=ball;
    const min=Math.max(-1,(lo-y)/ry),max=Math.min(1,(hi-y)/ry);
    if(max-min<eps) return [];
    const count=Math.ceil((Math.asin(max)-Math.asin(min))*18);
    const faces=[];
    let prev;
    for(let i=0;i<=count;i++) {
      const t=Math.asin(min)+(Math.asin(max)-Math.asin(min))*i/count;
      const ring=Array.from({length:72},(_,k)=>{
        const a=k*Math.PI/36, radius=r*Math.cos(t);
        return new V(x+radius*Math.cos(a),y+ry*Math.sin(t),z+radius*Math.sin(a));
      });
      if(!prev) faces.push({points:ring});
      else for(let j=0;j<ring.length;j++) {
        const k=(j+1)%ring.length;
        faces.push({points:[prev[j],ring[j],ring[k],prev[k]],smooth:true});
      }
      prev=ring;
    }
    faces.push({points:prev.slice().reverse()});
    return faces;
  }
  function body(layer,lo,hi) {
    const result=[];
    const ball=layer.ball;
    const globe=ball?sphere(ball,lo,hi):null;
    if(ball && !globe.length) return [];
    for(const {path,hidden} of basePolygons(layer.rings)) {
      let faces=globe||prism(path,hidden,lo,hi);
      if(ball) {
        for(let i=0;i<path.length && faces.length;i++) {
          const a=path[i], b=path[(i+1)%path.length];
          const dx=b.y-a.y,dz=a.x-b.x,d=dx*a.x+dz*a.y;
          const margin=d-dx*ball[0]-dz*ball[2], rad=ball[3]*Math.hypot(dx,dz);
          if(margin>=rad-eps) continue;
          if(margin<=-rad+eps) {faces=[];break;}
          faces=clip(faces,[dx,0,dz,d],hidden[i]);
        }
      }
      for(const plane of layer.planes||[]) {
        if(!faces.length) break;
        faces=clip(faces,plane);
      }
      for(const f of faces) if(!f.hidden) result.push(f);
    }
    return result;
  }
  function bounds(layer) {
    const full=layer.icing===null?Bakery.spongeHeight:Bakery.height;
    if(!layer.planes && !layer.ball) return [0,full];
    let bottom=Infinity,top=-Infinity;
    for(const face of body(layer,0,full)) {
      for(const v of face.points) {bottom=Math.min(bottom,v.y);top=Math.max(top,v.y);}
    }
    return [bottom,top];
  }
  // Find the outline seen from above for stacking. All of our 3D cutters are
  // convex, so intersecting the projected hull with the old outline keeps holes.
  function footprint(layer) {
    if(!layer.trim) return [layer.rings];
    const points=[];
    for(const f of body(layer,...layer.trim)) {
      for(const v of f.points) points.push([v.x,v.z]);
    }
    points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    function half() {
      const path=[];
      for(const [x,z] of points) {
        while(path.length>1) {
          const [a,b]=path.at(-2),[c,d]=path.at(-1);
          if((c-a)*(z-b)-(d-b)*(x-a)>eps) break;
          path.pop();
        }
        path.push([x,z]);
      }
      path.pop();
      return path;
    }
    const hull=half();
    points.reverse();
    hull.push(...half());
    if(hull.length<3) return [];
    return polygonClipping.intersection(layer.rings,[hull]);
  }
  function geometry(layer,lo,hi) {
    const pos=[],uv=[],normals=[];
    for(const {points,smooth} of body(layer,lo,hi)) {
      for(let i=2;i<points.length;i++) {
        const a=points[0], b=points[i-1], c=points[i];
        const normal=b.clone().sub(a).cross(c.clone().sub(a));
        if(normal.lengthSq()<1e-18) continue;
        normal.normalize();
        for(const v of [a,b,c]) {
          pos.push(v.x,v.y,v.z);
          if(smooth) {
            const [x,y,z,r,ry]=layer.ball;
            normals.push(...new V((v.x-x)/r**2,(v.y-y)/ry**2,(v.z-z)/r**2).normalize().toArray());
          } else normals.push(normal.x,normal.y,normal.z);
          // Project crumbs from the nearest axis to avoid streaky knife faces.
          const x=Math.abs(normal.x),y=Math.abs(normal.y),z=Math.abs(normal.z);
          if(y>=x && y>=z) uv.push(v.x/3,v.z/3);
          else uv.push((x>z?v.z:v.x)/3,v.y/3);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    return geo;
  }
  function contains(l,x,y,z,tolerance=.001) {
    const pt=new V(x,y,z);
    if(l.planes?.some(plane=>distance(pt,plane)>tolerance)) return false;
    if(!l.ball) return true;
    const [cx,cy,cz,r,ry]=l.ball;
    return Math.hypot((x-cx)/r,(z-cz)/r,(y-cy)/ry)<=1+tolerance/r;
  }
  function transform(l,dx,dz,factor) {
    for(const plane of l.planes||[]) {
      plane[3]=(plane[3]+plane[0]*dx+plane[2]*dz)*factor;
      plane[1]*=factor;
    }
    if(l.ball) {
      l.ball[0]=(l.ball[0]+dx)*factor;
      l.ball[2]=(l.ball[2]+dz)*factor;
      l.ball[3]*=factor;
    }
  }
  // Largest centered square inside this outline. On a round cake the corners
  // touch the outside first, so using the diameter would leave curved walls.
  function squareRadius(layer) {
    let size=Infinity;
    const ring=layer.rings[0];
    ring.forEach(([x,z],i)=>{
      const [u,v]=ring[(i+1)%ring.length];
      size=Math.min(size,Math.max(Math.abs(x),Math.abs(z)));
      for(const sign of [-1,1]) {
        const t=(sign*z-x)/(u-x-sign*(v-z));
        if(t>0 && t<1) size=Math.min(size,Math.abs(x+t*(u-x)));
      }
    });
    return size;
  }
  function carve(source,mode,plane) {
    const p=Bakery.clone(source), levels=Bakery.elevations(p);
    const height=levels.at(-1);
    const width=Math.max(...p.layers.flatMap(l=>l.rings[0].map(([x,z])=>Math.max(Math.abs(x),Math.abs(z)))));
    const radius=Math.min(width,height/2);
    const slope=mode==='Pyramid'?Math.min(...p.layers.map((l,i)=>squareRadius(l)/levels[i+1])):0;
    const planes=mode==='Pyramid'?[[1,0],[0,1],[-1,0],[0,-1]].map(([x,z])=>
      [x,-slope*.995,z,0]):plane?[plane]:[];
    let changed=false;
    p.layers.forEach((l,i)=>{
      const start=levels[i]-(l.trim?.[0]||0);
      if(mode==='Sphere') {
        l.ball=[0,radius-start,0,radius,radius];
        changed=true;
      }
      for(const [a,b,c,d] of planes) {
        const local=[a,b,c,d-b*start];
        if(!l.rings[0].some(([x,z])=>a*x+c*z+Math.max(0,b*Bakery.height)>local[3]+eps)) continue;
        (l.planes??=[]).push(local); changed=true;
      }
      if(l.ball || l.planes) l.trim=bounds(l);
    });
    if(!changed) return null;
    Bakery.prune(p);
    return p.layers.length?p:null;
  }
  return {geometry,bounds,carve,contains,transform,trimLoop,footprint,clip};
})();
