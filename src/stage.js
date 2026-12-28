/* The stage owns the camera, light, kitchen props and turntable. */
function makeStage(canvas) {
  const T=THREE;
  const {group,mesh,ball,tube,lathe,ring,shadow,paint,material,random,leaf,berry}=Models;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.setClearColor(0xffdfb8);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.VSMShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,95);
  const ray=new T.Raycaster();
  const sky=new T.HemisphereLight(0xfff8f2,0xffe1cf,1.66);
  scene.add(sky);
  const key=new T.DirectionalLight(0xfff1e4,1.96);
  key.position.set(-5,10,2);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-10,top:10,near:.1,far:36});
  key.shadow.mapSize.set(2048,2048);
  key.shadow.radius=6; key.shadow.blurSamples=8; key.shadow.bias=-.00022;
  key.shadow.normalBias=.018;
  scene.add(key);
  const rim=new T.DirectionalLight(0xfff9f1,.98);
  rim.position.set(3,5,-6); scene.add(rim);

  function wood() {
    const rand=random(4567);
    const map=paint(2048,2048,(c,w,h)=>{
      const boards=['#efbb86','#f4c38f','#f4c08a','#efbb85','#f3be89','#f3bf85'];
      for (let i=0;i<6;i++) {
        const y=i*h/6;
        c.fillStyle=boards[i]; c.fillRect(0,y,w,h/6+1);
        for(let j=0;j<620;j++) {
          const x=rand()*w, z=y+rand()*h/6;
          c.lineWidth=rand()**3*5+.45;
          c.strokeStyle=rand()<.52?'rgba(152,72,21,.053)':'rgba(255,244,198,.13)';
          const drift=rand()*14-7, len=rand()*470+40;
          for(const dx of [x,x-w]) {
            c.beginPath(); c.moveTo(dx,z);
            c.bezierCurveTo(dx+len*.5,z+drift,dx+len*.76,z-drift/3,dx+len,z+drift*.67); c.stroke();
          }
        }
        c.fillStyle='rgba(158,80,20,.17)'; c.fillRect(0,y,w,4);
        c.fillStyle='rgba(255,240,181,.52)'; c.fillRect(0,y+4,w,3);
      }
    });
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.repeat.set(6,7);
    return new T.MeshStandardMaterial({map,roughness:.93});
  }
  const table=mesh(scene,new T.PlaneGeometry(96,96),wood());
  table.rotation.x=-Math.PI*.5; table.rotation.z=-.048;
  table.castShadow=false;
  const stand=group(scene);
  const ceramic=material('#73d3c7',.3), glaze=material('#aff1dc',.32);
  const trim=material('#fff3c8',.34);
  shadow(stand,.21,.012,-.15,7.99,7.3,.24);
  shadow(stand,0,.019,0,4.1,4.1,.38);
  lathe(stand,ceramic,[[0,.04],[1.37,.04],[1.5,.07],[1.55,.13],[1.54,.18],[1.48,.24],
    [1.32,.27],[1.18,.29],[1,.36],[.9,.51],[.9,.63],[1,.73],[1.4,.77],[1.8,.78],[0,.78]]);
  ring(stand,glaze,1.49,.018,.224);
  lathe(stand,ceramic,[[0,.69],[2.12,.69],[2.62,.73],[2.97,.78],[3.17,.82],[3.28,.88],
    [3.31,.951],[3.29,1.02],[3.24,1.061],[3.2,1.06],[3.08,1.012],[2.9,.992],[0,.992]],144);
  ring(stand,trim,3.305,.016,.953);
  ring(stand,glaze,3.217,.026,1.05);
  lathe(stand,trim,[[0,.989],[2.83,.989],[2.91,1.005],[2.94,1.024],[2.9,1.043],[2.81,1.046],[0,1.046]],128);
  ring(stand,'#ffdea4',2.815,.011,1.046);
  const turntable=group(scene,0,1.048,0);
  let custom,dishKey;
  function dish(recipe) {
    const key=JSON.stringify(recipe);
    if(key===dishKey)return;
    dishKey=key;
    if(custom) Models.dispose(custom.g);
    stand.visible=!recipe;
    custom=recipe?Dishes.make(scene,recipe):null;
    turntable.position.y=custom?.h??1.048;
    frame();
  }
  const props=group(scene),rand=random(91);
  function scatter(x,z,count,spread) {
    const g=group(props,x,.01,z);
    const cols=['#ed7092','#7ecabb','#fff9ec','#fff7ed','#ffae38'];
    for(let i=0;i<count;i++) {
      const a=rand()*6.28, r=spread*Math.sqrt(rand());
      const m=ball(g,cols[i%5],Math.cos(a)*r,.031,Math.sin(a)*r,.04,.039,i%2?.11:.044,8);
      m.rotation.y=rand()*6;
    }
    return g;
  }
  const scatter1=scatter(0,0,24,1.33), scatter2=scatter(0,0,19,1.36);
  const view={yaw:0,pitch:.50,zoom:1,auto:1,target:1.97};
  let viewport, queued=false;
  function render() {
    queued=false;
    renderer.render(scene,camera);
  }
  function refresh(shadows=true) {
    if (shadows) renderer.shadowMap.needsUpdate=true;
    if (!queued) {queued=true;requestAnimationFrame(render);}
  }
  function frame() {
    if (!viewport) return;
    const {w,h,x,y,space,available}=viewport;
    const base=Math.min(space/7.87,available/6.78);
    const unit=base*view.zoom*view.auto*.90;
    Object.assign(camera,{left:-x/unit,right:(w-x)/unit,top:y/unit,bottom:(y-h)/unit});
    const target=view.target+turntable.position.y-1.048+.22;
    camera.position.set(0,target+Math.sin(view.pitch)*40,Math.cos(view.pitch)*40);
    camera.lookAt(0,target,0);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    turntable.rotation.y=view.yaw;
    // Keep utensils around the edge of the work area on different screens.
    const half=Math.max(4.32,space*.53/base);
    const back=(y/base+1.97*Math.cos(.5))/Math.sin(.5);
    const front=((h-y)/base-1.97*Math.cos(.5))/Math.sin(.5);
    scatter1.position.set(-half+.74,.01,-back+7.18);
    scatter2.position.set(half-.95,.01,Math.max(2.42,front-2.1));
    props.visible=view.pitch>.29 && view.auto>.79;
    refresh();
  }
  function resize() {
    const w=innerWidth,h=innerHeight;
    renderer.setSize(w,h,false);
    const bounds=document.getElementById('workarea').getBoundingClientRect();
    viewport={w,h,x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2,space:bounds.width,available:bounds.height};
    frame();
  }
  function cast(x,y) {
    ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  }
  function point(x,y,level) {
    cast(x,y);
    const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-turntable.position.y-level),new T.Vector3());
    turntable.worldToLocal(hit);
    return [hit.x,hit.z];
  }
  // The line on the screen and the viewing direction define the knife plane.
  function knife(node,from,to,mid) {
    cast(...from);
    const a=node.worldToLocal(ray.ray.origin.clone());
    const b=node.worldToLocal(ray.ray.at(1,new T.Vector3()));
    cast(...to);
    const c=node.worldToLocal(ray.ray.origin.clone());
    const normal=c.sub(a).cross(b.sub(a)).normalize();
    if(normal.dot(new T.Vector3(0,mid,0).sub(a))>0) normal.negate();
    return [...normal.toArray(),normal.dot(a)];
  }
  function pick(x,y,root,kind) {
    cast(x,y);
    root.updateWorldMatrix(true,true);
    for(const hit of ray.intersectObject(root,true)) {
      if (hit.object.material.transparent) continue;
      let obj=hit.object;
      while(obj && obj!==root) {
        if (obj.userData[kind]!==undefined) return {obj,value:obj.userData[kind],hit};
        if (kind==='decoration' && obj.userData.layer!==undefined) return null;
        obj=obj.parent;
      }
    }
    return null;
  }
  function snapshot() {
    const {x,y,space,available}=viewport;
    const size=Math.round(Math.min(space,available*1.14));
    camera.setViewOffset(innerWidth,innerHeight,Math.round(x-size/2),Math.round(y-size/2),size,size);
    renderer.setSize(1024,1024,false);
    render();
    const url=canvas.toDataURL('image/png');
    camera.clearViewOffset();
    renderer.setSize(innerWidth,innerHeight,false);
    render();
    return url;
  }
  resize();
  window.addEventListener('resize',resize);
  return {dish,renderer,turntable,refresh,view,frame,point,pick,knife,snapshot,resize};
}



