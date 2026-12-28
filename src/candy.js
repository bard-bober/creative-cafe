// The collection belongs to the whole cafe. Each placed candy keeps its own
// design, so editing a favorite won't change a cake you've already finished.
const candyKey='creative-cafe-candies';
function saveCandies(candies) {
  try { localStorage.setItem(candyKey,JSON.stringify(candies)); return true; }
  catch { return false; }
}
function loadCandies(cakes) {
  let latest;
  try {
    const saved=JSON.parse(localStorage.getItem(candyKey));
    if(Array.isArray(saved)) return saved;
    latest=JSON.parse(localStorage.getItem('creative-cafe-candy'));
  } catch { latest=null; }
  const candies=recoverCandies(cakes,latest);
  if(candies.length) saveCandies(candies);
  return candies;
}
function recoverCandies(cakes,latest) {
  // The original version saved one mold without its color. Look for its color
  // and any other unique designs in the cakes already on the player's plates.
  const found=new Map();
  for(const cake of cakes) {
    for(const piece of cake.pieces) {
      for(const d of piece.decorations) {
        if(d.type==='Candy' && d.mold) found.set(JSON.stringify(d.mold),{mold:d.mold,color:d.color});
      }
    }
  }
  if(latest?.rings && !found.has(JSON.stringify(latest))) {
    found.set(JSON.stringify(latest),{mold:latest,color:Bakery.pink});
  }
  return Array.from(found.values());
}

