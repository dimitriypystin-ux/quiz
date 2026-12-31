'use strict';
const el=id=>document.getElementById(id);
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
let seed=889;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function svg(v,body){return '<svg aria-hidden="true" viewBox="'+v+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>'}
const star='<path d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12" fill="#ffda88"/>';
const flake=svg('-25 -25 50 50','<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">'+many(6,i=>'<path transform="rotate('+60*i+')" d="M0 0V-22M-6 -16L0 -10L6 -16"/>')+'</g>');
el('logo').innerHTML=flake;
function pine(x,y,s,c,ornaments=false){
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-54" stroke="#432f22" stroke-width="13"/>`+
  many(5,i=>{
    const w=104-i*15,h=-18-42*i;
    return `<g transform="translate(0 ${h})"><path d="M0 -97 Q-${w*.62} -29 -${w} 0 Q0 25 ${w} 0 Q${w*.62} -29 0 -97" fill="${c}"/>
    <path d="M0 -97Q-${w*.62} -31 -${w} 0 Q-${w*.5} 6 -4 -38 Q${w*.4} 0 ${w} 0 Q${w*.55} -30 0 -97" fill="#f3f5de" opacity="${ornaments?.85:.21}"/>
    ${ornaments?`<path d="M-${w*.78} -18 Q0 22 ${w*.78} -18" fill="none" stroke="#ffc65d" stroke-width="1.5"/>`+many(7,j=>`<circle cx="${(j-3)*w*.255}" cy="${2-2.2*(j-3)**2}" r="2.7" fill="#ffefaf"/>`)+many(3,j=>`<circle cx="${(j-1)*w*.46+5}" cy="${-28+(j%2)*14}" r="6.8" fill="${['#ec4f41','#ffc856','#b8282a'][(j+i)%3]}"/>`):''}</g>`
  })+(ornaments?'<path transform="translate(0 -277)" fill="#ffcf66" d="M0 -25 6 -7 25 -7 10 5 15 23 0 12 -15 23 -10 5 -25 -7 -6 -7Z"/>':'')+'</g>'
}
const snowman=`<g transform="translate(117 851) rotate(8)">
<g stroke="#5b3b28" stroke-width="7" stroke-linecap="round" fill="none"><path d="M39 -115l65 -63m-25 24 30 -3m-16 -12 1 -21M-39 -110l-66 -47m25 18 -6 -24"/></g>
<ellipse cy="-63" rx="78" ry="81" fill="url(#snow)"/><circle cy="-170" r="52" fill="url(#snow)"/>
<path d="M-42 -138Q-6 -106 44 -135L51 -116Q-8 -86 -53 -120Z" fill="#c13432"/>
<path d="M-35 -125Q-49 -101 -53 -58L-27 -53Q-27 -96 -14 -117" fill="#eb4d41"/>
<path d="M-52 -70l25 5M-50 -80l24 5" stroke="#ffcd75" stroke-width="4"/>
<g fill="#183036"><circle cx="-7" cy="-177" r="4.3"/><circle cx="30" cy="-179" r="4.3"/><circle cx="11" cy="-86" r="6"/><circle cx="14" cy="-56" r="6"/></g>
<path d="M11 -171L64 -164 12 -157Q5 -163 11 -171" fill="#ee882e"/><circle cx="-24" cy="-158" r="9" fill="#ffa48b" opacity=".7"/>
<path d="M-6 -153q14 14 29 1" stroke="#213337" stroke-width="3" fill="none" stroke-linecap="round"/>
<g transform="rotate(-17 0 -211)"><path d="M-49 -197Q-46 -273 28 -255L52 -241Q20 -235 45 -192Z" fill="#df3c36"/><circle cx="50" cy="-239" r="14" fill="#fff5db"/><rect x="-55" y="-211" width="104" height="22" rx="10" fill="#fff3d4"/></g></g>`;
function present(x,y,s,c,r,angle){
return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})"><path d="M0 -32C-53 -41 -23 -70 0 -32C21 -70 51 -43 0 -32" stroke="${r}" fill="none" stroke-width="6"/><rect x="-35" y="-29" width="70" height="58" rx="4" fill="${c}"/><rect x="-35" y="-20" width="70" height="7" fill="#541322" opacity=".2"/><rect x="-39" y="-32" width="78" height="15" rx="3" fill="${c}"/><rect x="-7" y="-32" width="14" height="61" fill="${r}"/></g>`
}
const gifts=svg('-122 -80 244 140',`<ellipse cy="41" rx="98" ry="9" fill="#031e1b" opacity=".35"/>`+present(-51,16,.85,'#85c5a5','#f8eaca',-10)+present(12,-2,1.32,'#ed5146','#ffce71',6)+present(66,22,.71,'#ffd472','#bf3530',-6)+many(7,i=>`<g transform="translate(${[-97,-67,-38,55,84,108,-20][i]} ${[2,-43,-18,-58,-31,9,-70][i]}) scale(${.4+rand()*.45})">${star}</g>`));
const bulbs=`<path d="M-4 -1Q100 44 260 30T530 42T800 34T1060 38T1330 30T1604 -1" stroke="#052321" stroke-width="4" fill="none"/>`;
const landscape=`<defs><radialGradient id="snow" cx=".68" cy=".2" r=".92"><stop stop-color="#fffdea"/><stop offset=".7" stop-color="#e0f1eb"/><stop offset="1" stop-color="#99c9ce"/></radialGradient><radialGradient id="light"><stop stop-color="#ffd582" stop-opacity=".65"/><stop offset="1" stop-color="#ffd582" stop-opacity="0"/></radialGradient></defs>
${many(125,i=>`<g transform="translate(${rand()*1600} ${rand()*770}) scale(${rand()*.51+.1})" opacity="${rand()*.7+.25}">${i%5?'<circle fill="#fff7d9" r="3"/>':star}</g>`)}
<path d="M0 580Q190 590 490 770T1050 740Q1450 495 1600 595V900H0" fill="#24605b" opacity=".55"/>
${many(37,i=>pine(i*46,805,rand()*.82+.32,'#164944'))}
<path d="M0 724Q340 858 1000 776T1600 745V900H0" fill="#8bbeba"/>
${many(22,i=>pine(i*78,863,rand()*.75+.29,'#093d36'))}
<path d="M0 775Q520 920 1600 765V900H0" fill="#b9d9cf"/>
${pine(-25,805,1.55,'#104137')}${pine(1520,820,1.56,'#105240',true)}${snowman}
${present(1400,828,1.15,'#cd4036','#ffcd72',-8)}${present(1489,833,1.4,'#ffcc6c','#e3453d',5)}${present(1579,850,1,'#e3453d','#fff3c9',-7)}
<path d="M0 840Q190 834 455 865T1000 878Q1350 832 1600 873V900H0" fill="#e1ede1"/>`;
el('land').innerHTML=svg('0 0 1600 900',landscape).replace('<svg','<svg preserveAspectRatio="none"')+
svg('0 0 1600 115','<defs><radialGradient id="glow"><stop stop-color="#ffd378" stop-opacity=".55"/><stop offset="1" stop-color="#ffe2a0" stop-opacity="0"/></radialGradient></defs>'+many(4,i=>`<g transform="translate(${i*400} -9)"><path d="M0 0Q200 95 400 0" fill="none" stroke="#061d18" stroke-width="3"/>`+many(10,j=>{let t=(j+.5)/10;return `<g transform="translate(${400*t} ${190*t*(1-t)}) rotate(${20-40*t})"><circle cy="13" r="26" fill="url(#glow)"/><rect x="-4" width="8" height="8" fill="#503c21"/><ellipse cy="14" rx="5" ry="8" fill="${['#ffdc86','#ff8d72','#fff3ba','#ffdf8a','#a7e7ce'][j%5]}"/></g>`})+'</g>'));
el('flakes').innerHTML=many(44,i=>`<i style="left:${rand()*100}%;width:${rand()*4+1}px;animation-delay:-${rand()*24}s;animation-duration:${rand()*15+10}s"></i>`);
function celebrate(){el('confetti').innerHTML=many(105,i=>`<i style="background:${['#f95145','#ffcf69','#7de0be','#fff6db'][i%4]};left:${rand()*100}%;animation-delay:${rand()*2}s;animation-duration:${2.5+rand()*2.2}s"></i>`)}

