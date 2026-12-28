// Recipes are plain data. A cake can have several independently movable pieces.
// Each piece contains layers, with outlines drawn on the horizontal (x, z) plane.
const Bakery = (() => {
  const flavors = {
    Vanilla: '#ffc16c', Chocolate: '#995236', Strawberry: '#ff9fa4',
    Matcha: '#a5cc67', Blueberry: '#b5a1e8', 'Red velvet': '#d95052'
  };
  const cream = '#fff6dc';
  const pink = '#ff99b4';
  const radius = 2.45;
  const height = 0.71;
  const spongeHeight = 0.51;
  const tau = Math.PI * 2;
  const clone = value => JSON.parse(JSON.stringify(value));

  function outline(shape, r) {
    if (shape === 'Square') return [[-r,-r],[r,-r],[r,r],[-r,r]];
    const n = shape === 'Star' ? 10 : 96;
    return Array.from({length: n}, (_, i) => {
      const a = i * tau / n;
      if (shape === 'Heart') {
        return [r * Math.sin(a)**3, -r * (13*Math.cos(a) - 5*Math.cos(2*a) -
          2*Math.cos(3*a) - Math.cos(4*a) + 2.5) / 16];
      }
      const d = shape === 'Star' && i%2 ? r * 0.56 : r;
      return [d*Math.sin(a), -d*Math.cos(a)];
    });
  }

  function layer(flavor, shape, size, icing = cream) {
    const r = radius * size / 100 * (shape === 'Square' ? 0.86 : 1);
    return {flavor, shape, icing, rings: [outline(shape, r)]};
  }
  function piece(layers = []) {
    return {layers, x:0, z:0, y:0, angle:0, decorations:[]};
  }
  function starter() {
    const base = piece([layer('Vanilla','Round',100,pink),
      layer('Vanilla','Round',100,pink), layer('Vanilla','Round',100)]);
    for (let i=0; i<16; i++) {
      const angle = tau*i/16 + 0.12;
      const berry = i%2 === 0;
      const x = Math.sin(angle)*1.91, z = Math.cos(angle)*1.91;
      base.decorations.push({type:berry?'Berry':'Swirl', x,z, angle:angle+0.5,
        size:berry?1.06:1, color:berry?'#f43648':cream, level:2});
    }
    // A repeatable scatter of sugar confetti.
    for (let i=0; i<48; i++) {
      const a = 2.4*i, d = (i%4===0 ? 2.25 : 0.26+Math.sqrt(i/48)*1.18);
      base.decorations.push({type:i%3===0?'Pearl':'Sprinkle',
        x:d*Math.cos(a),z:d*Math.sin(a), angle:Math.sin(i)*4, level:2,
        color:['#ff7292','#ffbc39','#75dacf','#ffe9b2','#f980af'][i%5],size:1});
    }
    return {id:1, pieces:[base]};
  }
  function toWorld(p, [x,z]) {
    const c = Math.cos(p.angle), s = Math.sin(p.angle);
    return [p.x + c*x + s*z, p.z - s*x + c*z];
  }
  function toLocal(p, [x,z]) {
    const c = Math.cos(p.angle), s = Math.sin(p.angle);
    return [c*(x-p.x) - s*(z-p.z), s*(x-p.x) + c*(z-p.z)];
  }
  function inside(rings, x, z) {
    let hit = false;
    for (const ring of rings) {
      for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
        const [ax,az] = ring[i], [bx,bz] = ring[j];
        if ((az>z)!==(bz>z) && x < (bx-ax)*(z-az)/(bz-az)+ax) hit = !hit;
      }
    }
    return hit;
  }
  function surface(p,x,z) {
    return p.layers.findLastIndex(l => inside(l.rings,x,z));
  }
  function area(ring) {
    let sum = 0;
    for (let i=0; i<ring.length; i++) {
      const [x,z] = ring[i], [a,b] = ring[(i+1)%ring.length];
      sum += x*b-z*a;
    }
    return Math.abs(sum)*0.5;
  }
  function cakeArea(layers) {
    let total=0;
    for (const {rings} of layers) {
      total+=area(rings[0]);
      for (const hole of rings.slice(1)) total-=area(hole);
    }
    return total;
  }
  // Start at the plate, then record the top of each layer. A null coat means
  // bare sponge. Drawing, stacking and placing toppings all use this same list.
  function elevations(p) {
    const levels=[0];
    for (const l of p.layers) {
      const depth=l.trim?l.trim[1]-l.trim[0]:(l.icing===null?spongeHeight:height);
      levels.push(levels.at(-1)+depth);
    }
    return levels;
  }
  function top(p) { return p.y + elevations(p).at(-1); }
  // Resolve one piece at a time, from the plate up. A lifted piece lands last.
  function settle(cake, lifted) {
    const stack = cake.pieces.filter(p => p!==lifted).sort((a,b) => a.y-b.y);
    if (lifted) stack.push(lifted);
    const landed = [];
    for (const p of stack) {
      if(stack.length===1) {p.y=0;return;}
      const layers = p.layers.map(l => Sculpt.footprint(l).map(poly=>
        poly.map(r=>r.map(pt=>toWorld(p,pt)))));
      const levels = elevations(p);
      p.y = 0;
      for (const below of landed) {
        // A small piece beside the top tier can land on the larger tier below it.
        // Check the highest possible contacts first, including overhanging layers.
        for(let i=below.layers.length-1;i>=0;i--) {
          const ledge=below.y+below.levels[i+1];
          if(ledge<=p.y) break;
          for(let j=0;j<layers.length;j++) {
            const floor=ledge-levels[j];
            if(floor<=p.y) break;
            if(!layers[j].length || !below.layers[i].length) continue;
            const contact=polygonClipping.intersection(layers[j],below.layers[i]);
            if(contact.some(poly=>area(poly[0])>.001)) {
              p.y=floor;
              break;
            }
          }
        }
      }
      landed.push({y:p.y,layers,levels});
    }
  }
  // Side attachments stay on their original layer. A piped line can cross
  // several layers, so each sample also remembers the layer it touched.
  function attachments(p,decorations,indices,cut=false) {
    const result=[];
    function keep(x,z,y,level,normal) {
      const layer=p.layers[level];
      if(!layer) return false;
      if(cut && !inside(layer.rings,x,z) &&
        !(normal && inside(layer.rings,x-normal[0]*.1,z-normal[2]*.1))) return false;
      return Sculpt.contains(layer,x,y??(layer.icing===null?spongeHeight:height),z,.005);
    }
    for(const d of decorations) {
      if(!d.points) {
        const level=indices.indexOf(d.level);
        if(keep(d.x,d.z,d.sideY,level,d.normal)) result.push({...d,level});
        continue;
      }
      let line;
      for(const pt of d.points) {
        const [x,z,y,nx,ny,nz,original=d.level]=pt;
        const level=indices.indexOf(original);
        if(!keep(x,z,y,level,y==null?null:[nx,ny,nz])) {line=null;continue;}
        if(!line) {
          line={...d,x,z,level,points:[]};
          result.push(line);
        }
        line.points.push(pt.length===2?[x,z]:[x,z,y,nx,ny,nz,level]);
      }
    }
    return result;
  }
  function prune(p,remove=-1) {
    const indices=[];
    p.layers=p.layers.filter((l,i)=>{
      if(i===remove || (l.trim && l.trim[1]-l.trim[0]<.001)) return false;
      indices.push(i);
      return true;
    });
    p.decorations=attachments(p,p.decorations,indices);
  }
  function alignDecorations(p) {
    for (const d of p.decorations) {
      if(d.normal || d.points?.some(pt=>pt[2]!=null)) continue;
      d.level = surface(p,d.x,d.z);
      if(d.points) for(const pt of d.points) if(pt.length>2) pt[6]=d.level;
    }
    p.decorations = p.decorations.filter(d => d.level>=0);
  }
  function centerPiece(p) {
    const pts = p.layers.flatMap(l => l.rings[0]);
    const middle = axis => {
      const values = pts.map(pt => pt[axis]);
      return (Math.min(...values)+Math.max(...values))/2;
    };
    const x = middle(0), z = middle(1);
    for (const l of p.layers) {
      l.rings = l.rings.map(r => r.map(([a,b]) => [a-x,b-z]));
      Sculpt.transform(l,-x,-z,1);
    }
    for (const d of p.decorations) {
      d.x-=x; d.z-=z;
      if (d.points) d.points = d.points.map(([a,b,...rest]) => [a-x,b-z,...rest]);
    }
    [p.x,p.z] = toWorld(p,[x,z]);
  }
  function scale(p, factor) {
    for (const l of p.layers) {
      l.rings = l.rings.map(r => r.map(([x,z]) => [x*factor,z*factor]));
      Sculpt.transform(l,0,0,factor);
    }
    for (const d of p.decorations) {
      d.size*=factor; d.x*=factor; d.z*=factor;
      if (d.points) d.points = d.points.map(([x,z,...rest]) => [x*factor,z*factor,...rest]);
    }
  }
  function cut(p, path, mode) {
    const local = path.map(pt => toLocal(p,pt));
    let masks = [local];
    if (mode === 'Slice') {
      const [x,z] = local[0], [a,b] = local.at(-1);
      const len = Math.hypot(a-x,b-z);
      if (len<0.08) return [];
      const dx = (a-x)/len*40, dz = (b-z)/len*40;
      masks = [1,-1].map(s => [[x-dx,z-dz],[x+dx,z+dz],
        [x+dx-dz*s,z+dz+dx*s],[x-dx-dz*s,z-dz+dx*s]]);
    }
    const parts = [];
    for (const [index,mask] of masks.entries()) {
      const result = [];
      for (const l of p.layers) {
        const polygons = mode==='Punch' ? polygonClipping.difference(l.rings,[mask])
          : polygonClipping.intersection(l.rings,[mask]);
        for (const polygon of polygons) {
          if (area(polygon[0])<0.035) continue;
          const rings = polygon.map(r => r.slice(0,-1));
          // Keep overlapping slices of successive layers in the same piece.
          let part = result.find(q => q.layers.at(-1).source !== l &&
            polygonClipping.intersection(q.layers.at(-1).rings,rings).length);
          if (!part) {
            part = {...p,layers:[],decorations:[]};
            result.push(part);
          }
          part.layers.push({...clone(l),shape:'Cut',rings,source:l});
        }
      }
      if (!result.length) return [];
      for (const part of result) {
        const indices=part.layers.map(l=>p.layers.indexOf(l.source));
        for (const l of part.layers) {
          delete l.source;
          if(l.trim) l.trim=Sculpt.bounds(l);
        }
        part.decorations=attachments(part,p.decorations,indices,true);
        prune(part);
        if(!part.layers.length) continue;
        centerPiece(part);
        if (mode==='Slice') {
          const dx=path.at(-1)[0]-path[0][0], dz=path.at(-1)[1]-path[0][1];
          const offset=(index===0?.14:-.14)/Math.hypot(dx,dz);
          part.x-=dz*offset; part.z+=dx*offset;
        }
        parts.push(part);
      }
    }
    if(mode!=='Slice' && cakeArea(p.layers)-cakeArea(parts.flatMap(q=>q.layers))<.001) return [];
    return parts;
  }
  return {flavors,cream,pink,radius,height,spongeHeight,elevations,tau,clone,layer,piece,starter,toWorld,toLocal,
    inside,surface,top,settle,alignDecorations,attachments,prune,scale,cut};
})();
