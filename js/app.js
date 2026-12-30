const $=s=>document.querySelector(s);
let S=JSON.parse(sessionStorage.s||'null'),data=[],timer;
function el(tag,text,props){const e=Object.assign(document.createElement(tag),props);if(text!=null)e.textContent=text;return e;}
function toast(m){$('#toast').textContent=m;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',5000);}
async function api(action,body={}){
  const r=await(await fetch(GAS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token:S&&S.token,...body})})).json();
  if(r.expired)keluar();
  if(!r.success)throw new Error(r.message);
  return r;
}
const run=async fn=>{try{await fn();}catch(e){toast(e.message);}};
function keluar(){sessionStorage.removeItem('s');location.reload();}
function masuk(){$('#login').hidden=true;$('#app').hidden=false;document.querySelectorAll('.adm').forEach(x=>x.hidden=S.peran!=='admin');buka('buat');}
function buka(v){
  document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==v);
  document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  run(async()=>{
    if(v==='riwayat'||v==='grafik'){data=(await api('list')).data;v==='grafik'?grafik():riwayat();}
    if(v==='users')await pengguna();
  });
}
function submit(form,fn){form.onsubmit=e=>{e.preventDefault();const b=form.querySelector('button'),t=b.textContent;b.disabled=true;b.textContent='Memproses…';run(fn).finally(()=>{b.disabled=false;b.textContent=t;});};}
function blok(h){
  const box=el('div');
  [['Judul','judul'],['Hook','hook'],[h.platform==='YouTube'?'Deskripsi':h.platform==='TikTok'?'Naskah':'Caption','isi'],['Hashtag','hashtag'],[h.platform==='YouTube'?'Poin naskah':'Ide story','ide_tambahan']].forEach(([label,k])=>{
    if(!h[k])return;
    const d=el('div',null,{className:'blok'}),c=el('button','Salin',{type:'button',className:'ghost'});
    c.onclick=()=>run(async()=>{await navigator.clipboard.writeText(h[k]);c.textContent='Tersalin';});
    d.append(el('b',label+' '),c,el('div',h[k]));box.append(d);
  });
  return box;
}
function hasil(list){
  $('#tabs').replaceChildren(...list.map((h,i)=>{const b=el('button',h.platform,{className:i?'ghost':''});b.onclick=()=>{[...$('#tabs').children].forEach(x=>x.className=x===b?'':'ghost');$('#hasil').replaceChildren(blok(h));};return b;}));
  $('#hasil').replaceChildren(blok(list[0]));
}
function aksi(label,fn,cls='ghost'){const b=el('button',label,{className:cls});b.onclick=()=>run(fn);return b;}
function riwayat(){
  const q=$('#cari').value.toLowerCase();
  const list=data.filter(h=>String(h.topik).toLowerCase().includes(q)&&(!$('#fp').value||h.platform===$('#fp').value)&&(!$('#fs').value||h.status_unggah===$('#fs').value)&&(!$('#ft').value||h.tanggal===$('#ft').value));
  $('#list').replaceChildren(...list.map(h=>{
    const done=h.status_unggah==='Sudah diunggah',c=el('div',null,{className:'card'}),d=el('details');
    d.append(el('summary','Lihat draf'),blok(h));
    c.append(el('b',h.topik),el('p',[h.tanggal,h.platform,h.pembuat].join(' · ')),el('span',h.status_unggah,{className:'badge'+(done?' ok':'')}),d,
      aksi(done?'Tandai belum':'Tandai sudah diunggah',async()=>{await api('status',{id:h.hasil_id,value:done?'Belum diunggah':'Sudah diunggah'});buka('riwayat');}));
    if(S.peran==='admin')c.append(' ',aksi('Hapus',async()=>{if(confirm('Hapus draf ini?')){await api('delete',{id:h.hasil_id});buka('riwayat');}},'danger'));
    return c;
  }));
  if(!list.length)$('#list').textContent='Belum ada konten.';
}
function grafik(){
  const n=['YouTube','Instagram','TikTok','Facebook'].map(p=>[p,data.filter(h=>h.platform===p).length]),max=Math.max(1,...n.map(x=>x[1]));
  $('#chart').replaceChildren(el('h2','Total: '+data.length),...n.flatMap(([p,j])=>{const b=el('div',null,{className:'bar'});b.style.width=j/max*100+'%';return[el('div',p+': '+j),b];}));
}
async function pengguna(){
  $('#ul').replaceChildren(...(await api('users')).data.map(u=>{
    const c=el('div',null,{className:'card'});
    c.append(el('b',u.nama),el('p',[u.email,u.peran,u.aktif?'Aktif':'Nonaktif'].join(' · ')),
      aksi('Atur ulang PIN',async()=>{const r=await api('resetPin',{id:u.user_id});alert('PIN baru: '+r.pin);}),' ',
      aksi(u.aktif?'Nonaktifkan':'Aktifkan',async()=>{await api('toggle',{id:u.user_id});await pengguna();}));
    return c;
  }));
}
submit($('#login'),async()=>{S=await api('login',Object.fromEntries(new FormData($('#login'))));sessionStorage.s=JSON.stringify(S);masuk();});
submit($('#gen'),async()=>{
  const d=Object.fromEntries(new FormData($('#gen'))),f=d.gambar;delete d.gambar;
  if(f&&f.size){
    if(f.size>5*1048576)throw new Error('Gambar maksimal 5 MB');
    const url=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f);});
    d.gambar={name:f.name,type:f.type,data:url.split(',')[1]};
  }
  $('#tabs').replaceChildren();$('#hasil').textContent='Sedang membuat draf…';
  try{hasil((await api('generate',{data:d})).data);toast('Draf tersimpan');}
  catch(e){$('#hasil').textContent=e.message+' Tekan "Buat Konten" untuk mencoba lagi.';throw e;}
});
submit($('#nu'),async()=>{const r=await api('addUser',{data:Object.fromEntries(new FormData($('#nu')))});alert('Catat PIN pengguna: '+r.pin);$('#nu').reset();await pengguna();});
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>buka(b.dataset.v));
['cari','fp','fs','ft'].forEach(i=>$('#'+i).oninput=riwayat);
$('#keluar').onclick=keluar;
if(S)masuk();
