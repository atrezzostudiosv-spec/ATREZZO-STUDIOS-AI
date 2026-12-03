// Orthographic front material study: exact original face polygons, no projected extrusion.
export function renderFrame(source,index){
 const g=source.match(/<g transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.]+) ([-\d.]+)\) skewY\(([-\d.]+)\) translate\(-285 -290\)">([\s\S]*?)<\/g>/);if(!g)throw Error('Pose not found '+index);
 const body=g[6], s=2.65;
 const paths=[...body.matchAll(/<path d="([^"]+)" fill="url\(#(face[012])\)"[^>]*\/>/g)];if(paths.length!==3||new Set(paths.map(p=>p[2])).size!==3)throw Error('Geometry changed');
 const points=d=>[...d.matchAll(/[ML]\s*([-\d.]+)\s+([-\d.]+)/g)].map(p=>[+p[1],+p[2]]);
 const floor=884, x=960, y=floor-s*(423-290),num=v=>Number(v).toFixed(3);
 const pose=`translate(${num(x)} ${num(y)}) scale(${num(s)}) translate(-286 -290)`, light=.5+.5*Math.sin((index-1)/370*Math.PI*2-.55);
 const stops=items=>items.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
 const lg=(id,items,x1=0,y1=0,x2=1,y2=1)=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(items)}</linearGradient>`;
 const rg=(id,cx,cy,rad,items)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rad}">${stops(items)}</radialGradient>`;
 const palette=[[[0,'#a8bdfb',.65],[.15,'#505d9d',.54],[.43,'#24244b',.78],[.65,'#7274b9',.65],[.83,'#a4a0ee',.77],[1,'#e5e9ff',.91]],[[0,'#e3ceff',.9],[.2,'#67519e',.7],[.5,'#30234f',.78],[.75,'#9361dc',.83],[1,'#3b2b70',.9]],[[0,'#98aaff',.9],[.2,'#3a3978',.79],[.48,'#24244b',.75],[.72,'#7148bb',.77],[1,'#c7a6ff',.96]]];
 let defs=palette.map((p,i)=>lg('face'+i,p)).join('')+lg('edge0',[[0,'#9b95d8',.85],[.3,'#252044',.9],[.7,'#7855b6',.85],[1,'#dfc4ff',.92]])+lg('edge1',[[0,'#c5c6fd',.85],[.28,'#363763',.85],[.7,'#634799',.88],[1,'#c6b8ff',.92]])+lg('rim',[[0,'#f5eeff',.94],[.25,'#8374c9',.7],[.55,'#95bbff',.94],[.8,'#d7aaff',.9],[1,'#f8e9ff',1]])+lg('sweep',[[0,'#a8bfff',0],[.4,'#a8bfff',0],[.49,'#eef0ff',.46],[.53,'#b399ff',.18],[.66,'#8769ec',0],[1,'#8769ec',0]],num(-.3+.6*light),0,num(.7+.6*light),1)+rg('cold',.12,.88,.8,[[0,'#d2e0ff',.7],[.22,'#718de3',.35],[1,'#6175d5',0]])+rg('warm',.9,.86,.8,[[0,'#e4adff',.68],[.22,'#ac65f5',.39],[1,'#7844ca',0]])+rg('glow',.5,.5,.5,[[0,'#fff6ff',.98],[.1,'#e1c4ff',.8],[.35,'#9867ff',.35],[1,'#744edb',0]])+rg('spark',num(.25+.55*light),num(.8-.55*light),.35,[[0,'#fff',1],[.12,'#e6d9ff',.95],[.42,'#ab83ff',.6],[1,'#9672ff',0]])+lg('fade',[[0,'#fff',.18],[.32,'#fff',.06],[1,'#fff',0]],0,0,0,1);
 let sc='';
 for(const [,d,kind] of paths){
 sc+=`<path d="${d}" fill="url(#${kind})" stroke="url(#rim)" stroke-width=".22" stroke-linejoin="round"/>`;
 // Only the original frontal polygons are rendered.
 const p=points(d),cx=p.reduce((a,b)=>a+b[0],0)/p.length,cy=p.reduce((a,b)=>a+b[1],0)/p.length,inner='M'+p.map(([x,y])=>[x+(cx-x)*.018,y+(cy-y)*.018].map(num).join(' ')).join(' L')+' Z';
 sc+=`<path d="${d} ${inner}" fill="url(#rim)" fill-rule="evenodd" opacity=".26"/><path d="${inner}" fill="url(#${kind==='face0'?'cold':'warm'})"/><path d="${inner}" fill="url(#sweep)"/><path d="${inner}" fill="none" stroke="url(#rim)" stroke-width=".25" opacity=".7"/><path d="${d}" fill="none" stroke="url(#rim)" stroke-width=".55" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="url(#spark)" stroke-width="2.1" opacity=".7" filter="url(#edgeBloom)"/><path d="${d}" fill="none" stroke="url(#spark)" stroke-width=".95"/>`;
 }
 const feet=[164,407].map(f=>x+s*(f-286));
 return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="960" height="540" viewBox="0 0 1920 1080"><defs>${defs}<mask id="m" maskUnits="userSpaceOnUse" x="0" y="884" width="1920" height="196"><rect x="0" y="884" width="1920" height="196" fill="url(#fade)"/></mask><filter id="blur"><feGaussianBlur stdDeviation="3"/></filter><filter id="edgeBloom"><feGaussianBlur stdDeviation=".9"/></filter><g id="sculpture" transform="${pose}">${sc}</g></defs><g mask="url(#m)"><g transform="translate(0 1131.52) scale(1 -.28)" filter="url(#blur)"><use xlink:href="#sculpture"/></g></g><ellipse cx="${num(x)}" cy="884" rx="450" ry="6" fill="url(#glow)" opacity=".13"/><use xlink:href="#sculpture"/>${feet.map(f=>`<ellipse cx="${num(f)}" cy="884" rx="115" ry="4" fill="url(#glow)" opacity=".42"/>`).join('')}</svg>`;
}
