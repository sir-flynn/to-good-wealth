import { K, OPENING } from '../kit/inks'
import { SPAN, TALL } from './fromAbove'
import { SIGN_ROWS } from './words'

export const HELP = `
float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){float z=floor(p.z);float f=fract(p.z);f=f*f*(3.-2.*f);return mix(n2(p.xy+z*37.7),n2(p.xy+z*37.7+37.7),f);}
float line(float d,float w,float a){return clamp((w-d)/a+.5,0.,1.);}
float edge(vec2 c,vec2 s){vec2 e=min(c,1.-c)*s;return min(e.x,e.y);}
vec2 plan(vec2 p){return p/${SPAN.toFixed(1)}+.5;}
// metres that whatever stands at a point has been lowered, falling off over so much ground around its block
float sunkAt(vec2 p,float soft){float s=0.;for(int i=0;i<uPits;i++){vec2 d=p-uPit[i].xy;vec2 q=abs(vec2(d.x*uPit[i].z-d.y*uPit[i].w,d.x*uPit[i].w+d.y*uPit[i].z))-uPitOf[i].xy;s=max(s,uPitOf[i].z*clamp(1.-max(q.x,q.y)/soft,0.,1.));}return s;}
// how high things stand there, but for what has been lowered
float topAt(vec2 p,float lod){vec4 m=textureLod(uMap,plan(p),lod)*${TALL.toFixed(1)};return uPits>0?max(min(m.r,m.b),m.r-sunkAt(p,1.5+exp2(lod)*.5)):m.r;}`

const is = (name: keyof typeof K) => `kind==${K[name]}`
const opens = (...names: (keyof typeof OPENING)[]) => `(${names.map((name) => `t==${OPENING[name]}`).join('||')})`

/**
 * What `COLOUR` may leave out with `discard`, so that something behind it shows through. How far away these are must not be laid down first:
 * see firstMaterial in material.ts. An opening counts only where it is a surface of its own, as one of the rows in a wall has no hole.
 */
export const HOLED = { kinds: ['leaf', 'clock'], openings: ['arched', 'round'] } as const satisfies { kinds: (keyof typeof K)[]; openings: (keyof typeof OPENING)[] }

/**
 * What each kind of surface looks like: \`col\`, \`tGlow\` for its own light, and \`tRough\`. vQ is metres across and up the surface, vD
 * the four numbers of its finish. Everything is drawn from a formula, so a town needs no pictures of its own.
 */
