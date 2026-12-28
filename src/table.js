// The cake stays on the turntable. Its dish can change independently.
const Dishes=(()=>{
  const {group,solid,ball,lathe,shadow}=Models;
  const defaults={kind:'Stand',shape:'Round',size:100,color:'#80d7cc',pattern:'Dots',ink:'#fff6dc'};
  function make(parent,d) {
    const g=group(parent), isStand=d.kind==='Stand',h=isStand?1.048:.21;
    const r=3.3*d.size/100;
    shadow(g,0,.012,0,r*2.35,r*2.35,.31);
    if(isStand){
      lathe(g,d.color,[[0,.03],[1.44,.03],[1.55,.09],[1.54,.18],[1.46,.24],[1.15,.32],[.8,.51],[.85,.7],[1.36,.86],[1.84,.93],[0,.93]]);
      if(d.pattern!=='Plain')Models.ring(g,d.ink,1.52,.025,.18);
    }
    const edge=Array.from({length:160},(_,i)=>{
      const a=i*Bakery.tau/160,x=Math.sin(a),z=Math.cos(a);
      let k=1;
      if(d.shape==='Square')k=.91/(x**10+z**10)**.1;
      if(d.shape==='Scalloped')k=1+.034*Math.cos(16*a);
      if(d.shape==='Oval')return [x*r*1.17,z*r*.94];
      return [x*r*k,z*r*k];
    });
    const rim=s=>edge.map(([x,z])=>[x*s,z*s]);
    solid(g,[edge],.17,h-.19,d.color,d.color,.05);
    solid(g,[rim(.97)],.04,h-.04,d.color,d.color,.014);
    solid(g,[rim(1),rim(.97).reverse()],.062,h-.026,d.color,d.color,.012);
    if(d.pattern!=='Plain'){
      solid(g,[rim(.87),rim(.861).reverse()],.014,h-.008,d.ink,d.ink,.003);
      if(d.pattern==='Stripes') for(const s of [.91,.955]) solid(g,[rim(s),rim(s-.019).reverse()],.014,h-.008,d.ink,d.ink,.003);
      else for(let i=0;i<160;i+=5) {
        const [u,v]=edge[i],x=u*.924,z=v*.924;
        if(d.pattern==='Flowers'){
          for(let j=0;j<5;j++)ball(g,d.ink,x+.062*Math.cos(j*1.257),h,z+.062*Math.sin(j*1.257),.048,.013,.048,8);
          ball(g,d.color,x,h+.013,z,.036,.009,.036,8);
        }else if(d.pattern==='Hearts'){
          const heart=solid(g,Bakery.layer('Vanilla','Heart',4).rings,.014,0,d.ink,d.ink,.003);
          heart.position.set(x,h,z);heart.rotation.order='YXZ';heart.rotation.y=Math.atan2(x,z);
        }else ball(g,d.ink,x,h,z,.067,.017,.067,10);
      }
    }
    Paint.prepare(g);
    return {g,h};
  }
  function editor(dialog,original,preview,save) {
    const d={...defaults,...original};
    let kept=false;
    const choices=(key,values)=>'<div class="rowTools">'+values.map(v=>'<button class="option" data-dish="'+key+'" value="'+v+'">'+v+'</button>').join('')+'</div>';
    dialog.classList.add('dishDialog');
    dialog.innerHTML='<button data-action="close" aria-label="Close">'+icon('close')+'</button><h2>Serving dish</h2>'+
      choices('kind',['Plate','Stand'])+'<h3>Shape</h3>'+choices('shape',['Round','Square','Oval','Scalloped'])+
      '<h3>Size <span></span></h3><input aria-label="Dish size" type="range" min="75" max="130" step="5" value="'+d.size+'">'+
      '<h3>Dish color</h3>'+Paint.picker('color',d.color)+'<h3>Design</h3>'+choices('pattern',['Plain','Dots','Hearts','Flowers','Stripes'])+
      '<h3>Design color</h3>'+Paint.picker('ink',d.ink)+'<button class="primary">Keep dish</button>';
    function update(){
      for(const b of dialog.querySelectorAll('[data-dish]')) b.setAttribute('aria-pressed',d[b.dataset.dish]===b.value);
      dialog.querySelector('input[type=range]').style.setProperty('--fill',100*(d.size-75)/55+'%');
      dialog.querySelector('h3 span').textContent=d.size+'%';preview(d);
    }
    dialog.querySelectorAll('[data-dish]').forEach(b=>b.onclick=()=>{d[b.dataset.dish]=b.value;update();});
    dialog.querySelector('input[type=range]').oninput=e=>{d.size=+e.target.value;update();};
    Paint.bind(dialog,(k,c)=>{d[k]=c;update();});
    dialog.querySelector('.primary').onclick=()=>{kept=true;dialog.close();save(d);};
    dialog.addEventListener('close',()=>{dialog.classList.remove('dishDialog');if(!kept)preview(original);},{once:true});
    update();dialog.showModal();
  }
  return {make,editor,defaults};
})();

