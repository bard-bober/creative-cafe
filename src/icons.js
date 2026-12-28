const art = {
  logo: '<path fill="#fff3cf" d="M6 22 33 12q14 2 17 10v22q-9 10-19 7L6 40Z"/><path fill="#ffb24f" d="m6 27 26 10q12 1 18-7v5q-5 8-18 7L6 32Z"/><path fill="#ff779b" d="m6 32 26 10q12 1 18-7v4q-5 8-18 8L6 37Z"/><path fill="#ff94b1" d="M6 22 33 10q14 2 17 11v6q-4 8-10 5-2 7-8 5-6 0-5-6l-7-2q-2 5-6 2l-1-4-7-1Z"/><path fill="#fff6de" d="M6 22q4-6 24-14 16 1 20 13-7 9-17 9Z"/><path fill="#fff" d="M20 20q-3-5 4-7-2-4 4-6 6 1 6 5 7 3 2 9Z"/><circle fill="#ff415d" cx="30" cy="10" r="7"/><path stroke="#fff" stroke-width="2.4" d="M26 9q0-2 2-2"/><path d="M31 3q4-6 10-5"/><path stroke="#fa7994" d="m14 21 3-1m24 1 2-2m-14 6 2-1"/>',
  Layers:'<path fill="#fcb561" d="M7 34v7a21 9 0 0 0 42 0v-7"/><ellipse fill="#fff0bd" cx="28" cy="34" rx="21" ry="9"/><path fill="#ff8ba6" d="M7 23v6a21 9 0 0 0 42 0v-6"/><ellipse fill="#ffd7cc" cx="28" cy="23" rx="21" ry="9"/><path fill="#f6af5c" d="M7 13v6a21 9 0 0 0 42 0v-6"/><ellipse fill="#ffe5a0" cx="28" cy="13" rx="21" ry="9"/><path stroke="#fffbe0" stroke-width="3" d="M14 13q3-4 12-4"/>',
  Cut:'<path fill="#dbeaf2" d="M3 47q10-2 13-20L31 12l12 12-21 20Q11 52 3 47Z"/><path fill="#9dc0d4" d="M3 47q13 1 22-10l13-16 5 3-21 20Q11 52 3 47Z"/><path fill="#fc92a9" d="m29 15 11-11q4-4 9 1l2 2q4 4 0 8L39 26Z"/><path fill="#fff4d8" d="m27 16 5-5 11 11-5 5Z"/><circle fill="#fff" cx="45" cy="11" r="2"/><path stroke="#fff" stroke-width="3.2" d="m18 31 8-9"/>',
  Move:'<path fill="#92d8d1" d="M28 3 17 14h7v10H14v-7L3 28l11 11v-7h10v10h-7l11 11 11-11h-7V32h10v7l11-11-11-11v7H32V14h7Z"/><path stroke="#dcfff4" d="M27 27V14m0 13H14"/>',
  Frost:'<path fill="#d5e4ec" d="m11 35 10 10-15 6Z"/><path fill="#ff99b8" d="m11 36 7-20q4-11 13-7l15 15q4 10-9 15l-17 6Z"/><path fill="#ffe8be" d="M14 26q6-10 16 1 4 3 12 1l4-3q3 10-9 14-7-1-12-5-6-4-13-1Z"/><path fill="#ffb6cb" d="m33 10 3-8 8 5 9 3-7 13Z"/><path fill="#73d9cf" d="M29 12q1-6 7-3l11 10q3 6-4 7Z"/><path stroke="#fff7ec" stroke-width="3.5" d="M20 21q2-6 6-6"/>',
  Decorate:'<path fill="#f94f68" d="M10 19q13-8 27-4 17 6 3 23Q29 53 15 51 3 48 5 34q1-9 5-15Z"/><path fill="#94c968" d="M22 18Q16 9 22 5q9 0 14 7 1-10 13-9 3 7-5 15 8-4 10 8-7 6-17-2 0 5-7 11-6-5-5-11-10 3-13-2Z"/><path stroke="#fff2b0" stroke-width="3.1" d="m13 32 1 1m5 7 1 1m5-9 1 1m5 7 1-1m-21 3 1 1"/>',
  cake:'<path fill="#f8b457" d="M6 24h44v20q-4 10-22 9T6 44Z"/><path fill="#fffbda" d="M6 33q21 13 44 0v7q-20 14-44 0Z"/><path fill="#ff94ab" d="M6 21q22-16 44 0v8q-5 7-10 3-4 11-12 2-6 6-10-2-9 4-12-3Z"/><circle fill="#fa465d" cx="28" cy="12" r="8"/><path d="M28 5q2-6 8-6"/>',
  sparkle:'<path fill="#ffcf51" stroke="#f6a440" d="M22 7q3 16 16 21-14 3-16 20-2-17-17-20Q19 23 22 7Z"/><path fill="#ffbb50" stroke="none" d="M43 0q1 10 10 12-9 2-10 12-2-10-11-12Q41 10 43 0ZM43 32q1 7 8 9-7 1-8 8-1-7-8-8 7-2 8-9Z"/>',
  Berry:null,
  Swirl:'<path fill="#ffedc7" d="M11 33Q6 24 19 21q-4-6 4-9 8-3 6-10 12 4 9 16 12 3 8 13 12 13-4 18T12 49Q0 45 11 33Z"/><path d="M11 33q18 4 28-5M19 21q10 3 19-3M20 43q21 2 26-12"/>',
  Flower:'<path fill="#ff96ad" d="M20 12C23-1 35 1 37 13 50 6 57 23 44 28 59 34 49 49 37 43 34 57 20 56 18 43 5 50-2 34 11 28-3 21 7 6 20 12Z"/><circle fill="#ffcb4d" cx="28" cy="28" r="10"/>',
  Macaron:'<g transform="rotate(-16 28 28)"><rect fill="#fff2d6" x="6" y="23" width="44" height="12" rx="6"/><path fill="#bba0ed" d="M6 23C2 4 52 1 50 23q-1 4-5 4H11q-5 0-5-4Z M6 35q0-4 5-4h34q5 0 5 4C53 54 3 54 6 35Z"/><path stroke="#fff" stroke-width="3" d="M16 17q2-3 9-3"/></g>',
  Heart:'<path fill="#f77c97" d="M28 49 7 29C-6 11 16-2 28 15 42-2 60 14 49 29Z"/>',
  Star:'<path fill="#ffd163" d="m28 3 8 15 17 2-12 13 3 17-16-8-16 8 3-17L3 20l17-2Z"/>',
  Round:'<ellipse fill="currentColor" cx="28" cy="28" rx="21" ry="21"/>',
  Square:'<rect fill="currentColor" x="9" y="9" width="38" height="38" rx="6"/>'
};
art.Berry=art.Decorate;
const lines={
  undo:'<path d="M9 5 4 10l5 5M4 10h10a5.5 5.5 0 0 1 0 11h-2"/>',
  redo:'<path d="m15 5 5 5-5 5m5-5H10a5.5 5.5 0 0 0 0 11h2"/>',
  camera:'<path d="M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.55q-1.3.65-1.3 2M12 17v.15"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
  cube:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm9 5-9 5-9-5m9 5v10"/>',
  home:'<path d="M8 3H4q-1 0-1 1v4m13-5h4q1 0 1 1v4M3 16v4q0 1 1 1h4m13-5v4q0 1-1 1h-4"/><circle cx="12" cy="12" r="3.5"/>',
  left:'<path d="m8 4-5 5 5 5M4 9c9-3 17 0 17 5 0 3-5 5-10 5"/>',
  right:'<path d="m16 4 5 5-5 5m4-5C11 6 3 9 3 14c0 3 5 5 10 5"/>',
  up:'<path d="m6 15 6-6 6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m4 12 5 5L20 6"/>',trash:'<path d="M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15m-9 4v7m4-7v7"/>',
  down:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/>'
};
function icon(name) {
  const shape=art[name];
  return '<svg aria-hidden="true" viewBox="'+(shape?'0 -3 56 60':'0 0 24 24')+'" fill="none" stroke="'+
    (shape?'#663c33':'currentColor')+'" stroke-width="'+(shape?2.45:2.2)+'" stroke-linecap="round" stroke-linejoin="round">'+(shape||lines[name])+'</svg>';
}
function flavorPicture(name) {
  // Paint tiny sponge cakes for the flavor buttons.
  const canvas=document.createElement('canvas');
  canvas.width=180; canvas.height=104;
  const c=canvas.getContext('2d'),rand=Models.random(38), col=Bakery.flavors[name];
  const ellipse=(y,rx,ry,fill)=>{
    c.fillStyle=fill; c.beginPath(); c.ellipse(90,y,rx,ry,0,0,Bakery.tau); c.fill();
  };
  ellipse(74,76,25,'#8e421c20');
  const g=c.createLinearGradient(18,0,156,0);
  g.addColorStop(0,'#00000040'); g.addColorStop(.24,'#00000000'); g.addColorStop(1,'#34110050');
  ellipse(64,73,28,col); c.fillRect(17,35,146,29);
  ellipse(64,73,28,g); c.fillRect(17,35,146,29);
  for (let i=0;i<190;i++) {
    const x=rand()*142-71;
    c.fillStyle=rand()<.5?'#38110339':'#fff9d656';c.beginPath();
    c.arc(90+x,35+25*Math.sqrt(1-(x/72)**2)+rand()*28,rand()*2.2,.0,Bakery.tau);c.fill();
  }
  ellipse(35,73,29,col); ellipse(32,71,26,'#fff2c548');
  for(let i=0;i<86;i++){
    const a=rand()*Bakery.tau, r=Math.sqrt(rand());
    c.fillStyle=i%2?'#96522136':'#fff8df55';c.beginPath();
    c.ellipse(90+68*r*Math.cos(a),32+25*r*Math.sin(a),2.7*rand(),1.45,0,0,Bakery.tau);c.fill();
  }
  return canvas.toDataURL();
}
