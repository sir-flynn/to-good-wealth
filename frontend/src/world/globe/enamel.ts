/** Metres from the middle of the Earth to the sea. */
export const EARTH = 6_384_000
/** Metres of rise for each metre of height while the globe is a made thing. */
export const RELIEF = 13

/**
 * The globe as a made thing, in GLSL: enamel sea, darker where it is deeper, and pale land with worked metal at the coasts and the heights.
 * The ball on the board and the planet the camera falls towards both use it, which is why the one can become the other unseen. Approved as it
 * is, so change neither without looking at the two laid over each other.
 */
export const ENAMEL = /* glsl */ `
  const float CLOUD=.5;
  float wetness(float mark){float k=clamp(fwidth(mark)*.9,.014,.13);return smoothstep(.75-k,.75+k,mark);}
  vec3 lin3(vec3 c){return pow(c,vec3(2.2));}
  vec3 enamel(vec3 a,float water,float steep,float wire,out float metal,out float rough){
    float l=dot(a,vec3(.3,.55,.15)),deep=smoothstep(.0,.17,l);
    vec3 sea=mix(vec3(.018,.008,.05),vec3(.105,.045,.205),deep);sea=mix(sea,vec3(.2,.1,.3),smoothstep(.10,.19,l));
    float ice=smoothstep(.35,.7,l);vec3 earth=mix(vec3(.50,.32,.40),vec3(.86,.66,.66),smoothstep(.02,.30,l));earth=mix(earth,vec3(.95,.86,.88),ice);
    float gold=smoothstep(.16,.6,steep)*(1.-ice);earth=mix(earth,vec3(.92,.55,.24),gold*.75);
    vec3 c=mix(earth,sea,water);c=mix(c,vec3(1.,.62,.28),wire);
    metal=max(wire,gold*.7*(1.-water));rough=mix(mix(.62,.3,gold),.2,water);rough=mix(rough,.28,wire);return c;}
  // brass lines let into the enamel every fifteen degrees
  float lines(vec2 uv,vec2 wx,vec2 wy){vec2 g=uv*vec2(24.,12.),w=(abs(vec2(wx.x,wx.y))+abs(vec2(wy.x,wy.y)))*vec2(24.,12.),k=abs(fract(g+.5)-.5)/max(w*1.1,vec2(.0045));float polar=smoothstep(.045,.09,min(uv.y,1.-uv.y));return max((1.-smoothstep(.4,1.,k.x))*polar,1.-smoothstep(.4,1.,k.y))*(1.-smoothstep(.05,.16,max(w.x,w.y)));}`