export const COLOUR = `
int kind=int(vInk.w*255.+.5);tGlow=vec3(0.);tRough=.86;
vec3 col=vInk.rgb;
// how fast things change from one pixel to the next is asked once, here: asked inside a branch, every branch would be worked out for every pixel
vec2 qw=fwidth(vQ);vec2 gx=dFdx(vL.xz)/${SPAN.toFixed(1)},gy=dFdy(vL.xz)/${SPAN.toFixed(1)};vec2 wx=dFdx(vQ),wy=dFdy(vQ);
float px=max(qw.x,qw.y);tFar=max(length(dFdx(vL)),length(dFdy(vL)));
bool wall=${is('plaster')}||${is('brick')}||${is('stone')}||${is('boards')};
int packed=int(vD.w+.5);bool dim=packed>=128;if(dim)packed-=128;
bool rows=wall&&packed>=16;
if(${is('plain')}){tRough=.7;}
else if(${is('plaster')}){ // stained under the eaves and at the foot
  float s=n2(vec2(vQ.x*1.3+vD.z*9.,vQ.y*.28))*.6+n2(vQ*.7+vD.z)*.4;col*=.88+.2*s;col*=mix(vec3(.82,.78,.82),vec3(1.),smoothstep(-.2,1.3,vQ.y+s*.7-.3));tRough=.94;}
else if(${is('brick')}){
  vec2 q=vQ/vec2(.46,.15);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=px/.15;float near=clamp(1.3-a*1.5,0.,1.);
  float j=max(line(min(c.y,1.-c.y),.07,a+.02),line(min(c.x,1.-c.x),.025,a*.33+.01));col*=mix(.93,.78+.42*h2(vec2(floor(q.x),r)),near);col=mix(col,vec3(.56,.47,.47),j*.55*near);col*=.88+.2*n2(vQ*.5);tRough=.93;}
else if(${is('stone')}){
  vec2 q=vQ/vec2(.85,.4);float r=floor(q.y);q.x+=.5*mod(r,2.)+h1(r)*.4;vec2 c=fract(q);float a=px/.4;float near=clamp(1.3-a*1.5,0.,1.);
  float j=max(line(min(c.y,1.-c.y),.05,a+.03),line(min(c.x,1.-c.x),.025,a*.5+.02));col*=mix(.95,.76+.44*h2(vec2(floor(q.x),r)),near);col*=1.-.38*j*near;col*=.84+.3*n2(vQ*.6);col*=mix(vec3(.5,.52,.5),vec3(1.),smoothstep(-.1,.9,vL.y+n2(vQ)*.3));tRough=.9;}
else if(${is('rock')}){float c=n3(vL*.9),q=n3(vL*3.1);col*=.55+.6*c+.35*(q-.4);col=mix(col*vec3(.45,.47,.45),col,smoothstep(-.1,.55,vL.y+c*.3));tRough=mix(.45,.95,smoothstep(0.,.5,vL.y));}
else if(${is('slate')}||${is('tile')}||${is('thatch')}){
  bool clay=${is('tile')},slates=${is('slate')};vec2 g=clay?vec2(.34,.42):slates?vec2(.36,.26):vec2(.09,.7);vec2 q=vQ/g;float r=floor(q.y);if(slates)q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=px/g.y,b=px/g.x;float near=clamp(1.35-a*1.2,0.,1.),nx=clamp(1.3-b*1.2,0.,1.);
  float t=h2(vec2(floor(q.x),r));col*=mix(1.,.76+.44*t,min(near,nx));col*=1.-.42*near*(1.-smoothstep(0.,.22+a,c.y));if(clay)col*=mix(.92,.68+.42*sin(c.x*3.14159),nx);
  float m=n2(vQ*.55+vD.x*7.);col*=.84+.3*m;col=mix(col,vec3(.24,.25,.17),.3*smoothstep(.62,.9,n2(vQ*1.1+vD.x*3.)));tRough=clay?.85:slates?.58:1.;}
else if(${is('boards')}){
  float w=!rows&&vD.x>0.?vD.x:.24;float q=(!rows&&vD.y>.5?vQ.x:vQ.y)/w;float a=px/w;float near=clamp(1.3-a*1.3,0.,1.);float c=fract(q);col*=mix(.9,.8+.3*h1(floor(q)+3.),near)*(1.-.5*near*line(min(c,1.-c),.07,a+.02));col*=.88+.2*n2(vec2(vQ.x*.6,vQ.y*3.));tRough=.85;}
else if(${is('paving')}){vec2 z=vQ/vec2(1.1,.8);z.x+=.5*mod(floor(z.y),2.);float j=line(edge(fract(z),vec2(1.1,.8)),.03,px+.02)*clamp(1.25-px*2.2,0.,1.);col*=(.84+.28*h2(floor(z)))*(1.-.35*j);tRough=.85;}
else if(${is('water')}){float w=n2(vL.xz*2.+uClock*.35)+n2(vL.xz*3.7-uClock*.27);col=mix(vec3(.05,.07,.13),vec3(.62,.5,.62),smoothstep(.4,1.7,w)*.3);tRough=.08;}
else if(${is('ground')}){ // meadow, lawn, bare earth, flagstones and setts, from the picture of the plan
  vec4 g=textureGrad(uPaint,plan(vL.xz),gx,gy);float near=clamp(1.25-px*2.2,0.,1.);float m=n2(vL.xz*.22),q=n2(vL.xz*1.7),w=n2(vL.xz*7.);
  // sand by the water, with tufts at its edge, and wet where the sea reaches it
  if(vD.x>0.){float y=vL.y+1.1*(m-.5)+.5*(q-.5)+.22*(w-.5)*near;float beach=smoothstep(1.2,.95,y);col=mix(col,vD.xyz*mix(.62,1.,smoothstep(.05,.45,vL.y+.3*(q-.5))),beach);}
  float steep=smoothstep(.8,.55,vNL.y);col*=.72+.36*m+.24*(q-.4)+.2*(w-.5)*near;
  float bloom=step(.93,h2(floor(vL.xz*2.2)))*step(.52,m)*near;col=mix(col,mix(vec3(.75,.7,.62),vec3(.72,.36,.5),step(.5,h1(floor(vL.x*.31)))),bloom*line(length(fract(vL.xz*2.2)-.5),.16,.1));
  vec3 rock=vec3(.4,.33,.36)*(.6+.55*n2(vec2(vL.x+vL.z,vL.y*2.2)*.9)+.2*(w-.5));col=mix(col,rock,steep);
  vec3 lawn=mix(vec3(.13,.24,.08),vec3(.19,.32,.115),step(.5,fract((vL.x+vL.z*.35)*.28)))*(.86+.25*w);col=mix(col,lawn,smoothstep(.42,.58,g.b)*(1.-steep));
  float soil=n2(vL.xz*vec2(.9,1.3));col=mix(col,vec3(.42,.31,.25)*(.72+.35*soil+.2*(w-.5)),smoothstep(.4+.12*(q-.5),.62+.12*(q-.5),g.a));
  {vec2 z=vL.xz/vec2(1.3,.95);z.x+=.5*mod(floor(z.y),2.);float j=line(edge(fract(z),vec2(1.3,.95)),.03,px+.02)*near;vec3 flag=vec3(.5,.41,.44)*(.82+.3*mix(.5,h2(floor(z)),near)+.12*(q-.5))*(1.-.4*j);col=mix(col,flag,smoothstep(.47,.53,g.g)*(1.-steep));}
  {vec2 z=vL.xz/vec2(.42,.27);z.x+=.5*mod(floor(z.y),2.);float nn=clamp(1.2-px*4.5,0.,1.);float j=line(edge(fract(z),vec2(.42,.27)),.03,px+.02)*nn;vec3 sett=vec3(.34,.275,.325)*(.84+.32*mix(.5,h2(floor(z)),nn)+.2*(q-.5))*(1.-.5*j);
   sett=mix(sett,vec3(.6,.5,.53),smoothstep(.5,.52,g.r)*smoothstep(.63,.59,g.r));col=mix(col,sett,smoothstep(.49,.51,g.r)*(1.-steep));}
  tRough=mix(.97,.72,smoothstep(.45,.55,g.r));}
else if(${is('leaf')}){ // clumps, gaps at the edge, and light through the crown
  vec3 q=vL*1.9+vD.x;float c=n3(q);float nr=clamp(1.4-tFar*5.,0.,1.);float fine=nr>0.?mix(.5,n3(q*3.4),nr):.5;float rim=abs(dot(normalize(vNormal),normalize(vViewPosition)));
  if(nr>.2&&rim<.34*smoothstep(.35,.75,fine*.6+c*.5))discard;col*=.66+.62*c+.8*(fine-.5);col*=mix(.6,1.14,smoothstep(-.7,.8,vNL.y));tRough=.9;}
else if(${is('bulb')}){tGlow=vec3(1.,.62,.28)*(vD.x>0.?vD.x:3.4)*uLamps;col=vec3(1.,.8,.6);}
else if(${is('sign')}){
  float i=vD.x;vec2 cell=vec2(.5,${(1 / SIGN_ROWS).toFixed(5)});vec2 z=(vec2(mod(i,2.),${SIGN_ROWS.toFixed(1)}-1.-floor(i*.5))+vQ)*cell;float k=textureGrad(uWords,z,wx*cell,wy*cell).r;vec2 e=min(vQ,1.-vQ);float trim=step(min(e.x*vD.y,e.y*vD.z),.05);
  float dark=step(.45,dot(vInk.rgb,vec3(.3,.5,.2)));col=mix(vInk.rgb,mix(vec3(.95,.86,.74),vec3(.14,.09,.16),dark),max(smoothstep(.3,.7,k),trim*.6));tGlow=col*.3*uLamps;tRough=.5;}
else if(${is('cloth')}){if(vD.x>0.)col=mix(col,vec3(.9,.82,.8),step(.5,fract(vQ.x/vD.x)));col*=.9+.15*n2(vQ*3.);tGlow=col*vD.y*uLamps;tRough=.95;}
else if(${is('glasshouse')}){
  float b=line(edge(fract(vQ/vec2(.8,1.1)),vec2(.8,1.1)),.05,px+.01);float g=n2(vL.xy*1.3+vL.z)*.6+n2(vL.zy*2.2)*.4;vec3 leafy=mix(vec3(.05,.1,.05),vec3(.22,.34,.14),g);col=mix(leafy,vec3(.86,.82,.84),b);tGlow=mix(vec3(1.,.72,.34)*(.2+.5*g),vec3(0.),b)*uLamps;tRough=.15;}
else if(${is('clock')}){ // always at ten to eight, or a little after when it runs late
  vec2 q=vQ*2.-1.;float d=length(q);if(d>1.)discard;float ang=atan(q.x,q.y);col=vec3(.95,.88,.8);float tick=step(.76,d)*step(d,.92)*step(abs(fract(ang/6.28318*12.+.5)-.5),.09)*smoothstep(.07,.03,px);
  vec2 A=vD.x>0.?vec2(.5,-.866):vec2(-.866,.5),B=vec2(-.8,-.36);float ha=line(length(q-A*clamp(dot(q,A),-.1,.72)),.045,px*2.),hb=line(length(q-B*clamp(dot(q,B)/.77,-.1,.5)),.06,px*2.);float dark=max(max(tick,max(ha,hb)),smoothstep(.93,.96,d));tGlow=vec3(1.,.72,.42)*.95*(1.-dark)*uLamps;col=mix(col,vec3(.1,.06,.12),dark);}
else if(${is('flowers')}){
  float c=h2(floor(vQ*7.)+vD.x),d=length(fract(vQ*7.)-.5);float nn=clamp(1.3-px*5.,0.,1.);vec3 leaf=vec3(.13,.2,.08)*(.6+.8*n2(vQ*6.));col=mix(leaf,vInk.rgb*(1.1+.6*c),mix(.45,step(.42,c)*line(d,.36,px*7.),nn));}
else if(${is('machines')}){ // vending machines: a lit front with rows of small bright things
  vec2 z=vec2(fract(vQ.x/vD.x)*vD.x,vQ.y);float n=floor(vQ.x/vD.x);float body=line(abs(z.x-vD.x*.5),vD.x*.44,px+.01);float pane=body*line(abs(z.x-vD.x*.42),vD.x*.27,px+.01)*line(abs(z.y-1.15),.55,px+.01);vec2 g=z/vec2(.11,.2);vec3 thing=.5+.5*cos(6.28*(h2(floor(g)+n*9.)+vec3(0.,.33,.6)));
  vec3 front=mix(vInk.rgb,.5+.5*cos(6.28*(h1(n+vD.z)+vec3(.05,.4,.62))),.55);col=mix(vec3(.1,.08,.12),front,body);tGlow=(mix(front*.25,mix(vec3(1.,.86,.66),thing,.6)*(.7+.6*step(.3,fract(g.y))),pane))*body*uLamps*1.2;tRough=.4;}

// ---------- windows, doors and shop fronts: one that is set on a wall, or one of the rows a wall has of its own
bool opened=${is('window')};vec2 s=vD.xy,w01=vQ;float number=vD.z;int t=packed;float cover=1.;
if(rows){
  t=packed-(packed/16)*16;vec2 cell=vQ/vD.xy;vec2 at=floor(cell);s=vec2(min(1.02,vD.x*.52),min(1.62,vD.y-1.2));if(t==${OPENING.office})s=vec2(vD.x*.66,vD.y-1.15);if(t==${OPENING.small})s=vec2(min(.8,vD.x*.5),.95);
  vec2 p=(cell-at)*vD.xy-vec2((vD.x-s.x)*.5,.95);w01=p/s;number=vD.z+at.x*1.37+at.y*4.19;float out1=max(max(-p.x,p.x-s.x),max(-p.y,p.y-s.y));
  opened=at.y>=0.&&at.y<float(packed/16)&&out1<px*.5;cover=clamp(.5-out1/px,0.,1.);if(px>.12)cover=min(cover,1.);
  if(!opened&&at.y>=0.&&at.y<float(packed/16)&&px<.3){float lip=line(abs(p.y+.06),.07,px)*step(-.1,p.x)*step(p.x,s.x+.1);col=mix(col,vec3(.8,.72,.72),lip*.8);}
}
if(opened){
  vec2 p=w01*s;float a=px+.004;if(!rows)a=max(qw.x*s.x,qw.y*s.y)+.004;float id=floor(number*32.+.5)/32.;float r=h1(id*7.13),r2=h1(id*3.7+2.),r3=h1(id*9.1+5.);
  bool always=${opens('shop', 'cafe', 'laundry', 'workshop')};float e=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y));float alight=step(r,(always?1.:.56)*(dim?.6:1.))*uLamps;vec3 frame=rows?mix(vec3(.86,.78,.76),vInk.rgb,.15):vInk.rgb;float shape=1.;
  if(${opens('arched')}){float y=p.y-(s.y-s.x*.5);float d=y>0.?length(vec2(p.x-s.x*.5,y)):abs(p.x-s.x*.5);e=min(s.x*.5-d,p.y);shape=step(0.,e);}
  if(${opens('round')}){e=s.x*.5-length(p-s*.5);shape=step(0.,e);}
  if(shape<.5&&!rows)discard;
  vec3 glass=mix(vec3(.035,.03,.06),vec3(.2,.16,.27),w01.y*(.5+.5*r3));vec3 room;float f=line(e,.07,a);float glare=0.;vec3 face;vec3 shine;float rough;
  if(${opens('door', 'plainDoor')}){ // with a light over it
    float top=t==${OPENING.door}?s.y-.55:s.y;vec2 c=vec2(abs(p.x-s.x*.5),p.y);float panel=line(abs(max(abs(c.x-s.x*.23)-s.x*.14,abs(fract(p.y/1.05)-.5)*1.05-.38)),.02,a);
    face=frame*(1.-.35*panel)*(.85+.25*w01.y)*(1.-.6*line(e,.03,a));shine=vec3(0.);if(p.y>top){float b=line(min(fract(w01.x*3.),1.-fract(w01.x*3.))*s.x/3.,.02,a);f=line(abs(p.y-top),.05,a);shine=vec3(1.,.55,.2)*1.5*alight*(1.-b)*(1.-f);face=mix(vec3(.1),frame,f);}
    if(length(vec2(p.x-s.x*.8,p.y-1.02))<.045)face=vec3(.7,.5,.2);rough=.45;}
  else if(t==${OPENING.shutter}){float b=fract(p.y/.24);face=frame*(.8+.25*b)*(1.-.5*line(e,.05,a));shine=vec3(0.);rough=.6;}
  else{
    vec2 n=${opens('sash', 'arched')}?vec2(2.,4.):${opens('casement')}?vec2(2.,3.):${opens('shop')}?vec2(max(1.,floor(s.x/1.2+.5)),1.):${opens('cafe')}?vec2(max(1.,floor(s.x/1.6+.5)),1.):${opens('laundry')}?vec2(max(1.,floor(s.x/.9+.5)),1.):${opens('workshop')}?vec2(max(1.,floor(s.x/.5+.5)),4.):${opens('office')}?vec2(max(2.,floor(s.x/.7+.5)),3.):vec2(2.,2.);
    vec2 c=fract(w01*n),d=min(c,1.-c)*s/n;bool big=${opens('shop', 'cafe', 'laundry')};float w=big?.03:.022;float bars=max(n.x>1.?line(d.x,w,a):0.,n.y>1.?line(d.y,w,a):0.);if(t==0)bars=max(bars,line(abs(p.y-s.y*.5),.045,a));if(t==1)bars=max(bars,line(abs(p.x-s.x*.5),.05,a));
    bars*=clamp(1.5-px*5.,.12,1.);f*=clamp(1.5-px*3.5,.25,1.);
    vec3 warm=mix(vec3(1.,.36,.09),vec3(1.,.54,.22),r3);
    if(big){ // a lit shop: a ceiling light, a back wall, goods on shelves
      bars=max(bars,line(abs(p.y-s.y+.5),.03,a));float up=w01.y;room=warm*(.45+.75*smoothstep(.1,.95,up));
      if(${opens('shop')}){float y=p.y/.42;vec2 g=vec2(p.x/.17,floor(y));float hh=h2(vec2(floor(g.x),g.y+id));float shelf=step(fract(y),.25+.5*hh)*step(p.y,1.5)*step(.18,hh);vec3 goods=.5+.5*cos(6.28*(h2(vec2(floor(g.x)*3.1,g.y+id*2.))+vec3(0.,.33,.6)));room=mix(room,room*mix(vec3(.25),goods,.6),shelf*.85);room*=1.-.5*step(fract(y),.07)*step(p.y,1.6);}
      if(${opens('cafe')}){float x=fract(p.x/1.5)-.5;float head=line(length(vec2(x*1.5,p.y-1.18))-.15,0.,a);float body=line(max(abs(x*1.5)-.24,abs(p.y-.72)-.34),0.,a);float who=step(.35,h1(floor(p.x/1.5)+id));room*=1.-.72*max(head,body)*who;vec2 l=vec2((fract(p.x/1.2)-.5)*1.2,p.y-s.y+.75);room+=vec3(1.,.8,.5)*2.4*line(length(l)-.1,0.,a+.02);room*=1.-.6*line(abs(l.x),.01,a)*step(0.,l.y);}
      if(${opens('laundry')}){vec2 l=vec2((fract(p.x/.78)-.5)*.78,mod(p.y-.08,.86)-.43);float on=step(p.y,1.8);float body=on*line(max(abs(l.x),abs(l.y))-.36,0.,a);float door=line(length(l)-.24,0.,a),hole=line(length(l)-.18,0.,a);vec3 m=vec3(.9,.84,.86)*(.6+.4*up);float turn=uClock*2.+floor(p.x/.78);vec3 suds=mix(vec3(.12,.16,.26),vec3(.75,.8,.95),n2(l*9.+vec2(cos(turn),sin(turn))*1.6));room=mix(room,m,body*.9);room=mix(room,vec3(.4,.38,.45),door*on);room=mix(room,suds,hole*on);}
      glare=.95;}
    else if(${opens('workshop', 'office')}){room=warm*(.35+.6*w01.y);if(t==${OPENING.office}){float x=fract(p.x/1.3+id)-.5;room*=1.-.6*max(line(length(vec2(x*1.3,p.y-.95))-.13,0.,a),line(max(abs(x*1.3)-.2,abs(p.y-.5)-.32),0.,a))*step(.45,h1(floor(p.x/1.3+id)));}glare=.8;}
    else{float drape=smoothstep(.62,.66,abs(w01.x-.5)*2.+.05*sin(w01.y*5.+r*9.))*step(.35,r2);float blind=step(1.-(r3<.35?.42:0.),w01.y);room=warm*(.42+.7*smoothstep(1.1,.15,distance(w01,vec2(.5,.45))));room*=mix(1.,.62+.18*sin(p.x*40.),drape);room=mix(room,vec3(1.,.66,.36)*.72,blind);glare=.8;glass=mix(glass,vec3(.42,.36,.42),max(drape*.5,blind*.6));}
    f=max(f,bars);float reveal=smoothstep(0.,.16,e)*(.6+.4*smoothstep(0.,.3,s.y-p.y));if(px>.12)reveal=max(reveal,.8);
    face=mix(glass,frame*(.92+.08*w01.y),f);shine=room*glare*alight*(1.-f)*reveal;face*=mix(1.,.3,alight*(1.-f));rough=mix(.12,.55,f);
  }
  cover*=shape;col=mix(col,face,cover);tGlow=mix(tGlow,shine,cover);tRough=mix(tRough,rough,cover);tPane=cover;
}
diffuseColor.rgb=col;`

