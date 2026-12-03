import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
const db=createClient('https://llqzgseaxhrgpihphhcq.supabase.co','sb_publishable_gzfwRj5_LJn7PPUCCQsmLw_4z7tymZt',{auth:{persistSession:true,storageKey:"satwo-admin-session",autoRefreshToken:true,detectSessionInUrl:false}});
const $=id=>document.getElementById(id);let factorId=null,busy=false;
function show(id){$('sessionLoading').hidden=true;document.body.classList.toggle('dashboard',id==='ready');if(id==='ready'){navigate(0);$('logoutSlot').append($('logout'));}else{clearOverview();clearBookings();document.querySelector('main').insertBefore($('logout'),document.querySelector('footer'));}for(const x of ['login','mfa','ready'])$(x).hidden=x!==id;$('logout').hidden=id==='login';$('qr').hidden=true;$('otp').value='';}
function message(s){$('message').textContent=s;}
async function access(){const {data,error}=await db.rpc('get_studio_admin_access');if(error||data?.authorized!==true)throw Error('Akses admin tidak dibenarkan.');return data;}
async function reset(){await db.auth.signOut({scope:'local'});factorId=null;$('qr').removeAttribute('src');$('password').value='';show('login');}
async function run(fn){if(busy)return;busy=true;document.querySelectorAll('button').forEach(b=>b.disabled=true);message('');try{await fn();}catch(e){message(e.message||'Permintaan gagal. Sila cuba semula.');}finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}}
async function ready(){const a=await access();if(a.mfa_verified!==true)throw Error('MFA belum disahkan.');show('ready');$('qr').removeAttribute('src');$('role').textContent='Role: '+a.role;await loadOverview();}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error)throw Error('Log masuk gagal. Semak e-mel dan kata laluan.');try{await access();const {data,error}=await db.auth.mfa.listFactors();if(error)throw Error('Semakan MFA gagal.');const existing=data.totp.find(f=>f.status==='verified');show('mfa');if(existing){factorId=existing.id;$('instruction').textContent='Masukkan kod daripada aplikasi Authenticator.';}else{for(const f of data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){const r=await db.auth.mfa.unenroll({factorId:f.id});if(r.error)throw Error('Setup MFA lama tidak dapat dibersihkan.');}const r=await db.auth.mfa.enroll({factorType:'totp',issuer:"sa'two studio"});if(r.error)throw Error('Setup MFA gagal.');factorId=r.data.id;const qr=r.data.totp.qr_code;if(!qr.startsWith('data:image/svg+xml'))throw Error('Format QR tidak sah.');$('qr').src=qr;$('qr').hidden=false;$('instruction').textContent='Scan QR ini dengan Google Authenticator, kemudian masukkan kod enam digit.';}}catch(err){await reset();throw err;}});});
$('mfaForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!factorId)throw Error('Sila log masuk semula.');const code=$('otp').value.trim();$('otp').value='';const {error}=await db.auth.mfa.challengeAndVerify({factorId,code});if(error)throw Error('Kod tidak sah atau tamat tempoh. Cuba kod baharu.');try{await ready();}catch(err){await reset();throw err;}});});
$('logout').addEventListener('click',()=>run(async()=>{await reset();}));
db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){factorId=null;$('qr').removeAttribute('src');show('login');}});

const pages=['Dashboard','Tempahan','Jadual & Slot','Pembayaran','Shooter & Staff','Tempahan Frame','Voucher & Promosi','Laporan','Tetapan Studio'];
function navigate(i){$('pageTitle').textContent=i===0?'Selamat datang, Admin':pages[i];$('moduleTitle').textContent=pages[i];$('overview').hidden=i!==0;$('module').hidden=i<2;$('bookingsPanel').hidden=i!==1;if(i!==1)clearBookings();document.querySelectorAll('.nav').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.page)===i)));}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>run(async()=>{try{const a=await access();if(a.mfa_verified!==true)throw Error('MFA diperlukan.');navigate(Number(b.dataset.page));if(Number(b.dataset.page)===0)await loadOverview();if(Number(b.dataset.page)===1)await loadBookings(0);}catch(e){await reset();throw e;}})));

