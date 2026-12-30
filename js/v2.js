// Modul versi 2: skrip per adegan, visual, backsound, thumbnail, video AI
const blokV1=blok;
blok=function(h){
  const box=blokV1(h),area=el('div');
  const b=el('button','🎬 Skrip & Ide Visual',{type:'button'});
  b.onclick=async()=>{
    b.disabled=true;area.textContent='Menyusun skrip…';
    try{paket(area,h,(await api('paket',{id:h.hasil_id})).data);}
    catch(e){area.textContent=e.message;}
    b.disabled=false;
  };
  box.append(b,area);return box;
};
function paket(area,h,d){
  const teks=d.adegan.map(a=>`Detik ${a.detik}\nNaskah: ${a.naskah}\nVisual: ${a.visual}\nGambar/klip: ${a.klip}`).join('\n\n')+`\n\nBacksound: ${d.backsound}\nThumbnail: ${d.thumbnail}`;
  const salin=el('button','Salin skrip',{type:'button',className:'ghost'});
  salin.onclick=()=>run(async()=>{await navigator.clipboard.writeText(teks);salin.textContent='Tersalin';});
  const v=el('button','Buat Video AI (±10 detik)',{type:'button'}),hasilVideo=el('div');
  v.onclick=async()=>{
    if(!confirm('Pembuatan video memakai kuota berbayar. Lanjutkan?'))return;
    v.disabled=true;hasilVideo.textContent='Membuat video, mohon tunggu…';
    try{
      const src='data:video/mp4;base64,'+(await api('video',{id:h.hasil_id})).video;
      const film=el('video',null,{src,controls:true});film.style.maxWidth='100%';
      hasilVideo.replaceChildren(film,el('a','Unduh video',{href:src,download:'video.mp4'}));
    }catch(e){hasilVideo.textContent=e.message;v.disabled=false;}
  };
  area.replaceChildren(el('div',teks,{className:'blok'}),salin,' ',v,hasilVideo);
}
