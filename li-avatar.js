// Li's pixel puppet. Geometry uses the same 64-unit grid as the original sprite.
// Only the existing artwork is sampled. The renderer never reads or sends chat text.
window.LiAvatar = (() => {
  'use strict';
  const {sin, cos, PI, abs, round, min, max, hypot, atan2, acos} = Math;
  const clamp = (n, lo, hi) => min(hi,max(lo,n));
  const tau = PI * 2;
  const ink = '#141d26', mint = '#84efc1', gold = '#ffd48b', pink = '#ff8b9f';
  const skin = '#f3c6a1', shade = '#e2ab88', white = '#f6fbef';
  const actions = {
    wave:   [1500, 'Li waves hello.', '挥挥手'],
    jump:   [1080, 'Li leaps and lands.', '跳起来'],
    dance:  [3140, 'Li does a little dance.', '跳个舞'],
    heart:  [1640, 'Li sends a heart.', '送你一颗心'],
    five:   [1290, 'High five!', '击掌！'],
    robot:  [2760, 'Li launches a tiny robot.', '迷你机器人起飞了'],
    nap:    [4400, 'Li takes a power nap.', '打个盹'],
    cheer:  [1140, 'Li cheers.', '太棒了'],
    game:   [1630, 'Game time!', '游戏时间'],
    nod:    [740, 'Li nods.', '点头'],
    landing:[720, 'Li lands back on his feet.', '平稳落地']
  };
  // Whole phrases keep questions about dancing, coding, or robots in normal chat.
  const phrases = [
    ['wave',/^(?:wave(?: (?:at me|to me|hi|hello))?|say hi|挥(?:挥手|个手|手)|打个招呼)$/],
    ['jump',/^(?:jump(?: up| for me)?|hop|跳(?:一下|起来|一跳))$/],
    ['dance',/^(?:dance(?: for me| with me)?|do a (?:little )?dance|跳(?:个|支|一支)?舞)$/],
    ['heart',/^(?:send (?:me )?a heart|show (?:me )?a heart|heart|比(?:个)?心|送我一颗心)$/],
    ['five',/^(?:high[ -]?five(?: me)?|give me (?:a )?high five|击掌|击个掌)$/],
    ['robot',/^(?:show (?:me )?(?:your|the|a) (?:little |tiny )?robot|launch (?:the )?robot|召唤(?:小)?机器人|放出小机器人)$/],
    ['nap',/^(?:take a (?:power )?nap|go to sleep|nap|睡觉|睡一会儿?|打个盹)$/]
  ];
  function command(message) {
    const q=message.trim().normalize('NFKC').toLowerCase()
      .replace(/^(?:li[, ]+|(?:can|could|would) you |please |请(?:你)?|你可以|你能)/,'')
      .replace(/(?: please|吧|吗)?[.!?。]*$/,'').trim();
    if(/^\/(?:wave|dance|jump|heart|five|robot|nap)$/.test(q))return q.slice(1);
    return phrases.find(([key,pattern])=>pattern.test(q))?.[0];
  }
  const floats = {
    heart:['.pp..pp.','prrppppr','prwppppr','rppppppr','.rppppr.','..rppr..','...rr...'],
    note:['...gggg','...g..g','...g..g','...g.gg','.ggg.gg','.ggg...'],
    star:['...w...','...y...','..yyy..','wywwwyw','..yyy..','...y...','...w...'],
    z:['gggg','..g.','.g..','gggg'],
    bot:['....y....','....i....','.iiiiiii.','igggggggi','igiiiiigi','igimimigi','igiiiiigi','.igggggi.','..ii.ii..'],
    pad:['.ggg..ggg.','giiiggiipg','gwiigiiyig','giiiggiigg','ggg....ggg','gg......gg'],
    spark:['.g.','gwg','.g.']
  };
  const palette = {p:pink,r:'#df596e',w:white,g:mint,i:ink,y:gold,m:'#51d4e9'};

  // Keep the face, jacket, trousers and shoes recognizable at a one-pixel scale.
  // Head and torso move independently. The elbows and knees use two-bone joints.
  function renderer(canvas, image) {
    const ctx=canvas.getContext('2d');
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=64;
    const src=sheet.getContext('2d');
    src.imageSmoothingEnabled=false;
    src.drawImage(image,0,0,64,64);
    ctx.imageSmoothingEnabled=false;
    // Leave room above and beside Li for a leap, a raised arm and the little bot.
    ctx.setTransform(3,0,0,3,96,78);
    const snap=x=>round(x*3)/3;
    function rect(c,x,y,w=1,h=1){
      ctx.fillStyle=c;ctx.fillRect(snap(x),snap(y),w,h);
    }
    function tile(name,x,y,s=1,alpha=1){
      const rows=floats[name];
      ctx.save();ctx.globalAlpha*=clamp(alpha,0,1);
      const left=x-rows[0].length*s/2,top=y-rows.length*s/2;
      rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){
        if(row[i]!=='.')rect(palette[row[i]],left+i*s,top+j*s,s,s);
      }});
      ctx.restore();
    }
    function piece(x,y,w,h,dx=x,dy=y){
      ctx.drawImage(sheet,x,y,w,h,snap(dx),snap(dy),w,h);
    }
    function line(color,x,y,x1,y1,w) {
      const dx=x1-x,dy=y1-y,n=max(1,Math.ceil(max(abs(dx),abs(dy))));
      for(let i=0;i<=n;i++) rect(color,x+i*dx/n-w/2,y+i*dy/n-w/2,w,w);
    }
    function joint(x,y,tx,ty,length,bend){
      const angle=atan2(ty-y,tx-x)+bend*acos(clamp(hypot(tx-x,ty-y)/(2*length),0,1));
      return [x+length*cos(angle),y+length*sin(angle)];
    }
    function leg(side,hipX,hipY,x,y){
      const [kx,ky]=joint(hipX,hipY,x,y,5.5,-side);
      for(const [c,w] of [[ink,6],['#3b3c48',4.5]]){
        line(c,hipX,hipY,kx,ky,w);line(c,kx,ky,x,y,w);
      }
      line('#4c4a57',hipX+side,hipY,kx+side,ky,1);
      piece(side<0?25:32,54,7,5,x-3.5,y);
    }
    function arm(side,shoulderX,shoulderY,x,y,open){
      const up=y<shoulderY;
      const [ex,ey]=joint(shoulderX,shoulderY,x,y,5.7,up?side:-side);
      for(const [c,w] of [[ink,5.8],['#737f71',4.1]]){
        line(c,shoulderX,shoulderY,ex,ey,w);
        line(c,ex,ey,x,y,w);
      }
      line('#a2a696',shoulderX+side,shoulderY,ex+side,ey,1.35);
      line('#929888',ex+side,ey,x+side,y,1.2);
      const theta=atan2(y-ey,x-ex)-PI/2;
      ctx.save();ctx.translate(snap(x),snap(y));ctx.rotate(theta);
      rect(ink,-2.5,-1,5,4.8);rect('#41414c',-2.5,-1,5,1.4);
      rect(shade,-1.75,.5,3.5,2.7);rect(skin,-1,.7,2.4,2);
      if(open){
        rect(shade,side<0?-2.6:1.4,1.4,1.3,1.4);
        for(let i=0;i<3;i++) rect(skin,i*1.2-1.7,2,1,i===1?2.8:2.2);
      }
      ctx.restore();
    }
    function head(cx,cy,tilt,gx,gy,expression,blink,speak){
      ctx.save();ctx.translate(snap(cx),snap(cy));ctx.rotate(tilt);ctx.translate(-32,-24);
      piece(20,5,24,20);piece(28,25,8,1);
      // Replace the original neutral features with a tiny animated expression.
      rect(shade,29,23,6,2);rect(skin,30,23,4,2);
      for(const x of [28,34]){
        rect(shade,x,18,2,3);rect(skin,x,18,2,2);
        if(expression==='happy'){
          rect(ink,x,19,2,1);rect(ink,x-.55,20,.75,.75);rect(ink,x+1.8,20,.75,.75);
        }else if(blink){
          rect('#673f3a',x,20,2,1);
        }else{
          const ix=x+.25+gx*.8,iy=18.8+gy*.7;
          rect('#fff2da',x-.2,19,2.5,2);
          rect(ink,ix,iy,1.6,2.3);rect(white,ix,iy,.67,.68);
        }
        if(expression==='blush'||expression==='happy')rect('#ef947d',x+(x===28?-1.3:1.3),21.4,2.2,.85);
      }
      if(speak || expression==='wow'){
        rect('#804237',31,22.5,2,2);rect('#ff988a',31.35,23.8,1.3,.68);
      }else if(expression==='sleep'){
        rect('#a46559',31,23,2,.7);
      }else{
        rect('#a25d50',30,22.8,4,1);rect('#a25d50',31,23.8,2,.5);
        if(expression==='happy')rect(white,30.4,22.6,3.2,.8);
      }
      ctx.restore();
    }
    function laptop(cx,cy,beat){
      const x=cx-9,y=cy+5;
      rect('#131d26',x,y,18,10);rect('#617377',x+1,y+1,16,8);
      rect('#324249',x+1,y+2,16,7);
      rect(mint,x+6,y+3,1,1);rect(mint,x+7,y+4,1,1);rect(mint,x+6,y+5,1,1);
      rect(mint,x+9,y+5,3,1);rect('#a4b7b5',x-1,y+9,20,1);
      rect(beat?mint:'#629080',x+16,y+9,1,1);
    }
    function dust(p,side){
      if(p<0||p>1)return;
      for(let j=0;j<4;j++){
        const k=1+j*.26;
        rect(j%2?mint:gold,32+side*(5+k*p*10),58-sin(PI*p)*(j+1),1.7*(1-p),1.5*(1-p));
      }
    }
    return function render(t,pose,p,lookX,lookY,blink,drag,still){
      ctx.clearRect(-32,-26,128,96);
      const pulse=sin(PI*p), beat=sin(t*14)>0;
      const bob=sin(t*2.5)*.55, rock=sin(t*1.64);
      let hipX=32,hipY=43,lean=rock*.35,lift=0,dip=0,tilt=lookX*.064;
      let mood='smile',voice=false,gx=lookX,gy=lookY;
      let hL=[-3,10.5],hR=[3,10.5],open=false,spread=0,stepL=0,stepR=0;
      let airborne=0;
      const isJump=pose==='jump';
      if(isJump){
        const u=clamp((p-.16)/.58,0,1);
        airborne=4*u*(1-u);
        lift=airborne*17;
        dip=p<.16?3*sin(PI*p/.16):p>.74?2.8*sin((p-.74)/.26*PI):0;
        const s=airborne**.45;
        hL=[-3-5*s,10.5-18*s];hR=[3+5*s,10.5-18*s];
        spread=s*3.5;stepL=2.6*s;stepR=1.5*s;mood='happy';open=true;
      }else if(pose==='dance'){
        const phase=p*4*tau, swing=sin(phase),weight=min(1,6*p,6*(1-p));
        const s=weight*swing;
        hipX+=s*4;dip=weight*(1.4+1.35*cos(phase*2));
        lean=s*2.1;tilt=s*.19;stepL=max(0,s)*4;stepR=max(0,-s)*4;spread=weight*1.3;
        hL=[-7+3*cos(phase),1-9*s];hR=[7+3*cos(phase),1+9*s];
        mood='happy';open=true;
      }else if(pose==='wave'||pose==='five'){
        const high=pose==='five',wave=sin(p*tau*3.1);
        const w=still?1:min(1,p*8,(1-p)*7);
        hR=[3+(high?2:3+2.5*wave)*w,10.5-(high?20:17.7)*w];
        lean=-1.6*w;tilt=-.10*w;open=true;mood=high?'happy':'blush';
        if(high){hipY-=1.4*pulse;stepR=pulse*2;}
      }else if(pose==='heart'){
        mood='happy';tilt=-.13*pulse;dip=1.4*pulse;hL=[4,4];hR=[-4,4];
      }else if(pose==='robot'){
        gx=1;gy=-.8;tilt=-.04;hR=[10,1];open=true;
      }else if(pose==='nap'||pose==='sleep'){
        blink=true;mood='sleep';dip=1;gy=1;lean=-1.3;tilt=-.24;
        hL=[2.6,6];hR=[-3.5,6];
      }else if(pose==='grab'||pose==='landing'){
        const s=pose==='grab'?1:Math.exp(-5*p)*cos(10*p);
        hipX+=drag.x*s;lift=-drag.y*s;lean=1.4*s;tilt=clamp(drag.x*.013,-.30,.30)*s;
        hL=[-3-6*abs(s),10-12*abs(s)];hR=[3+6*abs(s),10-12*abs(s)];
        mood='wow';spread=abs(s)*3;
        if(pose==='landing')dip=2.2*sin(PI*clamp((p-.15)/.22,0,1));
      }else if(pose==='thinking'){
        gx=.8;gy=-1;tilt=-.09;hR=[-2,-4];hL=[1,9];
      }else if(pose==='typing'||pose==='game'){
        gx=0;gy=1;tilt=sin(t*4)*.04;dip=1;
        hL=[1.8,beat?5:6];hR=[-1.8,beat?6:5];mood=pose==='game'?'blush':'smile';
      }else if(pose==='cheer'){
        hL=[-6,-7];hR=[6,-7];open=true;mood='happy';dip=1.2+1.2*cos(4*PI*p);
      }else if(pose==='nod'){
        tilt=.09*pulse;dip=1.2*pulse;voice=p<.52&&beat;
      }else if(pose==='peek'){
        lean=gx*1.25;tilt=gx*.15;mood='blush';
      }
      const shoulderX=hipX+lean, shoulderY=hipY-12.5+bob;
      const headY=shoulderY-6+gy*.95+(pose==='nod'?1.6*pulse:0);
      const headX=shoulderX+gx*1.55;
      // Ease into poses and lower the arms before the next idle frame.
      if(!still && ['dance','five','heart','robot','game','cheer'].includes(pose)){
        const u=clamp(min(p,1-p)*11,0,1);
        const weight=u*u*(3-2*u);
        hL=[-3+(hL[0]+3)*weight,10.5+(hL[1]-10.5)*weight];
        hR=[3+(hR[0]-3)*weight,10.5+(hR[1]-10.5)*weight];
        tilt*=weight;lean*=weight;dip*=weight;
      }
      // A soft shadow stays on the ground. All other layers use the moving root.
      ctx.save();ctx.fillStyle='#7eecbc';ctx.globalAlpha=max(.07,.22-lift*.008);
      ctx.beginPath();ctx.ellipse(32,59,max(4,11-lift*.3),1.15,0,0,tau);ctx.fill();ctx.restore();
      for(const side of [-1,1]){
        if(isJump)dust((p-.74)/.26,side);
        if(pose==='landing')dust((p-.15)/.55,side);
      }
      ctx.save();ctx.translate(0,-snap(lift));
      for(const side of [-1,1]){
        leg(side,hipX+side*3.1,hipY+dip,32+side*(3.65+spread)+(pose==='grab'||pose==='landing'?hipX-32:0),
          54-(side<0?stepL:stepR));
      }
      ctx.translate(0,snap(dip));
      // The coat overlaps the legs. Move only the collar when breathing.
      rect('#2d303b',hipX-6,40,12,5);
      piece(25,34,13,10,hipX-7,34);
      piece(25,26,13,10,shoulderX-7,shoulderY-4.5);
      rect('#2d303b',shoulderX-4,24+bob,8,4);
      rect('#bd7837',shoulderX-1.5,27+bob,3,.9);
      head(headX,headY,tilt,gx,gy,mood,blink,voice);
      arm(-1,shoulderX-6,shoulderY,shoulderX-6+hL[0],shoulderY+hL[1],open&&hL[1]<6);
      arm(1,shoulderX+6,shoulderY,shoulderX+6+hR[0],shoulderY+hR[1],open);
      if(pose==='typing')laptop(shoulderX,shoulderY,beat);
      if(pose==='game')tile('pad',shoulderX,shoulderY+7,1.05);
      if(pose==='heart'){
        tile('heart',shoulderX,shoulderY+4,(.92+.12*sin(p*4*PI))*min(1,p*9,(1-p)*9));
        for(let j=0;j<3;j++){
          const u=clamp((p-j*.12)/.72,0,1);
          tile('heart',32+(j===0?-1:1)*(13+sin(u*PI)*4+j*1.5),28-u*29+j*4,.52+.22*sin(u*PI),min(u*8,1,(1-u)*4));
        }
      }
      if(pose==='robot'){
        const rise=still?1:min(1,p*5,(1-p)*5);
        const x=shoulderX+18+3*sin(p*PI),y=shoulderY-4-14*rise+1.3*sin(5*p*PI);
        tile('bot',x,y,1.13,rise);
        rect(mint,x-1,y+5.8,2,beat?2:1);
        if(rise>.8)tile('spark',x+7,y-5,1);
      }
      if(pose==='sleep'||pose==='nap'||pose==='thinking'){
        for(let i=0;i<3;i++){
          if(pose==='thinking')rect(mint,46+i*4,13-max(0,sin(t*5-i))*2,2.25,2.25);
          else tile('z',45+4*i,14-i*5+sin(t*2+i),.7+i*.16,.75+.25*sin(t*2-i));
        }
      }
      if(pose==='dance'){
        for(let i=0;i<4;i++){
          const u=(p*2+i*.25)%1;
          tile('note',32+(i%2?1:-1)*(20+u*8),33-32*u,.74+.34*u,sin(PI*u));
        }
      }
      if(pose==='wave'||pose==='five'){
        if(pose==='five')tile('star',shoulderX+13,shoulderY-15,1.3,pulse);
        for(let i=0;i<3;i++){
          const a=-.80+i*.60;
          line(mint,48+cos(a)*4,20+sin(a)*5,48+cos(a)*(6+pulse),20+sin(a)*(7+pulse),.95);
        }
      }
      if(isJump||pose==='cheer'||pose==='game'){
        for(let i=0;i<4;i++)
          tile(i<2?'star':'spark',32+(i%2?1:-1)*(16+5*pulse),i<2?13-6*p:33-13*p,.6+.3*pulse,pulse);
      }
      ctx.restore();
    };
  }

  function create({stage,scene,question,motion}) {
    const button=scene.querySelector('#meet-li');
    const canvas=button.querySelector('canvas');
    const hint=button.querySelector('.li-hint');
    const feedback=scene.querySelector('.li-feedback');
    const image=new Image();
    const cycle=['heart','jump','five','dance','robot','wave'];
    let render, raf=0, lastTick=0, lastInput=0, lastActive=performance.now();
    let gx=0,gy=0,aimX=0,aimY=0,over=false,press=null,drag={x:0,y:0};
    let effect='', started=0, until=0, taps=0, blinkAt=lastActive+2020;
    let visible=true;
    const blocked=()=>stage.dataset.tracking==='true' || !!scene.querySelector('.is-flipping');
    function schedule(){
      if(!raf&&render&&visible&&!document.hidden&&!blocked()&&!motion.matches)raf=requestAnimationFrame(draw);
    }
    function draw(now){
      raf=0;
      if(!visible||document.hidden||!render||blocked()||motion.matches)return;
      const delta=now-lastTick;
      if(delta<(effect||press||over||now-lastInput<1000?1000/40:1000/24)){schedule();return;}
      lastTick=now;
      if(effect && now>=until)clearEffect();
      const typing=question.value.length>0&&now-lastInput<1400;
      const pending=stage.dataset.pending==='true';
      const idle=now-lastActive;
      const pose=effect || (pending?'thinking':typing?'typing':over?'peek':idle>37000?'sleep':'idle');
      const p=effect?clamp((now-started)/(until-started),0,1):0;
      const blend=1-Math.exp(-delta/105);
      let tx=aimX,ty=aimY;
      if(idle>3600&&!over){
        tx=.5*sin(now/1780);ty=.17*cos(now/1520);
      }
      gx+=blend*(tx-gx);gy+=blend*(ty-gy);
      if(now-blinkAt>140)blinkAt=now+2400+Math.random()*3000;
      render(now/1000,pose,p,gx,gy,now>=blinkAt,drag,false);
      schedule();
    }
    function clearEffect(){
      effect='';delete stage.dataset.emote;
      feedback.textContent='';
    }
    function still(){
      if(render)render(0,effect||'idle',.47,0,0,false,drag,true);
    }
    function dismiss(){
      hint.hidden=true;
    }
    function play(key,announce=true,zh=false){
      if(!Object.hasOwn(actions,key)||blocked())return;
      lastActive=started=performance.now();lastInput=0;
      until=started+actions[key][0];effect=key;stage.dataset.emote=key;
      if(announce){
        dismiss();feedback.textContent=actions[key][zh?2:1];
      }
      if(motion.matches){
        still();
        setTimeout(()=>{if(performance.now()>=until){clearEffect();still();}},actions[key][0]+40);
      }else schedule();
    }
    function respond(topic,message){
      if(blocked()||press)return;
      const q=message.toLowerCase().trim();
      if(/^(?:thank(?:s| you)|ty\b|you rock|awesome|i love you|谢谢|太棒|厉害)/.test(q))play('heart',false);
      else if(/^(?:hi|hello|hey|howdy|你好|嗨)(?:\W|$)/.test(q))play('wave',false);
      else if(['games','hero','traversal','siege','pather','kapok','spring'].includes(topic))play('game',false);
      else if(['engineering','deployment','automate','copilot','poc'].includes(topic))play('robot',false);
      else if(['education','impact','career','transition'].includes(topic))play('cheer',false);
      else play('nod',false);
    }
    function reset(){
      if(press&&button.hasPointerCapture(press.id))button.releasePointerCapture(press.id);
      press=null;over=false;lastInput=0;lastActive=performance.now();
      aimX=aimY=gx=gy=0;clearEffect();dismiss();
      if(motion.matches)still();else schedule();
    }
    function onPref(){
      cancelAnimationFrame(raf);raf=0;reset();
    }
    function wake(){
      lastActive=performance.now();schedule();
    }
    function lookAt(e){
      if(motion.matches||blocked()||e.isPrimary===false)return;
      if(press&&e.pointerId===press.id){
        const dx=e.clientX-press.x,dy=e.clientY-press.y;
        if(press.moved||hypot(dx,dy)>6){
          if(!press.moved){
            press.moved=true;dismiss();clearEffect();effect='grab';stage.dataset.emote=effect;
            started=performance.now();until=Infinity;
          }
          drag={x:clamp(dx*press.scale,-25,25),y:clamp(dy*press.scale,-15,2)};
        }
      }
      if(e.pointerType!=='touch'){
        const box=button.getBoundingClientRect();
        aimX=clamp((e.clientX-box.left-box.width/2)/max(48,box.width*.8),-1,1);
        aimY=clamp((e.clientY-box.top-box.height*.28)/max(55,box.height*.9),-1,1);
      }
      wake();
    }
    let skipClick=false;
    function release(e){
      if(!press||e.pointerId!==press.id)return;
      const wasDragging=press.moved;press=null;
      if(wasDragging){
        skipClick=true;play('landing',false);
        setTimeout(()=>{skipClick=false;},300);
      }
    }
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary||motion.matches||blocked())return;
      skipClick=false;
      press={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,scale:64/scene.getBoundingClientRect().width};
      button.setPointerCapture(e.pointerId);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release);
    button.addEventListener('click',e=>{
      if(skipClick&&e.detail>0){skipClick=false;return;}
      play(cycle[taps++%cycle.length]);
    });
    button.addEventListener('pointerenter',()=>{over=true;wake();});
    button.addEventListener('pointerleave',()=>{over=false;wake();});
    button.addEventListener('focus',wake);
    document.addEventListener('pointermove',lookAt,{passive:true});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){cancelAnimationFrame(raf);raf=0;}
      else reset();
    });
    question.addEventListener('input',()=>{
      if(motion.matches||blocked())return;
      dismiss();wake();lastInput=lastActive;
      if(!press)clearEffect();
    });
    question.addEventListener('focus',()=>{
      if(!motion.matches){aimX=0;aimY=1;wake();}
    });
    motion.addEventListener?.('change',onPref);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;if(visible)schedule();
    }).observe(scene);
    new MutationObserver(()=>{
      if(blocked()){reset();return;}
      if(stage.dataset.pending==='true'){reset();return;}
      schedule();
    }).observe(stage,{attributes:true,attributeFilter:['data-tracking','data-pending','data-pose']});
    // A backflip hands the stage to the original avatar. Resume on animation end.
    new MutationObserver(schedule).observe(scene.querySelector('.avatar-flip'),{attributes:true,attributeFilter:['class']});
    image.onload=()=>{
      render=renderer(canvas,image);still();button.hidden=false;scene.classList.add('li-live');
      if(!motion.matches&&!blocked()&&!stage.dataset.pending&&!question.value)play('wave',false);
      schedule();
    };
    image.src=document.querySelector('#li-frame').getAttribute('href');
    return {play,respond,reset};
  }
  return {create,command};
})();