const money=v=>new Intl.NumberFormat('ms-MY',{style:'currency',currency:'MYR'}).format(Number(v));
function clearOverview(){document.querySelectorAll('.metrics strong').forEach(e=>e.textContent='—');document.querySelectorAll('#overview .empty').forEach(e=>e.textContent='Belum dimuatkan.');document.querySelectorAll('.metrics small').forEach(e=>e.textContent='Belum dimuatkan');$('bookingStatus').textContent='Public booking: belum disemak';$('loadStatus').textContent='Belum dimuatkan';}
function table(el,headers,rows){el.replaceChildren();if(!rows.length){el.textContent='Tiada rekod.';return;}const t=document.createElement('table');const head=t.createTHead().insertRow();for(const v of headers){const c=document.createElement('th');c.textContent=v;head.append(c);}const body=t.createTBody();for(const row of rows){const r=body.insertRow();for(const v of row)r.insertCell().textContent=String(v??'—');}el.append(t);}
async function loadOverview(){clearOverview();$('loadStatus').textContent='Memuatkan…';const {data,error}=await db.rpc('get_studio_dashboard');if(error||!data){$('loadStatus').textContent='Gagal memuatkan data. Pilih Dashboard untuk cuba semula.';return;}if($('ready').hidden)return;const values=[data.total,data.today,money(data.deposits),money(data.balance)];document.querySelectorAll('.metrics strong').forEach((e,i)=>e.textContent=values[i]);document.querySelectorAll('.metrics small').forEach((e,i)=>e.textContent=['Confirmed + completed','Tarikh sesi Malaysia','Deposit direkodkan','Confirmed + completed'][i]);$('bookingStatus').textContent='Public booking: '+(data.booking_enabled===true?'BUKA':data.booking_enabled===false?'TUTUP':'Tidak diketahui');$('loadStatus').textContent='Dikemas kini '+new Date().toLocaleTimeString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'});const [chart,recent]=document.querySelectorAll('.overview-left .empty');const schedule=$('todaySchedule');$('systemBooking').textContent=$('bookingStatus').textContent;chart.replaceChildren();const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 240');svg.setAttribute('role','img');svg.setAttribute('aria-label','Prestasi tempahan tujuh hari');const max=Math.max(4,...data.trend.map(x=>Number(x.count)));const step=Math.ceil(max/4);const ceiling=step*4;function shape(tag,attrs,label){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(label!==undefined)el.textContent=label;svg.append(el);return el;}for(let i=0;i<=4;i++){const y=190-i*40;shape('line',{x1:45,x2:610,y1:y,y2:y,stroke:'#e0ded2'});shape('text',{x:32,y:y+4,'text-anchor':'end',fill:'#777','font-size':12},i*step);}const pts=data.trend.map((x,i)=>[55+i*545/Math.max(1,data.trend.length-1),190-160*Number(x.count)/ceiling]);shape('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#686b50','stroke-width':3});pts.forEach(([x,y],i)=>{shape('circle',{cx:x,cy:y,r:4,fill:'#fcfbf7',stroke:'#686b50','stroke-width':2});shape('text',{x,y:215,'text-anchor':'middle',fill:'#555','font-size':12},data.trend[i].date.slice(5));});chart.append(svg);table(schedule,['Nama','Masa','Deco','Pax'],data.schedule.map(x=>[x.customer_name,timeLabel(x.slot_time),decoLabel(x.deco),x.pax]));table(recent,['No. tempahan','Nama','Jumlah','Status'],data.recent.map(x=>[shortRef(x.booking_ref),x.customer_name,money(x.total_amount),statusLabel(x.status)]));}

