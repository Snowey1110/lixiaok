// A stylized portrait built from a parametric surface. No camera, photos or tracking services.
window.LiAvatar = (() => {
  'use strict';
  const {sin,cos,abs,pow,exp,sqrt,max,min,PI,hypot} = Math;
  const clamp=(v,lo=0,hi=1)=>max(lo,min(hi,v));
  const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};
  const g=(v,w)=>exp(-v*v/(w*w));
  const gaussian=(x,y,w,h)=>g(x,w)*g(y,h);
  // Smooth cross-sections through the crown, temples, jaw and chin.
  const sections=[
    [0,.1,-3,-3],[2,10,7,-15],[6,18,20,-28],[13,25.5,30,-36],
    [22,30,34,-40],[36,32.2,37,-40],[45,32,38,-38],
    [54,31.5,36,-37],[63,32,36,-32],[70,31.5,36,-26],[78,30,36,-19],
    [84,28.5,36,-10],[90,24,35,2],[96,17,36,17],[99,10,34,23],[100,1,30,29]
  ];
  function profile(y,table=sections){
    let i=0;
    while(i<table.length-2 && table[i+1][0]<y)i++;
    const a=table[max(0,i-1)],b=table[i],c=table[i+1],d=table[min(table.length-1,i+2)];
    const span=c[0]-b[0],v=clamp((y-b[0])/span),u=1-v;
    return [1,2,3].map(j=>b[j]+(c[j]-b[j])*v*v*(3-2*v)+
      span*v*u*(u*(c[j]-a[j])/(c[0]-a[0])-v*(d[j]-b[j])/(d[0]-b[0])));
  }
  // Return local coordinates and reflectance for one sample of the portrait.
  function face(y,a,blink=0){
    const [r,f,b]=profile(y),c=cos(a),x=r*sin(a),w=abs(x);
    let z=(b+f)/2+(f-b)*.5*(c<0?c:pow(c,.81)),tone=.87;
    const side=smooth(.04,.56,c);
    if(side>0){
      const eye=w-14,ey=y-53.7+eye*.115;
      const lip=y-80.45-.8*g(w,2.2)+.64*g(w-4,2.8);
      const eyeLine=ey+1.5*g(eye,5.5)-1.6*blink;
      const brow=y-46.4+eye*.24-1.4*g(eye-8,4);
      const nose=6.05*gaussian(w,y-67,6.2,6.3)+
        4.9*gaussian(w,y-60,5.2,12)+3.0*gaussian(w-5.4,y-68.6,3.1,3.8)-
        1.15*gaussian(w-4.3,y-70.25,2.2,1.1);
      const orbit=-3.15*gaussian(eye,ey,10,6)+1.4*gaussian(eye,ey+7,11,3.1)+
        2.05*gaussian(eye,ey,6,2.9)-1.65*gaussian(eye,eyeLine,7,1.05);
      const mouth=1.6*gaussian(w,lip+1.65,10,2.3)+1.8*gaussian(w,lip-2.25,9,2.2)-
        1.42*gaussian(w,lip,11,.85)-1.25*gaussian(w,y-86.4,8,2);
      z+=side*(nose+orbit+mouth+2.4*gaussian(w-18,y-64,11,7)+
        1.05*gaussian(w,y-94,10,4)-.92*gaussian(w,y-75,1.6,4));
      tone*=1-side*(.95*gaussian(eye,brow,9.5,2.2)+.89*gaussian(eye,eyeLine,8.5,1.45)+
        .43*gaussian(eye,ey,2.5,2.3)*(1-blink)+.63*gaussian(w,lip,11,.93)+
        .71*gaussian(w-4.5,y-70,2.75,1.21));
      tone+=side*(1-blink)*(.64*gaussian(eye-2.9,ey+.15,2,1.25)+.95*gaussian(eye+.57,ey+.2,.69,.61));
    }
    const fringe=22+5*pow(sin(2.4*a-.54),2)+1.45*sin(a*19)+2.2*sin(a*7)+6*g(a+.6,.3)
      +smooth(.69,1.32,abs(a))*27+smooth(1.55,2.25,abs(a))*21;
    const hair=1-smooth(fringe-.7,fringe+.7,y);
    const flow=19*a+y*.35+3*sin(a*3+.13*y);
    const texture=.7*sin(flow)+.38*sin(flow*2.4)+.31*cos(5*a+y*.17);
    let yy=y;
    if(hair){
      const volume=hair*(2.6+texture*.95+2.75*g(y-12,12)+1.7*g(a+.6,.5)+2.8*g(a-.35,.9)*g(y-15,13));
      z+=volume*cos(a);yy-=hair*(6+.8*sin(2*a+.6)+texture*1.27)*clamp((42-y)/36);
      tone*=1-hair*(.60-.19*sin(flow));
      return [x+volume*sin(a)*clamp(y/4),yy,z,tone];
    }
    return [x,yy,z,tone];
  }
  const neckSections=[
    [67,19,11,-25],[85,21,15,-25],[103,20.8,19,-20],[111,23,18,-23],
    [116,29,21,-26],[124,50,26,-30],[134,77,32,-37],[153,93,38,-39]
  ];
  function shoulders(y,a){
    const [w,front,back]=profile(y,neckSections),c=cos(a),x=w*sin(a);
    const collar=99+14*max(c,0)-3*abs(sin(a));
    const cloth=smooth(collar-.75,collar+.75,y);
    const fold=g(y-collar-2,1.85)+.36*g(y-collar-5,1.6);
    const z=(front+back)*.5+(front-back)*.5*c+(fold*2+.85*sin(a*22+.1*y)*cloth)*c;
    const fade=smooth(84,96,y)*(1-smooth(118,152,y))*(1-smooth(45,90,abs(x)));
    return [x,y,z,fade*(.57+.43*fold-.13*cloth)];
  }
  function ear(y,a) {
    const l=(y-60)/11,r=sqrt(max(0,1-l*l));
    const z=sin(a)*6*r-4+l*2;
    const x=-30.4-r*(3.2+1.7*cos(a))+.9*cos(l*5);
    return [x,y,z,.54+.25*cos(3*a)];
  }

  function cloud(){
    let seed=7769;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const points=[];
    function sample(field,y,a){
      const [x,h,z,color]=field(y,a);
      if(color<.03)return;
      const A=field(y+.11,a),B=field(y,a+.0025);
      const ax=A[0]-x,ay=A[1]-h,az=A[2]-z,bx=B[0]-x,by=B[1]-h,bz=B[2]-z;
      const nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax;
      const norm=hypot(nx,ny,nz)||1;
      const close=field===face && abs(y-54)<6 && abs(x)<25 && cos(a)>.5;
      const alt=close?field(y,a,1):null;
      const scatter=field===shoulders?smooth(114,150,h)*11:smooth(-4,-36,z)*2.8+smooth(35,3,h)*1.45;
      points.push([x+(random()-.5)*scatter,h+(random()-.5)*scatter,z,
        nx/norm,ny/norm,nz/norm,color*(.73+random()*.49),random(),alt?alt[2]-z:0,
        alt?alt[3]-color:0,field===shoulders]);
    }
    for(let y=.2;y<99.95;y+=1.02){
      const step=.86/max(3,profile(y)[0]);
      for(let a=-2.81+step*(random()-.5);a<1.69;a+=step)
        sample(face,y+.22*(random()-.5),a+.0012*(random()-.5));
    }
    for(let y=49.5;y<70.5;y+=1.05)for(let a=-1.5;a<1.5;a+=.21)sample(ear,y,a);
    for(let y=75;y<151;y+=1.19){
      const step=1.14/profile(y,neckSections)[0];
      for(let a=-2.75+step*random();a<1.6;a+=step)sample(shoulders,y,a);
    }
    return points;
  }
  function portrait(canvas) {
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    const dots=cloud();
    const colors=Array.from({length:128},(_,i)=>{
      const n=i/127;
      return 'rgb('+Math.round(9+223*n**1.35)+','+Math.round(13+235*n)+','+Math.round(14+230*n**1.07)+')';
    });
    function paint(yaw,pitch,breathe,blink,focus) {
      const cy=cos(yaw),sy=sin(yaw),cp=cos(pitch),sp=sin(pitch);
      const scale=canvas.height/170;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(let i=0;i<dots.length;i++){
        const [x,y,z,nx,ny,nz,shade,noise,eyeDepth,eyeColor,body]=dots[i];
        const cosY=body?1:cy,sinY=body?0:sy;
        const front=-nx*sinY+nz*cosY;
        if(front<.015)continue;
        const light=nx*cosY+nz*sinY;
        const px=x*cosY+(z+blink*eyeDepth)*sinY;
        const dz=-x*sinY+z*cosY;
        const py=body?y-breathe*1.2:54+(y-54)*cp+(dz-4)*sp-.45*breathe;
        const rim=pow(1-front,2.9);
        const key=max(0,light*.64-ny*.61+front*.33);
        let amount=(.20+.80*key+.46*rim)*(shade+eyeColor*blink)+.38*rim;
        if(body)amount*=smooth(77,108,y)*(1-smooth(117,152,y));
        if(focus>0)amount*=1+.115*focus;
        if(amount<.055)continue;
        const size=scale*(.38+.28*amount+.16*noise);
        const offset=body?0:sy*2.5;
        ctx.fillStyle=colors[min(127,Math.floor(amount*121))];
        ctx.fillRect(canvas.width*.5+scale*(px-offset)-size*.5,scale*(py+12)-size*.5,size,size);
      }
    }
    return paint;
  }
  function create({stage,scene,question,motion}){
    const canvas=scene.querySelector('canvas');
    const paint=portrait(canvas);
    if(!paint)return;
    const home=1.12;
    let yaw=home,pitch=0,focus=0,aimX=0,aimY=0;
    let pointerTime=-Infinity,replyTime=-Infinity,inputTime=-Infinity;
    let visible=true,frame=0,lastFrame=0,nextBlink=performance.now()+3200;
    const blocked=()=>stage.dataset.tracking==='true'||scene.classList.contains('show-flip');
    function request(){
      if(!frame&&visible&&!document.hidden&&!motion.matches&&!blocked())
        frame=requestAnimationFrame(draw);
    }
    function draw(now){
      frame=0;
      if(motion.matches||document.hidden||!visible||blocked())return;
      const elapsed=now-lastFrame;
      const following=now-pointerTime<1700;
      const reading=stage.dataset.pending==='true'||now-inputTime<1200;
      const answering=now-replyTime<820;
      const nearBlink=now>nextBlink-120;
      const animated=following||reading||answering||nearBlink;
      if(elapsed<(animated?38:95)){request();return;}
      const blend=1-exp(-min(elapsed,100)/195);
      lastFrame=now;
      const pulse=answering?sin(PI*(now-replyTime)/820):0;
      const facing=home+(following?aimX*.20:0)-(reading ? .092:0);
      const look=(following?aimY*.065:0)+(reading ? .079:0)+pulse*.09;
      yaw+=(facing-yaw)*blend; pitch+=(look-pitch)*blend;
      focus+=((reading ? .55:0)+pulse*.35-focus)*blend;
      const blink=max(0,1-abs(now-nextBlink)/123);
      if(now>nextBlink+145)nextBlink=now+3600+Math.random()*2900;
      paint(yaw,pitch,sin(now*.00138)*.8,blink,focus);
      request();
    }
    function refresh(){
      cancelAnimationFrame(frame);frame=0;
      if(motion.matches)paint(home,0,0,0,0);
      else request();
    }
    function reset(){
      replyTime=inputTime=pointerTime=-Infinity;
      refresh();
    }
    // A small turn toward the visitor, with no cursor capture or page tracking.
    function follow(e){
      if(motion.matches||blocked()||!visible)return;
      const box=scene.getBoundingClientRect();
      const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height*.42;
      if(abs(dx)>420||abs(dy)>380)return;
      aimX=clamp(dx/180,-1,1);aimY=clamp(dy/170,-1,1);
      pointerTime=performance.now();request();
    }
    document.addEventListener('pointermove',follow,{passive:true});
    document.addEventListener('pointerdown',follow,{passive:true});
    question.addEventListener('input',()=>{inputTime=performance.now();request();});
    if(motion.addEventListener)motion.addEventListener('change',reset);
    else motion.addListener(reset);
    document.addEventListener('visibilitychange',reset);
    if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;refresh();
    }).observe(scene);
    const watch=new MutationObserver(refresh);
    watch.observe(stage,{attributes:true,attributeFilter:['data-tracking']});
    watch.observe(scene,{attributes:true,attributeFilter:['class']});
    paint(home,0,0,0,0);canvas.hidden=false;
    scene.classList.add('portrait-ready');
    request();
    return {reset,respond(){replyTime=performance.now();request();}};
  }
  return {create};
})();
