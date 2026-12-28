// Fruit is drawn in board coordinates. The same picture becomes the skin of the 3D slice.
const Fruit=(()=>{
  const fruit={Strawberry:'#ee344e',Orange:'#ff941f',Apple:'#e73a44',Blueberry:'#505fa2',Mint:'#56ac4c',Raspberry:'#dc2256',Kumquat:'#ffae22'};
  const shelf=[];
  try{shelf.push(...JSON.parse(localStorage.getItem('cafe-fruit')||'[]'));}catch{}
  function fresh(name) {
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
          c.beginPath();fresh(name).pieces[0][0].forEach(pt=>c.lineTo(...pt));c.fillStyle='#ffefbc';c.fill();c.restore();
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
  function model(g,f) {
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
  function board(dialog,done) {
    let f=fresh('Strawberry'), mode='Cut', color='#fff6dc', drag, history=[];
    dialog.innerHTML='<button data-action="close" aria-label="Close">'+icon('close')+'</button><h2>Fruit board</h2>'+
      '<div class="fruitTypes">'+Object.keys(fruit).map(n=>'<button class="option" data-fruit="'+n+'"><i style="background:'+fruit[n]+'"></i>'+n+'</button>').join('')+'</div>'+
      '<canvas width="300" height="300" class="board"></canvas><div class="rowTools"><button class="option" id="sliceFruit">Cut</button><button class="option" id="drawFruit">Decorate</button><button class="option" id="peel">Peel</button><button class="secondary" id="backFruit">Undo</button></div>'+
      '<div id="fruitInk">'+Paint.picker('Icing',color)+'<input type="range" min="3" max="25" value="10" aria-label="Icing width"></div><p id="fruitHint"></p><button class="primary" id="useFruit">Use selected piece</button>';
    const get=s=>dialog.querySelector(s),canvas=get('canvas'),ctx=canvas.getContext('2d');
    const render=()=>{
      draw(ctx,f,true);
      dialog.querySelectorAll('[data-fruit]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fruit===f.name));
      get('#sliceFruit').setAttribute('aria-pressed',mode==='Cut');get('#drawFruit').setAttribute('aria-pressed',mode!=='Cut');
      get('#peel').hidden=!['Orange','Kumquat'].includes(f.name);get('#peel').disabled=f.peeled;
      get('#backFruit').disabled=!history.length;get('#fruitInk').hidden=mode==='Cut';
      get('#fruitHint').textContent=mode==='Cut'?'Drag a line to slice. Tap the piece you want to use.':'Draw icing on the fruit. The pink outline marks your piece.';
    };
    const width=get('input[type=range]');
    width.oninput=()=>width.style.setProperty('--fill',100*(width.value-3)/22+'%');
    width.oninput();
    Paint.bind(dialog,(_,c)=>color=c);
    dialog.querySelectorAll('[data-fruit]').forEach(b=>b.onclick=()=>{f=fresh(b.dataset.fruit);history=[];render();});
    get('#sliceFruit').onclick=()=>{mode='Cut';render();};
    get('#drawFruit').onclick=()=>{mode='Draw';render();};
    get('#peel').onclick=()=>{history.push(Bakery.clone(f));f.peeled=true;render();};
    get('#backFruit').onclick=()=>{f=history.pop();render();};
    function point(e){const r=canvas.getBoundingClientRect();return [300*(e.clientX-r.left)/r.width,300*(e.clientY-r.top)/r.height];}
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);
      drag=point(e);
      const i=f.pieces.findIndex(r=>Bakery.inside(r,...drag));
      if(i>=0) f.selected=i;
      if(mode==='Draw'){history.push(Bakery.clone(f));f.lines.push({points:[drag],color,width:+get('input[type=range]').value});}
      render();
    };
    canvas.onpointermove=e=>{
      if(!drag)return;
      const pt=point(e);
      if(mode==='Draw'){f.lines.at(-1).points.push(pt);draw(ctx,f,true);}
      else{draw(ctx,f,true);ctx.beginPath();ctx.moveTo(...drag);ctx.lineTo(...pt);ctx.strokeStyle='#ff4676';ctx.lineWidth=3;ctx.stroke();}
    };
    canvas.onpointercancel=()=>{drag=null;render();};
    canvas.onpointerup=e=>{
      if(!drag)return;
      const [x,y]=drag,[u,v]=point(e),len=Math.hypot(u-x,v-y);
      if(mode==='Cut'&&len>10){
        const a=(u-x)*1000/len,b=(v-y)*1000/len;
        const halves=[1,-1].flatMap(k=>polygonClipping.intersection(f.pieces[f.selected],[[[x-a,y-b],[x+a,y+b],[x+a-b*k,y+b+a*k],[x-a-b*k,y-b+a*k]]]));
        if(halves.length>1){history.push(Bakery.clone(f));f.pieces.splice(f.selected,1,...halves.map(poly=>poly.map(r=>r.slice(0,-1))));f.cut=true;}
      }
      drag=null;render();
    };
    get('#useFruit').onclick=()=>{
      shelf.push({...f,pieces:[f.pieces[f.selected]],selected:0});
      let saved=true;
      try{localStorage.setItem('cafe-fruit',JSON.stringify(shelf));}catch{saved=false;}
      dialog.close();done(shelf.length-1,saved);
    };
    render();dialog.showModal();
  }
  function tray(active) {
    if(!shelf.length)return '';
    return '<h3>My fruit</h3><div class="candyShelf">'+shelf.map((f,i)=>{
      const canvas=document.createElement('canvas');canvas.width=canvas.height=300;draw(canvas.getContext('2d'),f);
      return '<button class="option" data-slice="'+i+'" title="'+f.name+'" aria-pressed="'+(i===active)+'"><img alt="'+f.name+'" src="'+canvas.toDataURL()+'"></button>';
    }).join('')+'</div>';
  }
  return {fruit,shelf,model,board,tray,fresh};
})();
