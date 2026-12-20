import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
const PROJECT_URL='https://llqzgseaxhrgpihphhcq.supabase.co',PUBLIC_KEY='sb_publishable_gzfwRj5_LJn7PPUCCQsmLw_4z7tymZt';
const key='satwo-staff-setup-session-v1',marker=key+'-resume';
const params=new URLSearchParams(location.hash.slice(1));
const token=params.get('invite');
const accessToken=params.get('type')==='invite'?params.get('access_token'):null;
const refreshToken=params.get('type')==='invite'?params.get('refresh_token'):null;
const validToken=typeof token==='string'&&/^[A-Za-z0-9_-]{20,256}$/.test(token);
const validImplicit=!!(accessToken&&refreshToken&&accessToken.length<12000&&refreshToken.length<2000);
// Remove credentials before interacting with the page. Keep the onboarding session isolated from admin.
history.replaceState(null,'',location.pathname);
const $=id=>document.getElementById(id);
function notice(s){$('notice').textContent=s;}
if(validToken||validImplicit){sessionStorage.removeItem(marker);sessionStorage.removeItem(key);}
const db=createClient(PROJECT_URL,PUBLIC_KEY,{auth:{storage:sessionStorage,storageKey:key,persistSession:true,autoRefreshToken:false,detectSessionInUrl:false}});
const resumed=Number(sessionStorage.getItem(marker)||0)>Date.now();
let inviteReady=false,working=false,verified=false;
const setupDeadline=resumed?Number(sessionStorage.getItem(marker)):Date.now()+30*60*1000;
function clearSetup(){sessionStorage.removeItem(marker);sessionStorage.removeItem(key);}
function stop(s){notice(s);$('setup').hidden=true;}
if(validToken||validImplicit||resumed){
 inviteReady=true;$('setup').hidden=false;notice('Jemputan akan disahkan apabila anda mengaktifkan akaun.');
}else{clearSetup();stop('Pautan jemputan tidak sah atau telah tamat. Minta pautan baharu daripada Owner.');}
async function confirmInvite(){
 if(Date.now()>setupDeadline){clearSetup();stop('Sesi jemputan tamat. Hubungi Owner.');throw Error('Sesi jemputan tamat.');}
 if(verified)return;
 let result;
 if(validToken)result=await db.auth.verifyOtp({token_hash:token,type:'invite'});
 else if(validImplicit)result=await db.auth.setSession({access_token:accessToken,refresh_token:refreshToken});
 else if(resumed)result=await db.auth.getSession();
 else throw Error('Pautan jemputan tidak sah.');
 if(result.error||!result.data?.session)throw Error('Pautan jemputan tidak sah atau tamat. Hubungi Owner.');
 // Retain only the isolated setup session for retries / reloads in this tab, for at most 30 minutes.
 verified=true;sessionStorage.setItem(marker,String(setupDeadline));
}
$('setup').addEventListener('submit',async e=>{
 e.preventDefault();if(working||!inviteReady)return;
 const password=$('newPassword').value;
 if(password.length<12||password!==$('confirmPassword').value){notice('Kata laluan mesti sama dan minimum 12 aksara.');return;}
 working=true;$('savePassword').disabled=true;notice('Mengaktifkan akaun…');
 try{
  await confirmInvite();
  const {data:user,error:userError}=await db.auth.getUser();
  if(userError||!user?.user)throw Error('Sesi tidak disahkan. Hubungi Owner.');
  const {data:access,error:accessError}=await db.rpc('get_studio_admin_access');
  if(accessError||access?.authorized!==true||!['owner','admin','shooter'].includes(access?.role))throw Error('Akses studio belum aktif. Hubungi Owner dan cuba semula.');
  const {error}=await db.auth.updateUser({password});
  if(error)throw Error('Kata laluan tidak dapat disimpan. Cuba kata laluan lain atau hubungi Owner.');
  $('newPassword').value='';$('confirmPassword').value='';
  try{await db.auth.signOut({scope:'local'});}catch{}
  clearSetup();inviteReady=false;$('setup').hidden=true;$('heading').textContent='Akaun sedia digunakan';
  $('intro').textContent='Log masuk menggunakan e-mel dan kata laluan baharu. Pengesahan Authenticator diperlukan.';
  $('loginLink').textContent='Log masuk dashboard';notice('Kata laluan berjaya ditetapkan.');
 }catch(err){notice(err.message||'Pengaktifan gagal. Cuba semula.');}
 finally{working=false;$('savePassword').disabled=false;}
});
