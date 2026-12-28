/* Edible 3D models. All textures are painted here so the cafe works offline. */
const Models = (() => {
  const T = THREE, {tau,height,spongeHeight} = Bakery;
  const materials = new Map(), textures = new Map();
  function paint(w,h,draw) {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    draw(canvas.getContext('2d'),w,h);
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  function random(seed) {
    return () => {
      seed = (1664525*seed+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  function material(color, roughness=0.68, metalness=0) {
    if (color.isMaterial) return color;
    const key = [color,roughness,metalness].join(',');
    if (!materials.has(key)) materials.set(key,Paint.tint(new T.MeshStandardMaterial({roughness,metalness}),color));
    return materials.get(key);
  }
  function mesh(parent,geometry,color,x=0,y=0,z=0) {
    const obj = new T.Mesh(geometry,material(color));
    obj.position.set(x,y,z);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function group(parent, x=0,y=0,z=0) {
    const g = new T.Group();
    g.position.set(x,y,z);
    if (parent) parent.add(g);
    return g;
  }
  function ball(parent,col,x,y,z,rx,ry=rx,rz=rx,segments=16) {
    const m=mesh(parent,new T.SphereGeometry(1,segments,Math.ceil(segments*0.68)),col,x,y,z);
    m.scale.set(rx,ry,rz);
    return m;
  }
  function tube(parent,col,points,r,segments=24,sides=8) {
    const curve = new T.CatmullRomCurve3(points.map(pt => new T.Vector3(...pt)));
    return mesh(parent,new T.TubeGeometry(curve,segments,r,sides,false),col);
  }
  function lathe(parent,color,profile,n=96) {
    return mesh(parent,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),color);
  }
  function ring(parent,col,r,t,y) {
    const m = mesh(parent,new T.TorusGeometry(r,t,10,112),col,0,y,0);
    m.rotation.x=Math.PI/2;
    return m;
  }
  function shadow(parent,x,y,z,w,h,opacity=0.38) {
    if (!textures.has('shadow')) {
      textures.set('shadow',paint(128,128,c=>{
        const g=c.createRadialGradient(64,64,0,64,64,64);
        g.addColorStop(0,'#5d2415'); g.addColorStop(.55,'rgba(92,33,12,.64)');
        g.addColorStop(1,'rgba(95,40,13,0)');
        c.fillStyle=g; c.fillRect(0,0,128,128);
      }));
    }
    const key = 'shadow'+opacity;
    if (!materials.has(key)) materials.set(key,new T.MeshBasicMaterial({
      map:textures.get('shadow'),transparent:true,opacity,depthWrite:false
    }));
    const obj=mesh(parent,new T.PlaneGeometry(w,h),materials.get(key),x,y,z);
    obj.rotation.x=-Math.PI/2;
    obj.castShadow=obj.receiveShadow=false;
    return obj;
  }
  // Loop around a profile at several heights. This also lets us twist the cream.
  function skin(around, rows, position) {
    const xyz=[],uv=[],faces=[];
    for (let j=0; j<=rows; j++) {
      for (let i=0; i<=around; i++) {
        const a=i/around, b=j/rows;
        xyz.push(...position(a*tau,b,i,j));
        uv.push(a,b);
        if (!j || !i) continue;
        const k=j*(around+1)+i;
        faces.push(k-around-2,k-around-1,k,k-around-2,k,k-1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(faces);
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    const normals=geo.attributes.normal;
    for (let j=0; j<=rows; j++) {
      const i=j*(around+1);
      const n=new T.Vector3().fromBufferAttribute(normals,i)
        .add(new T.Vector3().fromBufferAttribute(normals,i+around)).normalize();
      normals.setXYZ(i,n.x,n.y,n.z); normals.setXYZ(i+around,n.x,n.y,n.z);
    }
    return geo;
  }
  function crumb(flavor,side) {
    const key='crumb'+flavor+side;
    if (materials.has(key)) return materials.get(key);
    const rand=random(442);
    const map=paint(768,side?192:768,(c,w,h)=>{
      c.fillStyle=Bakery.flavors[flavor]||'#fff'; c.fillRect(0,0,w,h);
      if (side) {
        const g=c.createLinearGradient(0,0,0,h);
        [[0,.5],[.09,.18],[.32,.01],[.7,0],[.92,.17],[1,.49]].forEach(([a,b])=>
          g.addColorStop(a,'rgba(127,48,13,'+b+')'));
        c.fillStyle=g; c.fillRect(0,0,w,h);
      }
      for (let i=0;i<w*h/9;i++) {
        const x=rand()*w,y=rand()*h,r=rand()**5*3.4+.55;
        c.fillStyle=rand()<.48?'rgba(105,37,12,.16)':'rgba(255,244,189,.25)';
        c.beginPath(); c.ellipse(x,y,r*1.25,r,rand()*3,0,tau); c.fill();
      }
      for (let i=0;i<w*h/430;i++) {
        const x=rand()*w, y=rand()*h, r=rand()**2*5+1;
        c.fillStyle='rgba(255,245,200,.55)'; c.beginPath(); c.arc(x,y+1.6,r,0,tau); c.fill();
        c.fillStyle='rgba(124,48,6,.58)'; c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    const m=new T.MeshStandardMaterial({map,roughness:1,bumpMap:map,bumpScale:.013});
    if(!Bakery.flavors[flavor]) Paint.tint(m,flavor);
    materials.set(key,m);
    return m;
  }
  function flatShape(rings) {
    const paths = rings.map(points=>points.map(([x,z])=>new T.Vector2(x,-z)));
    const shape = new T.Shape(paths[0]);
    for (const hole of paths.slice(1)) shape.holes.push(new T.Path(hole));
    return shape;
  }
  function solid(parent,rings,depth,y,top,side,bevel=.025) {
    const geo = new T.ExtrudeGeometry(flatShape(rings),{depth:depth-2*bevel,bevelEnabled:bevel>0,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,steps:1});
    const uv=geo.attributes.uv, pos=geo.attributes.position;
    for (let i=0;i<uv.count;i++) {
      if (i<geo.groups[0].count) uv.setXY(i,pos.getX(i)/3,pos.getY(i)/3);
      else uv.setXY(i,uv.getX(i)/2.5,pos.getZ(i)/depth);
    }
    const obj=new T.Mesh(geo,[material(top),material(side)]);
    obj.castShadow=obj.receiveShadow=true;
    obj.position.y=y+bevel;
    obj.rotation.x=-Math.PI/2;
    parent.add(obj);
    return obj;
  }
  function roundSponge(parent,l,level) {
    const r=Math.hypot(...l.rings[0][0]);
    const sponge=spongeHeight;
    const profile=[[r-.045,0],[r-.012,.012],[r,.04],[r,sponge-.035],[r-.012,sponge-.01],[r-.04,sponge]];
    const geo=skin(128,profile.length-1,(a,v,i,j)=>{
      const [radius,y]=profile[j];
      const wobble=j===0 || j===profile.length-1 ? 0 : .005*Math.cos(a*21+level*5)+.004*Math.sin(13*a+j);
      return [(radius+wobble)*Math.sin(a),y,(radius+wobble)*Math.cos(a)];
    });
    const uv=geo.attributes.uv;
    for (let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*Math.round(tau*r/2.5),profile[Math.floor(i/129)][1]/sponge);
    mesh(parent,geo,crumb(l.paint||l.flavor,true));
    const bottom=mesh(parent,new T.CircleGeometry(r-.045,128),crumb(l.paint||l.flavor,false));
    bottom.rotation.x=Math.PI/2;
    if (l.icing===null) {
      const top=mesh(parent,new T.CircleGeometry(r-.04,128),crumb(l.paint||l.flavor,false),0,sponge,0);
      top.rotation.x=-Math.PI/2;
    }
  }
  // Walk the perimeter in small steps. The outside edge and the edges of
  // holes run in opposite directions, so the icing always spills away from cake.
  function frostingEdge(parent,ring,hole,level,icing,planes) {
    const points=ring.map(([x,z])=>new T.Vector2(x,z));
    if(T.ShapeUtils.isClockWise(points)===hole) points.reverse();
    const n=points.length;
    const edges=points.map((a,i)=>points[(i+1)%n].clone().sub(a));
    const normals=edges.map(e=>new T.Vector2(-e.y,e.x).normalize());
    const corners=normals.map((normal,i)=>{
      const bisector=normal.clone().add(normals[(i+n-1)%n]).normalize();
      return bisector.multiplyScalar(1/Math.max(.55,bisector.dot(normal)));
    });
    const samples=[];
    let length=0;
    for(let i=0;i<n;i++) {
      const span=edges[i].length();
      const steps=Math.ceil(span/.045);
      for(let j=0;j<steps;j++) {
        const t=j/steps;
        const pt=points[i].clone().addScaledVector(edges[i],t);
        const normal=corners[i].clone().lerp(corners[(i+1)%n],t);
        samples.push({pt,normal,distance:length+t*span});
      }
      length+=span;
    }
    if(samples.length<3) return;
    const count=Math.max(1,Math.round(length/.61));
    const width=Math.min(1,length/2);
    for(const s of samples) {
      const t=count*s.distance/length+.37*level;
      const k=Math.round(t);
      const depth=.19+.12*Math.cos((k%count)*2.5+level*1.7);
      s.drip=depth*Math.max(0,Math.cos((t-k)*Math.PI))**2.25;
    }
    // Each row is the outward offset, height and fraction of the drip depth.
    const bands=[[-.016,.484,.96],[.014,.475,1],[.044,.486,.99],
      [.063,.515,.96],[.069,.559,.48],[.066,.633,.1],[.055,.675,0],
      [.033,.701,0],[0,height,0]];
    const coat=skin(samples.length,bands.length-1,(_a,_b,i,j)=>{
      const {pt,normal,drip}=samples[i%samples.length];
      const [offset,y,weight]=bands[j];
      return [pt.x+normal.x*offset*width,y-weight*drip,pt.y+normal.y*offset*width];
    });
    if(planes?.length) {
      // Only the uncut outer edges retain the original icing drips.
      const positions=coat.attributes.position, indices=coat.index.array, xyz=[], shading=[];
      for(let i=0;i<indices.length;i+=3) {
        let loop=[0,1,2].map(j=>{
          const index=indices[i+j];
          const pt=new T.Vector3().fromBufferAttribute(positions,index);
          pt.shading=new T.Vector3().fromBufferAttribute(coat.attributes.normal,index);
          return pt;
        });
        for(const plane of planes) {
          loop=Sculpt.trimLoop(loop,plane);
          if(!loop.length) break;
        }
        for(let j=2;j<loop.length;j++) {
          for(const pt of [loop[0],loop[j-1],loop[j]]) {
            xyz.push(pt.x,pt.y,pt.z);
            shading.push(pt.shading.x,pt.shading.y,pt.shading.z);
          }
        }
      }
      coat.dispose();
      if(!xyz.length) return;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(shading,3));
      mesh(parent,geo,icing).userData.drip=true;
    } else mesh(parent,coat,icing).userData.drip=true;
  }
  function cakeLayer(parent,l,level,base) {
    const g=group(parent,0,base-(l.trim?.[0]||0),0);
    g.userData.layer=level;
    if(l.trim) {
      mesh(g,Sculpt.geometry(l,0,spongeHeight),crumb(l.paint||l.flavor,false));
      if(l.icing!==null) {
        const icing=material(l.icing,.48);
        mesh(g,Sculpt.geometry(l,spongeHeight,height),icing);
        if(!l.ball && l.planes) l.rings.forEach((r,i)=>frostingEdge(g,r,i>0,level,icing,l.planes));
      }
      return g;
    }
    if (l.shape==='Round') roundSponge(g,l,level);
    else {
      const bevel=l.shape==='Cut' ? .003 : .018;
      solid(g,l.rings,spongeHeight,0,crumb(l.paint||l.flavor,false),crumb(l.paint||l.flavor,true),bevel);
    }
    if(l.icing!==null) {
      const icing=material(l.icing,.48);
      const cap=mesh(g,new T.ShapeGeometry(flatShape(l.rings)),icing,0,height,0);
      cap.rotation.x=-Math.PI/2;
      l.rings.forEach((ring,i)=>frostingEdge(g,ring,i>0,level,icing));
    }
    return g;
  }
  function leaf(parent,x,y,z,size,angle,col='#6bb445') {
    const g=group(parent,x,y,z);
    g.rotation.y=angle;
    g.scale.setScalar(size);
    const m=ball(g,col,0,.045,.128,.091,.032,.17);
    m.rotation.x=-.3;
    tube(g,'#a8cd5d',[[0,.047,0],[0,.076,.135],[0,.1,.25]],.007,5,4);
    return g;
  }
  function berry(parent,color) {
    if (!textures.has('seeds')) {
      const map=paint(512,256,(c,w,h)=>{
        c.fillStyle='#fffcf8'; c.fillRect(0,0,w,h);
        for (let j=1;j<=7;j++) {
          const n=[0,10,12,12,11,10,8,6][j];
          for(let i=0;i<n;i++) {
            const x=(i+.25+.5*(j%2))*w/n,y=h-15-j*29;
            c.fillStyle='#ae5342'; c.beginPath(); c.ellipse(x,y,5,7,0,0,tau); c.fill();
            c.fillStyle='#fff4a8'; c.beginPath(); c.ellipse(x,y+2,3.8,5.2,0,0,tau); c.fill();
          }
        }
      });
      textures.set('seeds',map);
    }
    const key='berry'+color;
    if (!materials.has(key)) {
      const map=textures.get('seeds');
      const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.013,roughness:.36});
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          'vec4 t = texture2D(map, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb * t.rgb, vec3(1.,.72,.24), smoothstep(.3,.48,t.r-t.b));');
      };
      materials.set(key,Paint.tint(m,color));
    }
    const g=group(parent,0,.006,0);
    g.rotation.x=.29;
    mesh(g,skin(36,24,(a,v)=>{
      const r=.325*Math.pow(Math.sin(v*Math.PI),.56)*(1.27-.62*v);
      return [Math.sin(a)*r,.78*v-.02,Math.cos(a)*r];
    }),materials.get(key));
    for (let i=0;i<5;i++) leaf(g,0,.013,0,1.32,i*tau/5,'#61a839');
  }
  function swirl(parent,color) {
    const g=skin(72,28,(a,t)=>{
      const angle=a+2.35*t;
      const r=.32*(1+.145*Math.cos(7*a))*Math.pow(1-t,.69)*(.74+.50*Math.sin(Math.pow(t,.42)*Math.PI));
      return [r*Math.sin(angle)+.135*t**5,.54*t,r*Math.cos(angle)+.034*t**3];
    });
    mesh(parent,g,material(color,.49));
  }
  function faceSurface(obj,normal,angle) {
    obj.quaternion.identity();
    if(normal) {
      const n=new T.Vector3(...normal).normalize();
      // Keep the decoration upright, with its back against the cake.
      const right=new T.Vector3(n.z,0,-n.x);
      if(right.lengthSq()<.0001) right.set(1,0,0);
      right.normalize();
      obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,n,right.clone().cross(n)));
    }
    obj.rotateY(angle);
  }
  function attachmentY(p,levels,level,sideY) {
    return sideY==null?levels[level+1]:levels[level]+sideY-(p.layers[level].trim?.[0]||0);
  }
  // When the coating changes thickness, move side details to the new surface.
  function refitSides(p,level) {
    const layer=p.layers[level];
    const surface=cakeLayer(group(),layer,level,layer.trim?.[0]||0);
    surface.updateMatrixWorld(true);
    const ray=new T.Raycaster();
    function fit(x,y,z,normal) {
      const top=layer.trim?.[1]??(layer.icing===null?spongeHeight:height);
      const point=new T.Vector3(x,Math.min(y,top-.02),z);
      const n=new T.Vector3(...normal);
      if(!layer.trim && Math.abs(n.y)<.98) {n.y=0;n.normalize();}
      ray.set(point.clone().addScaledVector(n,.22),n.clone().negate());
      const hit=ray.intersectObject(surface,true)[0];
      if(!hit || hit.distance>.65) return null;
      const dir=(hit.normal||hit.face.normal).clone().transformDirection(hit.object.matrix);
      return {x:hit.point.x,z:hit.point.z,sideY:hit.point.y,normal:dir.toArray()};
    }
    for(const d of p.decorations) {
      if(d.level===level && d.normal) Object.assign(d,fit(d.x,d.sideY,d.z,d.normal));
      if(d.points) for(const pt of d.points) {
        if(pt[6]!==level || pt[2]==null) continue;
        const hit=fit(pt[0],pt[2],pt[1],pt.slice(3,6));
        if(hit) pt.splice(0,6,hit.x,hit.z,hit.sideY,...hit.normal);
      }
    }
    dispose(surface);
  }
  function decoration(parent,d,y,p) {
    const g=group(parent,d.x,y,d.z);
    g.userData.decoration=d;
    const col=d.color;
    if (d.type==='Piping') {
      const r=d.size*.065;
      const levels=p && Bakery.elevations(p);
      const path=d.points.map(([x,z,sy,nx=0,ny=1,nz=0,level=d.level])=>{
        const h=p?attachmentY(p,levels,level,sy)-y:0;
        return [x-d.x+nx*r*.4,h+ny*r*.4,z-d.z+nz*r*.4];
      });
      if (path.length>1) tube(g,col,path,r,Math.max(8,path.length*2),9);
      ball(g,col,...path[0],r);
      if (path.length>1) ball(g,col,...path.at(-1),r);
      Paint.prepare(g);return g;
    }
    g.scale.setScalar(d.size);
    faceSurface(g,d.normal,d.angle);
    if (!['Pearl','Sprinkle'].includes(d.type)) shadow(g,0,.009,0,.86,.81,.28);
    switch (d.type) {
      case 'Fruit': Fruit.model(g,d.fruit); break;
      case 'Berry': berry(g,col); break;
      case 'Swirl': swirl(g,col); break;
      case 'Pearl': ball(g,material(col,.21),0,.05,0,.064); break;
      case 'Sprinkle': {
        const m=mesh(g,new T.CapsuleGeometry(.03,.095,4,8),col,0,.032,0);
        m.rotation.x=Math.PI/2; break;
      }
      case 'Flower':
        for (let i=0;i<6;i++) {
          const a=tau*i/6;
          ball(g,col,.22*Math.sin(a),.067,.22*Math.cos(a),.124,.075,.19).rotation.y=a;
        }
        ball(g,'#ffb731',0,.135,0,.136,.105,.136); break;
      case 'Macaron':
        for(const y of [.09,.26]) {
          ball(g,col,0,y,0,.34,.133,.34,28);
          ring(g,col,.296,.034,y<.1?.127:.214);
        }
        ball(g,Bakery.cream,0,.17,0,.324,.082,.324); break;
      case 'Heart': case 'Star':
        solid(g,Bakery.layer('Vanilla',d.type,13).rings,.132,0,col,col,.034);
        break;
      case 'Candy':
        solid(g,d.mold.rings,.125,0,material(col,.36),col,.005);
        for(const line of d.mold.lines) {
          const pts=line.points.map(([x,z])=>[x,.132,z]);
          if(pts.length>1) tube(g,line.color,pts,.019,pts.length*2);
          ball(g,line.color,...pts[0],.019);
          if(pts.length>1) ball(g,line.color,...pts.at(-1),.019);
        }
        break;
    }
    Paint.prepare(g);return g;
  }
  function buildPiece(parent,p,others) {
    const g=group(parent,p.x,p.y,p.z);
    g.rotation.y=p.angle;
    g.userData.piece=p;
    const levels=Bakery.elevations(p);
    p.layers.forEach((l,i)=>Paint.prepare(cakeLayer(g,l,i,levels[i])));
    for (const d of p.decorations) {
      const at=Bakery.toWorld(p,[d.x,d.z]);
      const y=attachmentY(p,levels,d.level,d.sideY);
      const covered=!d.normal && !d.points && others.some(q=>q!==p && q.y>=p.y+y-.001 &&
        q.y<p.y+y+.5 && Bakery.surface(q,...Bakery.toLocal(q,at))>=0);
      if (!covered) decoration(g,d,y,p);
    }
    return g;
  }
  function dispose(g) {
    g.traverse(o=>{ if (o.geometry) o.geometry.dispose(); if(o.userData.fruitMap){o.material[0].map.dispose();o.material[0].dispose();} });
    g.removeFromParent();
  }
  return {solid,paint,random,material,group,mesh,ball,tube,lathe,ring,shadow,leaf,berry,
    decoration,faceSurface,refitSides,buildPiece,dispose};
})();
