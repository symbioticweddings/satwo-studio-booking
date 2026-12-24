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
const request=$('request'),change=$('change');
async function authorize(){
  const {data,error}=await db.auth.getUser();
  if(error||!data?.user)throw Error('Sesi reset tidak sah.');
  const result=await db.rpc('get_studio_admin_access');
  if(result.error||result.data?.authorized!==true||!['owner','admin','shooter'].includes(result.data?.role))throw Error('Akses studio belum aktif. Hubungi Owner.');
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
    authorized=true;change.hidden=false;notice('');
  }catch(e){try{await db.auth.signOut({scope:'local'});}catch{}notice(e.message||'Pautan reset gagal.');request.hidden=false;}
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
change.addEventListener('submit',async e=>{
  e.preventDefault();if(busy||!authorized)return;
  if(Date.now()>deadline){authorized=false;change.hidden=true;request.hidden=false;notice('Sesi tamat. Minta pautan baharu.');try{await db.auth.signOut({scope:'local'});}catch{}return;}
  const password=$('password').value;
  if(password.length<12||password!==$('confirm').value){notice('Kata laluan mesti sama dan minimum 12 aksara.');return;}
  busy=true;$('save').disabled=true;notice('Menyimpan…');
  try{
    await authorize();
    const {error}=await db.auth.updateUser({password});
    if(error)throw Error('Kata laluan tidak dapat disimpan. Cuba kata laluan lain atau hubungi Owner.');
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
