// Keep the original painted slices readable on saved cakes.
const Fruit=(()=>{
  const fruit={Strawberry:'#ee344e',Orange:'#ff941f',Apple:'#e73a44',Blueberry:'#505fa2',Mint:'#56ac4c',Raspberry:'#dc2256',Kumquat:'#ffae22'};
  const shelf=[];
  try{shelf.push(...JSON.parse(localStorage.getItem('cafe-fruit')||'[]'));}catch{}
  function outline(name) {
    const ring=Array.from({length:96},(_,i)=>{
      const a=i*Bakery.tau/96,t=Math.sin(a),s=Math.cos(a);
      let x=s,y=t;
      if(name==='Strawberry') x*=.85-.24*t;
      if(name==='Kumquat') x*=.68;
      if(name==='Raspberry'){x*=.85-.14*t+.04*Math.cos(a*12);y*=.91+.04*Math.cos(a*12);}
      if(name==='Apple'){y*=.9-.18*Math.abs(t)**12;x*=1-.09*t;}
      if(name==='Mint') x*=.68*Math.abs(s)**.43*(1+.07*Math.cos(24*a));
      return [150+109*x,150+109*y];
    });
    return {name,color:fruit[name],pieces:[[ring]],lines:[],selected:0,peeled:false,cut:false};
  }
  function draw(c,f,board=false) {
    const {name,peeled,cut}=f;
    const citrus=['Orange','Kumquat'].includes(name);
    const tinted=f.color!==fruit[name];
    const skin=peeled && !tinted?'#ffcd79':f.color;
    const grad=c.createRadialGradient(113,81,4,156,158,138);
    grad.addColorStop(0,'#fff7');grad.addColorStop(.55,'#ffffff00');grad.addColorStop(1,'#65112355');
    function oval(x,y,w,h,fill,a=0){
      c.beginPath();c.ellipse(x,y,w,h,a,0,Bakery.tau);c.fillStyle=fill;c.fill();
    }
    function line(pts,col,width) {
      c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));
      c.strokeStyle=col;c.lineWidth=width;c.lineCap=c.lineJoin='round';c.stroke();
      oval(...pts[0],width/2,width/2,col);
    }
    c.clearRect(0,0,300,300);
    f.pieces.forEach((rings,i)=>{
      if(!board && i!==f.selected) return;
      c.save();c.beginPath();
      for(const r of rings){r.forEach(([x,y])=>c.lineTo(x,y));c.closePath();}
      if(board){c.strokeStyle=i===f.selected?'#e04471':'#fff';c.lineWidth=8;c.stroke();}
      c.clip('evenodd');
      c.fillStyle=Paint.fill(c,skin,40,260);c.fillRect(0,0,300,300);
      if(citrus && (cut||peeled)){
        c.save();c.translate(150,150);if(name==='Kumquat')c.scale(.68,1);
        oval(0,0,peeled?110:99,peeled?110:99,'#fff3c8');
        for(let j=0;j<10;j++){
          c.rotate(Math.PI/5);
          c.beginPath();c.moveTo(6,1);c.arc(0,0,peeled?104:91,.018,.61);c.closePath();
          c.fillStyle=j%2?'#ffbd42':'#ffa12a';c.fill();
          for(let k=0;k<6;k++)oval(38+k*7,8+k*3,11,2,'#fff9c85c',.4);
        }
        c.restore();
      }else if(name==='Mint'){
        line([[150,35],[150,260]],'#bfe690',4);
        for(let j=0;j<6;j++)for(const s of [-1,1])line([[150,105+24*j],[150+s*(37+22*Math.sin(j*.7)),58+j*25]],'#bfe690',2);
      }else if(name==='Strawberry'){
        if(cut)oval(150,134,59,80,'#ffb394');
        for(let j=0;j<7;j++)for(let k=0;k<6;k++){
          const x=75+k*29+(j%2)*14;
          if(!cut||Math.abs(x-150)>58)oval(x,73+j*27,3,6,'#ffe294',.27);
        }
      }else if(name==='Raspberry'){
        for(let j=0;j<8;j++)for(let k=0;k<7;k++){
          const x=44+k*32+(j%2)*16,y=37+30*j;
          oval(x,y,18,18,'#ae12335c');oval(x,y-3,16,16,'#ff698671');oval(x-5,y-10,6,3,'#fff5');
        }
      }else if(name==='Apple'){
        if(cut){
          c.save();c.translate(150,150);c.scale(.92,.92);c.translate(-150,-150);
          c.beginPath();outline(name).pieces[0][0].forEach(pt=>c.lineTo(...pt));c.fillStyle='#ffefbc';c.fill();c.restore();
          for(const s of [-1,1])oval(150+s*16,152,6,14,'#75412c',s*.34);
        }else oval(136,82,28,12,'#8e292b');
      }else if(name==='Blueberry'){
        if(cut)oval(150,150,95,95,'#a8c58a');
        for(let i=0;i<5;i++)oval(150+19*Math.sin(i*1.257),132+19*Math.cos(i*1.257),12,25,'#36336e',-i*1.257);
      }
      if(tinted && (cut || peeled)){
        c.globalAlpha=.68;c.fillStyle=Paint.fill(c,f.color,40,260);
        c.fillRect(0,0,300,300);c.globalAlpha=1;
      }
      c.fillStyle=grad;c.fillRect(0,0,300,300);
      for(const l of f.lines)line(l.points,Paint.fill(c,l.color,40,260),l.width);
      c.restore();
      if(board && f.pieces.length>1){
        c.beginPath();rings[0].forEach(pt=>c.lineTo(...pt));c.closePath();
        c.strokeStyle=i===f.selected?'#fe598b':'#fff';c.lineWidth=2;c.stroke();
      }
    });
  }
  function legacyModel(g,f) {
    const rings=f.pieces[f.selected],pts=rings[0];
    const center=i=>(Math.min(...pts.map(pt=>pt[i]))+Math.max(...pts.map(pt=>pt[i])))/2;
    const x=center(0),z=center(1),s=({Blueberry:.0019,Raspberry:.0026,Kumquat:.0026,Mint:.0028})[f.name]||.0036;
    const tex=Models.paint(300,300,c=>draw(c,f));
    const top=new THREE.MeshStandardMaterial({map:tex,roughness:.43});
    const depth=f.name==='Mint'?.036:f.cut?.115:.23;
    const m=Models.solid(g,rings.map(r=>r.map(([a,b])=>[(a-x)*s,(b-z)*s])),depth,0,top,f.peeled && f.color===fruit[f.name]?'#ffd69b':f.color,.009);
    m.userData.fruitMap=true;
    const {position,uv}=m.geometry.attributes;
    for(let i=0;i<m.geometry.groups[0].count;i++)uv.setXY(i,(position.getX(i)/s+x)/300,1-(z-position.getY(i)/s)/300);
  }
  const T=THREE,V=T.Vector3;
  function fresh(name){
    return {name,color:fruit[name],planes:[],lines:[],peeled:false,pose:new T.Quaternion().setFromEuler(new T.Euler(.34,-.24,-.15)).toArray()};
  }
  function model(g,f){
    if(f.planes)Produce.model(g,f);
    else legacyModel(g,f);
  }
  // One small renderer serves the board and all the saved thumbnails.
  let viewer;
  function studio(){
    if(viewer)return viewer;
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    renderer.setSize(520,520);
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1.38,1.38,1.38,-1.38,.1,12);
    camera.position.z=5;
    const light=new T.DirectionalLight('#fff8eb',2.45);light.position.set(-3,6,5);
    scene.add(light,new T.HemisphereLight('#fff8fa','#ffcda5',1.8));
    let body;
    function clear(){if(body)Models.dispose(body);body=null;}
    function set(f){clear();body=Produce.build(scene,f);return body;}
    function render(ctx){
      renderer.render(scene,camera);
      ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
      ctx.drawImage(renderer.domElement,0,0,ctx.canvas.width,ctx.canvas.height);
    }
    viewer={set,render,camera,clear};
    return viewer;
  }
  const thumbnails=new WeakMap();
  function thumbnail(f){
    if(!thumbnails.has(f)){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=112;
      const ctx=canvas.getContext('2d');
      if(f.planes){
        const view=studio();view.set(f);view.render(ctx);view.clear();
      }else{ctx.scale(112/300,112/300);draw(ctx,f);}
      thumbnails.set(f,canvas.toDataURL());
    }
    return thumbnails.get(f);
  }
  // Split a stroke too, so no icing floats above a discarded half.
  function half(f,plane){
    const lines=[];
    for(const line of f.lines){
      let run;
      for(const point of line.points){
        if(!Produce.inside(new V(...point),plane)){run=null;continue;}
        if(!run){run={...line,points:[]};lines.push(run);}
        run.points.push(point);
      }
    }
    return {...f,lines,planes:[...f.planes,plane]};
  }
  function board(dialog,done,recipe){
    let pieces=[recipe?Bakery.clone(recipe):fresh('Strawberry')],index=0,mode='Rotate',color='#fff6dc',drag,body;
    const history=[],view=studio(),ray=new T.Raycaster();
    const current=()=>pieces[index];
    const remember=()=>history.push(Bakery.clone({pieces,index}));
    dialog.innerHTML='<button data-action="close" aria-label="Close">'+icon('close')+'</button><h2>Fruit board</h2>'+
      '<div class="fruitTypes">'+Object.keys(fruit).map(n=>'<button class="option" data-fruit="'+n+'"><i style="background:'+fruit[n]+'"></i>'+n+'</button>').join('')+'</div>'+
      '<canvas width="520" height="520" class="board" aria-label="3D fruit"></canvas><div class="fruitPieces"></div>'+
      '<div class="rowTools"><button class="option" id="turnFruit">Rotate</button><button class="option" id="sliceFruit">Cut</button><button class="option" id="drawFruit">Decorate</button><button class="option" id="peel">Peel</button><button class="secondary" id="backFruit">Undo</button></div>'+
      '<div id="fruitInk">'+Paint.picker('Icing',color)+'<input type="range" min="3" max="25" value="10" aria-label="Icing width"></div><p id="fruitHint"></p><button class="primary" id="useFruit">Use selected piece</button>';
    const get=s=>dialog.querySelector(s),canvas=get('canvas'),ctx=canvas.getContext('2d');
    const width=get('input[type=range]');
    width.oninput=()=>width.style.setProperty('--fill',100*(width.value-3)/22+'%');
    width.oninput();
    Paint.bind(dialog,(_,c)=>color=c);
    function controls(){
      const f=current();
      for(const b of dialog.querySelectorAll('[data-fruit]'))b.setAttribute('aria-pressed',b.dataset.fruit===f.name);
      for(const key of ['turnFruit','sliceFruit','drawFruit']){
        const b=get('#'+key);
        b.setAttribute('aria-pressed',b.textContent===mode);
        b.onclick=()=>{mode=b.textContent;controls();};
      }
      get('#peel').hidden=!['Orange','Kumquat'].includes(f.name);get('#peel').disabled=f.peeled;
      get('#backFruit').disabled=!history.length;get('#fruitInk').hidden=mode!=='Decorate';
      canvas.style.cursor=mode==='Rotate'?'grab':'crosshair';
      get('#fruitHint').textContent={Rotate:'Drag to turn the fruit. The side facing you will face out on the cake.',Cut:'Drag a line across the fruit. Choose a piece below, then rotate or cut it again.',Decorate:'Draw icing on the surface. Switch to Rotate to reach another side.'}[mode];
    }
    function refresh(){
      const row=get('.fruitPieces');
      row.innerHTML=pieces.length===1?'':pieces.map((p,i)=>'<button class="option" aria-label="Piece '+(i+1)+'" aria-pressed="'+(i===index)+'"><img alt="" src="'+thumbnail(p)+'"></button>').join('');
      row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{index=i;refresh();});
      body=view.set(current());view.render(ctx);controls();
    }
    dialog.querySelectorAll('[data-fruit]').forEach(b=>b.onclick=()=>{
      pieces=[fresh(b.dataset.fruit)];index=0;history.length=0;mode='Rotate';refresh();
    });
    get('#peel').onclick=()=>{
      remember();
      const f=current();
      f.peeled=true;
      // Move icing on the rind inward with the peeled surface.
      for(const line of f.lines)for(const p of line.points){
        if(f.planes.some(plane=>Math.abs(new V(...p).dot(new V(...plane))-plane[3])<.001))continue;
        const k=.935-.026*Math.cos(10*Math.atan2(p[0],p[2]));
        p[0]*=k;p[1]*=.94;p[2]*=k;
      }
      thumbnails.delete(f);refresh();
    };
    get('#backFruit').onclick=()=>{({pieces,index}=history.pop());refresh();};
    function point(e){
      const r=canvas.getBoundingClientRect();
      return new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
    }
    function pipe(pt){
      ray.setFromCamera(pt,view.camera);
      const hit=ray.intersectObject(body,false)[0];
      if(!hit){drag.line=null;return;}
      const p=body.worldToLocal(hit.point);
      const last=drag.line?.points.at(-1);
      const distance=last?p.distanceTo(new V(...last)):Infinity;
      if(distance<.018)return;
      if(distance>.23){
        drag.line={color,width:+width.value,points:[]};
        current().lines.push(drag.line);
        drag.stroke=Models.group(body);
      }
      drag.line.points.push(p.toArray().map(n=>+n.toFixed(4)));
      while(drag.stroke.children.length)Models.dispose(drag.stroke.children[0]);
      Produce.icing(drag.stroke,drag.line);Paint.prepare(drag.stroke);
      view.render(ctx);
    }
    canvas.onpointerdown=e=>{
      if(drag)return;
      canvas.setPointerCapture(e.pointerId);
      const start=point(e);
      drag={id:e.pointerId,start,prev:start};
      if(mode==='Decorate'){remember();pipe(start);}
    };
    canvas.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const pt=point(e);
      if(mode==='Rotate'){
        const delta=pt.clone().sub(drag.prev);
        const turn=new T.Quaternion().setFromEuler(new T.Euler(-delta.y*2.35,delta.x*2.35,0));
        body.quaternion.premultiply(turn).normalize();
        current().pose=body.quaternion.toArray();
        drag.prev=pt;view.render(ctx);
      }else if(mode==='Decorate')pipe(pt);
      else{
        view.render(ctx);ctx.beginPath();
        ctx.moveTo((1+drag.start.x)*260,(1-drag.start.y)*260);ctx.lineTo((1+pt.x)*260,(1-pt.y)*260);
        ctx.strokeStyle='#fff';ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle='#ed426b';ctx.lineWidth=5;ctx.stroke();
      }
    };
    function slice(from,to){
      const delta=to.clone().sub(from);
      if(delta.length()<.05)return;
      const n=new V(-delta.y,delta.x,0).normalize();
      const d=(n.x*from.x+n.y*from.y)*view.camera.right;
      n.applyQuaternion(body.quaternion.clone().invert());
      const plane=[...n.toArray(),d],pos=body.geometry.attributes.position,p=new V();
      let min=Infinity,max=-Infinity;
      for(let i=0;i<pos.count;i++){
        const side=n.dot(p.fromBufferAttribute(pos,i))-d;
        min=Math.min(min,side);max=Math.max(max,side);
      }
      if(min>-.015||max<.015)return false;
      remember();
      const f=current();
      pieces.splice(index,1,half(f,plane),half(f,plane.map(v=>-v)));
      return true;
    }
    canvas.onpointercancel=canvas.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      let result;
      if(mode==='Cut'&&e.type==='pointerup')result=slice(drag.start,point(e));
      thumbnails.delete(current());drag=null;
      refresh();
      if(result===false)get('#fruitHint').textContent='That missed the fruit. Try cutting closer to the middle.';
    };
    get('#useFruit').onclick=()=>{
      shelf.push(current());
      let saved=true;
      try{localStorage.setItem('cafe-fruit',JSON.stringify(shelf));}catch{saved=false;}
      view.clear();dialog.close();done(shelf.length-1,saved);
    };
    dialog.addEventListener('close',view.clear,{once:true});
    refresh();dialog.showModal();
  }
  function tray(active){
    if(!shelf.length)return '';
    const edit=shelf[active]?.planes?'<button data-action="editFruit" class="editCandy">Edit fruit</button>':'';
    return '<h3>My fruit'+edit+'</h3><div class="candyShelf">'+shelf.map((f,i)=>
      '<button class="option" data-slice="'+i+'" title="'+f.name+'" aria-pressed="'+(i===active)+'"><img alt="'+f.name+'" src="'+thumbnail(f)+'"></button>').join('')+'</div>';
  }
  return {fruit,shelf,model,board,tray,fresh};
})();