function candyPath(pts) {
  return 'M'+pts.map(([x,z])=>Number(x)+' '+Number(z)).join('L');
}
let paintId=0;
function candyArt(rings,color,lines) {
  let defs='';
  function ink(value) {
    if(!value.includes('|')) return value;
    const id='paint'+(++paintId),list=Paint.stops(value);
    defs+='<linearGradient gradientUnits="userSpaceOnUse" x1="-.4" x2=".4" id="'+id+'">'+list.map((c,i)=>'<stop offset="'+i/(list.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
    return 'url(#'+id+')';
  }
  let drawing=rings.length?'<path d="'+rings.map(r=>candyPath(r)+'Z').join(' ')+'" fill-rule="evenodd" fill="'+ink(color)+'" stroke="#662b292c" stroke-width=".008"/>':'';
  for(const l of lines) {
    drawing+='<path d="'+candyPath(l.points)+'l0 0" fill="none" stroke="'+ink(l.color)+'" stroke-width=".038" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  return '<defs>'+defs+'</defs>'+drawing;
}
function candyShelf(candies,active) {
  if(!candies.length) return '';
  const edit=active<0?'':'<button data-action="editCandy" class="editCandy">Edit candy</button>';
  return '<h3>My candies'+edit+'</h3><div class="candyShelf">'+candies.map(({mold,color},i)=>
    '<button class="option" data-candy="'+i+'" title="Candy '+(i+1)+'" aria-label="Candy '+(i+1)+
    '" aria-pressed="'+(i===active)+'"><svg viewBox="-.57 -.57 1.14 1.14" aria-hidden="true">'+
    candyArt(mold.rings,color,mold.lines)+'</svg></button>').join('')+'</div>';
}

// A small drawing board for designing a custom candy, stored in cake units.
function designCandy(dialog, previous, color, onUse) {
  const B=Bakery;
  const draft=previous?B.clone(previous):{rings:[],lines:[]};
  const history=[];
  let mode=draft.rings.length?'paint':'shape', stroke=null;
  dialog.innerHTML='<button data-action="close" aria-label="Close">'+icon('close')+'</button>'+
    '<h2>Candy maker</h2><p id="drawHint"></p>'+
    '<div class="grid candyModes"><button class="option" id="shapeMode">Shape</button>'+
    '<button class="option" id="paintMode">Details</button>'+
    '<button class="secondary" id="drawUndo">'+icon('undo')+' Undo</button>'+
    '<label class="secondary" id="inkLabel">Color <input type="color" aria-label="Candy color"></label></div>'+
    '<div class="palette candyBlends">'+Paint.swatches('candyInk',null)+'</div>'+
    '<svg id="candyBoard" viewBox="-0.5 -0.5 1 1" aria-label="Draw your candy here"></svg>'+
    '<button id="useCandy" class="primary">'+icon('check')+(previous?'Save changes':'Use candy')+'</button>'+
    (previous?'<button id="copyCandy" class="secondary wide">Save as new candy</button>':'');
  const get=id=>dialog.querySelector('#'+id);
  const board=get('candyBoard'), ink=get('inkLabel').querySelector('input');
  let detailColor='#fff6dc';
  function paint() {
    const shape=mode==='shape';
    get('shapeMode').setAttribute('aria-pressed',shape);
    get('paintMode').setAttribute('aria-pressed',!shape);
    get('paintMode').disabled=!draft.rings.length;
    get('useCandy').disabled=!draft.rings.length;
    get('drawUndo').disabled=!history.length;
    get('drawHint').textContent=shape?'Draw the outside edge of your candy. A new outline replaces the old one.':
      'Draw a face, stripes or dots on your candy. Change color for each line.';
    dialog.querySelectorAll('.candyBlends button').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.value===(shape?color:detailColor)));
    ink.value=Paint.stops(shape?color:detailColor)[0];
    const rings=shape && stroke && stroke.length>2 ? [stroke]:draft.rings;
    const lines=draft.lines.slice();
    if(stroke) lines.push({points:stroke,color:shape?'#84402e':detailColor});
    board.innerHTML=candyArt(rings,color,lines);
  }
  function position(e) {
    const r=board.getBoundingClientRect();
    return [(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5].map(x=>
      Math.round(Math.max(-.49,Math.min(.49,x))*500)/500);
  }
  get('shapeMode').onclick=()=>{mode='shape';paint();};
  get('paintMode').onclick=()=>{mode='paint';paint();};
  get('drawUndo').onclick=()=>{
    Object.assign(draft,history.pop());
    if(!draft.rings.length) mode='shape';
    paint();
  };
  dialog.querySelectorAll('.candyBlends button').forEach(btn=>btn.onclick=e=>{
    e.stopPropagation();
    if(mode==='shape')color=btn.dataset.value;else detailColor=btn.dataset.value;
    paint();
  });
  ink.oninput=()=>{
    if(mode==='shape') color=ink.value;
    else detailColor=ink.value;
    paint();
  };
  board.onpointerdown=e=>{
    if(stroke) return;
    board.setPointerCapture(e.pointerId);
    stroke=[position(e)]; paint();
  };
  board.onpointermove=e=>{
    if(!stroke || !board.hasPointerCapture(e.pointerId)) return;
    const pt=position(e),last=stroke.at(-1);
    if(Math.hypot(pt[0]-last[0],pt[1]-last[1])>.014 && stroke.length<320) {
      stroke.push(pt);paint();
    }
  };
  board.onpointercancel=()=>{stroke=null;paint();};
  board.onpointerup=e=>{
    if(!stroke) return;
    const points=stroke;
    stroke=null;
    if(mode==='shape') {
      let polygons=[];
      if(points.length>=3) {
        try {polygons=polygonClipping.union([points]);} catch {polygons=[];}
      }
      if(!polygons.length) {
        paint(); get('drawHint').textContent='Draw a bigger loop to make a candy.';return;
      }
      history.push(B.clone(draft));
      // If the outline crosses itself, keep the largest continuous part.
      const area=poly=>Math.abs(poly[0].slice(1).reduce((sum,[x,z],i)=>
        sum+x*poly[0][i][1]-z*poly[0][i][0],0));
      polygons.sort((a,b)=>area(b)-area(a));
      draft.rings=polygons[0].map(ring=>ring.slice(0,-1));
      draft.lines=[];
      mode='paint';
    } else {
      history.push(B.clone(draft));
      let line;
      for(const pt of points) {
        if(!B.inside(draft.rings,...pt)) {line=null; continue;}
        if(!line) {
          line={points:[],color:detailColor};
          draft.lines.push(line);
        }
        line.points.push(pt);
      }
    }
    paint();
  };
  function finish(copy) {
    const bounds=axis=>{
      const values=draft.rings[0].map(pt=>pt[axis]);
      return (Math.min(...values)+Math.max(...values))*.5;
    };
    const x=bounds(0),z=bounds(1);
    for(const list of [...draft.rings,...draft.lines.map(l=>l.points)]) {
      for(const pt of list) {pt[0]-=x;pt[1]-=z;}
    }
    dialog.close();
    onUse(draft,color,copy);
  }
  get('useCandy').onclick=()=>finish(false);
  if(previous) get('copyCandy').onclick=()=>finish(true);
  paint();
  dialog.showModal();
}
