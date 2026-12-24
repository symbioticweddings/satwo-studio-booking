import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
const PROJECT_URL='https://llqzgseaxhrgpihphhcq.supabase.co';
const PUBLIC_KEY='sb_publishable_gzfwRj5_LJn7PPUCCQsmLw_4z7tymZt';
const REDIRECT='https://satwostudio.com/staff-recovery.html';
const $=id=>document.getElementById(id);
const notice=text=>{$('notice').textContent=text;};
const hash=new URLSearchParams(location.hash.slice(1));
const query=new URLSearchParams(location.search);
const at=hash.get('type')==='recovery'?hash.get('access_token'):null;
const rt=hash.get('type')==='recovery'?hash.get('refresh_token'):null;
const tokenPresent=!!(at&&rt&&at.length<12000&&rt.length<2000);
const invalidLink=hash.has('error')||query.has('error')||location.hash.length>0&&!tokenPresent;
// Do not retain email tokens in browser history or the normal admin session.
history.replaceState(null,'',location.pathname);
const db=createClient(PROJECT_URL,PUBLIC_KEY,{auth:{storageKey:'satwo-password-recovery-v1',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,flowType:'implicit'}});
let busy=false,authorized=false,deadline=0;
const request=$('request'),change=$('change'),mfa=$('verifyMfa');
let factors=[];
async function authorize(){
  const {data,error}=await db.auth.getUser();
  if(error||!data?.user)throw Error('Sesi reset tidak sah.');
  const result=await db.rpc('get_studio_admin_access');
  if(result.error||result.data?.authorized!==true||!['owner','admin','shooter'].includes(result.data?.role))throw Error('Akses studio belum aktif. Hubungi Owner.');
}
async function nextStep(){
  const {data,error}=await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error||!data?.currentLevel)throw Error('Pengesahan keselamatan tidak dapat disemak. Minta pautan baharu.');
  if(data.nextLevel==='aal2'&&data.currentLevel!=='aal2'){
    const listed=await db.auth.mfa.listFactors();
    if(listed.error)throw Error('Authenticator tidak dapat disemak. Hubungi Owner.');
    factors=(listed.data?.totp||[]).filter(f=>f.status==='verified');
    if(!factors.length)throw Error('Kaedah pengesahan berdaftar tidak disokong oleh halaman ini. Hubungi Owner.');
    $('factor').replaceChildren();
    for(const [i,f] of factors.entries()){
      const op=document.createElement('option');op.value=f.id;op.textContent=f.friendly_name||('Authenticator '+(i+1));$('factor').append(op);
    }
    $('factorLabel').hidden=factors.length<2;
    $('heading').textContent='Pengesahan keselamatan';
    $('intro').textContent='Sahkan Authenticator sebelum menukar kata laluan.';
    request.hidden=true;change.hidden=true;mfa.hidden=false;notice('');
    return;
  }
  $('heading').textContent='Tetapkan kata laluan baharu';
  $('intro').textContent='Cipta kata laluan baharu untuk akaun studio anda.';
  mfa.hidden=true;request.hidden=true;change.hidden=false;notice('');
}
async function expire(){
  authorized=false;factors=[];mfa.hidden=true;change.hidden=true;request.hidden=false;
  $('otp').value='';$('password').value='';$('confirm').value='';
  notice('Sesi tamat. Minta pautan reset baharu.');
  try{await db.auth.signOut({scope:'local'});}catch{}
}
async function init(){
  if(!tokenPresent){
    request.hidden=false;
    if(invalidLink)notice('Pautan tidak sah atau tamat. Minta pautan reset baharu.');
    return;
  }
  $('heading').textContent='Tetapkan kata laluan baharu';
  $('intro').textContent='Gunakan pautan reset untuk akaun studio anda.';
  notice('Menyemak pautan…');
  try{
    const result=await db.auth.setSession({access_token:at,refresh_token:rt});
    if(result.error||!result.data?.session)throw Error('Pautan reset tidak sah atau tamat.');
    await authorize();
    deadline=Date.now()+15*60*1000;
    authorized=true;await nextStep();
  }catch(e){authorized=false;mfa.hidden=true;change.hidden=true;try{await db.auth.signOut({scope:'local'});}catch{}notice(e.message||'Pautan reset gagal.');request.hidden=false;}
}
request.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  busy=true;$('send').disabled=true;notice('Menghantar permintaan…');
  try{
    const email=$('email').value.trim();
    const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:REDIRECT});
    if(error)throw Error('Permintaan belum berjaya. Tunggu sebentar dan cuba semula.');
    notice('Jika akaun berdaftar, semak Inbox atau Spam untuk pautan reset.');
  }catch(e){notice(e.message||'Permintaan gagal. Cuba semula.');}
  finally{busy=false;setTimeout(()=>{$('send').disabled=false;},60000);}
});
mfa.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!authorized||mfa.hidden)return;
  if(Date.now()>deadline){await expire();return;}
  const factorId=$('factor').value;
  const code=$('otp').value.trim();$('otp').value='';
  if(!factors.some(f=>f.id===factorId)||!/^[0-9]{6}$/.test(code)){notice('Masukkan kod Authenticator yang sah.');return;}
  busy=true;$('verify').disabled=true;notice('Mengesahkan Authenticator…');
  try{
    const {error}=await db.auth.mfa.challengeAndVerify({factorId,code});
    if(error)throw Error('Kod salah atau tamat tempoh. Cuba kod baharu.');
    const level=await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if(level.error||level.data?.currentLevel!=='aal2')throw Error('Pengesahan MFA belum berjaya. Cuba semula.');
    await authorize();
    await nextStep();
  }catch(e){notice(e.message||'Pengesahan gagal.');}
  finally{busy=false;$('verify').disabled=false;}
});
change.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!authorized||change.hidden)return;
  if(Date.now()>deadline){await expire();return;}
  const password=$('password').value;
  if(password.length<12||password!==$('confirm').value){notice('Kata laluan mesti sama dan minimum 12 aksara.');return;}
  busy=true;$('save').disabled=true;notice('Menyimpan…');
  try{
    await authorize();
    const level=await db.auth.mfa.getAuthenticatorAssuranceLevel();
    if(level.error||!level.data?.currentLevel)throw Error('Pengesahan keselamatan tidak dapat disemak.');
    if(level.data?.nextLevel==='aal2'&&level.data.currentLevel!=='aal2'){
      $('password').value='';$('confirm').value='';await nextStep();return;
    }
    const {error}=await db.auth.updateUser({password});
    if(error){
      const code=typeof error.code==='string'&&/^[a-z0-9_]{1,60}$/.test(error.code)?error.code:'unknown';
      if(code==='weak_password')throw Error('Kata laluan tidak memenuhi syarat keselamatan. Gunakan kata laluan lebih kuat.');
      if(code==='same_password')throw Error('Gunakan kata laluan yang berbeza daripada kata laluan lama.');
      if(code==='insufficient_aal'){
        $('password').value='';$('confirm').value='';await nextStep();notice('Pengesahan Authenticator diperlukan (insufficient_aal).');return;
      }
      throw Error('Kata laluan tidak dapat disimpan ('+code+'). Hubungi Owner jika masih gagal.');
    }
    $('password').value='';$('confirm').value='';
    authorized=false;change.hidden=true;
    $('heading').textContent='Kata laluan dikemas kini';
    $('intro').textContent='Log masuk semula dengan kata laluan baharu dan pengesahan Authenticator.';
    notice('Kata laluan berjaya disimpan.');
    try{await db.auth.signOut({scope:'local'});}catch{}
  }catch(e){notice(e.message||'Reset gagal.');}
  finally{busy=false;$('save').disabled=false;}
});
init();