/** Shade from the town itself: a short walk towards the light over the picture of heights, in STEPS steps; and lamplight on the ground. */
export const SHADE = `
{ vec3 n=normalize(vNL)*(gl_FrontFacing?1.:-1.);vec3 p=vL+n*.45;float s=1.;int kind=int(vInk.w*255.+.5);
#if STEPS > 0
  float t=.45;bool far=tFar>.2;float wall=1.-smoothstep(.3,.7,abs(n.y));
  for(int i=0;i<STEPS;i++){if(far&&i>4)break;vec3 q=p+uSun*t;float over=topAt(q.xz,clamp(log2(t*.4*GRAIN),.7*wall,4.2))-q.y;float edge=(.55+t*.17)*(1.+wall*.8);s=min(s,1.-smoothstep(-.35*edge,edge,over));t*=far?2.3:STRIDE;}
#endif
  tShade=s;
  vec2 z=vL.xz+n.xz*1.6;float lo=topAt(z,3.6+LEVEL),hi=topAt(z,5.2+LEVEL);float land=textureLod(uMap,plan(vL.xz),0.).b*${TALL.toFixed(1)};
  float shut=clamp((lo-vL.y)*.2,0.,1.)*.45+clamp((hi-vL.y)*.12,0.,1.)*.45;tAo=1.-shut*(kind==${K.slate}||kind==${K.tile}?.5:1.);
  vec4 here=textureLod(uMap,plan(vL.xz+n.xz*.8),max(0.,1.+LEVEL));float high=max(0.,vL.y-land);
  if(uPits>0)here.g*=1.-clamp(sunkAt(vL.xz,3.)*.12,0.,1.);float pool=here.g*exp(-high*.33)*mix(.55,1.,abs(n.y));if(kind!=${K.bulb}&&kind!=${K.clock}&&tPane<.5)tGlow+=diffuseColor.rgb*vec3(1.,.5,.18)*pool*4.6*uLamps; }`
