// This file connects player actions to the recipes and the 3D workbench.
(() => {
  const B=Bakery, M=Models;
  const $=selector=>document.querySelector(selector);
  const scene=$('#scene'), panel=$('#panel'), menu=$('#cakeMenu'), modal=$('#modal');
  const storageKey='creative-cafe-1';
  const state={tool:'Layers',flavor:'Vanilla',shape:'Round',size:100,mode:'Slice',
    topping:'Berry',color:'#f43648',icing:B.pink,brush:100,scale:100,rotation:0,
    selected:0,frostMode:'Pipe',erasing:false};
  const colors=['#fff6dc','#f43648','#ff99b4','#b781e4','#86503b','#ffbc39','#7bc979','#65cbd2','#6884ed'];
  const toppings={Berry:'#f43648',Swirl:B.cream,Flower:'#ff99b4',Macaron:'#b781e4',Heart:'#ff7088',Star:'#ffbc39'};
  const tools=['Layers','Cut','Move','Frost','Decorate'];
  const pictures=Object.fromEntries(Object.keys(B.flavors).map(f=>[f,flavorPicture(f)]));
  document.querySelectorAll('[data-icon]').forEach(node=>node.innerHTML=icon(node.dataset.icon));
  $('#tools').innerHTML=tools.map(tool=>'<button data-tool="'+tool+'">'+icon(tool)+tool+'</button>').join('');
  let studio={cakes:[B.starter()],active:1,next:2};
  let saved=true;
  try {
    const data=JSON.parse(localStorage.getItem(storageKey));
    if (data?.cakes?.some(c=>c.id===data.active)) studio=data;
  } catch { saved=false; }
  const cake=()=>studio.cakes.find(c=>c.id===studio.active);
  const selected=()=>cake().pieces[state.selected];
  const undo=[],redo=[];
  const candies=loadCandies(studio.cakes);
  let candyIndex=-1, fruitIndex=-1;
  const maxHistory=60;
  let messageTimer, drag=null, preview=null, falling=[], lastTime=0, dropFrame=0;
  let stage;
  try { stage=makeStage(scene); }
  catch (error) {
    console.error(error);
    showDialog('3D is unavailable','<p>Open this file in a browser with WebGL enabled. Try turning on graphics acceleration in the browser settings.</p>');
    return;
  }
  const view=stage.view;
  const root=M.group(stage.turntable);
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function message(text) {
    clearTimeout(messageTimer);
    $('#message').textContent=text;
    messageTimer=setTimeout(()=>$('#message').textContent='',2900);
  }
  function save() {
    try { localStorage.setItem(storageKey,JSON.stringify(studio)); }
    catch {
      if (saved) message('No room to save. Keep this tab open.');
      saved=false;
    }
  }
  function remember() {
    undo.push(B.clone(studio));
    if(undo.length>maxHistory) undo.shift();
    redo.length=0;
  }
  function travel(from,to) {
    if (!from.length) return;
    to.push(studio);
    studio=from.pop();
    state.selected=0;
    done();
  }
  function historyButtons() {
    $('[data-action=undo]').disabled=!undo.length;
    $('[data-action=redo]').disabled=!redo.length;
  }
  function resetView() {
    view.yaw=0; view.zoom=1;
    view.pitch=state.tool==='Cut'?(state.mode==='Angle'?.04:1.5707):.5;
    stage.frame();
  }
  function fit() {
    const top=Math.max(2.13,...cake().pieces.map(B.top));
    const radius=Math.max(3.35,...cake().pieces.flatMap(p=>p.layers.map(l=>
      Math.max(...l.rings[0].map(pt=>Math.hypot(...B.toWorld(p,pt)))))));
    view.auto=Math.min(1,6.45/(top+4.32),3.7/radius);
    view.target=1.97+(top-2.13)*.5;
    stage.frame();
  }
  function clearPreview() {
    if (preview) { M.dispose(preview); preview=null; stage.refresh(false); }
  }
  // Fall under gravity, then bounce just a little when the layer lands.
  function animateDrop(now) {
    // Take small steps even when a slow device skips a frame.
    const elapsed=clamp((now-lastTime)/1000,0,1.5);
    const steps=Math.max(1,Math.ceil(elapsed*120));
    const dt=elapsed/steps;
    lastTime=now;
    falling=falling.filter(f=>{
      for (let i=0;i<steps;i++) {
        f.speed-=24*dt;
        f.node.position.y+=f.speed*dt;
        if(f.node.position.y<=f.floor) {
          f.node.position.y=f.floor;
          if(Math.abs(f.speed)<1.9) return false;
          f.speed*=-.16;
        }
      }
      return true;
    });
    stage.refresh();
    if(falling.length) dropFrame=requestAnimationFrame(animateDrop);
  }
  function rebuild(drop) {
    stage.dish(cake().dish);
    clearPreview();
    const oldY=new Map(root.children.map(node=>[node.userData.piece,node.position.y]));
    while(root.children.length) M.dispose(root.children[0]);
    cancelAnimationFrame(dropFrame);
    falling=[];
    for (const p of cake().pieces) {
      const node=M.buildPiece(root,p,cake().pieces);
      let from=oldY.get(p)??p.y;
      if(drop?.piece===p) from=Math.max(p.y+.62,from);
      if (from>p.y+.01) {
        node.position.y=from;
        falling.push({node,floor:p.y,speed:0});
      }
      if(drop?.layer===p) {
        for(const child of node.children) {
          if(child.userData.layer===p.layers.length-1||child.userData.decoration?.level===p.layers.length-1) {
            falling.push({node:child,floor:child.position.y,speed:0});
            child.position.y+=.9;
          }
        }
      }
    }
    if (falling.length) {
      lastTime=performance.now();
      dropFrame=requestAnimationFrame(animateDrop);
    }
    fit();
  }
  function done(drop) {
    state.selected=clamp(state.selected,0,Math.max(0,cake().pieces.length-1));
    rebuild(drop);
    renderPanel();
    renderMenu();
    historyButtons();
    save();
  }
  function changeTool(tool) {
    if(state.tool==='Cut' && tool!=='Cut') view.pitch=.5;
    state.tool=tool; state.erasing=false;
    if(tool==='Cut') view.pitch=state.mode==='Angle'?.04:1.5707;
    clearPreview();
    stage.frame();
    renderPanel();
  }
  function option(key,value,contents,label=value,extra='') {
    return '<button class="option" data-key="'+key+'" data-value="'+value+'" title="'+label+'" aria-label="'+label+
      '" aria-pressed="'+(state[key]===value)+'">'+contents+extra+'</button>';
  }
  function action(name,contents,cls='secondary') {
    return '<button data-action="'+name+'" class="'+cls+'">'+contents+'</button>';
  }
  function title(text) {return '<h2>'+text+icon('sparkle')+'</h2>';}
  function slider(label,key,min,max,unit='%',step=5) {
    const v=state[key];
    return '<div><h3>'+label+'<span id="val-'+key+'">'+v+unit+'</span></h3><div class="range">'+
      '<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" aria-label="'+label+
      '" data-unit="'+unit+'" data-slider="'+key+'" style="--fill:'+100*(v-min)/(max-min)+'%"></div></div>';
  }
  function palette(key) {
    const names=['Vanilla','Cherry','Pink','Lilac','Cocoa','Honey','Lime','Mint','Blue'];
    return '<h3>Color</h3><div class="palette">'+colors.map((c,i)=>
      '<button class="swatch" style="--swatch:'+c+'" aria-label="'+names[i]+'" title="'+names[i]+
      '" data-key="'+key+'" data-value="'+c+'" aria-pressed="'+(state[key]===c)+'"></button>').join('')+
      '<label title="Mix a color" class="customColor '+(colors.includes(state[key])||Paint.saved.includes(state[key])?'':'selected')+'">'+
      icon('plus')+'<input type="color" aria-label="Custom color" data-color="'+key+'" value="'+Paint.stops(state[key])[0]+'"></label>'+Paint.swatches(key,state[key])+'</div>';
  }
  function renderPanel() {
    const oldClass=panel.className;
    panel.className='surface '+state.tool.toLowerCase();
    if(oldClass!==panel.className) panel.scrollTop=0;
    scene.classList.toggle('aim',['Cut','Frost','Decorate'].includes(state.tool));
    document.querySelectorAll('[data-tool]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.tool===state.tool));
    const p=selected(), count=cake().pieces.length;
    const pieceChoice=count>1 ? '<h3>Piece</h3><div class="grid">'+cake().pieces.map((q,i)=>
      option('selected',i,'Piece '+(i+1),'Piece '+(i+1))).join('')+'</div>' : '';
    const eraser='<div class="grid detailTools">'+action('sideToggle',view.pitch<.15?'Front view':'Side view')+
      action('erase',state.erasing?'Done erasing':'Erase toppings',state.erasing?'option erasing':'secondary')+'</div>';
    let html='';
    switch (state.tool) {
      case 'Layers':
        html=title('Cake layers')+'<h3>Flavor</h3><div class="grid flavors">'+
          Object.keys(B.flavors).map(f=>option('flavor',f,'<img alt="" draggable="false" src="'+pictures[f]+'">'+f,f,
          state.flavor===f?'<span class="tick">'+icon('check')+'</span>':'')).join('')+
          '</div><div class="layer-settings"><div><h3>Shape</h3><div class="grid shapes">'+
          ['Round','Square','Heart','Star'].map(s=>option('shape',s,icon(s))).join('')+
          '</div></div>'+slider('Size','size',25,115)+'</div>'+
          (Paint.saved.length?'<div class="spongeBlends"><button class="secondary" data-action="layerColor"><i style="background:'+Paint.css(state.paint||B.flavors[state.flavor])+'"></i>Layer color</button></div>':'')+'<div class="layerActions">'+
          action('add',icon('plus')+'Add layer','primary')+(p?'<button class="secondary danger" title="Delete layer" aria-label="Delete layer" data-action="deleteLayer">'+icon('trash')+'</button>':'')+'</div>'+pieceChoice;
        break;
      case 'Cut':
        html=title('Cut the cake')+'<div class="modes cuts">'+['Slice','Outline','Punch','Angle'].map(m=>option('mode',m,
          m==='Slice'?'Straight slice':m==='Outline'?'Draw outline':m==='Punch'?'Cut a hole':'Angled trim')).join('')+'</div><p>'+
          ({Slice:'Drag a line across the cake. Both pieces stay on the plate.',
            Angle:'Draw a diagonal across an edge. The side with the center stays. Turn the cake and cut again.',
            Outline:'Draw a loop on the cake. Keep the inside and trim the rest away.',
            Punch:'Draw a loop to remove the inside, like a cookie cutter.'})[state.mode]+
          '</p>'+(state.mode==='Angle'?'<div class="grid turns">'+action('quarterLeft',icon('left')+'90°')+
          action('quarterRight','90°'+icon('right'))+'</div>'+action('side','Side view','secondary wide'):
          action('top','View from above','secondary wide'))+
          '<h3>3D cuts</h3><div class="modes presets">'+action('sphere','Sphere')+action('pyramid','Upside-down pyramid')+'</div>'+pieceChoice;
        break;
      case 'Move':
        html=title('Move pieces')+'<p>Drag a piece to lift it. Drop it on another piece to stack them.</p>'+pieceChoice;
        if(p) html+='<h3>'+p.layers.length+(p.layers.length===1?' layer':' layers')+'</h3><div class="grid">'+
          action('spinLeft',icon('left')+'Turn')+action('spinRight','Turn'+icon('right'))+
          action('shrink','Smaller')+action('grow','Bigger')+'</div>'+
          (p.layers.length>1?action('split','Lift off top layer','secondary wide'):'')+
          action('copy','Duplicate piece','secondary wide')+action('delete',icon('trash')+'Delete piece','secondary wide danger');
        break;
      case 'Frost':
        html=title('Frosting')+'<div class="modes">'+option('frostMode','Pipe','Pipe icing')+option('frostMode','Coat','Coat a layer')+
          option('frostMode','Remove','Remove frosting')+'</div>'+
          (state.frostMode==='Remove'?'':palette('icing'))+(state.frostMode==='Pipe'?slider('Tip size','brush',25,250):'')+
          '<p>'+(state.erasing?'Tap a decoration or icing line to erase it.':state.frostMode==='Pipe'?
          'Draw on the top or sides. Tap for a dot.':state.frostMode==='Remove'?
          'Tap a layer to remove its coat. Choose Coat a layer to frost it again.':
          'Tap a layer to add frosting or change its color.')+'</p>'+eraser;
        break;
      case 'Decorate':
        html=title('Decorate')+'<div class="grid decorGrid">'+Object.keys(toppings).map(t=>
          option('topping',t,icon(t)+t)).join('')+'</div>'+
          Fruit.tray(state.topping==='Fruit'?fruitIndex:-1)+
          candyShelf(candies,state.topping==='Candy'?candyIndex:-1)+
          action('candy',icon('plus')+'Design a candy','secondary wide candy-button')+palette('color')+
          '<div class="toppingSize">'+slider('Size','scale',30,200)+slider('Rotation','rotation',0,360,'°',15)+'</div>'+
          '<p>'+(state.erasing?'Tap a topping or icing line to erase it.':'Tap the top or sides. Drag a topping to move it.')+'</p>'+eraser;
        break;
    }
    if(!p && state.tool!=='Layers') html=title('Empty plate')+'<p>Add a layer to start your cake.</p>'+action('layers','Choose a layer','primary');
    panel.innerHTML=html;
  }
  function renderMenu() {
    $('#cakeName').innerHTML=icon('cake')+'Cake '+studio.active+icon('up');
    menu.innerHTML='<h2>My cakes</h2>'+studio.cakes.map(c=>'<div class="row">'+
      '<button data-open="'+c.id+'" class="'+(c===cake()?'active':'')+'">'+icon('cake')+'Cake '+c.id+'</button>'+
      (c!==cake() && c.pieces.length && selected()?'<button class="stack" data-stack="'+c.id+'">Stack on top</button>':'')+
      '</div>').join('')+action('new',icon('plus')+'New cake','secondary wide')+
      action('starter','Add a sample cake','secondary wide')+action('remove',icon('trash')+'Delete this cake','secondary wide danger');
  }
  function toggleMenu(open) {
    menu.hidden=!open;
    $('#cakeName').setAttribute('aria-expanded',open);
  }
  function showDialog(title,body) {
    modal.innerHTML='<button data-action="close" aria-label="Close">'+icon('close')+'</button><h2>'+title+'</h2>'+body;
    modal.showModal();
  }
  function openCake(c) {
    studio.active=c.id;
    state.selected=0;
    changeTool('Layers'); resetView(); done();
  }
  function addCake(sample) {
    remember();
    const c=sample?B.starter():{pieces:[]};
    c.id=studio.next++;
    studio.cakes.push(c);
    openCake(c);
    message(sample?'Sample cake added':'Choose your first layer');
  }
  function combine(id) {
    const other=studio.cakes.find(c=>c.id===id);
    const base=selected();
    if(!other || other===cake() || !base) return;
    remember();
    // Use a copy so both original cakes stay available after combining.
    const extra=B.clone(other.pieces);
    const start=cake().pieces.length;
    const top=Math.max(...cake().pieces.map(B.top));
    for (const q of extra) {
      q.x+=base.x; q.z+=base.z; q.y+=top;
      cake().pieces.push(q);
    }
    B.settle(cake());
    state.selected=start;
    changeTool('Move');
    done({piece:selected()});
    message('Cakes stacked! Drag the top piece to move it.');
  }
  function sculpt(mode,plane) {
    const piece=Sculpt.carve(selected(),mode,plane);
    if(!piece) return message('Try a line closer to the center');
    remember();
    cake().pieces[state.selected]=piece;
    B.settle(cake());
    if(mode!=='Angle') view.pitch=.29;
    done();
  }
  function doAction(name) {
    const p=selected(), parts=cake().pieces;
    switch(name) {
      case 'new': return addCake(false);
      case 'starter': return addCake(true);
      case 'menu': return toggleMenu(menu.hidden);
      case 'undo': return travel(undo,redo);
      case 'redo': return travel(redo,undo);
      case 'close': return modal.close();
      case 'layers': return changeTool('Layers');
      case 'layerColor':
        showDialog('Layer color','<p>Pick a saved mix for the next sponge.</p><div class="palette">'+Paint.swatches('paint',state.paint)+'</div>'+action('natural','Use flavor color','secondary wide'));
        return;
      case 'natural':state.paint=null;modal.close();return renderPanel();
      case 'deleteLayer':
        return showDialog('Delete a layer','<p>Pick a layer to remove it and its decorations.</p><div class="layerList">'+
          p.layers.map((l,i)=>'<button class="secondary" data-remove-layer="'+i+'"><i style="background:'+Paint.css(l.paint||B.flavors[l.flavor])+'"></i>'+
          (i+1)+' · '+l.flavor+(i===p.layers.length-1?' (top)':i===0?' (bottom)':'')+icon('trash')+'</button>').reverse().join('')+'</div>');
      case 'remove':
        remember();
        studio.cakes.splice(studio.cakes.indexOf(cake()),1);
        if (!studio.cakes.length) studio.cakes.push({id:studio.next++,pieces:[]});
        openCake(studio.cakes[0]);message('Cake removed. Undo brings it back.');return;
      case 'add': {
        remember();
        const q=p||B.piece();
        if (!p) parts.push(q);
        q.layers.push({...B.layer(state.flavor,state.shape,state.size),paint:state.paint});
        B.alignDecorations(q); B.settle(cake());
        done({layer:q});return;
      }
      case 'left': view.yaw-=Math.PI/8; return stage.frame();
      case 'right': view.yaw+=Math.PI/8; return stage.frame();
      case 'view': view.pitch=view.pitch>1.3?.5:1.5707; return stage.frame();
      case 'top': view.pitch=1.5707; return stage.frame();
      case 'side': view.pitch=.04;return stage.frame();
      case 'sideToggle': view.pitch=view.pitch<.15?.5:.04;stage.frame();return renderPanel();
      case 'quarterLeft': case 'quarterRight':
        view.yaw+=(name==='quarterLeft'?-1:1)*Math.PI/2;return stage.frame();
      case 'sphere': return sculpt('Sphere');
      case 'pyramid': return sculpt('Pyramid');
      case 'in': view.zoom=Math.min(2.3,view.zoom+.12);return stage.frame();
      case 'out': view.zoom=Math.max(.56,view.zoom-.12);return stage.frame();
      case 'home': return resetView();
      case 'erase': state.erasing=!state.erasing;return renderPanel();
      case 'candy': case 'editCandy': {
        const entry=name==='editCandy'?candies[candyIndex]:null;
        return designCandy(modal,entry?.mold,state.color,(mold,color,copy)=>{
          const index=entry && !copy?candyIndex:candies.length;
          candies[index]={mold,color};
          if(!saveCandies(candies)) message('No room to save this candy. Keep this tab open.');
          selectCandy(index);
        });
      }
      case 'help':
        showDialog('Your cake workshop',
          '<p><strong>Look around.</strong> Drag the table to turn and tilt the cake. Scroll to zoom. The cube switches to a top view.</p>'+
          '<p><strong>Build.</strong> Add layers, then open Frost. Choose Coat a layer or Remove frosting and tap the sponge or frosting on that layer.</p>'+
          '<p><strong>Sculpt.</strong> Use Angled trim to shave off a corner. Turn 90° for the next cut. The trash button beside Add layer lets you delete one layer.</p>'+
          '<p><strong>Decorate.</strong> Tap any visible surface for toppings or draw icing across it. Drag the table to reach the back. Design a candy to add it to My candies.</p>'+
          '<p><strong>Table tools.</strong> Tap the blender to save colors, the fruit board to slice toppings, or the plates to design a stand. The fridge keeps your cakes. Pet the blue paws when they appear.</p>'+
          '<p><strong>Combine cakes.</strong> Use + beside the cake name for a new plate. Make a smaller cake, open the first cake from the name menu, then choose Stack on top beside the smaller one.</p>'+
          '<p>'+(saved?'This browser saves your cakes automatically.':'Browser saving is unavailable.')+' Undo works until you reload.</p>');
        return;
      case 'photo': {
        clearPreview();
        const url=stage.snapshot();
        showDialog('Cafe photo','<img alt="Your cake photo" src="'+url+'"><a download="Creative-Cafe-'+studio.active+
          '.png" class="primary" href="'+url+'">'+icon('down')+'Save photo</a>');
        return;
      }
    }
    if(!p) return;
    if(name==='grow' || name==='shrink') {
      const width=Math.max(...p.layers.flatMap(l=>l.rings[0].map(pt=>Math.hypot(...pt))));
      if((name==='grow' && width>3.32)||(name==='shrink' && width<.25)) return message('Size limit reached');
    }
    remember();
    let lifted;
    switch(name) {
      case 'spinLeft': case 'spinRight': p.angle+=(name==='spinLeft'?-1:1)*Math.PI/12;break;
      case 'shrink': case 'grow': B.scale(p,name==='grow'?1.13:1/1.13);break;
      case 'delete':parts.splice(state.selected,1);state.selected=0;break;
      case 'copy': lifted=B.clone(p);break;
      case 'split':
        lifted={...p,layers:[p.layers.at(-1)]};
        lifted.decorations=B.attachments(lifted,p.decorations,[p.layers.length-1]);
        B.prune(p,p.layers.length-1);
        break;
    }
    if(lifted) {
      lifted.x+=lifted.x>0?-.44:.44;
      parts.push(lifted); state.selected=parts.length-1;
    }
    B.settle(cake(),lifted);
    done(lifted?{piece:lifted}:null);
  }
  function selectCandy(index) {
    candyIndex=index;
    state.topping='Candy';
    state.color=candies[index].color;
    state.erasing=false;
    renderPanel();
    panel.querySelector('[data-candy="'+index+'"]').scrollIntoView({block:'nearest'});
  }
  document.addEventListener('click',e=>{
    if(drag) return;
    const btn=e.target.closest('button');
    if(!menu.contains(e.target) && !e.target.closest('#cakeName')) toggleMenu(false);
    if(!btn) return;
    const {action,tool,key,value,open,stack}=btn.dataset;
    if(modal.open && (open||stack||action==='new'))modal.close();
    if(btn.closest('#cakeMenu')) toggleMenu(false);
    if(btn.dataset.slice!==undefined) selectFruit(+btn.dataset.slice);
    else if(tool) changeTool(tool);
    else if(action) doAction(action);
    else if(btn.dataset.removeLayer!==undefined) {
      const p=selected();
      remember();
      B.prune(p,Number(btn.dataset.removeLayer));
      if(!p.layers.length) cake().pieces.splice(state.selected,1);
      B.settle(cake());
      modal.close();
      done();
    }
    else if(btn.dataset.candy!==undefined) selectCandy(Number(btn.dataset.candy));
    else if(open) openCake(studio.cakes.find(c=>c.id===Number(open)));
    else if(stack) combine(Number(stack));
    else if(key) {
      state[key]=key==='selected'?Number(value):value;
      if(key==='paint') modal.close();
      if(key==='mode') {view.pitch=value==='Angle'?.04:1.5707;stage.frame();}
      if(key==='topping') state.color=toppings[value];
      if(key==='selected') indicate(selected());
      state.erasing=false;
      renderPanel();
    }
  });
  panel.addEventListener('input',e=>{
    const input=e.target, key=input.dataset.slider;
    if(key) {
      state[key]=Number(input.value);
      input.style.setProperty('--fill',100*(state[key]-input.min)/(input.max-input.min)+'%');
      $('#val-'+key).textContent=input.value+input.dataset.unit;
    }
    if(input.dataset.color) {
      state[input.dataset.color]=input.value;
      panel.querySelectorAll('.swatch').forEach(b=>b.setAttribute('aria-pressed',false));
      input.parentElement.classList.add('selected');
      state.erasing=false;
    }
  });
  panel.addEventListener('change',e=>{ if(e.target.dataset.color) renderPanel(); });
  document.addEventListener('keydown',e=>{
    if(drag || modal.open) return;
    if(e.key==='Escape') toggleMenu(false);
    if(e.ctrlKey||e.metaKey) {
      const key=e.key.toLowerCase();
      if(key==='z'||key==='y') {e.preventDefault();doAction(key==='y'||e.shiftKey?'redo':'undo');}
    }
  });

  // Mouse and touch both use the same pointer events.
  function pieceNode(p) {return root.children.find(g=>g.userData.piece===p);}
  function owner(obj) {
    while(obj && !obj.userData.piece) obj=obj.parent;
    return obj?.userData.piece;
  }
  function indicate(p) {
    const node=pieceNode(p);
    if(!node || falling.length) return;
    const t=performance.now();
    function lift(now) {
      if(!node.parent || drag || falling.length) return;
      const progress=Math.min(1,(now-t)/400);
      node.position.y=p.y+.21*Math.sin(Math.PI*progress);
      stage.refresh();
      if(progress<1) requestAnimationFrame(lift);
    }
    requestAnimationFrame(lift);
  }
  function surfaceAt(x,y) {
    // Trace the pointer to the visible triangle. Save the point and the
    // outward direction in the layer's coordinates, even on a sloping cut.
    const item=stage.pick(x,y,root,'layer');
    if(!item) return null;
    const {obj,hit,value:level}=item, p=owner(obj);
    const pt=obj.worldToLocal(hit.point.clone());
    const n=(hit.normal||hit.face.normal).clone().transformDirection(hit.object.matrix);
    // Keep a decoration upright when its center lands on a rounded drip.
    if(hit.object.userData.drip && n.y<.92) {
      n.y*=.15;
      n.normalize();
    }
    const flat=n.y>.9999 && Math.abs(pt.y-(p.layers[level].icing===null?B.spongeHeight:B.height))<.002;
    return {p,x:pt.x,z:pt.z,level,height:p.y+obj.position.y+pt.y,
      sideY:flat?undefined:pt.y,normal:flat?undefined:n.toArray()};
  }
  function location(pos,angle) {
    return {x:pos.x,z:pos.z,level:pos.level,sideY:pos.sideY,normal:pos.normal,angle};
  }
  function toppingAt(pos) {
    return {type:state.topping,color:state.color,size:state.scale/100,
      fruit:state.topping==='Fruit'?{...Fruit.shelf[fruitIndex],color:state.color}:undefined,
      mold:state.topping==='Candy'?candies[candyIndex].mold:undefined,
      ...location(pos,state.rotation*Math.PI/180-(pos.normal?0:pos.p.angle))};
  }
  function pipePoint(pos) {
    return [pos.x,pos.z,pos.sideY??null,...(pos.normal||[0,1,0]),pos.level];
  }
  function locatePreview(obj,pos,angle,parentYaw=0) {
    const [x,z]=B.toWorld(pos.p,[pos.x,pos.z]);
    obj.position.set(x,pos.height,z);
    M.faceSurface(obj,pos.normal,angle);
    obj.rotateOnWorldAxis(new THREE.Vector3(0,1,0),pos.p.angle-parentYaw);
  }
  function guide(points,closed) {
    $('#trail').setAttribute('d',points.length?'M'+points.map(pt=>pt.join(',')).join(' L')+(closed?' Z':''):'');
  }
  function previewTopping(pos) {
    if(!pos) return clearPreview();
    if(!preview) {
      preview=M.decoration(stage.turntable,toppingAt(pos),pos.height+.08);
      preview.traverse(m=>{m.castShadow=false;});
    }
    locatePreview(preview,pos,toppingAt(pos).angle);
    stage.refresh(false);
  }
  function spin(x,y) {
    view.yaw=drag.yaw+(x-drag.x)*.009;
    view.pitch=clamp(drag.pitch+(y-drag.y)*.006,.17,1.5707);
    stage.frame();
  }
  function start(e) {
    if(drag||modal.open) return;
    clearPreview(); toggleMenu(false);
    cancelAnimationFrame(dropFrame);
    for (const f of falling) f.node.position.y=f.floor;
    if(falling.length) stage.refresh();
    falling=[];
    const x=e.clientX,y=e.clientY;
    const hit=stage.pick(x,y,root,'piece');
    const p=hit?.value;
    const pos=['Decorate','Frost'].includes(state.tool)?surfaceAt(x,y):null;
    const deco=(state.erasing || state.tool==='Decorate')?stage.pick(x,y,root,'decoration'):null;
    const base={id:e.pointerId,x,y,yaw:view.yaw,pitch:view.pitch,mode:'orbit',p,screen:[[x,y]]};
    scene.setPointerCapture(e.pointerId);
    drag=base;
    if(e.button!==0 || !selected() || e.altKey) return;
    if(state.erasing) {
      if (deco) {
        const q=owner(deco.obj);
        remember();
        q.decorations.splice(q.decorations.indexOf(deco.value),1);
        done();
        drag.mode='tap';
      }
      return;
    }
    switch(state.tool) {
      case 'Move':
        if(p) {
          state.selected=cake().pieces.indexOf(p);
          const height=B.top(p);
          const [a,b]=stage.point(x,y,height);
          Object.assign(drag,{mode:'move',obj:hit.obj,height,dx:p.x-a,dz:p.z-b,
            lift:Math.max(...cake().pieces.filter(q=>q!==p).map(B.top),0,p.y)+.38});
          renderPanel();
        }
        break;
      case 'Cut':
        drag.p=selected();
        drag.mode='cut';
        drag.height=B.top(drag.p);
        break;
      case 'Frost':
        if(state.frostMode==='Pipe' && pos) {
          const d={type:'Piping',color:state.icing,size:state.brush/100,
            x:pos.x,z:pos.z,level:pos.level,points:[pipePoint(pos)]};
          Object.assign(drag,{mode:'pipe',d,p:pos.p,height:pos.height,last:pos,cursor:[x,y]});
          preview=M.decoration(pieceNode(pos.p),d,pos.height-pos.p.y,pos.p);
          stage.refresh(false);
        } else if(state.frostMode!=='Pipe' && p) {
          const item=stage.pick(x,y,root,'layer');
          if(item) {
            drag.mode='tap';
            const layer=owner(item.obj).layers[item.value];
            const color=state.frostMode==='Remove'?null:state.icing;
            if(layer.icing===color) return;
            const bounds=layer.trim && Sculpt.bounds({...layer,icing:color});
            if(bounds && bounds[1]-bounds[0]<.001) return message('This slice contains only frosting');
            const refit=layer.icing===null || color===null;
            remember();
            layer.icing=color;
            if(bounds) layer.trim=bounds;
            if(refit) M.refitSides(owner(item.obj),item.value);
            B.settle(cake());
            done();
          }
        }
        break;
      case 'Decorate':
        if(deco && !['Sprinkle','Pearl','Piping'].includes(deco.value.type)) {
          Object.assign(drag,{mode:'topping',d:deco.value,p:owner(deco.obj),obj:deco.obj});
        } else if(pos) {
          Object.assign(drag,{mode:'place',pos});
        }
        break;
    }
  }
  function motion(e) {
    const x=e.clientX,y=e.clientY;
    if (!drag) {
      if(state.tool==='Decorate' && !state.erasing && e.pointerType==='mouse') {
        const deco=stage.pick(x,y,root,'decoration');
        if(deco && !['Sprinkle','Pearl','Piping'].includes(deco.value.type)) clearPreview();
        else previewTopping(surfaceAt(x,y));
      }
      return;
    }
    if(drag.id!==e.pointerId) return;
    const {mode,p,obj,d}=drag;
    if(!drag.moved && Math.hypot(x-drag.x,y-drag.y)<3) return;
    drag.moved=true;
    switch(mode) {
      case 'orbit': spin(x,y);break;
      case 'cut': {
        const last=drag.screen.at(-1);
        const straight=['Slice','Angle'].includes(state.mode);
        if(straight) drag.screen=[drag.screen[0],[x,y]];
        else if(Math.hypot(last[0]-x,last[1]-y)>=4 && drag.screen.length<550) drag.screen.push([x,y]);
        guide(drag.screen,!straight);
        break;
      }
      case 'move': {
        const [a,b]=stage.point(x,y,drag.height);
        let u=a+drag.dx, v=b+drag.dz;
        const k=Math.max(1,Math.hypot(u,v)/3.12);
        obj.position.set(u/k,drag.lift,v/k);
        stage.refresh();
        break;
      }
      case 'place':
        drag.pos=surfaceAt(x,y);
        previewTopping(drag.pos);
        break;
      case 'topping': {
        const pos=surfaceAt(x,y);
        if(!pos) return;
        drag.pos=pos;
        const [u,v]=B.toLocal(p,B.toWorld(pos.p,[pos.x,pos.z]));
        locatePreview(obj,pos,d.angle,p.angle);
        obj.position.set(u,pos.height-p.y,v);
        stage.refresh();
        break;
      }
      case 'pipe': {
        const [a,b]=drag.cursor;
        const dist=Math.hypot(x-a,y-b);
        if(dist<2 || d.points.length>1000 || drag.finished) return;
        const steps=Math.ceil(dist/5);
        for(let i=1;i<=steps;i++) {
          const pos=surfaceAt(a+(x-a)*i/steps,b+(y-b)*i/steps);
          const last=drag.last;
          if(!pos || pos.p!==p || Math.hypot(last.x-pos.x,last.z-pos.z,last.height-pos.height)>.45) {
            drag.finished=true;
            break;
          }
          d.points.push(pipePoint(pos));
          drag.last=pos;
        }
        drag.cursor=[x,y];
        clearPreview();
        preview=M.decoration(pieceNode(p),d,drag.height-p.y,p);
        stage.refresh(false);
        break;
      }
    }
  }
  function cut(drag) {
    const p=drag.p, mode=state.mode;
    if(mode==='Angle') {
      if(drag.screen.length<2) return message('Drag a diagonal line across an edge');
      const plane=stage.knife(pieceNode(p),...drag.screen,(B.top(p)-p.y)/2);
      return sculpt(mode,plane);
    }
    if(drag.screen.length<(mode==='Slice'?2:3)) return message('Drag across the cake to cut');
    const path=drag.screen.map(pt=>stage.point(...pt,drag.height));
    let parts;
    try { parts=B.cut(p,path,mode); }
    catch {return message('Try a simpler outline');}
    if (!parts.length) return message('Draw through more of the cake');
    remember();
    cake().pieces.splice(cake().pieces.indexOf(p),1,...parts);
    B.settle(cake());
    if(mode==='Slice') {
      changeTool('Move');
      message('Drag a slice to move it');
    } else {
      message(mode==='Punch'?'Hole cut!':'Shape trimmed!');
    }
    done();
  }
  function finish(e,cancel=false) {
    if(!drag||drag.id!==e.pointerId) return;
    const op=drag;
    drag=null;
    scene.releasePointerCapture(e.pointerId);
    guide([]);clearPreview();
    if(cancel) {rebuild();return;}
    const {mode,p,pos,d,moved,obj}=op;
    switch(mode) {
      case 'cut': cut(op);break;
      case 'move':
        if(!moved) {indicate(p);return;}
        remember();
        p.x=obj.position.x; p.z=obj.position.z;
        B.settle(cake(),p);
        done({piece:p});
        break;
      case 'pipe':
        remember();p.decorations.push(d);done();break;
      case 'place':
        if(pos) {remember();pos.p.decorations.push(toppingAt(pos));done();}
        break;
      case 'topping':
        if(moved && pos) {
          remember();
          p.decorations.splice(p.decorations.indexOf(d),1);
          pos.p.decorations.push({...d,...location(pos,d.angle+(d.normal?0:p.angle)-(pos.normal?0:pos.p.angle))});
          done();
        } else if(!moved) message('Drag to move this topping');
        else rebuild();
        break;
      case 'orbit':
        if(!moved && p && cake().pieces.length>1) {
          state.selected=cake().pieces.indexOf(p);indicate(p);renderPanel();
        }
        break;
    }
  }
  scene.addEventListener('pointerdown',start);
  scene.addEventListener('pointermove',motion);
  scene.addEventListener('pointerup',e=>finish(e));
  scene.addEventListener('pointercancel',e=>finish(e,true));
  scene.addEventListener('pointerleave',()=>{if(!drag) clearPreview();});
  scene.addEventListener('contextmenu',e=>e.preventDefault());
  scene.addEventListener('wheel',e=>{
    e.preventDefault();
    if(drag) return;
    clearPreview();
    view.zoom=clamp(view.zoom*Math.exp(-e.deltaY*.001),.56,2.3);
    stage.frame();
  },{passive:false});
  function selectFruit(i) {
    fruitIndex=i;state.topping='Fruit';state.color=Fruit.shelf[i].color;
    changeTool('Decorate');
  }
  setTable(key=>{
    if(drag||modal.open)return;
    toggleMenu(false);clearPreview();
    if(key==='blender') blender(modal,studio.cakes,candies,state,ok=>{
      renderPanel();message(ok?'Blend saved in your color palettes':'Keep this tab open to use this mix');
    });
    if(key==='board') Fruit.board(modal,(i,ok)=>{
      selectFruit(i);message(!ok?'Fruit ready for this session':selected()?'Tap the cake to place your fruit':'Add a layer, then open Decorate');
    });
    if(key==='plates') Dishes.editor(modal,cake().dish,stage.dish,d=>{remember();cake().dish=d;done();});
    if(key==='fridge'){
      showDialog('Cake fridge','<p>Every cake is stored here automatically. Open one to work on it.</p><div class="coldShelf">'+
        studio.cakes.map(c=>'<div class="coldRow"><button class="secondary" data-open="'+c.id+'">'+icon('cake')+'Cake '+c.id+' · '+c.pieces.reduce((n,p)=>n+p.layers.length,0)+' layers'+(c===cake()?' ✓':'')+'</button>'+
        (c!==cake()&&selected()&&c.pieces.length?'<button class="secondary" data-stack="'+c.id+'">Stack on top</button>':'')+'</div>').join('')+'</div>'+action('new',icon('plus')+'New cake','primary'));
    }
  });
  done();
  if(!saved) message('Saving is off in this browser');
})();