// Render little models once, so the tools stay reachable as the camera moves.
function setTable(open) {
  const T=THREE,{group,mesh,lathe,ring,ball,solid,tube,material,berry,leaf}=Models;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(360,360);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,30);
  const light=new T.DirectionalLight(0xfff0df,2.4);light.position.set(-4,7,5);
  scene.add(light,new T.HemisphereLight(0xfffafa,0xffdac7,1.92));
  const white='#fff8e6',mint='#62cdbf',pink='#ff829f',dark='#623b37';
  function box(g,c,w,h,d,x,y,z,b=.08){
    const path=new T.Shape();
    path.moveTo(-w/2,-h/2);path.lineTo(w/2,-h/2);path.lineTo(w/2,h/2);path.lineTo(-w/2,h/2);path.closePath();
    return mesh(g,new T.ExtrudeGeometry(path,{depth:d,bevelSegments:6,bevelSize:b,bevelThickness:b}),c,x,y,z-d/2);
  }
  function image(g,pitch=.38,yaw=.25){
    camera.position.set(0,10*Math.sin(pitch),10*Math.cos(pitch));camera.lookAt(0,0,0);
    g.rotation.y=yaw;renderer.render(scene,camera);
    const url=renderer.domElement.toDataURL();Models.dispose(g);return url;
  }
  const area=document.querySelector('#workarea');
  function button(key,label,url){
    const b=document.createElement('button');b.className='station '+key;b.title=label;b.id=key;
    b.innerHTML='<img draggable="false" alt="" src="'+url+'"><span>'+label+'</span>';
    b.onclick=()=>open(key);area.append(b);return b;
  }
  const blender=group(scene,0,-1.62,0);
  lathe(blender,'#4379a6',[[0,0],[1,.02],[1,.15],[0,.17]]);
  lathe(blender,'#77c9ee',[[0,.1],[1,.1],[1.01,.22],[.85,.86],[.8,.91],[0,.91]]);
  ring(blender,white,.82,.039,.86);
  for(let i=-1;i<=1;i++){
    const g=group(blender);g.rotation.y=i*.51;
    ball(g,white,0,.46,.91,.223,.223,.1);
    ball(g,['#ffc749','#f54c68','#6383df'][i+1],0,.47,.97,.178,.178,.115);
  }
  tube(blender,'#599cb8',[[.64,1.23,0],[1.23,1.54,0],[1.34,2.45,0],[.8,2.58,0]],.102);
  lathe(blender,material('#95def8',.22),[[0,.9],[.62,.9],[.96,2.88],[0,2.88]]);
  for(let j=0;j<4;j++)box(blender,white,j%2?.14:.24,.009,.016,-.24,1.44+j*.32,.668+j*.055,.015);
  tube(blender,white,[[-.48,1.32,.49],[-.56,2,.56],[-.63,2.65,.64]],.038);
  lathe(blender,'#478eb9',[[0,2.82],[1,2.82],[1,2.99],[.85,3.06],[0,3.06]]);
  ring(blender,white,.98,.04,2.86);ball(blender,'#6fb9df',0,3.07,0,.43,.18,.43);
  button('blender','Blender',image(blender,.32,-.17));
  const fridge=group(scene);
  box(fridge,mint,1.88,3.15,1.16,0,0,0,.19);
  for(const [y,h] of [[.98,.85],[-.61,1.78]]){
    box(fridge,'#9bede0',1.98,h,.17,0,y,.76,.116);
    box(fridge,white,.47,.055,.09,-.61,y>0?.72:.02,.98,.046);
  }
  const heart=solid(fridge,Bakery.layer('Vanilla','Heart',10).rings,.07,0,pink,pink,.02);
  heart.rotation.x=0;heart.position.set(.56,1.1,.98);
  ball(fridge,'#ffb93d',.5,-.35,1,.115);
  button('fridge','Fridge',image(fridge,.17,.42));
  const board=group(scene,0,-.52,0);
  box(board,'#c87c44',2.55,.13,2.12,-.32,0,0,.15);
  box(board,'#d58a45',.96,.1,.4,1.27,0,0,.12);
  ball(board,'#965033',1.55,.17,0,.115,.013,.115);
  for(let i=0;i<3;i++){
    const b=group(board,[-1,-.1,.43][i],.25,[-.27,.31,-.42][i]);b.scale.setScalar(1.37);
    b.rotation.x=.89;b.rotation.z=i*.75;berry(b,'#ef2541');
  }
  leaf(board,-1,.29,.45,2,1.64);leaf(board,-1,.29,.45,1.9,.61);
  button('board','Fruit board',image(board,.76,-.34));
  const stack=group(scene,0,-.89,0);
  ['#ffaa80','#9981e1','#a2d765','#ff84b4'].forEach((col,i)=>{
    const plate=group(stack,0,i*.37,0);
    lathe(plate,col,[[0,0],[1.13,0],[1.48,.21],[1.6,.38],[1.58,.44],[1.34,.4],[1.17,.23],[0,.23]]);
    ring(plate,white,1.553,.061,.419);ring(plate,white,1.25,.04,.3);
  });
  button('plates','Plates',image(stack,.58));
  const pose=(mode,step=0)=>{
    const cat=group(scene,0,-.2,0),fur='#76bbeb',cream='#fff0d9';
    if(mode==='walk'){
      ball(cat,fur,-.45,.04,0,1.05,.64,.59,28);
      tube(cat,fur,[[-1,.1,0],[-1.59,.48,0],[-1.58,1.17,0],[-1.2,1.34,0]],.16);
      ball(cat,cream,-1.2,1.34,0,.17);
      for(const i of [-1,1])for(const j of [-1,1]){
        const x=-.36+i*.69+j*i*step*.21;
        ball(cat,fur,x,-.56,.31*j,.22,.53,.2);
        ball(cat,cream,x+.05,-.97,.31*j,.27,.19,.22);
      }
    }
    if(mode!=='paws'){
      const head=group(cat,mode==='walk'?.79:0,mode==='walk'?.48:.29,.17);
      if(mode==='walk')head.scale.setScalar(.79);
      for(const s of [-1,1]){
        mesh(head,new T.ConeGeometry(.46,1.1,16),fur,s*.69,.82,0).rotation.z=-s*.32;
        mesh(head,new T.ConeGeometry(.28,.65,16),pink,s*.72,.87,.17).rotation.z=-s*.32;
      }
      ball(head,fur,0,0,0,1.09,.93,.91,38);
      for(const s of [-1,1]){
        ball(head,dark,.42*s,.1,.84,.105,.15,.082);
        ball(head,white,.42*s-.025,.16,.912,.034);
        ball(head,pink,.65*s,-.11,.708,.15,.07,.045);
        ball(head,cream,.17*s,-.23,.85,.26,.2,.11);
        for(let i=0;i<2;i++)tube(head,dark,[[s*.57,-.19-.11*i,.8],[s*1.19,-.12-.24*i,.64]],.016,6);
      }
      ball(head,'#e57583',0,-.12,.97,.103,.071,.061);
    }
    if(mode!=='walk')for(const s of [-1,1]){
      const paw=group(cat,.68*s,mode==='paws'?0:-.63,1);
      paw.rotation.z=s*.19;
      ball(paw,fur,0,-.34,0,.46,.78,.31);
      ball(paw,pink,0,-.17,.31,.23,.19,.064);
      for(const j of [-1,0,1]){
        ball(paw,fur,j*.28,.29-j*j*.1,0,.204,.28,.238);
        ball(paw,pink,j*.28,.326-j*j*.1,.23,.096,.112,.052);
      }
    }
    return image(cat,.12,0);
  };
  const frames=[pose('paws'),pose('head'),pose('walk',1),pose('walk',-1)];
  renderer.dispose();
  const cat=button('visitor','Pet cat',frames[0]);cat.hidden=true;
  const img=cat.querySelector('img');
  let love=0,feet,last=0,visits=0;
  try {love=Number(localStorage.getItem('cafe-pets'))||0;}catch{}
  function hide(){
    cat.hidden=true;clearInterval(feet);
    setTimeout(visit,Math.max(6000,31000/(1+love*.18))*(.8+Math.random()*.5));
  }
  function visit(){
    visits++;
    cat.hidden=false;cat.className='station visitor paws';img.src=frames[0];
    const walk=love>=9 && (visits%3===0||Math.random()<.35);
    const peek=love>=3 && (walk||visits%2===0||Math.random()<.45);
    if(peek)setTimeout(()=>{img.src=frames[1];cat.className='station visitor peek';},1800);
    if(walk)setTimeout(()=>{
      cat.className='station visitor walking';let i=0;
      img.src=frames[2];feet=setInterval(()=>img.src=frames[2+(++i%2)],240);
    },3500);
    setTimeout(hide,walk?15500:11500);
  }
  function pet(){
    if(Date.now()-last<350)return;last=Date.now();
    love++;try{localStorage.setItem('cafe-pets',love);}catch{}
    const heart=document.createElement('b');heart.textContent='♥';cat.append(heart);setTimeout(()=>heart.remove(),940);
  }
  cat.onclick=pet;cat.onpointermove=e=>{if(e.buttons)pet();};
  setTimeout(visit,2500);
}
function blender(dialog,cakes,candies,state,onKeep){
  const sources=[];
  const add=(name,...colors)=>sources.push({name,colors:colors.filter(Boolean)});
  const lines=thing=>(thing?.lines||[]).map(l=>l.color);
  const ingredients=d=>[d.fruit?.peeled && d.color===Fruit.fruit[d.fruit.name]?'#ffcd79':d.color,...lines(d.mold),...lines(d.fruit)];
  for(const cake of cakes) {
    const all=[];
    cake.pieces.forEach((p,i)=>{
      const prefix='Cake '+cake.id+(cake.pieces.length>1?' · piece '+(i+1):'');
      p.layers.forEach((l,j)=>{
        const c=l.paint||Bakery.flavors[l.flavor];
        all.push(c,l.icing);
        add(prefix+' · layer '+(j+1),c,l.icing);
        if(l.icing)add(prefix+' · icing '+(j+1),l.icing);
      });
      const seen=new Set();
      for(const d of p.decorations){
        const cols=ingredients(d);
        all.push(...cols);
        const key=d.type+cols.join();
        if(!seen.has(key))add(prefix+' · '+d.type,...cols);
        seen.add(key);
      }
    });
    if(all.some(Boolean))add('Whole cake '+cake.id,...all);
    if(cake.dish)add('Dish '+cake.id,cake.dish.color,cake.dish.ink);
  }
  add('Icing',state.icing);add('Current decoration',state.color);
  for(const [name,col] of Object.entries(Fruit.fruit))add(name,col);
  for(const [name,col] of Object.entries(Bakery.flavors))add(name+' sponge',col);
  for(const [name,col] of Object.entries({Berry:'#f43648',Swirl:Bakery.cream,Flower:'#ff99b4',Macaron:'#b781e4',Heart:'#ff7088',Star:'#ffbc39'}))add(name,col);
  candies.forEach(({color,mold},i)=>add('Candy '+(i+1),color,...lines(mold)));
  Fruit.shelf.forEach((f,i)=>add(f.name+' slice '+(i+1),f.peeled?'#ffd884':f.color,...lines(f)));
  Paint.saved.forEach((c,i)=>add('Blend '+(i+1),c));
  sources.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
  const jar=[];
  let gradient=false;
  dialog.innerHTML='<button data-action="close" aria-label="Close">'+icon('close')+'</button><h2>Color blender</h2><p>Mix copies of your ingredients. Tap an item in the jar to take it out.</p>'+
    '<div class="mixAdd"><select aria-label="Ingredient">'+sources.map((s,i)=>'<option value="'+i+'" '+(s.name==='Icing'?'selected':'')+'>'+s.name+'</option>').join('')+'</select><button class="secondary" id="pour">+ Add</button></div>'+
    '<div class="mixAdd"><input aria-label="Extra color" type="color" value="#89caff"><button class="secondary" id="extra">+ Add color</button></div>'+
    '<div class="jar"></div><div class="rowTools"><button class="option" id="one">One color</button><button class="option" id="many">Gradient</button></div>'+
    '<div class="result"></div><div class="rowTools"><button class="secondary" data-action="close">Discard</button><button class="primary" id="keep">Keep mix</button></div>';
  const get=s=>dialog.querySelector(s);
  function paint(){
    const colors=jar.flatMap(s=>s.colors);
    // Repeated colors still contribute to the mix. Adjacent repeats merge in a gradient.
    const distinct=colors.flatMap(Paint.stops).filter((c,i,a)=>!i||c!==a[i-1]);
    const result=Paint.mix(gradient?distinct:colors,gradient);
    get('.jar').innerHTML=jar.map((s,i)=>'<button data-jar="'+i+'"><i style="background:'+Paint.css(Paint.mix(s.colors,true))+'"></i>'+s.name+' ×</button>').join('')||'Your jar is empty';
    get('.jar').querySelectorAll('button').forEach(b=>b.onclick=()=>{jar.splice(+b.dataset.jar,1);paint();});
    get('#one').setAttribute('aria-pressed',!gradient);get('#many').setAttribute('aria-pressed',gradient);
    get('.result').style.background=result?Paint.css(result):'#fff';
    get('#keep').disabled=!result;
    get('#keep').onclick=()=>{const ok=Paint.keep(result);dialog.close();onKeep(ok);};
  }
  get('#pour').onclick=()=>{jar.push(sources[get('select').value]);paint();};
  get('#extra').onclick=()=>{jar.push({name:'Color',colors:[get('input').value]});paint();};
  get('#one').onclick=()=>{gradient=false;paint();};get('#many').onclick=()=>{gradient=true;paint();};
  paint();dialog.showModal();
}
