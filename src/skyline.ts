// Small pixel print shared by the browser receipt and the indexed PNG renderer.
export const width = 238, height = 70;
export const inks = ['transparent', '#232321', '#838380', '#c3c3bf', '#e43728', '#a71a15', '#fffefa'];
export function skyline() {
  const pixels = new Uint8Array(width * height);
  function dot(x: number, y: number, ink = 1) {
    if (x >= 0 && x < width && y >= 0 && y < height) pixels[y * width + x] = ink;
  }
  function rect(x: number, y: number, w: number, h: number, ink = 1) {
    for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++) dot(i,j,ink);
  }
  function line(x: number, y: number, x2: number, y2: number, ink = 1) {
    const steps = Math.max(Math.abs(x-x2), Math.abs(y-y2), 1);
    for (let i=0; i<=steps; i++) dot(Math.round(x+(x2-x)*i/steps),Math.round(y+(y2-y)*i/steps),ink);
  }
  function circle(x: number,y: number,r: number,ink=1) {
    for (let i=0; i<r*8; i++) dot(x+Math.round(Math.cos(i*Math.PI/(r*4))*r),y+Math.round(Math.sin(i*Math.PI/(r*4))*r),ink);
  }
  // Clouds, gulls and distant rooftops
  for (const [x,y] of [[4,21],[72,13],[124,22],[211,11],[82,30]]) {
    rect(x,y,15,1,3); rect(x+5,y-2,14,2,3); rect(x+8,y-4,6,2,3); rect(x+16,y,7,1,3);
  }
  for (const [x,y] of [[103,9],[109,15],[119,6],[185,20],[28,14]]) {
    rect(x,y,2,1); dot(x+2,y+1); rect(x+3,y-1,2,1); dot(x+3,y);
  }
  for (let x=0; x<width; x+=6) {
    const y=34+((x*13)%11);
    rect(x,y,5,52-y,3); rect(x+1,y-2,2,2,3);
    for(let j=y+2; j<50; j+=3) rect(x+1,j,3,1,6);
  }
  // The Eye
  for (let i=0; i<16; i++) {
    const a=i*Math.PI/8;
    const x=161+Math.round(21*Math.cos(a)), y=32+Math.round(21*Math.sin(a));
    line(161,32,x,y,3); rect(x-1,y-1,3,3); dot(x,y,6);
  }
  circle(161,32,19,2); circle(161,32,21);
  for (const x of [152,153,168,169]) line(161,32,x,52);
  rect(159,30,5,5); dot(161,32,6);
  // The Shard and city
  for(let y=7; y<55; y++) {
    const w=Math.floor((y-7)/6);
    rect(203-w,y,w+1,1,y%3===0?2:1); rect(204,y,Math.ceil(w*.75),1,y%3===0?6:2);
    dot(202-w,y,2); dot(204,y,6);
  }
  for (const [x,y,w] of [[63,32,10],[78,39,7],[90,35,12],[129,37,9],[178,42,12],[187,30,9],[209,38,11],[222,27,11],[232,36,6]]) {
    rect(x,y,w,54-y); rect(x+2,y-2,w-4,2); rect(x,y+1,2,53-y,2);
    for(let j=y+2; j<51; j+=4) for(let k=x+1;k<x+w-1;k+=3) rect(k,j,1,2,6);
  }
  // Parliament
  for(let x=0; x<67; x+=7) {
    const y=x%2 ? 33:35;
    rect(x,y,7,55-y); rect(x+3,y-3,1,4); rect(x+2,y-1,3,1);
    rect(x,y+2,6,1,6);
    for(let i=x+1;i<x+6;i+=2) {
      rect(i,y+4,1,5,6); rect(i,y+10,1,5,6);
    }
    rect(x,y-8,1,10); rect(x-1,y-5,3,4);
  }
  for(const x of [10,29]) {
    rect(x,26,8,29); rect(x-1,26,10,2);
    for(let i=x;i<x+9;i+=4) rect(i,21,1,7);
    for(let i=x+1;i<x+8;i+=3) {
      rect(i,29,1,5,6); rect(i,36,1,6,6); rect(i,44,1,6,6);
    }
  }
  // Elizabeth Tower, clock face and spire
  rect(52,0,1,18); rect(51,5,3,4);
  for(let y=8; y<19; y++) {
    const w=Math.floor((y-8)/2);
    rect(52-w,y,2*w+1,1);
    if(w>1) dot(52-w+1,y,6);
  }
  rect(45,17,15,2); rect(46,19,13,35); rect(45,31,15,2);
  for(const x of [46,58]) rect(x,13,1,6);
  for(let r=1; r<=5; r+=.5) circle(52,25,Math.floor(r),6);
  rect(49,22,7,7,6); rect(47,25,11,1,6);
  for(const x of [47,49,52,55,57]) { rect(x,34,1,8,6); rect(x,43,1,8,6); }
  for (const [x,y] of [[52,20],[52,30],[47,25],[57,25]]) dot(x,y);
  line(52,25,52,22); line(52,25,55,26);
  // Lampposts and bridge
  for(let x=74;x<width;x+=72) {rect(x,39,1,15); rect(x-1,37,3,4); dot(x,36); dot(x,38,6);}
  rect(0,52,width,2,6); rect(0,54,width,5); rect(0,55,width,1,6);
  for(let x=4; x<width;x+=35) {
    rect(x,59,12,1); rect(x+2,60,8,2); rect(x+3,62,6,3);
    rect(x+1,64,10,1); rect(x+1,65,13,1,2);
    for(let k=0; k<3; k++) rect(x+4+k*2,59,1,4,6);
  }
  for(let x=0; x<width; x+=7) rect(x,60+(x*13%10),3+x%8,1,x%2?2:3);
  // Routemaster
  rect(91,34,40,18,4); rect(93,33,36,1,4); rect(90,36,1,15,5); rect(131,36,1,16,4);
  rect(91,50,41,2,5); rect(92,35,38,1,6);
  for(let i=93; i<128; i+=6) {
    rect(i,36,5,5); rect(i,36,1,4,6);
    rect(i,45,5,4); dot(i,45,6);
  }
  rect(97,42,22,2,6); rect(123,42,9,2); rect(126,45,4,6); dot(130,49,6);
  for(const x of [98,123]) { rect(x-2,50,5,4); rect(x-1,49,3,5); rect(x-1,51,3,2,6); dot(x,52); }
  return pixels;
}

function print() {
  const data=skyline();
  const paths=inks.map(()=>'');
  for(let i=0;i<data.length;) {
    const ink=data[i], x=i%width, y=Math.floor(i/width);
    let n=1;
    while(x+n<width && data[i+n]===ink) n++;
    if(ink) paths[ink]+=`M${x} ${y}h${n}v1h-${n}z`;
    i+=n;
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${paths.map((d,i)=>d?`<path fill="${inks[i]}" d="${d}"/>`:'').join('')}</svg>`;
  return 'data:image/svg+xml,'+encodeURIComponent(svg);
}
export const skylineUrl = print();
