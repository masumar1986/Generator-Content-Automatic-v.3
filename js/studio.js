// Studio Animasi: render video 3D di browser, tanpa layanan AI video
(()=>{
const nb=el('button','Studio Animasi');nb.dataset.v='studio';$('#keluar').before(nb);nb.onclick=()=>buka('studio');
const sec=el('section',null,{id:'studio',hidden:true});
sec.innerHTML=`<h1>Studio Animasi</h1><div class="grid"><div class="card">
<label>Gaya<select id="sg"><option value="mainan">3D Mainan<option value="ceria">3D Ceria</select></label>
<label>Latar<select id="sl"><option value="">Otomatis<option>taman<option>dapur<option>kantor<option>kelas</select></label>
<label>Naskah: satu baris = satu shot. A: atau B: untuk dialog, ! di akhir untuk sorotan, emoji di awal untuk benda<textarea id="sn" rows="9">Mau mulai menabung?
💰 A: Sisihkan dulu, baru belanja!
B: Sedikit demi sedikit, ya.</textarea></label>
<label>Musik milik sendiri (opsional)<input id="sm" type="file" accept="audio/*"></label>
<button id="sp">Pratinjau</button> <button id="sr">Rekam Video</button><p id="si" class="muted"></p></div>
<div class="card"><canvas id="sc" width="720" height="1280" style="width:100%;max-width:360px"></canvas></div></div>`;
$('main').append(sec);
const cari=(t,list,def)=>(list.find(([r])=>r.test(t))||[0,def])[1];
const M=(g,c,x=0,y=0,z=0)=>{const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m;};
const bola=(r,c,...p)=>M(new THREE.SphereGeometry(r,24,18),c,...p),kotak=(w,h,d,c,...p)=>M(new THREE.BoxGeometry(w,h,d),c,...p),tabung=(r,h,c,...p)=>M(new THREE.CylinderGeometry(r,r,h,14),c,...p);
function tokoh(baju,topi){
  const g=new THREE.Group(),kulit=0xeeb08a;
  g.add(tabung(.34,.8,baju,0,1,0),bola(.62,kulit,0,1.95,0),tabung(.4,.22,topi,0,2.55,0));
  [-1,1].forEach(s=>g.add(tabung(.11,.65,0x333a55,s*.17,.32,0),bola(.07,0x222222,s*.22,2.02,.58),bola(.09,0xf08080,s*.36,1.82,.49)));
  g.lengan=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.42,1.3,0);a.add(tabung(.09,.65,kulit,0,-.3,0));a.rotation.z=s*.3;g.add(a);return a;});
  g.mulut=bola(.09,0x7a2b2b,0,1.73,.6);g.add(g.mulut);return g;
}
function dunia(latar){
  const s=new THREE.Scene(),luar=latar==='taman';
  s.background=new THREE.Color(luar?0x41a2ec:{dapur:0xf6dfb8,kantor:0xcfe0f0,kelas:0xdcecc8}[latar]);
  const sun=new THREE.DirectionalLight(0xfff0d0,.75);sun.position.set(5,8,5);sun.castShadow=true;
  s.add(sun,new THREE.HemisphereLight(0xffffff,0x66774c,.65),kotak(40,.2,40,luar?0x589747:0xc99a6b,0,-.1,0));
  for(let i=0;i<7;i++){const x=(i-3)*2;
    if(luar)s.add(tabung(.15,1.6,0x7a5230,x,.8,-6-i%2),bola(.95,0x2f7d46,x,2.1,-6-i%2));
    else s.add(kotak(1.5,1+i%3*.6,.6,[0xc87156,0x4a7ab5,0xe0b060][i%3],x,.7,-5));}
  if(luar)s.add(kotak(2.4,2,1.5,0xf2e8d5,2.3,1,-4),kotak(2.8,.4,1.9,0xc87156,2.3,2.2,-4));
  if(latar==='kelas')s.add(kotak(5,2,.1,0x2f5d4a,0,2.6,-5.5));
  s.add(kotak(1.6,.12,.8,0xd9a760,0,.85,.9),tabung(.06,.85,0xd9a760,-.7,.42,.9),tabung(.06,.85,0xd9a760,.7,.42,.9));
  return s;
}
function benda(e){
  const c=el('canvas',null,{width:128,height:128}),x=c.getContext('2d');x.font='96px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,64,70);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c)}));s.scale.set(.7,.7,1);return s;
}
function baca(teks){
  const tema=teks.toLowerCase();
  const auto=cari(tema,[[/uang|tabung|hemat|belanja/,'💰'],[/masak|makan|resep/,'🍳'],[/belajar|buku|sekolah/,'📚'],[/tanam|bunga|kebun/,'🌱'],[/bebek/,'🦆'],[/kerja|bisnis|usaha/,'💻'],[/sehat|buah/,'🍎']],'✨');
  return teks.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{
    const em=(l.match(/^\p{Extended_Pictographic}\uFE0F?/u)||[''])[0];l=l.slice(em.length).trim();
    const who=(l.match(/^([AB]):/i)||[0,''])[1].toUpperCase();if(who)l=l.slice(2).trim();
    const sorot=l.endsWith('!');
    return {teks:who?'“'+l+'”':l,who,sorot,emoji:em||auto,dur:Math.min(5,Math.max(2,l.split(/\s+/).length*.4))};
  });
}
function bungkus(x,t){const out=[''];t.split(' ').forEach(w=>{const n=(out[out.length-1]+' '+w).trim();if(x.measureText(n).width>620&&out[out.length-1])out.push(w);else out[out.length-1]=n;});return out;}
let jalan=false;
async function putar(rekam){
  if(jalan)return;
  const shots=baca($('#sn').value);if(!shots.length)return toast('Isi naskah dulu');
  jalan=true;$('#sp').disabled=$('#sr').disabled=true;
  const gaya=$('#sg').value,out=$('#sc'),x=out.getContext('2d');
  const latar=$('#sl').value||cari($('#sn').value.toLowerCase(),[[/masak|makan|resep/,'dapur'],[/kerja|bisnis|kantor|uang/,'kantor'],[/belajar|sekolah|buku/,'kelas']],'taman');
  const gl=new THREE.WebGLRenderer({antialias:true});gl.setSize(720,1280,false);gl.shadowMap.enabled=true;
  const scene=dunia(latar),a=tokoh(0xf28c28,0xd9c08a),b=tokoh(0x2f7fd1,0x2b2b35),cam=new THREE.PerspectiveCamera(38,9/16,.1,80),obj={};
  a.position.x=-1;b.position.x=1;scene.add(a,b);
  const serpih=Array.from({length:24},()=>{const p=bola(.05,0xffd34d);p.visible=false;scene.add(p);return p;});
  let rec,audio,ac,url;const potong=[];
  try{
    if(rekam){
      const stream=out.captureStream(30),f=$('#sm').files[0];
      if(f){ac=new AudioContext();url=URL.createObjectURL(f);audio=new Audio(url);const d=ac.createMediaStreamDestination();ac.createMediaElementSource(audio).connect(d);stream.addTrack(d.stream.getAudioTracks()[0]);await audio.play();}
      const type=['video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
      rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:6e6});rec.ondataavailable=e=>potong.push(e.data);rec.start();
    }
    for(const [i,s] of shots.entries()){
      if(!obj[s.emoji]){obj[s.emoji]=benda(s.emoji);scene.add(obj[s.emoji]);}
      Object.values(obj).forEach(o=>o.visible=false);const o=obj[s.emoji];o.visible=true;
      const jenis=s.sorot?2:s.who?1:i%3;
      await new Promise(done=>{let mulai;const frame=now=>{
        mulai=mulai||now;const t=(now-mulai)/1000,k=Math.min(1,t/s.dur);
        o.position.set(0,1.25+Math.min(.2,t*.4),1);
        [a,b].forEach((c,n)=>{const bicara=s.who?s.who==='AB'[n]:n===0;c.mulut.scale.y=bicara?.4+Math.abs(Math.sin(t*11)):.3;c.lengan[n].rotation.z=(n?1:-1)*(bicara?1+Math.sin(t*4)*.3:.3);c.rotation.y=(n?-1:1)*.25;c.position.y=gaya==='ceria'?Math.abs(Math.sin(t*3))*.05:0;});
        const fokus=s.who==='B'?1:-1,d=1-k*.07;
        if(jenis===0){cam.position.set(0,2.4,9*d);cam.lookAt(0,1.4,0);}
        else if(jenis===1){cam.position.set(fokus*.4,2.1,6*d);cam.lookAt(fokus*.6,1.6,0);}
        else{cam.position.set(.3,3,4.2*d);cam.lookAt(0,1.2,.9);}
        serpih.forEach((p,n)=>{p.visible=gaya==='ceria'&&s.sorot&&t<.9;const r=t*1.8,g=n*2.4;p.position.set(Math.cos(g)*r,1.4+Math.sin(g)*r,1.1);});
        gl.render(scene,cam);x.drawImage(gl.domElement,0,0);
        const v=x.createRadialGradient(360,640,350,360,640,800);v.addColorStop(0,'#0000');v.addColorStop(1,'#0005');x.fillStyle=v;x.fillRect(0,0,720,1280);
        if(gaya==='mainan'&&s.sorot&&t>.4){
          const p=o.position.clone().project(cam),px=(p.x+1)*360,py=(1-p.y)*640;
          x.strokeStyle=x.fillStyle='#e11d2e';x.lineWidth=10;x.beginPath();x.arc(px,py,110,0,Math.PI*2*Math.min(1,(t-.4)/.3));x.stroke();
          x.beginPath();x.moveTo(px+220,py-200);x.lineTo(px+105,py-95);x.stroke();x.beginPath();x.moveTo(px+80,py-70);x.lineTo(px+150,py-90);x.lineTo(px+100,py-140);x.fill();
        }
        x.font='800 44px Inter,sans-serif';x.textAlign='center';x.lineJoin='round';x.lineWidth=9;x.strokeStyle='#000';
        x.fillStyle={A:'#bfe3ff',B:'#ffef9e'}[s.who]||'#fff';x.globalAlpha=Math.min(1,t/.15);
        bungkus(x,s.teks).forEach((l,n)=>{x.strokeText(l,360,900+n*56);x.fillText(l,360,900+n*56);});x.globalAlpha=1;
        k<1?requestAnimationFrame(frame):done();
      };requestAnimationFrame(frame);});
    }
    if(rec){
      await new Promise(ok=>{rec.onstop=ok;rec.stop();});
      const blob=new Blob(potong,{type:rec.mimeType}),ext=rec.mimeType.includes('mp4')?'mp4':'webm';
      $('#si').replaceChildren(el('a','Unduh video .'+ext,{href:URL.createObjectURL(blob),download:'animasi.'+ext}));
    }
  }catch(e){toast('Gagal merender: '+e.message);}
  finally{if(audio)audio.pause();if(ac)ac.close();if(url)URL.revokeObjectURL(url);gl.dispose();jalan=false;$('#sp').disabled=$('#sr').disabled=false;}
}
$('#sp').onclick=()=>putar(false);$('#sr').onclick=()=>putar(true);
const paketLama=paket;
paket=function(area,h,d){
  paketLama(area,h,d);
  const k=el('button','Jadikan Animasi',{type:'button'});
  k.onclick=()=>{$('#sn').value=d.adegan.flatMap(x=>String(x.naskah).split(/(?<=[.!?])\s+|\n/)).filter(Boolean).join('\n');buka('studio');};
  area.append(k);
};
})();