const shortRef=v=>String(v??'').slice(0,11);
const statusLabel=v=>({confirmed:'Disahkan',pending:'Menunggu',completed:'Selesai',cancelled:'Dibatalkan',expired:'Tamat tempoh'}[v]||v);
const decoLabel=v=>({klasik:'Klasik',minimal:'Minimal'}[v]||v);
function timeLabel(v){const [h,m]=String(v).split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'pagi':h===12?'tengah hari':h<19?'petang':'malam'}`;}
let page=0,total=0,activeFilters={};
function clearBookings(){$('bookingList').replaceChildren();if($('bookingDetail').open)$('bookingDetail').close();$('bookingDetail').replaceChildren();$('bookingDetail').hidden=true;$('bookingInfo').textContent='';page=0;total=0;}
const dateLabel=v=>String(v??'').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
function badgeStatus(v){const e=document.createElement('span');e.className='booking-badge status-'+(['confirmed','pending','completed','cancelled','expired'].includes(v)?v:'unknown');e.textContent=statusLabel(v);return e;}
function detail(b){const el=$('bookingDetail');el.replaceChildren();
const add=(tag,text,parent=el,cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e;};
const top=add('div','',el,'detail-top');const h=add('h2','Butiran '+shortRef(b.booking_ref),top);h.id='detailTitle';const close=add('button','Tutup',top,'secondary');close.type='button';close.onclick=()=>el.close();top.append(badgeStatus(b.status));
const section=(title,items)=>{const box=add('section','',el,'detail-section');add('h3',title,box);for(const [k,v] of items){const row=add('div','',box,'detail-row');add('span',k,row);add('strong',String(v??'—'),row);}return box;};
section('Maklumat pelanggan',[['No. penuh',b.booking_ref],['Nama',b.customer_name],['Telefon',b.phone],['E-mel',b.email],['Nota',b.notes]]);
b.slots.forEach((s,i)=>section('Slot '+(i+1),[['Tarikh',dateLabel(s.date)],['Masa',timeLabel(s.time)],['Dekorasi',decoLabel(s.deco)],['Pax',s.pax+' orang'],['Status',statusLabel(s.status)]]));
section('Ringkasan pembayaran',[['Jumlah tempahan',money(b.total_amount)],['Deposit diperlukan',money(b.deposit_amount)],['Jumlah dibayar',money(b.amount_paid)],[['cancelled','expired'].includes(b.status)?'Baki rekod (bukan tuntutan)':'Baki di studio',money(b.balance_amount)]]);
const actions=add('section','',el,'detail-section');
add('h3','Tindakan admin',actions);
const feedback=add('p','',actions);feedback.setAttribute('role','status');
let actionBusy=false;
async function perform(name,args){if(actionBusy||busy)return;actionBusy=true;busy=true;actions.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);feedback.textContent='Memproses…';try{const {data,error}=await db.rpc(name,args);if(error||data?.success!==true){feedback.textContent=error?.message||'Tindakan belum disahkan. Semak rekod sebelum cuba lagi.';return;}feedback.textContent='Berjaya direkodkan.';alert(name==='admin_record_balance_payment'?'Pembayaran berjaya direkodkan. Baki: '+money(data.balance_amount):name==='admin_edit_customer'?'Maklumat pelanggan berjaya dikemas kini.':'Sesi berjaya dikemas kini.');el.close();await loadBookings(page,true);}catch{feedback.textContent='Sambungan terganggu. Semak rekod sebelum mengulangi tindakan.';}finally{actionBusy=false;busy=false;actions.querySelectorAll('button,input,select').forEach(x=>x.disabled=false);}}
if(b.status==='confirmed'){const edit=add('button','Edit pelanggan',actions,'secondary');edit.type='button';const form=add('form','',actions,'payment-action');form.hidden=true;edit.onclick=()=>{form.hidden=!form.hidden;};for(const [label,value] of [['No. tempahan penuh',b.booking_ref],['Booking ID (UUID)',b.id]]){const l=add('label',label,form);const input=add('input','',l);input.type='text';input.value=value??'';input.readOnly=true;input.style.fontSize='12px';}const fields={};for(const [key,label,type,max] of [['customer_name','Nama','text',100],['phone','Telefon','tel',20],['email','E-mel','email',254],['notes','Nota','text',500]]){const l=add('label',label,form);const input=add('input','',l);input.type=type;input.maxLength=max;input.value=b[key]??'';input.required=key==='customer_name'||key==='phone';fields[key]=input;}const save=add('button','Simpan maklumat',form);save.type='submit';form.onsubmit=e=>{e.preventDefault();if(actionBusy||busy)return;if(!confirm('Simpan perubahan maklumat pelanggan?'))return;perform('admin_edit_customer',{p_booking_id:b.id,p_name:fields.customer_name.value,p_phone:fields.phone.value,p_email:fields.email.value,p_notes:fields.notes.value});};}
if(b.status==='confirmed'&&Number(b.balance_amount)>0){const form=add('form','',actions,'payment-action');const amount=add('input','',form);amount.type='number';amount.min='0.01';amount.max=String(b.balance_amount);amount.step='0.01';amount.value=Number(b.balance_amount).toFixed(2);amount.required=true;amount.setAttribute('aria-label','Jumlah bayaran RM');const method=add('select','',form);method.setAttribute('aria-label','Kaedah bayaran');for(const [v,t] of [['cash','Cash'],['qr','QR']]){const o=add('option',t,method);o.value=v;}const btn=add('button','Rekod bayaran',form);btn.type='submit';let key=crypto.randomUUID(),last='';form.onsubmit=e=>{e.preventDefault();if(actionBusy)return;const n=Number(amount.value);if(!Number.isFinite(n)||n<=0||n>Number(b.balance_amount))return;const signature=JSON.stringify([n,method.value]);if(last&&last!==signature){feedback.textContent='Semak semula rekod sebelum menukar bayaran selepas percubaan terdahulu.';return;}if(!confirm('Sahkan bayaran '+money(n)+' melalui '+method.value.toUpperCase()+' telah diterima?'))return;last=signature;perform('admin_record_balance_payment',{p_booking_id:b.id,p_amount:n,p_idempotency_key:key,p_payment_method:method.value,p_transaction_reference:null});};}
if(b.status==='confirmed'){b.slots.forEach((slot,i)=>{if(slot.status!=='confirmed')return;if(!slot.id){add('p','ID slot tidak diterima. Kemas kini SQL senarai tempahan dahulu.',actions);return;}const btn=add('button','Selesai Slot '+(i+1),actions,'secondary');btn.type='button';btn.onclick=()=>{if(confirm('Sahkan sesi Slot '+(i+1)+' telah selesai?'))perform('admin_complete_booking_slot',{p_slot_id:slot.id});};});}
const phone=String(b.phone??'').replace(/[\s()+-]/g,'').replace(/^0/,'60');if(/^601\d{8,9}$/.test(phone)){const link=add('a','Hubungi melalui WhatsApp',el,'whatsapp-link');link.href='https://wa.me/'+phone;link.target='_blank';link.rel='noopener noreferrer';}el.hidden=false;el.showModal();close.focus();}
$('bookingDetail').addEventListener('close',()=>{$('bookingDetail').hidden=true;$('bookingDetail').replaceChildren();});
$('resetFilters').addEventListener('click',()=>{$('filters').reset();run(()=>loadBookings(0));});
async function loadBookings(n,keepFilters=false){clearBookings();if(n===0&&!keepFilters)activeFilters={p_search:$('searchBooking').value.trim(),p_date:$('dateBooking').value||null,p_deco:$('decoBooking').value||null,p_status:$('statusBooking').value||null};$('bookingInfo').textContent='Memuatkan…';const {data,error}=await db.rpc('list_studio_bookings',{...activeFilters,p_page:n});if($('ready').hidden||$('bookingsPanel').hidden)return;if(error||!data){$('bookingInfo').textContent='Akses ditolak atau data gagal dimuatkan.';return;}page=n;total=data.total;$('bookingInfo').textContent=`${total} tempahan · Halaman ${page+1} daripada ${Math.max(1,Math.ceil(total/25))}`;table($('bookingList'),['No. tempahan','Nama','Telefon','Slot','Jumlah','Status','Butiran'],data.rows.map(b=>[shortRef(b.booking_ref),b.customer_name,b.phone,b.slots.map(s=>`${dateLabel(s.date)} · ${timeLabel(s.time)} · ${decoLabel(s.deco)} · ${s.pax} pax`).join(' / '),money(b.total_amount),statusLabel(b.status),'']));const rows=$('bookingList').querySelectorAll('tbody tr');rows.forEach((r,i)=>{const btn=document.createElement('button');btn.type='button';btn.textContent='Lihat';btn.addEventListener('click',()=>detail(data.rows[i]));r.lastElementChild.append(btn);r.cells[5].replaceChildren(badgeStatus(data.rows[i].status));});}
$('filters').addEventListener('submit',e=>{e.preventDefault();run(()=>loadBookings(0));});$('prevBooking').addEventListener('click',()=>{if(page>0)run(()=>loadBookings(page-1));});$('nextBooking').addEventListener('click',()=>{if((page+1)*25<total)run(()=>loadBookings(page+1));});

document.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>document.querySelector('.nav[data-page="'+b.dataset.jump+'"]').click()));


// Restore only a server-authorized, MFA-verified session.
const refreshButton=document.createElement('button');
refreshButton.type='button';refreshButton.className='secondary refresh-data';
refreshButton.textContent='↻ Refresh data';
$('role').before(refreshButton);
const refreshStatus=document.createElement('p');refreshStatus.className='refresh-status';refreshStatus.setAttribute('role','status');
$('pageTitle').parentElement.after(refreshStatus);
async function refreshData(){
 if(busy||$('ready').hidden||$('bookingDetail').open||document.hidden)return;
 if($('overview').hidden&&$('bookingsPanel').hidden)return;
 await run(async()=>{
  const a=await access();if(a.mfa_verified!==true){await reset();throw Error('Sila log masuk semula.');}
  if(!$('overview').hidden)await loadOverview();else await loadBookings(page,true);
  refreshStatus.textContent='Percubaan kemas kini terakhir: '+new Date().toLocaleTimeString('ms-MY',{timeZone:'Asia/Kuala_Lumpur'});
 });
}
refreshButton.addEventListener('click',refreshData);
setInterval(refreshData,60000);
run(async()=>{
 try {
 const {data,error}=await db.auth.getSession();
 if(error){show('login');message('Sesi tidak dapat dipulihkan. Sila log masuk semula.');return;}
 if(!data.session){show('login');return;}
 // Validate the restored session on the server before showing any admin data.
  const {data: userData,error: userError}=await db.auth.getUser();
  if(userError||!userData.user)throw Error('Sesi tidak dapat disahkan. Cuba reload semula atau log masuk semula.');
  const {data: aal,error: aalError}=await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if(aalError)throw Error('Semakan MFA gagal. Cuba reload semula.');
  if(aal.currentLevel!=='aal2'){
   await access();
   const {data: factors,error: factorError}=await db.auth.mfa.listFactors();
   const existing=factors?.totp?.find(f=>f.status==='verified');
   if(factorError||!existing)throw Error('Sila log masuk semula untuk pengesahan MFA.');
   factorId=existing.id;show('mfa');$('instruction').textContent='Masukkan kod daripada aplikasi Authenticator.';return;
  }
  await ready();
 }catch(e){show('login');throw e;}
});
