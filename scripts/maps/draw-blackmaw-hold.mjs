// Draws our own interior map of Blackmaw Hold: node scripts/maps/draw-blackmaw-hold.mjs <output.png>
// The shapes are drawn by hand from the route described in written guides and are not to scale. Needs Playwright.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const W=2200,H=1500,out=process.argv[2]??'blackmaw-hold.png';
const font=(family,file)=>`@font-face{font-family:'${family}';font-weight:100 900;src:url(data:font/woff2;base64,${readFileSync(new URL('../../'+file,import.meta.url)).toString('base64')})}`;
// Corridors are thick lines, rooms are closed outlines. `x`,`y` place an area on the sheet.
const areas=[
 {title:'Blackmaw Grove',at:[40,640],label:[430,775],tone:'grove',
  rooms:['M60 250C70 130 190 90 330 110C450 60 640 70 740 160C830 220 850 380 800 500C770 640 640 720 470 710C330 740 150 720 90 600C30 500 40 360 60 250Z'],halls:[]},
 {title:'Festering Grotto',at:[90,60],label:[430,30],tone:'cave',
  rooms:['M20 250C10 180 90 140 170 160C260 150 320 190 320 240C320 300 240 320 170 310C90 340 30 320 20 250Z','M470 110C540 60 660 70 740 90C770 150 700 220 620 230C550 250 460 200 470 110Z'],
  halls:[['M300 230C390 210 400 130 500 130',74],['M300 245C420 280 480 260 560 215',64],['M690 130C760 170 720 260 790 330',72],['M560 240C690 270 710 360 590 385',72]]},
 {title:'Depths of the Fallen Grove',at:[960,60],label:[350,30],tone:'cave',
  rooms:['M30 400C40 350 110 340 170 350C230 370 220 440 170 460C110 480 30 460 30 400Z','M560 640C600 580 720 570 760 640C790 710 740 780 670 780C590 780 530 710 560 640Z'],
  halls:[['M120 390C120 280 100 200 150 150C220 110 300 120 350 90C450 50 460 150 400 230C330 320 340 400 440 420',70],['M440 420C500 460 540 540 600 630',64],['M440 420C530 400 590 380 640 330',62]]},
 {title:'Depths of the Elders',at:[1600,60],label:[330,30],tone:'cave',
  rooms:['M230 200C240 110 330 80 410 110C490 130 510 220 480 290C440 360 340 370 280 330C230 300 220 250 230 200Z','M380 480C430 430 530 440 550 510C570 590 500 650 430 630C370 610 340 530 380 480Z'],
  halls:[['M20 330C60 300 60 220 130 200C180 190 200 215 260 215',66],['M390 330C380 390 420 430 450 490',62],['M440 600C420 650 400 670 370 710',66]]},
 {title:'Depths of the Burrow',at:[1590,800],label:[60,95],tone:'cave',
  rooms:['M170 160C240 110 340 130 370 200C460 200 550 260 540 350C530 440 440 480 370 450C290 440 290 350 270 300C200 330 110 330 100 260C90 210 120 180 170 160Z','M390 470C440 450 500 480 495 530C490 575 420 585 390 550C365 525 365 490 390 470Z'],
  halls:[['M330 190C330 120 350 60 380 20',66]]},
 {title:'Depths of Forbidden Magic',at:[930,880],label:[330,560],tone:'depth',
  rooms:['M370 110C450 60 560 90 580 180C600 280 520 340 430 330C340 320 290 170 370 110Z','M60 220C130 140 270 170 310 270C350 380 290 490 190 500C80 510 0 330 60 220Z'],halls:[['M390 270C340 290 320 290 270 300',90]]}
];
const tones={grove:['#4a5633','#6f7a45','#b9a765'],cave:['#6b543c','#9a7a55','#cda874'],depth:['#40406a','#6a619c','#a896d8']};
const paint=(a,color,extra)=>a.rooms.map(d=>`<path d="${d}" fill="${color}" stroke="${color}" stroke-width="${extra}" stroke-linejoin="round"/>`).join('')+a.halls.map(([d,w])=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w+extra}" stroke-linecap="round"/>`).join('');
const outline=a=>`<g transform="translate(${a.at})" filter="url(#rough)">${paint(a,'#120d09',34)}</g>`;
const rim=a=>`<g transform="translate(${a.at})" filter="url(#rough)">${paint(a,tones[a.tone][2],12)}</g>`;
const area=a=>`<g transform="translate(${a.at})"><g filter="url(#stone-${a.tone})">${paint(a,tones[a.tone][1],0)}</g></g>`;
const stone=k=>`<filter id="stone-${k}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="20" result="s"/><feTurbulence type="fractalNoise" baseFrequency="${k==='grove'?'.022':'.035'}" numOctaves="5" seed="9" result="t"/><feDiffuseLighting in="t" surfaceScale="9" lighting-color="#fff" result="l"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting><feComposite in="s" in2="l" operator="arithmetic" k1="1.15" k2=".1" k3="0" k4="0" result="c"/><feGaussianBlur in="s" stdDeviation="15" result="b"/><feComposite in="c" in2="s" operator="in" result="p"/><feColorMatrix in="b" values="0 0 0 0 .05 0 0 0 0 .03 0 0 0 0 .02 0 0 0 -1.5 1.42" result="edge"/><feComposite in="edge" in2="s" operator="in" result="e2"/><feMerge><feMergeNode in="p"/><feMergeNode in="e2"/></feMerge></filter>`;
const trees=[[480,800,27],[560,860,20],[640,760,25],[130,1010,24],[110,1090,18],[250,1290,24],[620,1290,27],[700,1230,20],[560,1310,18],[790,1130,20],[470,905,17]];
const star=(x,y)=>`<path transform="translate(${x} ${y})" d="M0-22 6-7 22-6 10 5 14 21 0 12-14 21-10 5-22-6-6-7Z" fill="#dcb878" stroke="#15100b" stroke-width="4" stroke-linejoin="round" paint-order="stroke"/>`;
// [text lines, star x, star y, label side]
const marks=[
 [['Entrance'],150,1190,'below'],[['Impaan','the Imprisoner'],440,1165,'below'],[['Bonesnout','the Unbroken'],735,1045,'below'],
 [['Withermaw'],262,290,'below'],[['Unbound Spirit'],1620,735,'below'],[['Elder Shaman','Bloodmane'],1965,275,'below'],
[['Blackmaw Behemoth','& Clawbert'],2005,1125,'below'],[['Varrox','Bleakhoof'],1120,1225,'below'],[['Sparkling hole'],2030,1322,'left']
];
const label=([lines,x,y,side])=>{const w=Math.max(...lines.map(l=>l.length))*13.6+34,h=lines.length*29+16,cx=side==='left'?x-w/2-32:x,top=side==='below'?y+27:side==='above'?y-27-h:y-h/2;return star(x,y)+`<rect x="${cx-w/2}" y="${top}" width="${w}" height="${h}" rx="7" fill="#0c1014" fill-opacity=".94" stroke="#3a444c" stroke-width="2"/>`+lines.map((l,i)=>`<text x="${cx}" y="${top+31+i*29}" class="m">${l.replace('&','&amp;')}</text>`).join('')};
const route=d=>`<path d="${d}" fill="none" stroke="#0c1014" stroke-width="13" stroke-linecap="round" opacity=".75"/><path d="${d}" fill="none" stroke="#f0d39a" stroke-width="5" stroke-linecap="round" stroke-dasharray="15 13" marker-end="url(#a)"/>`;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><marker id="a" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#f0d39a"/></marker>
<filter id="rough" x="-25%" y="-25%" width="150%" height="150%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="20"/></filter><radialGradient id="pool"><stop stop-color="#5fc3cf"/><stop offset=".75" stop-color="#2d7f93"/><stop offset="1" stop-color="#1d5669"/></radialGradient><radialGradient id="magic"><stop stop-color="#d9a4ff" stop-opacity=".9"/><stop offset="1" stop-color="#7d3bd0" stop-opacity="0"/></radialGradient>${Object.keys(tones).map(stone).join('')}</defs>
${[outline,rim,area].map(f=>areas.map(f).join('')).join('')}
<g filter="url(#rough)"><path d="M170 850C190 770 300 760 370 800C420 850 400 940 330 960C250 980 160 930 170 850Z" fill="url(#pool)" stroke="#1a3d48" stroke-width="6"/><ellipse cx="168" cy="282" rx="38" ry="24" fill="url(#pool)"/><ellipse cx="1405" cy="1090" rx="92" ry="80" fill="url(#pool)"/><circle cx="2030" cy="1322" r="34" fill="url(#pool)"/>
<path d="M165 1165C230 1080 250 1000 400 985C560 975 640 1010 720 960C780 930 820 930 850 935M560 985C600 1060 640 1080 735 1080M400 985C330 1040 300 1110 340 1165" fill="none" stroke="#b08d57" stroke-width="26" stroke-opacity=".75" stroke-linecap="round" stroke-linejoin="round"/>
${trees.map(([x,y,s])=>`<circle cx="${x}" cy="${y}" r="${s}" fill="#7c3a22" stroke="#2a1a10" stroke-width="6"/><circle cx="${x-s*.2}" cy="${y-s*.25}" r="${s*.5}" fill="#a9552c"/>`).join('')}<g fill="none" stroke="#3b3a22" stroke-opacity=".75"><path d="M330 1180C320 1090 420 1050 500 1080C580 1110 580 1230 500 1260C420 1290 340 1260 330 1180Z" stroke-width="12"/><path d="M380 1175C380 1125 430 1105 475 1125C520 1150 515 1205 470 1220C420 1230 385 1215 380 1175Z" stroke-width="9"/></g></g>
<circle cx="1120" cy="1225" r="95" fill="url(#magic)"/><circle cx="1120" cy="1225" r="62" fill="none" stroke="#dcb3ff" stroke-width="4" stroke-dasharray="4 9"/>
<g transform="translate(850 935) rotate(-24)"><rect x="-10" y="-19" width="170" height="38" fill="#4c3420" stroke="#15100b" stroke-width="5"/>${Array.from({length:9},(_,i)=>`<path d="M${8+i*17}-17V17" stroke="#8a6338" stroke-width="7"/>`).join('')}</g>
${route('M400 830C480 740 590 640 655 535')}${route('M985 855C1040 790 1060 660 1085 535')}${route('M1985 1330C1800 1440 1620 1330 1480 1160')}
<text x="815" y="830" class="r">Suspended bridge</text><text x="2065" y="585" class="r">Flesh-Eating</text><text x="2065" y="614" class="r">Lasher</text><text x="1690" y="1440" class="r">Jump into the pool</text><text x="262" y="862" class="r w">Blackmaw</text><text x="262" y="890" class="r w">Stillwater</text><text x="455" y="1062" class="r">Defiled Peak</text><text x="735" y="1008" class="r">Bonesnout’s Thicket</text>
${marks.map(label).join('')}
${areas.map(a=>`<text x="${a.at[0]+a.label[0]}" y="${a.at[1]+a.label[1]}" class="t">${a.title}</text>`).join('')}</svg>`;
const html=`<style>${font('Outfit','public/fonts/outfit.woff2')}${font('DM Sans','public/fonts/dm-sans.woff2')}body{margin:0;background:transparent}svg{display:block}text{text-anchor:middle;paint-order:stroke}.m{font:600 24px 'DM Sans';fill:#f3efe7}.t{font:700 36px Outfit;fill:#f0d39a;stroke:#0c0907;stroke-width:9px;stroke-linejoin:round}.r{font:500 24px 'DM Sans';fill:#f6e8cb;stroke:#120d09;stroke-width:7px;stroke-linejoin:round}.w{fill:#d6f4f7}</style>${svg}`;
const browser=await chromium.launch(),page=await browser.newPage({viewport:{width:W,height:H}});
await page.setContent(html);await page.evaluate(()=>document.fonts.ready);
await page.screenshot({path:out,omitBackground:true});await browser.close();
