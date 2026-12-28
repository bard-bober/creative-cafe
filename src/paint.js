// A paint is one hex color or a row of hex colors separated by |.
// Keep the colors in recipes so even an old cake can reproduce its own paints.
const Paint=(()=>{
  let saved=[];
  try {saved=JSON.parse(localStorage.getItem('cafe-paints'))||[];} catch {}
  const stops=c=>c.split('|');
  const css=c=>c.includes('|')?'linear-gradient(90deg,'+stops(c).join(',')+')':c;
  function mix(values,gradient) {
    const list=values.flatMap(stops);
    if(!list.length) return null;
    if(gradient) return list.join('|');
    return '#'+[1,3,5].map(i=>Math.round(list.reduce((sum,c)=>sum+parseInt(c.slice(i,i+2),16),0)/list.length).toString(16).padStart(2,'0')).join('');
  }
  function keep(c) {
    if(!saved.includes(c)) saved.push(c);
    try {localStorage.setItem('cafe-paints',JSON.stringify(saved));return true;}catch{return false;}
  }
  function fill(ctx,color,x=0,end=300) {
    if(!color.includes('|')) return color;
    const g=ctx.createLinearGradient(x,0,end,0), list=stops(color);
    list.forEach((v,i)=>g.addColorStop(i/(list.length-1),v));
    return g;
  }
  function swatches(key,selected) {
    return saved.map((c,i)=>'<button title="Blend '+(i+1)+'" aria-label="Blend '+(i+1)+'" class="swatch blend" style="--swatch:'+css(c)+'" data-key="'+key+'" data-value="'+c+'" aria-pressed="'+(selected===c)+'"></button>').join('');
  }
  function picker(name,color) {
    return '<div class="paintPicker" data-paint="'+name+'"><label style="background:'+css(color)+'"><input type="color" aria-label="'+name+'" value="'+stops(color)[0]+'"></label>'+swatches(name,color)+'</div>';
  }
  function bind(root,apply) {
    root.querySelectorAll('.paintPicker').forEach(el=>{
      function choose(c) {
        el.querySelector('label').style.background=css(c);
        el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===c));
        apply(el.dataset.paint,c);
      }
      el.querySelector('input').oninput=e=>choose(e.target.value);
      el.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();choose(b.dataset.value);});
    });
  }
  // Sample a strip of color across the actual 3D surface, including flat faces.
  const strips=new Map();
  function tint(mat,c) {
    if(!c.includes('|')) {mat.color.set(c);return mat;}
    mat.color.set('#ffffff');
    if(!strips.has(c)) strips.set(c,Models.paint(512,2,ctx=>{
      ctx.fillStyle=fill(ctx,c,0,512);ctx.fillRect(0,0,512,2);
    }));
    mat.userData.blend=c;
    const original=mat.onBeforeCompile;
    mat.customProgramCacheKey=()=>original.toString()+'-cafe';
    mat.onBeforeCompile=(shader,renderer)=>{
      original.call(mat,shader,renderer);
      shader.uniforms.strip={value:strips.get(c)};
      shader.vertexShader='attribute float paintT; varying float paintU;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaintU=paintT;');
      shader.fragmentShader='uniform sampler2D strip; varying float paintU;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb *= texture2D(strip,vec2(paintU,.5)).rgb;');
    };
    return mat;
  }
  function prepare(root) {
    const groups=new Map();
    root.traverse(m=>{
      if(!m.isMesh || m.geometry.attributes.paintT) return;
      const paint=[].concat(m.material).find(mat=>mat.userData.blend)?.userData.blend;
      if(!paint) return;
      if(!groups.has(paint)) groups.set(paint,[]);
      groups.get(paint).push(m);
    });
    if(!groups.size)return;
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert();
    for(const meshes of groups.values()) {
      const box=new THREE.Box3();
      const sets=meshes.map(m=>{
        const mat=inverse.clone().multiply(m.matrixWorld),pos=m.geometry.attributes.position;
        const pts=Array.from({length:pos.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mat));
        pts.forEach(pt=>box.expandByPoint(pt));
        return {m,pts};
      });
      const size=box.getSize(new THREE.Vector3());
      const axis=size.x>=Math.max(size.y,size.z)*.65?'x':size.y>size.z?'y':'z';
      for(const {m,pts} of sets) m.geometry.setAttribute('paintT',new THREE.Float32BufferAttribute(pts.map(pt=>(pt[axis]-box.min[axis])/(size[axis]||1)),1));
    }
  }
  return {saved,stops,css,mix,keep,fill,swatches,picker,bind,tint,prepare};
})();
