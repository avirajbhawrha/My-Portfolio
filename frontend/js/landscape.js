// Northern lights over a glacial lake. Cache the mountain and forest layers
// at display resolution so only the light, stars and ripples move each frame.
(() => {
  const canvas = document.querySelector("#terrain");
  const ctx = canvas.getContext("2d", {alpha:false});
  const hero = document.querySelector(".hero");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const {sin,cos,PI,abs,round,min,max,floor} = Math;
  const clamp = v=>min(1,max(0,v));
  const smooth = p=>p*p*(3-2*p);
  const layer = () => document.createElement("canvas");
  const sky = layer(), land = layer(), shore = layer(), lights = layer();
  let w,h,water,dark,mobile,seed,stars,time=0,frame,last=0,visible=true,offset=0,target=0;
  function random() {
    seed = seed*16807 % 2147483647;
    return seed/2147483647;
  }
  function gradient(c,top,bottom,colors){
    const g = c.createLinearGradient(0,top,0,bottom);
    colors.forEach(([p,color])=>g.addColorStop(p,color));
    return g;
  }
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function skyLayer(c){
    c.fillStyle=gradient(c,0,water,dark
      ? [[0,"#020d18"],[.22,"#052236"],[.57,"#064156"],[.81,"#0a6978"],[1,"#8bebd0"]]
      : [[0,"#8fdadd"],[.4,"#c7f9f1"],[1,"#fff3de"]]);
    c.fillRect(0,0,w,h);
    glow(c,w*.47,h*.79,h*.5,dark?"#61f8ca77":"#fffdee");
    stars=[];
    if(dark) {
      for(let i=0;i<w*h/1500;i++){
        const x=random()*w, y=random()*water*.87, r=(.35+random()**5*1.1)*min(1.5,w/680+.5);
        c.fillStyle="rgba(223,255,254,"+(.16+.65*random())+")";
        c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();
        if(i%19===0) stars.push({x,y,r,phase:random()*6});
      }
    }
    const radius=min(w*.024,h*.02);
    const mx=w*(mobile ? .89:.929),my=h*(mobile ? .083:.137);
    glow(c,mx,my,radius*3.6,dark?"#92f8ff42":"#fffde4cc");
    c.fillStyle=dark?"#defffa":"#fffdf4";
    c.beginPath();
    if(dark){
      c.arc(mx,my,radius,-1.56,1.11,true);
      c.quadraticCurveTo(mx-radius*1.08,my+radius*.22,mx,my-radius);
    } else c.arc(mx,my,radius,0,2*PI);
    c.fill();
  }

  // Each curtain is built from soft, overlapping shafts of varying height.
  function aurora(reveal,skyHeight){
    const c=lights.getContext("2d");
    const W=lights.width,H=lights.height;
    c.clearRect(0,0,W,H);
    c.globalCompositeOperation="lighter";
    const t=time*.38;
    for(let band=0;band<3;band++){
      const green=band===1;
      const beam=gradient(c,-1,.25,[
        [0,"#117cff00"],[.31,green?"#00d7c51a":"#147af52b"],
        [.64,green?"#00db827d":"#00afe187"],[.765,green?"#46ff97d9":"#22e1ffaf"],
        [.8,green?"#73ffbded":"#73ffffb9"],[.84,green?"#0ef78787":"#19ddfd69"],
        [1,"#0bc8b000"]]);
      c.fillStyle=beam;
      for(let x=0;x<W;x++){
        const u=x/W+offset*.026;
        const a=u*(mobile?5.3:9)+band*2.6+.34*sin(t+band);
        const fold=sin(a+.83*sin(1.91*a-t*.7)+.23*sin(4*a+t));
        const wave=sin(6*u-.9+t*.47);
        const base=[.185,.257,.48][band];
        const y=base+(mobile ? .53:1)*(.077*fold+.046*wave+.026*cos(22*u+band+t));
        const ray=.68+.105*sin(x*.173+sin(x*.085)*4+t)+.06*sin(x*.817+t)+.034*cos(x*2.75);
        const intensity=(.66+.34*cos(a*1.37+t))*(green?1.05:.68);
        const length=H*(.235+.09*sin(a+t*.3)+.1*ray);
        c.globalAlpha=clamp(intensity*ray);
        c.setTransform(1,0,-length*(mobile ? .10:.245+.12*sin(u*6+t*.2)),length,x,H*y);
        c.fillRect(0,-1,1.45,1.25);
      }
      c.resetTransform();
    }
    c.globalAlpha=1;
    // Sweep the light across the sky on the small glow layer, before compositing it.
    if(reveal<1){
      const edge=1.7*W*reveal;
      const mask=c.createLinearGradient(edge-.7*W,H*.17,edge,0);
      mask.addColorStop(0,"#fff");mask.addColorStop(1,"#fff0");
      c.globalCompositeOperation="destination-in";
      c.fillStyle=mask;c.fillRect(0,0,W,H);
    }
    ctx.globalCompositeOperation=dark?"lighter":"source-over";
    ctx.globalAlpha=dark ? .68:.19;
    ctx.drawImage(lights,0,0,w,skyHeight);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation="source-over";
  }

  // Midpoint displacement breaks each ridge into smaller crags.
  function ridge(points,roughness){
    const top = new Float32Array(w+1);
    function split(l,r){
      if(r-l<2)return;
      const m=(l+r)>>1;
      top[m]=(top[l]+top[r])*.5+(random()-.5)*roughness*(r-l)**.84;
      split(l,m);split(m,r);
    }
    let prev=0;
    for(const [u,v] of points){
      const x=round(u*w);top[x]=v*h;split(prev,x);prev=x;
    }
    return top;
  }
  // Interpolate a small noise tile to roughen the snow line and rocky faces.
  const noiseTile=new Float32Array(128*128);
  function noise(x,y){
    const l=floor(x),b=floor(y),u=x-l,v=y-b;
    const ix=l&127, next=(l+1)&127, row=(b&127)*128, below=((b+1)&127)*128;
    return (1-v)*((1-u)*noiseTile[row+ix]+u*noiseTile[row+next])+
      v*((1-u)*noiseTile[below+ix]+u*noiseTile[below+next]);
  }
  function mountains(c,points,distant){
    const top=ridge(points,distant ? .48:.38);
    const rock=dark?(distant?[29,83,99]:[9,39,55]):(distant?[109,166,176]:[50,101,124]);
    const snow=dark?(distant?[143,208,216]:[197,249,241]):[244,255,255];
    const y0=max(0,floor(Math.min(...points.map(p=>p[1]))*h-.09*h));
    const image=c.getImageData(0,y0,w,water-y0);
    const pixels=image.data;
    const at=x=>top[min(w,max(0,round(x)))];
    for(let y=y0;y<water;y++){
      for(let x=0;x<w;x++){
        if(y<top[x])continue;
        const d=y-top[x];
        const u=x-d*.25+sin(y*.13+x*.08)*2+sin(y*.29-x*.15);
        const jagged=(at(u+4)-at(u-4))*.089+(at(u+15)-at(u-15))*.018;
        const face=(at(u+38)-at(u-38))*.014;
        const light=clamp(.43+face*.72+jagged*.42);
        const grain=random()-.5;
        const scale=h/920;
        const rx=(x-.46*y)/scale, ry=y/scale;
        const ice=noise(rx*.07,ry*.034)+.62*noise(rx*.22,ry*.13)+.36*noise(rx*.57,ry*.35)+.28*grain;
        const line=(distant ? .82:.795)*h+min(w,h)*(.018*sin(u*.07)+.011*cos(u*.23));
        const frost=clamp(((line-y-d*.6)/scale+light*22+ice*61)*.09);
        const f=clamp(.015+light*.092+ice*.1+frost*clamp(.28+.52*light+ice*.35+grain*.12))*(1-clamp(d/h*4.75));
        const index=4*((y-y0)*w+x);
        for(let i=0;i<3;i++)pixels[index+i]=rock[i]+(snow[i]-rock[i])*f;
        pixels[index+3]=255;
      }
    }
    c.putImageData(image,0,y0);
  }

  function pine(c,x,y,size){
    const width=size*(.125+.06*random());
    c.fillRect(x-size*.012,y-size*.92,size*.024,size*.96);
    c.beginPath();c.moveTo(x,y-size);
    for(let i=1;i<=14;i++){
      const depth=i/15, b=y-size+depth*size*.87;
      const span=width*depth**.78*(.7+.37*random());
      c.lineTo(x-span,b);
      c.lineTo(x-span*.65,b-size*.017);
      c.lineTo(x-span*.76,b+size*.014);
      c.lineTo(x-span*.35,b-size*.009);
    }
    for(let i=14;i>=1;i--){
      const depth=i/15, b=y-size+depth*size*.87;
      const span=width*depth**.78*(.7+.37*random());
      c.lineTo(x+span*.32,b-size*.008);
      c.lineTo(x+span*.86,b+size*.012);
      c.lineTo(x+span*.65,b-size*.016);
      c.lineTo(x+span,b);
    }
    c.fill();
  }
  function forest(c,points,size,color){
    const top=ridge(points,.12);
    c.fillStyle=color;
    c.beginPath();c.moveTo(0,h);
    for(let x=0;x<w;x++)c.lineTo(x,top[x]);
    c.lineTo(w,h);c.fill();
    for(let x=0;x<w;x+=max(1,size*(.04+.11*random()))){
      const y=top[round(x)];
      pine(c,x,y+size*.08,size*(.22+random()*.79));
    }
  }
  function terrain(){
    const c=land.getContext("2d");
    mountains(c,[[0,.69],[.06,.61],[.16,.74],[.22,.71],[.31,.8],[.41,.66],[.51,.73],
      [.59,.665],[.71,.76],[.84,.67],[.88,.69],[.965,.585],[1,.66]],true);
    mountains(c,[[0,.672],[.12,.799],[.18,.756],[.29,.847],[.36,.739],[.39,.754],
      [.455,.611],[.475,.66],[.486,.65],[.565,.794],[.63,.76],[.67,.811],[.786,.693],
      [.835,.74],[.9,.648],[.97,.77],[1,.721]],false);
    c.fillStyle=gradient(c,.75*h,water,[[0,"#62cdd400"],[1,dark?"#5bc5bb91":"#dbffffcb"]]);
    c.fillRect(0,.75*h,w,water-.75*h);
    forest(c,[[0,.78],[.28,.863],[.48,.88],[.66,.845],[.77,.86],[1,.743]],h*.025,dark?"#113f4c":"#397e88");
    forest(c,[[0,.826],[.15,.84],[.34,.882],[.56,.894],[.7,.872],[.79,.886],[1,.805]],h*.033,dark?"#082b36":"#235461");
    const front=shore.getContext("2d");
    const edge=dark?"#04171f":"#153e4b";
    const near=dark?"#020d13":"#092d37";
    forest(front,[[0,.83],[.09,.9],[.27,.93],[.4,1.12],[.7,1.15],[.82,.94],[1,.85]],h*.062,edge);
    forest(front,[[0,.898],[.14,.97],[.25,1.15],[.75,1.15],[.88,.961],[1,.9]],h*.093,near);
    front.fillStyle=near;
    for(const [u,v,s] of [[.014,.93,.25],[.045,.96,.175],[.075,.967,.133],[.117,1,.16],
      [.15,1,.115],[.865,1,.13],[.91,.99,.19],[.938,.98,.13],[.978,.939,.245],[1,.935,.208]]){
      pine(front,u*w,v*h,s*h);
    }
  }
  function lake(){
    ctx.fillStyle=dark?"#0a3643":"#6ea6b3";
    ctx.fillRect(0,water,w,h-water);
    for(let j=0;j<h-water;j++){
      const depth=j/(h-water);
      const ripple=sin(j*3.7+time*1.6)+cos(j*.76-time*.85);
      const y=water-1-round(j*1.36+depth*ripple*3);
      ctx.globalAlpha=.82-depth*.35;
      ctx.drawImage(land,0,y,w,1,ripple*(1+6*depth),water+j,w,1);
      ctx.globalAlpha=.18+sin(j*1.7+time)*.07;
      ctx.fillStyle=dark?"#20d7bb":"#c1fbff";
      ctx.fillRect(w*(.47+.16*sin(j*5.2+time*.13)),water+j,w*(.027+.025*cos(j*3.3)),1);
    }
    ctx.globalAlpha=1;
    ctx.fillStyle=gradient(ctx,water,h,[[0,"#0d8e970f"],[1,dark?"#050f14bb":"#073a4659"]]);
    ctx.fillRect(0,water,w,h-water);
  }
  function draw(){
    // Use the terminal sequence's clock so a skip also finishes the landscape.
    const rise=document.documentElement.dataset.intro==="playing"
      ? canvas.getAnimations().find(a=>a.id==="aurora-rise") : null;
    const progress=rise?.effect.getComputedTiming().progress ?? 1;
    // Fit the shoreline to the opening viewport, then ease it down into the full hero.
    // Leave the stars and moon at their natural aspect ratio throughout.
    const dock=smooth(clamp((progress-.58)/.42));
    const initialScale=rise ? min(1,innerHeight/canvas.clientHeight) : 1;
    const scale=initialScale+(1-initialScale)*dock;
    const lift=(1-smooth(clamp((progress-.15)/.58)))*h;
    ctx.drawImage(sky,0,0);
    aurora(clamp((progress-.03)/.68),h*scale);
    ctx.fillStyle="#defffa";
    for(const star of stars){
      ctx.globalAlpha=.45+.4*sin(star.phase+time*1.5);
      const s=star.r+1;
      ctx.fillRect(star.x-s,star.y,2*s,1);
      ctx.fillRect(star.x,star.y-s,1,2*s);
    }
    ctx.globalAlpha=1;
    ctx.save();
    ctx.scale(1,scale);
    ctx.translate(0,lift*.074);
    ctx.drawImage(land,0,0);
    lake();
    ctx.translate(0,-lift*.074);
    ctx.drawImage(shore,0,lift*.21);
    if(lift>0){
      const tint=dark?"#020910":"#d8f4f3";
      ctx.fillStyle=gradient(ctx,h*.39,h,[[0,tint+"00"],[1,tint]]);
      ctx.globalAlpha=lift/h;
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  function fit(){
    if(!canvas.clientWidth || !canvas.clientHeight)return;
    const scale=min(devicePixelRatio,1.5,2100/canvas.clientWidth);
    mobile=canvas.clientWidth<=900;
    w=round(canvas.clientWidth*scale);h=round(canvas.clientHeight*scale);
    water=round(h*.897);
    dark=document.documentElement.dataset.theme==="dark";
    for(const el of [canvas,sky,land,shore]){el.width=w;el.height=h}
    lights.width=min(w,640);lights.height=min(h,360);
    seed=82431;
    skyLayer(sky.getContext("2d"));
    for(let i=0;i<noiseTile.length;i++)noiseTile[i]=random()*2-1;
    terrain();draw();
  }
  function tick(now){
    if(now-last>50 && w){
      time+=min(100,now-last)/1000;
      last=now;offset+=(target-offset)*.12;draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function play(){
    cancelAnimationFrame(frame);
    if(!visible || document.hidden || !w)return;
    if(reduced.matches){time=offset=0;draw();return}
    frame=requestAnimationFrame(tick);
  }
  hero.addEventListener("pointermove",e=>{if(e.pointerType==="mouse")target=e.clientX/innerWidth-.5});
  hero.addEventListener("pointerleave",()=>{target=0});
  new ResizeObserver(()=>{fit();play()}).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;play()}).observe(canvas);
  document.addEventListener("visibilitychange",play);
  window.addEventListener("colorchange",fit);
  reduced.addEventListener("change",play);
})();
