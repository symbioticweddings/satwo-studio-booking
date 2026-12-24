import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
const db=createClient('https://llqzgseaxhrgpihphhcq.supabase.co','sb_publishable_gzfwRj5_LJn7PPUCCQsmLw_4z7tymZt',{auth:{persistSession:true,storageKey:"satwo-admin-session",autoRefreshToken:true,detectSessionInUrl:false}});
const $=id=>document.getElementById(id);let factorId=null,busy=false,activeRole=null;
const isOwner=()=>activeRole==='owner';
const isShooter=()=>activeRole==='shooter';
const isManager=()=>['owner','admin'].includes(activeRole);
const permittedPage=(role,page)=>['owner','admin'].includes(role)?Number.isInteger(page)&&page>=0&&page<=9:role==='shooter'&&[0,1,2,5].includes(page);
const defaultPage=()=>0;
const bookingRpcName=()=>isShooter()?'satwo_shooter_list_bookings':'list_studio_bookings_v2';
function applyRole(a){
    if(!['owner','admin','shooter'].includes(a?.role))throw Error('Invalid account role');
    if(activeRole!==a.role)clearOverview();
    activeRole=a.role;$('role').textContent='Role: '+a.role;
    document.querySelectorAll('.nav').forEach(b=>{b.hidden=!permittedPage(a.role,Number(b.dataset.page));b.style.display=b.hidden?'none':'';});
    const archive=$('archiveFilter');archive.disabled=isShooter();if(isShooter())archive.checked=false;const label=archive.closest('label');if(label){label.hidden=isShooter();label.style.display=isShooter()?'none':'';}
    $('searchBooking').placeholder=isShooter()?(adminLanguage==='en'?'Booking ID / name':'No. tempahan / nama'):tr('Nama, telefon, no. tempahan');
    $('bookingStatus').hidden=isShooter();
    $('managerOverview').hidden=isShooter();
    $('shooterOverview').hidden=!isShooter();
    $('shooterOverview').replaceChildren();
}

const navKey='satwo-admin-navigation-v1';
function readNav(){try{const v=JSON.parse(sessionStorage.getItem(navKey)||'null');if(v&&Number.isInteger(v.page)&&v.page>=0&&v.page<=9)return {page:v.page,sub:v.page===8&&['general','appearance','backdrops','language','pricing','whatsapp','terms','booking','users'].includes(v.sub)?v.sub:'',backdrop:v.page===8&&v.sub==='backdrops'?v.backdrop:null};}catch{}return {page:0,sub:''};}
function saveNav(page,sub='',backdrop=null){try{sessionStorage.setItem(navKey,JSON.stringify({page,sub,backdrop}));}catch{}}
function clearNav(){try{sessionStorage.removeItem(navKey);sessionStorage.removeItem('satwo-admin-schedule-date-v1');}catch{}scheduleDate=new Date(Date.now()+8*3600000).toISOString().slice(0,10);}
async function restoreNav(a,route){applyRole(a);if(!permittedPage(a.role,route.page))route={page:defaultPage(a.role),sub:'',backdrop:null};if(a.role!=='owner'&&['users','pricing'].includes(route.sub))route={...route,sub:''};navigate(route.page);saveNav(route.page,route.sub,route.backdrop);const loaders=[loadOverview,()=>loadBookings(0),loadSchedule,loadPayments,loadShooters,loadFrames,loadVouchers,loadReport,()=>loadLanguageSettings(a,route.sub,route.backdrop),loadPhotoDeliveries];const loaded=await loaders[route.page]();if(route.page!==0&&!isShooter()){try{const {data,error}=await db.rpc('get_studio_dashboard');if(!error&&data&&!$('ready').hidden){const state=data.booking_enabled===true?tr('BUKA'):data.booking_enabled===false?tr('TUTUP'):'—';$('bookingStatus').textContent='Public booking: '+state;$('systemBooking').textContent='Booking: '+state;}}catch{}}return loaded;}
function show(id){$('sessionLoading').hidden=true;document.body.classList.toggle('dashboard',id==='ready');if(id==='ready'){$('logoutSlot').append($('logout'));}else{clearLanguageSettings();clearReport();clearOverview();clearBookings();clearSchedule();clearPayments();clearShooters();clearFrames();clearVouchers();$('photoPanel').replaceChildren();document.querySelector('main').insertBefore($('logout'),document.querySelector('footer'));}for(const x of ['login','mfa','ready'])$(x).hidden=x!==id;$('logout').hidden=id==='login';$('qr').hidden=true;$('otp').value='';}
function message(s){$('message').textContent=s;}
async function access(){const {data,error}=await db.rpc('get_studio_admin_access');if(error||data?.authorized!==true)throw Error('Akses admin tidak dibenarkan.');return data;}
async function reset(){activeRole=null;clearNav();await db.auth.signOut({scope:'local'});factorId=null;$('qr').removeAttribute('src');$('password').value='';show('login');}
async function run(fn){if(busy)return;busy=true;const buttons=[...document.querySelectorAll('button')].map(b=>[b,b.disabled]);buttons.forEach(([b])=>b.disabled=true);message('');try{await fn();}catch(e){message(e.message||'Permintaan gagal. Sila cuba semula.');}finally{busy=false;buttons.forEach(([b,wasDisabled])=>{if(b.isConnected)b.disabled=wasDisabled;});}}
// Calendar links select a booking only after the normal access and MFA checks.
function calendarTarget(){
 const m=/^#booking=([A-Za-z0-9_-]{1,11})\/([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/.exec(window.location.hash);
 return m?{ref:m[1],slot:m[2]}:null;
}
async function openCalendarBooking(a){
 const target=calendarTarget();
 if(!target||a?.authorized!==true||a.mfa_verified!==true||!permittedPage(a.role,1)||$('ready').hidden)return;
 $('filters').reset();$('searchBooking').value=target.ref;$('archiveFilter').checked=false;
 const rows=await restoreNav(a,{page:1,sub:'',backdrop:null});
 if(!rows||$('ready').hidden||$('bookingsPanel').hidden||activeRole!==a.role||calendarTarget()?.slot!==target.slot)return;
 const b=rows.find(x=>shortRef(x.booking_ref)===target.ref&&x.slots.some(s=>s.id===target.slot));
 if(b)detail(b);
 else $('bookingInfo').textContent=adminLanguage==='en'?'Slot unavailable. Check the booking list.':'Slot tidak ditemui. Semak senarai tempahan.';
 window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search);
}
window.addEventListener('hashchange',()=>{
 if(calendarTarget()&&!$('ready').hidden)run(async()=>{const a=await access();await openCalendarBooking(a);});
});
async function ready(){const a=await access();if(a.mfa_verified!==true)throw Error('MFA belum disahkan.');try{const settings=await frameRpc('satwo_get_language_settings');applyAdminLanguage(settings?.admin_language);}catch(e){applyAdminLanguage('ms');message('Tetapan bahasa gagal dimuatkan.');}await loadBackdropNames().catch(()=>{});applyRole(a);show('ready');$('qr').removeAttribute('src');$('role').textContent='Role: '+a.role;try{if(calendarTarget())await openCalendarBooking(a);else await restoreNav(a,readNav());}catch(e){message(e.message||'Unable to load page.');}}
$('loginForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{clearNav();const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error)throw Error('Log masuk gagal. Semak e-mel dan kata laluan.');try{await access();const {data,error}=await db.auth.mfa.listFactors();if(error)throw Error('Semakan MFA gagal.');const existing=data.totp.find(f=>f.status==='verified');show('mfa');if(existing){factorId=existing.id;$('instruction').textContent='Masukkan kod daripada aplikasi Authenticator.';}else{for(const f of data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')){const r=await db.auth.mfa.unenroll({factorId:f.id});if(r.error)throw Error('Setup MFA lama tidak dapat dibersihkan.');}const r=await db.auth.mfa.enroll({factorType:'totp',issuer:"sa'two studio"});if(r.error)throw Error('Setup MFA gagal.');factorId=r.data.id;const qr=r.data.totp.qr_code;if(!qr.startsWith('data:image/svg+xml'))throw Error('Format QR tidak sah.');$('qr').src=qr;$('qr').hidden=false;$('instruction').textContent='Scan QR ini dengan Google Authenticator, kemudian masukkan kod enam digit.';}}catch(err){await reset();throw err;}});});
$('mfaForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!factorId)throw Error('Sila log masuk semula.');const code=$('otp').value.trim();$('otp').value='';const {error}=await db.auth.mfa.challengeAndVerify({factorId,code});if(error)throw Error('Kod tidak sah atau tamat tempoh. Cuba kod baharu.');try{await ready();}catch(err){await reset();throw err;}});});
$('logout').addEventListener('click',()=>run(async()=>{await reset();}));
db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){clearNav();factorId=null;$('qr').removeAttribute('src');show('login');}});


let adminLanguage='ms';
const languageDictionary = {"Tempahan": "Bookings", "Jadual & Slot": "Schedule & Slots", "Pembayaran": "Payments", "Shooter & Staff": "Shooters & Staff", "Tempahan Frame": "Frame Orders", "Voucher & Promosi": "Vouchers & Promotions", "Laporan": "Reports", "Tetapan Studio": "Studio Settings", "Selamat datang, Admin": "Welcome, Admin", "Ringkasan operasi studio ·": "Studio operations overview ·", "Jumlah tempahan": "Total bookings", "Jumlah slot ditempah": "Total booked slots", "Sesi hari ini": "Today's sessions", "Frame dalam proses": "Frames in progress", "Prestasi tempahan": "Booking performance", "7 hari terakhir": "Last 7 days", "Prestasi deco": "Backdrop performance", "Jadual hari ini": "Today's schedule", "Tindakan pantas": "Quick actions", "Jadual": "Schedule", "Frame": "Frames", "Shooter": "Shooters", "Tempahan terkini": "Recent bookings", "Lihat semua": "View all", "Maklumat kewangan di modul Laporan": "Financial information in Reports", "Log keluar": "Log out", "Belum dimuatkan.": "Not loaded.", "Belum dimuatkan": "Not loaded", "Public booking: belum disemak": "Public booking: not checked", "Memuatkan…": "Loading…", "Gagal memuatkan data.": "Unable to load data.", "BUKA": "OPEN", "TUTUP": "CLOSED", "Dikemas kini ": "Updated ", "Prestasi tempahan tujuh hari": "Seven-day booking performance", "Masa": "Time", "Nama": "Name", "Deco": "Backdrop", "Pax": "Guests", "Tiada sesi hari ini": "No sessions today", "No. tempahan": "Booking no.", "Data slot gagal dimuatkan.": "Unable to load slot data.", "Disahkan": "Confirmed", "Menunggu": "Pending", "Selesai": "Completed", "Dibatalkan": "Cancelled", "Tamat tempoh": "Expired", "Tiada rekod.": "No records.", "Bahasa & Lokalisasi": "Language & Localization", "Tetapan bahasa hanya boleh diubah oleh Owner.": "Only the owner can change language settings.", "Memuatkan tetapan…": "Loading settings…", "Tetapan bahasa tidak sah.": "Invalid language settings.", "Bahasa Admin Dashboard": "Admin dashboard language", "Bahasa pengurusan studio.": "Language for studio management.", "Bahasa Website Booking": "Booking website language", "Bahasa untuk semua pelanggan.": "Controls the live customer website language. Edit wording in Website Appearance.", "Pelanggan tidak boleh menukar bahasa.": "Customers cannot change the language.", "Simpan tetapan": "Save settings", "Menyimpan…": "Saving…", "Pengesahan simpan gagal.": "Save verification failed.", "Tetapan bahasa berjaya disimpan.": "Language settings saved.", "Gagal menyimpan: ": "Unable to save: ", "Gagal memuatkan tetapan: ": "Unable to load settings: ", "Senarai tempahan": "Booking list", "Carian": "Search", "Tarikh sesi": "Session date", "Dekorasi": "Backdrop", "Semua": "All", "Cari": "Search", "Sebelumnya": "Previous", "Seterusnya": "Next", "Nama, telefon, no. tempahan": "Name, phone, booking no.", "Tarikh": "Date", "Telefon": "Phone", "Pelanggan": "Customer", "Tindakan": "Actions", "Jumlah": "Total", "Jumlah RM": "Total (RM)", "Jumlah (RM)": "Total (RM)", "Jumlah slot": "Total slots", "Jumlah bayaran RM": "Payment amount (RM)", "Baki": "Balance", "Baki pelanggan": "Customer balance", "Harga": "Price", "Harga (RM)": "Price (RM)", "Diskaun": "Discount", "Nota": "Notes", "Catatan": "Notes", "Keterangan": "Description", "Jenis": "Type", "Kaedah": "Method", "Kaedah bayaran": "Payment method", "Kaedah refund": "Refund method", "Tarikh bayaran": "Payment date", "Tarikh jadual": "Schedule date", "Tarikh Malaysia": "Malaysia date", "Status tempahan": "Booking status", "Status booking": "Booking status", "Tutup": "Close", "Batal": "Cancel", "Simpan": "Save", "Sahkan": "Confirm", "Lihat": "View", "Tambah": "Add", "Aktif": "Active", "Tidak aktif": "Inactive", "Belum bayar": "Unpaid", "Sudah bayar": "Paid", "Belum mula": "Not started", "Belum selesai": "Incomplete", "Belum lengkap": "Incomplete", "Belum direkod": "Not recorded", "Belum ditetapkan": "Not set", "Belum assign shooter": "No shooter assigned", "Butiran tempahan": "Booking details", "Butiran shooter": "Shooter details", "Edit pelanggan": "Edit customer", "Reschedule tempahan": "Reschedule booking", "Sejarah reschedule": "Rescheduling history", "Arkib tempahan": "Archive booking", "Selesaikan sesi": "Complete session", "Selesai Slot": "Complete slot", "Rekod bayaran": "Record payment", "Rekod pembayaran": "Record payment", "Batalkan tempahan": "Cancel booking", "Pembatalan tempahan": "Booking cancellation", "Maklumat tambahan": "Additional information", "Simpan maklumat": "Save details", "Nota pembatalan": "Cancellation notes", "Lain-lain": "Other", "Sebab reschedule (optional)": "Rescheduling reason (optional)", "Nyatakan sebab jika perlu": "Enter a reason if needed", "Preview harga": "Preview price", "Sahkan reschedule": "Confirm rescheduling", "Pilih masa": "Select time", "Pilih tarikh dahulu": "Select a date first", "Tiada slot kosong": "No available slots", "Memuatkan slot…": "Loading slots…", "Sesi pagi": "Morning sessions", "Sesi tengah hari & petang": "Afternoon sessions", "Sesi malam": "Evening sessions", "Sekat slot": "Block slot", "Simpan jadual": "Save schedule", "Di luar jadual semasa": "Outside current schedule", "Pilih shooter": "Select shooter", "Tambah shooter": "Add shooter", "Edit shooter": "Edit shooter", "Upah": "Pay", "Kos shooter": "Shooter costs", "Rekod pembayaran upah": "Record payroll payment", "Shooter dinyahaktifkan.": "Shooter deactivated.", "Tambah frame": "Add frame", "Edit frame": "Edit frame", "Katalog frame": "Frame catalogue", "Pengurusan frame": "Frame management", "Tambah order": "Add order", "Tambah order frame": "Add frame order", "Lihat order": "View order", "Saiz": "Size", "Kuantiti": "Quantity", "Bayaran": "Payment", "Percuma": "Free", "Baru": "New", "Dalam proses": "Processing", "Sedia diambil": "Ready for collection", "Diserahkan": "Delivered", "Batalkan frame": "Cancel frame", "Jumlah order": "Total orders", "Kos": "Cost", "Kos kilang": "Factory cost", "Kos kilang seunit": "Factory unit cost", "Kos sebenar seunit": "Actual unit cost", "Jumlah kos": "Total cost", "Anggaran untung frame": "Estimated frame profit", "Bayaran kilang (RM)": "Factory payment (RM)", "Baki batch kilang": "Factory batch balance", "Rekod kos": "Record cost", "Rekod order": "Record order", "Rekod order ke kilang": "Record factory order", "Rekod bayaran kilang": "Record factory payment", "Sejarah bayaran kilang": "Factory payment history", "No. order kilang": "Factory order no.", "Kumpulan order kilang": "Factory order batches", "Pilih semua order": "Select all orders", "Pilih order dahulu.": "Select an order first.", "Tiada order frame.": "No frame orders.", "Pengurusan voucher": "Voucher management", "Tambah voucher": "Add voucher", "Edit voucher": "Edit voucher", "Carian voucher": "Search vouchers", "Kod voucher": "Voucher code", "Voucher aktif": "Active vouchers", "Jenis diskaun": "Discount type", "Nilai diskaun": "Discount value", "Maksimum diskaun (RM)": "Maximum discount (RM)", "Simpan voucher": "Save voucher", "Tetapan tarikh Raya": "Raya date settings", "Nilai jualan aktif": "Active sales value", "Tunai": "Cash", "Tunai di studio": "Cash at studio", "Kutipan kasar": "Gross collections", "Kutipan bersih": "Net collections", "Kutipan bersih booking": "Net booking collections", "Kutipan bersih frame": "Net frame collections", "Kutipan booking selepas refund": "Booking collections after refunds", "Ringkasan kutipan selepas refund": "Collections summary after refunds", "Anggaran lebihan": "Estimated surplus", "Lebihan tunai direkod": "Recorded cash surplus", "Rekod perbelanjaan": "Record expense", "Simpan perbelanjaan": "Save expense", "Kategori": "Category", "Baki rekod (bukan tuntutan)": "Recorded balance (not a claim)", "Rekod tunai dimasukkan ke bank": "Record cash bank deposit", "Refund manual": "Manual refund", "Menunggu refund": "Refund pending", "Refund selesai": "Completed refunds", "Rujukan refund": "Refund reference", "Sebab refund": "Refund reason", "Rekod permohonan refund": "Record refund request", "Rekod refund selesai": "Record completed refund", "Tandakan menunggu refund": "Mark refund pending", "Refund telah dipulangkan (RM)": "Refund returned (RM)", "Cubaan bayaran perlu semakan": "Payment attempts requiring review", "Tiada rekod refund.": "No refund records.", "Tiada rekod late payment.": "No late payment records.", "Tiada sejarah.": "No history.", "Memproses…": "Processing…", "Permintaan gagal.": "Request failed.", "Export gagal.": "Export failed.", "Julat tarikh tidak sah.": "Invalid date range.", "Jumlah melebihi baki atau tidak sah.": "Amount exceeds balance or is invalid.", "Pilih pelanggan dahulu.": "Select a customer first.", "Pilih masa yang tersedia dahulu.": "Select an available time first.", "Preview harga dahulu.": "Preview the price first.", "Semak harga sebelum simpan.": "Review the price before saving.", "Tiada slot kosong untuk pilihan ini.": "No available slots for this selection.", "Slot gagal dimuatkan": "Unable to load slots", "Jadual gagal dimuatkan.": "Unable to load schedule.", "Gagal memuatkan transaksi. Cuba semula.": "Unable to load transactions. Try again.", "Laporan kewangan hanya untuk owner.": "Financial reports are available to the owner only.", "Berjaya direkodkan. Maklumat tempahan dikemas kini.": "Recorded successfully. Booking details updated.", "Tempahan diarkibkan.": "Booking archived.", "Tempahan dibatalkan.": "Booking cancelled.", "Rekod berjaya disimpan. Muat semula senarai.": "Record saved. Reload the list.", "Arkibkan tempahan? Rekod kewangan dikekalkan.": "Archive this booking? Financial records will be retained.", "Batalkan tempahan? Deposit kekal dalam rekod. Owner boleh rekod refund selepas pembatalan.": "Cancel this booking? The deposit remains on record. The owner can record a refund after cancellation.", "Batalkan frame sahaja? Refund belum dilakukan.": "Cancel only the frame? No refund has been made yet.", "Sahkan bayaran sudah dibuat?": "Confirm payment has been made?", "Sahkan frame percuma?": "Confirm free frame?", "Sahkan refund sebenar telah berjaya di CHIP?": "Confirm the actual refund has succeeded in CHIP?", "Simpan perubahan maklumat pelanggan?": "Save changes to customer details?", "Rekod sahaja. Tiada wang dipindahkan oleh sistem.": "Record only. No funds are transferred by the system.", "Rekod sahaja selepas duit benar-benar dimasukkan ke bank.": "Record only after the cash has actually been deposited into the bank.", "Anggaran lebihan bukan untung perakaunan muktamad. Perbelanjaan tunai tidak mengubah baki tunai di studio dalam modul Pembayaran.": "Estimated surplus is not final accounting profit. Cash expenses do not change the studio cash balance in Payments.", "Butiran": "Details", "‹ Sebelum": "‹ Previous", "Seterusnya ›": "Next ›", "Tetapan jadual": "Schedule settings", "Ditempah": "Booked", "Kosong": "Available", "Disekat": "Blocked", "Berlalu": "Past", "Telah berlalu": "Past", "Waktu khas": "Custom hours", "Tutup dekorasi": "Close backdrop", "Reset jadual asal": "Reset default schedule", "Buka": "Open", "Rehat mula": "Break starts", "Rehat tamat": "Break ends", "Sebab (optional)": "Reason (optional)", "Masukkan ke bank": "Deposit into bank", "Semakan pembayaran": "Payment review", "Sejarah bank-in": "Bank deposit history", "Rekod refund": "Record refund", "Nama / no. tempahan": "Name / booking no.", "Dari": "From", "Hingga": "To", "Rujukan transaksi": "Transaction reference", "Pindahan bank": "Bank transfer", "Shooter aktif": "Active shooters", "Jualan asal (sebelum refund)": "Gross sales (before refunds)", "Order kilang": "Factory orders", "Frame ID, Booking ID, nama, telefon": "Frame ID, Booking ID, name, phone", "Kuota digunakan": "Quota used", "Voucher tamat": "Expired vouchers", "Jumlah voucher": "Total vouchers", "Kod atau keterangan": "Code or description", "Kod": "Code", "Kuota": "Quota", "Tidak": "No", "Dibenarkan": "Allowed", "Tamat": "Expired", "Raya pertama": "First day of Raya", "Tempahan studio": "Studio bookings", "Sudah bayar kilang": "Paid to factory", "Operasi": "Operations", "Perbelanjaan operasi": "Operating expenses", "+ Rekod perbelanjaan": "+ Record expense", "↓ Export CSV laporan": "↓ Export report CSV", "↓ Export CSV perbelanjaan": "↓ Export expenses CSV", "Semua rekod termasuk data ujian. Belum termasuk caj gateway dan late payment CHIP.": "All records include test data. Excludes gateway fees and CHIP late payments.", "Ringkasan booking termasuk ujian · sebelum caj gateway · tunai selepas refund dan bank-in.": "Booking summary includes test data · before gateway fees · cash after refunds and bank deposits.", "Sudah dibayar": "Paid", "Sewa": "Rent", "Utiliti": "Utilities", "Peralatan": "Equipment", "Tanda dibayar": "Mark as paid", "Batal rekod": "Void record", "Memuatkan jadual…": "Loading schedule…", "Memuatkan ringkasan…": "Loading summary…", "Memuatkan transaksi…": "Loading transactions…", "Rujukan (optional)": "Reference (optional)", "Catatan (optional)": "Notes (optional)", "Bank penerima": "Receiving bank", "Sahkan bank-in": "Confirm bank deposit", "Export CSV bank-in": "Export bank deposit CSV"};
const tr = text => adminLanguage==='en' ? (languageDictionary[text] ?? text) : text;
Object.assign(languageDictionary,{"Ditutup": "Closed", "E-mel": "Email", "No. tempahan penuh": "Full booking reference", "No. penuh": "Full reference", "Penggunaan ": "Usage: ", "Diskaun rekod belum dilepaskan: ": "Discount from unreleased records: ", "Maksimum 200 rekod setiap kategori. Refund sebenar mesti dibuat dan disahkan di CHIP.": "Maximum 200 records per category. Actual refunds must be processed and verified in CHIP.", "Raya kedua ialah hari berikutnya. Tetapan ini menentukan kelayakan voucher, bukan harga khas.": "The second day of Raya is the following day. This setting determines voucher eligibility, not special pricing.", "Ringkasan kutipan": "Collection summary", "Ringkasan refund gagal: ": "Unable to load refund summary: "});
Object.assign(languageDictionary,{'Tindakan admin':'Admin actions','Dibayar':'Paid','Deposit diperlukan: ':'Deposit required: ','Butiran +':'Details +','Pelanggan batal':'Client cancellation','Tidak dapat dihubungi':'Unreachable','Tidak hadir':'No show','Baki rekod (bukan tuntutan)':'Recorded balance (not due)','Delete / Archive':'Archive booking'});
languageDictionary['Penghantaran Gambar']='Photo Delivery';
Object.assign(languageDictionary,{"Harga asal ": "Original price ", "Baharu ": "New price ", "Diskaun ": "Discount ", "Deposit ": "Deposit ", "Baki ": "Balance ", " · Notis pendek (24–48 jam)": " · Short notice (24–48 hours)", "Admin / Owner override had reschedule": "Admin / Owner override rescheduling limit", "Tunggu semakan dan pilih masa untuk semua slot.": "Wait for availability and select a time for every slot.", "Preview gagal": "Preview failed", "Preview gagal.": "Preview failed.", "Sahkan reschedule pada jumlah ": "Confirm rescheduling at a total of ", "Asal": "Original", "Baharu": "New", "Sejarah gagal dimuatkan.": "Unable to load history.", "Pilih masa": "Select time", "Pilih masa slot ": "Select time for slot ", "Sesi pagi": "Morning sessions", "Sesi tengah hari & petang": "Midday & afternoon sessions", "Sesi malam": "Evening sessions", "Sebab sekatan (optional):": "Block reason (optional):", "Buka sekatan": "Unblock", "Sekat": "Block", "Tambah frame aktif dalam katalog dahulu.": "Add an active frame to the catalogue first.", "Cari pelanggan / no. tempahan": "Search customer / booking no.", "Belum pilih pelanggan.": "No customer selected.", "Masukkan nama atau no. tempahan.": "Enter a name or booking number.", "Tiada tempahan layak dalam hasil carian.": "No eligible bookings found.", "Rujukan pembayaran": "Payment reference", "Frame percuma": "Complimentary frame", "Bayaran penuh: ": "Full payment: ", "Pilih pelanggan dahulu.": "Select a customer first.", "Semak rekod order sebelum menukar maklumat selepas percubaan terdahulu.": "Check the order record before changing details after a previous attempt.", "Sahkan frame percuma?": "Confirm complimentary frame?", "Sahkan bayaran penuh ": "Confirm full payment of ", " telah diterima?": " has been received?", "RM tetap": "Fixed amount (RM)", "Peratus": "Percentage", "Minimum pembelian (RM)": "Minimum purchase (RM)", "Kuota (kosong = tanpa had)": "Quota (blank = unlimited)", "Mula (waktu Malaysia)": "Starts (Malaysia time)", "Tamat (waktu Malaysia)": "Ends (Malaysia time)", "Benarkan tempoh harga Raya": "Allow Raya pricing period", "Tempoh harga Raya": "Raya pricing period", "Peratus maksimum 100.": "Maximum percentage is 100.", "Tarikh tamat mesti selepas tarikh mula.": "End date must be after start date.", "Kuota tidak boleh kurang daripada penggunaan.": "Quota cannot be lower than usage.", "Tambah voucher": "Add voucher", "Edit voucher": "Edit voucher", "Tambah frame": "Add frame", "Edit frame": "Edit frame", "Tambah shooter": "Add shooter", "Edit shooter": "Edit shooter", "Sejarah pembayaran": "Payment history", "Gagal memuatkan ringkasan. Pilih Pembayaran untuk cuba semula.": "Unable to load summary. Select Payments to retry.", "Sahkan sesi Slot ": "Confirm session Slot ", " telah selesai?": " is complete?", "Public booking: ": "Public booking: ", "Bayaran": "Payment"});
const staticLanguageNodes=[];
for(const root of document.querySelectorAll('.nav,#overview,#logout,#bookingsPanel')){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){const node=walker.currentNode;const key=node.nodeValue.trim();if(Object.hasOwn(languageDictionary,key))staticLanguageNodes.push([node,key]);}
}
function applyAdminLanguage(value){adminLanguage=value==='en'?'en':'ms';document.documentElement.lang=adminLanguage;$('searchBooking').placeholder=tr('Nama, telefon, no. tempahan');for(const [node,key] of staticLanguageNodes)if(node.isConnected)node.nodeValue=tr(key)+(key.endsWith('·')?' ':'');}

const pages=['Dashboard','Tempahan','Jadual & Slot','Pembayaran','Shooter & Staff','Tempahan Frame','Voucher & Promosi','Laporan','Tetapan Studio','Penghantaran Gambar'];
function navigate(i){if(!permittedPage(activeRole,i))throw Error('Access denied');saveNav(i);clearLanguageSettings();clearReport();$('pageTitle').textContent=i===0?(isShooter()?shooterGreeting(''):tr('Selamat datang, Admin')):tr(pages[i]);$('moduleTitle').textContent=tr(pages[i]);$('overview').hidden=i!==0;$('module').hidden=i<7||i===9;$('photoPanel').hidden=i!==9;if(i!==9)$('photoPanel').replaceChildren();$('module').querySelector('p').hidden=i===7;$('voucherPanel').hidden=i!==6;if(i!==6)clearVouchers();$('framePanel').hidden=i!==5;if(i!==5)clearFrames();$('shooterPanel').hidden=i!==4;if(i!==4)clearShooters();$('paymentPanel').hidden=i!==3;if(i!==3)clearPayments();$('schedulePanel').hidden=i!==2;if(i!==2)clearSchedule();$('bookingsPanel').hidden=i!==1;if(i!==1)clearBookings();document.querySelectorAll('.nav').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.page)===i)));}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>run(async()=>{try{const a=await access();if(a.mfa_verified!==true)throw Error('MFA diperlukan.');applyRole(a);const target=Number(b.dataset.page);if(!permittedPage(a.role,target)){await restoreNav(a,{page:defaultPage(a.role),sub:'',backdrop:null});return;}navigate(target);if(Number(b.dataset.page)===0)await loadOverview();if(Number(b.dataset.page)===1)await loadBookings(0);if(Number(b.dataset.page)===2)await loadSchedule();if(Number(b.dataset.page)===3)await loadPayments();if(Number(b.dataset.page)===4)await loadShooters();if(Number(b.dataset.page)===5)await loadFrames();if(Number(b.dataset.page)===6)await loadVouchers();if(Number(b.dataset.page)===7)await loadReport();if(Number(b.dataset.page)===8)await loadLanguageSettings(a);if(Number(b.dataset.page)===9)await loadPhotoDeliveries();}catch(e){await reset();throw e;}})));

const money=v=>new Intl.NumberFormat('ms-MY',{style:'currency',currency:'MYR'}).format(Number(v));
function clearOverview(){$('shooterOverview').replaceChildren();$('managerNameEditor')?.replaceChildren();document.querySelectorAll('.metrics strong').forEach(e=>e.textContent='—');document.querySelectorAll('#overview .empty').forEach(e=>e.textContent=tr('Belum dimuatkan.'));document.querySelectorAll('.metrics small').forEach(e=>e.textContent=tr('Belum dimuatkan'));$('bookingStatus').textContent=tr('Public booking: belum disemak');$('loadStatus').textContent=tr('Belum dimuatkan');$('refundOverview')?.remove();}
function table(el,headers,rows){el.replaceChildren();if(!rows.length){el.textContent=tr('Tiada rekod.');return;}const t=document.createElement('table');const head=t.createTHead().insertRow();for(const v of headers){const c=document.createElement('th');c.textContent=tr(v);head.append(c);}const body=t.createTBody();for(const row of rows){const r=body.insertRow();for(const v of row)r.insertCell().textContent=String(v??'—');}el.append(t);}
let dashGeneration=0;
async function loadOverview(){if(isShooter())return loadShooterOverview();const gen=++dashGeneration;clearOverview();$('systemBooking').textContent='Booking: —';$('loadStatus').textContent=tr('Memuatkan…');const active=()=>gen===dashGeneration&&isManager()&&!$('ready').hidden&&!$('overview').hidden;void loadManagerGreeting(active).catch(()=>{});const {data,error}=await db.rpc('get_studio_dashboard');if(!active())return;if(error||!data){$('loadStatus').textContent=tr('Gagal memuatkan data.');return;}const cards=document.querySelectorAll('#overview .metrics strong');cards[0].textContent=data.total;cards[2].textContent=data.schedule.length;const state=data.booking_enabled===true?tr('BUKA'):data.booking_enabled===false?tr('TUTUP'):'—';$('bookingStatus').textContent='Public booking: '+state;$('systemBooking').textContent='Booking: '+state;$('loadStatus').textContent=tr('Dikemas kini ')+new Date().toLocaleTimeString(adminLanguage==='en'?'en-GB':'ms-MY',{timeZone:'Asia/Kuala_Lumpur'});const chart=$('dashChart');chart.replaceChildren();const ns='http://www.w3.org/2000/svg';const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 225');svg.setAttribute('role','img');svg.setAttribute('aria-label',tr('Prestasi tempahan tujuh hari'));const max=Math.max(4,...data.trend.map(x=>Number(x.count)));const step=Math.ceil(max/4);const ceiling=step*4;function shape(tag,attrs,label){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(label!==undefined)el.textContent=label;svg.append(el);return el;}for(let i=0;i<=4;i++){const y=190-i*40;shape('line',{x1:45,x2:610,y1:y,y2:y,stroke:'#e0ded2'});}const pts=data.trend.map((x,i)=>[55+i*545/Math.max(1,data.trend.length-1),190-160*Number(x.count)/ceiling]);if(pts.length)shape('polygon',{points:[[pts[0][0],190],...pts,[pts.at(-1)[0],190]].map(p=>p.join(',')).join(' '),fill:'#e9eadf'});shape('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#686b50','stroke-width':3});pts.forEach(([x,y],i)=>{shape('circle',{cx:x,cy:y,r:4,fill:'#fcfbf7',stroke:'#686b50','stroke-width':2});shape('text',{x,y:215,'text-anchor':'middle',fill:'#555','font-size':12},new Date(data.trend[i].date+'T12:00:00').toLocaleDateString(adminLanguage==='en'?'en-GB':'ms-MY',{day:'numeric',month:'short'}));});chart.append(svg);
const schedule=$('todaySchedule');if(data.schedule.length)table(schedule,[tr('Masa'),tr('Nama'),tr('Deco'),tr('Pax')],data.schedule.map(x=>[String(x.slot_time).slice(0,5),x.customer_name,decoLabel(x.deco),x.pax]));else schedule.textContent=tr('Tiada sesi hari ini');
const recent=$('dashRecent');table(recent,[tr('No. tempahan'),tr('Deco'),'Status'],data.recent.map(x=>[shortRef(x.booking_ref), '—',statusLabel(x.status)]));
await Promise.allSettled([(async()=>{try{const rows=[];let n=0,total=0;do{const {data:d,error:e}=await db.rpc('list_studio_bookings_v2',{p_search:'',p_date:null,p_deco:null,p_status:null,p_page:n,p_archived:false});if(e||!d||!Array.isArray(d.rows))throw Error('Data gagal');if(!active())return;total=Number(d.total);rows.push(...d.rows);n++;if(!d.rows.length&&rows.length<total)throw Error('Data tidak lengkap');}while(rows.length<total);if(!active())return;const slots=rows.filter(b=>['confirmed','completed'].includes(b.status)).flatMap(b=>b.slots||[]);cards[1].textContent=slots.length;const deco=$('dashDeco');deco.replaceChildren();const registry=await db.rpc('satwo_get_backdrop_registry');if(!active())return;if(registry.error||!Array.isArray(registry.data))throw Error('Backdrop registry unavailable');const counts=new Map();for(const slot of slots)counts.set(slot.deco,(counts.get(slot.deco)||0)+1);const names=new Map(registry.data.filter(r=>!r.is_archived||counts.has(r.id)).map(r=>[r.id,(r.name||decoLabel(r.id))+(r.is_archived?' · '+tr('Diarkibkan'):'')]));for(const key of counts.keys())if(!names.has(key))names.set(key,decoLabel(key));if(!names.size)deco.textContent=tr('Tiada backdrop.');for(const [key,name] of names){const count=counts.get(key)||0;const line=document.createElement('div');line.className='dash-deco-line';const label=document.createElement('div');label.textContent=name+' · '+count+' '+(adminLanguage==='en'&&count!==1?'slots':'slot');const progress=document.createElement('progress');progress.max=Math.max(1,slots.length);progress.value=count;line.append(label,progress);deco.append(line);}table(recent,[tr('No. tempahan'),tr('Deco'),'Status'],data.recent.map(x=>{const b=rows.find(r=>r.booking_ref===x.booking_ref);return [shortRef(x.booking_ref),b?[...new Set(b.slots.map(z=>decoLabel(z.deco)))].join(', '):'—',statusLabel(x.status)];}));recent.querySelectorAll('tbody tr').forEach((r,i)=>r.cells[2].replaceChildren(badgeStatus(data.recent[i].status)));}catch(e){if(active())$('dashDeco').textContent=tr('Data slot gagal dimuatkan.');}})(),(async()=>{try{const d=await frameRpc('admin_get_frames');if(active())cards[3].textContent=d.orders.filter(r=>r.status==='processing').length;}catch(e){if(active())cards[3].textContent='—';}})()]);}

// Display names are presentation metadata for the authenticated user's own account.
function cleanShooterName(value){
 if(typeof value!=='string')return '';
 return Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()).slice(0,60).join('').trim();
}
function shooterProfileName(user){
 const m=user?.user_metadata;
 return [m?.satwo_display_name,m?.full_name,m?.display_name,m?.name].map(cleanShooterName).find(Boolean)||'';
}
function shooterGreeting(name){
 const welcome=adminLanguage==='en'?'Welcome':'Selamat datang';
 return welcome+(name?', '+name:'');
}
async function readShooterProfile(){
 try{
  const {data,error}=await db.auth.getUser();
  if(error||!data?.user?.id)return null;
  return {id:data.user.id,name:shooterProfileName(data.user)};
 }catch{return null;}
}
function shooterNameEditor(meta,profile,active,t,add){
 const editRole=activeRole;
 if(!profile||!['owner','admin','shooter'].includes(editRole))return;
 const button=add(meta,'button',profile.name?t('Edit nama','Edit name'):t('Tetapkan nama','Set name'),'secondary sh-dash-name-button');
 button.type='button';
 button.onclick=()=>{
  if(busy||!active()||meta.querySelector('dialog'))return;
  const d=add(meta,'dialog','','sh-dash-name-dialog');
  const form=add(d,'form');
  const title=add(form,'h2',t('Nama paparan','Display name'));title.id='shooter-name-title';
  d.setAttribute('aria-labelledby',title.id);
  const label=add(form,'label',t('Nama','Name'));const input=add(label,'input');input.type='text';input.value=profile.name;input.required=true;input.maxLength=60;input.autocomplete='name';
  const hint=add(form,'p',t('Nama ini digunakan untuk sapaan pada akaun anda.','This name is used only for the greeting on your account.'),'sh-dash-muted');
  const status=add(form,'p','','sh-dash-name-status');status.setAttribute('role','status');
  const actions=add(form,'div','','sh-dash-name-actions');
  const cancel=add(actions,'button',t('Batal','Cancel'),'secondary');cancel.type='button';cancel.onclick=()=>{if(!busy)d.close();};
  const save=add(actions,'button',t('Simpan','Save'));save.type='submit';
  d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  form.onsubmit=e=>{
   e.preventDefault();if(busy||!active())return;
   const name=cleanShooterName(input.value);
   if(!name){status.textContent=t('Masukkan nama.','Enter a name.');return;}
   void run(async()=>{
    status.textContent=t('Menyimpan…','Saving…');
    try{
     const a=await access();
     const current=await readShooterProfile();
     if(a.role!==editRole||activeRole!==editRole||a.mfa_verified!==true||current?.id!==profile.id||!active())throw Error('Access denied');
     const {data,error}=await db.auth.updateUser({data:{satwo_display_name:name}});
     if(error||data?.user?.id!==profile.id||cleanShooterName(data.user.user_metadata?.satwo_display_name)!==name)throw Error('Name not verified');
     if(!active())return;
     profile.name=name;$('pageTitle').textContent=shooterGreeting(name);button.textContent=t('Edit nama','Edit name');d.close();
    }catch{if(d.isConnected)status.textContent=t('Nama gagal disimpan. Cuba lagi.','Could not save your name. Try again.');}
   });
  };
  d.showModal();input.focus();
 };
}
// Reuse the account-only display name editor on the manager overview.
async function loadManagerGreeting(active){
 const role=activeRole;
 const current=()=>active()&&activeRole===role;
 if(!current()||!isManager())return;
 $('pageTitle').textContent=tr('Selamat datang, Admin');
 const profile=await readShooterProfile();
 if(!current()||!profile)return;
 if(profile.name)$('pageTitle').textContent=shooterGreeting(profile.name);
 const meta=$('managerNameEditor');
 if(!meta)return;
 meta.replaceChildren();
 const t=(ms,en)=>adminLanguage==='en'?en:ms;
 const add=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e;};
 shooterNameEditor(meta,profile,current,t,add);
}
// The shooter dashboard never calls the manager dashboard, payments, or frame detail RPCs.
async function loadShooterOverview(){
 const gen=++dashGeneration;clearOverview();
 const root=$('shooterOverview'), t=(ms,en)=>adminLanguage==='en'?en:ms;
 const active=()=>gen===dashGeneration&&isShooter()&&!$('ready').hidden&&!$('overview').hidden;
 const add=(parent,tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e;};
 $('pageTitle').textContent=shooterGreeting('');
 const meta=add(root,'div','','sh-dash-meta');
 const info=add(meta,'p',t('Memuatkan…','Loading…'),'sh-dash-info');info.setAttribute('role','status');
 try{
  const [{data,error},profile]=await Promise.all([db.rpc('satwo_shooter_dashboard'),readShooterProfile()]);
  if(!active())return;
  $('pageTitle').textContent=shooterGreeting(profile?.name||'');
  shooterNameEditor(meta,profile,active,t,add);
  if(error||!data)throw Error('Dashboard unavailable');
  const valid=n=>Number.isSafeInteger(n)&&n>=0;
  if(![data.total_bookings,data.total_slots,data.completed_slots,data.today_slots,data.today_completed,data.frames?.in_progress,data.frames?.ready,data.frames?.delivered].every(valid)||!Array.isArray(data.trend)||data.trend.length!==7||!data.trend.every(x=>valid(x.count)&&/^\d{4}-\d{2}-\d{2}$/.test(x.date))||!Array.isArray(data.decos)||!data.decos.every(x=>valid(x.total)&&valid(x.completed))||!Array.isArray(data.today_schedule)||!/^\d{4}-\d{2}-\d{2}$/.test(data.date))throw Error('Dashboard data invalid');
  info.textContent=t('Ringkasan seluruh studio','Studio-wide overview')+' · '+dateLabel(data.date)+' · '+t('Dikemas kini','Updated')+' '+adminDateTime(new Date(),true);
  const metrics=add(root,'div','','metrics sh-dash-metrics');
  function metric(label,value){const c=add(metrics,'div','','panel');add(c,'span',label);add(c,'strong',String(value));}
  metric(t('Jumlah tempahan','Total bookings'),data.total_bookings);
  metric(t('Jumlah slot ditempah','Total booked slots'),data.total_slots);
  metric(t('Sesi hari ini','Today’s sessions'),data.today_slots);
  metric(t('Frame dalam proses','Frames in progress'),data.frames.in_progress);
  const layout=add(root,'div','','dash-layout sh-dash-layout');
  function panel(title,kind){const c=add(layout,'section','','panel '+kind);add(c,'h2',title);return c;}
  const today=panel(t('Jadual hari ini','Today’s schedule'),'sh-dash-today');
  if(data.today_slots>0)add(today,'p',data.today_completed+' / '+data.today_slots+' '+t('sesi selesai','sessions completed'),'sh-dash-muted');
  if(data.today_schedule.length){
   const wrap=add(today,'div','','sh-dash-schedule');
   table(wrap,[t('Masa','Time'),t('Nama','Name'),t('Dekorasi','Backdrop'),'Pax',t('Status','Status')],data.today_schedule.map(x=>[timeLabel(x.time),x.name,decoLabel(x.deco),x.pax,statusLabel(x.status)]));
   wrap.querySelectorAll('tbody tr').forEach((r,i)=>r.cells[4].replaceChildren(badgeStatus(data.today_schedule[i].status)));
   compactTable(wrap,'compact-shooter-schedule');
   if(data.today_slots>data.today_schedule.length)add(today,'p',t('Paparan '+data.today_schedule.length+' sesi pertama. Lihat Jadual & Slot untuk semua.','Showing the first '+data.today_schedule.length+' sessions. See Schedule & Slots for all.'),'sh-dash-muted');
  }else add(today,'p',t('Tiada sesi hari ini.','No sessions today.'),'sh-dash-muted sh-dash-empty');
  const jump=add(today,'button',t('Lihat jadual','View schedule'),'secondary sh-dash-jump');jump.type='button';jump.onclick=()=>document.querySelector('.nav[data-page="2"]').click();
  const trend=panel(t('Prestasi tempahan','Booking performance'),'sh-dash-trend');
  const summary=add(trend,'div','','sh-dash-trend-summary');
  const weekly=data.trend.reduce((n,x)=>n+x.count,0);
  add(summary,'strong',String(weekly));add(summary,'span',t('tempahan · 7 hari','bookings · last 7 days'));
  const bars=add(trend,'div','','sh-dash-bars');
  const max=Math.max(4,...data.trend.map(x=>x.count));
  const ceiling=Math.ceil(max/4)*4;
  for(const x of data.trend){
   const item=add(bars,'div','','sh-dash-bar'+(x.date===data.date?' sh-dash-bar-today':''));
   const track=add(item,'div','','sh-dash-bar-track');
   const pct=x.count/ceiling*100;
   const bar=add(track,'div','','sh-dash-bar-fill');bar.style.height=pct+'%';
   const value=add(track,'strong',String(x.count),'sh-dash-bar-value');value.style.bottom='calc('+pct+'% + 4px)';
   add(item,'small',x.date.slice(8,10)+'/'+x.date.slice(5,7));
  }
  add(trend,'p',t('Tempahan disahkan / selesai mengikut tarikh tempahan dibuat.','Confirmed / completed bookings by creation date.'),'sh-dash-muted');
  const perf=panel(t('Prestasi deco','Backdrop performance'),'sh-dash-backdrop');
  add(perf,'p',data.completed_slots+' / '+data.total_slots+' '+t('slot selesai','slots completed'),'sh-dash-muted');
  for(const x of data.decos){const l=add(perf,'div','','dash-deco-line sh-dash-line');add(l,'div',decoLabel(x.deco)+' · '+x.completed+'/'+x.total);const p=add(l,'progress');p.max=Math.max(1,x.total);p.value=x.completed;p.setAttribute('aria-label',decoLabel(x.deco)+' '+t('slot selesai','slots completed'));}
  if(!data.decos.length)add(perf,'p',t('Tiada slot ditempah.','No booked slots.'),'sh-dash-muted');
  const frame=panel(t('Progres frame','Frame progress'),'sh-dash-frames');
  const f=data.frames, total=f.in_progress+f.ready+f.delivered;
  for(const [label,num,cls] of [[t('Dalam proses','In progress'),f.in_progress,'frame-new'],[t('Sedia diambil','Ready for collection'),f.ready,'frame-ready'],[t('Sudah diambil','Collected'),f.delivered,'frame-delivered']]){
   const row=add(frame,'div','','sh-dash-frame-line '+cls);add(row,'span',label);add(row,'strong',String(num));
  }
  const progress=add(frame,'progress');progress.max=Math.max(1,total);progress.value=f.delivered;progress.setAttribute('aria-label',t('Frame sudah diambil','Collected frames'));add(frame,'p',f.delivered+' / '+total+' '+t('order diambil','orders collected'),'sh-dash-muted');
  const frameLink=add(frame,'button',t('Lihat tempahan frame','View frame orders'),'secondary sh-dash-jump');frameLink.type='button';frameLink.onclick=()=>document.querySelector('.nav[data-page="5"]').click();
 }catch(e){if(active()){root.replaceChildren();const p=add(root,'p',t('Dashboard gagal dimuatkan. Cuba Refresh data.','Dashboard unavailable. Try Refresh data.'),'sh-dash-info');p.setAttribute('role','alert');}}
}

const shortRef=v=>String(v??'').slice(0,11);
const statusLabel=v=>({confirmed:tr('Disahkan'),pending:tr('Menunggu'),completed:tr('Selesai'),cancelled:tr('Dibatalkan'),expired:tr('Tamat tempoh')}[v]||v);
let backdropNames={};
async function loadBackdropNames(){const {data,error}=await db.rpc('satwo_get_published_backdrops');if(!error&&data)backdropNames=data;}
const decoLabel=v=>{const item=backdropNames[v];return (adminLanguage==='en'?item?.display_name_en||item?.display_name:item?.display_name)||String(v??'').replace(/-[0-9a-f]{8}$/i,'').split(/[-_]/).map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ');};
function timeLabel(v){const match=/^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(String(v));if(!match)return String(v??'—');const h=Number(match[1]),m=Number(match[2]);if(h>23||m>59)return String(v);return String(h).padStart(2,'0')+':'+match[2];}
function adminDateTime(v,onlyTime=false){const d=new Date(v);if(!Number.isFinite(d.getTime()))return '—';const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,p.value]));return (onlyTime?'':`${parts.day}/${parts.month}/${parts.year} · `)+timeLabel(`${parts.hour}:${parts.minute}`);}
let page=0,total=0,activeFilters={};
function clearBookings(){$('bookingList').replaceChildren();if($('bookingDetail').open)$('bookingDetail').close();$('bookingDetail').replaceChildren();$('bookingDetail').hidden=true;$('bookingInfo').textContent='';page=0;total=0;}
const dateLabel=v=>String(v??'').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3/$2/$1');
function badgeStatus(v){const e=document.createElement('span');e.className='booking-badge status-'+(['confirmed','pending','completed','cancelled','expired'].includes(v)?v:'unknown');e.textContent=statusLabel(v);return e;}
function compactTable(wrapper,variant){
 wrapper.classList.add('compact-role-table',variant);
 const tableEl=wrapper.querySelector('table');if(!tableEl)return;
 tableEl.setAttribute('role','table');
 const labels=[...tableEl.querySelectorAll('thead th')].map(th=>th.textContent);
 tableEl.querySelector('thead')?.setAttribute('role','rowgroup');tableEl.querySelector('tbody')?.setAttribute('role','rowgroup');
 tableEl.querySelectorAll('tr').forEach(row=>row.setAttribute('role','row'));
 tableEl.querySelectorAll('th').forEach(th=>th.setAttribute('role','columnheader'));
 tableEl.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((cell,i)=>{cell.dataset.label=labels[i]||'';cell.setAttribute('role','cell');}));
}
function bookingSlotLines(cell,slots){
 cell.replaceChildren();
 for(const x of slots||[]){
  const line=sh_se('div','',cell,'booking-slot-line');
  sh_se('strong',dateLabel(x.date)+' · '+timeLabel(x.time),line);
  sh_se('span',decoLabel(x.deco)+' · '+x.pax+' pax',line);
 }
}
function shooterBookingDetail(b){
 const el=$('bookingDetail');el.replaceChildren();el.hidden=false;el.classList.add('shooter-booking-detail');
 const top=sh_se('div','',el,'detail-top');sh_se('h2',shortRef(b.booking_ref),top).id='detailTitle';const close=sh_se('button',tr('Tutup'),top,'secondary');close.type='button';close.onclick=()=>el.close();top.append(badgeStatus(b.status));
 sh_se('h3',b.customer_name||'—',el,'shooter-client-name');
 const feedback=sh_se('p','',el,'shooter-detail-feedback');feedback.setAttribute('role','status');
 for(const slot of (b.slots||[])){
  const card=sh_se('section','',el,'slot-compact shooter-slot-card');const head=sh_se('div','',card,'shooter-slot-head');const info=sh_se('div','',head);sh_se('h3',decoLabel(slot.deco)+' · '+slot.pax+' pax',info);sh_se('p',dateLabel(slot.date)+' · '+timeLabel(slot.time),info);head.append(badgeStatus(slot.status));
  if(b.status==='confirmed'&&slot.status==='confirmed'){
   const button=sh_se('button',tr('Selesaikan sesi'),card,'secondary shooter-complete-button');button.type='button';
   button.onclick=()=>{if(!confirm(adminLanguage==='en'?'Mark this session completed?':'Tandakan sesi ini selesai?'))return;run(async()=>{
    feedback.textContent='';try{const r=await frameRpc('admin_complete_booking_slot',{p_slot_id:slot.id});if(r?.success!==true||r.slot_status!=='completed')throw Error('Completion not verified');
    const fresh=await frameRpc('list_studio_bookings_v2',{p_search:b.booking_ref,p_date:null,p_deco:null,p_status:null,p_page:0,p_archived:false});const next=fresh?.rows?.find(x=>x.id===b.id);if(!next){el.close();await loadBookings(page,true);return;}await loadBookings(page,true,true);shooterBookingDetail(next);
    }catch(e){feedback.textContent=e.message||tr('Permintaan gagal.');}
   })};
  }
 }
 if(!el.open)el.showModal();
}
function detail(b){if(isShooter())return shooterBookingDetail(b);const el=$('bookingDetail');el.classList.remove('shooter-booking-detail');el.replaceChildren();
const add=(tag,text,parent=el,cls='')=>{const e=document.createElement(tag);e.textContent=(['label','button','option','summary','small','dt'].includes(tag)||cls.startsWith('frame-status'))?tr(text):text;e.dataset.copyKey=text;e.className=cls;parent.append(e);return e;};
const top=add('div','',el,'detail-top');const h=add('h2','Butiran '+shortRef(b.booking_ref),top);h.id='detailTitle';const close=add('button',tr('Tutup'),top,'secondary');close.type='button';close.onclick=()=>el.close();top.append(badgeStatus(b.status));
const section=(title,items)=>{const box=add('section','',el,'detail-section');add('h3',title,box);for(const [k,v] of items){const row=add('div','',box,'detail-row');add('span',k,row);add('strong',String(v??'—'),row);}return box;};
const icons={user:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',pay:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M15 15h3"/>',check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',history:'<path d="M3 12a9 9 0 1 0 3-7M3 4v6h6M12 7v5l4 2"/>',edit:'<path d="m4 16 12-12 4 4L8 20H4zM13 7l4 4"/>',chat:'<path d="M21 11a9 9 0 0 1-9 9H3l2-5a9 9 0 1 1 16-4z"/>',cancel:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',archive:'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v13h14V8M9 12h6"/>'};
const icon=(key)=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','detail-icon');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.6');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.innerHTML=icons[key]||icons.calendar;return svg;};
h.textContent=shortRef(b.booking_ref);add('small',tr('Butiran tempahan'),h);close.textContent='×';close.setAttribute('aria-label','Tutup');
const customer=add('details','',el,'customer-compact');const cs=add('summary','',customer);cs.append(icon('user'));const ct=add('div','',cs);add('strong',b.customer_name||'Pelanggan',ct);add('span',b.phone||'—',ct);add('span',tr('Butiran +'),cs,'customer-more');for(const [k,v] of [['No. penuh',b.booking_ref],['Booking ID',b.id],['E-mel',b.email],['Nota',b.notes]]){const r=add('div','',customer,'detail-row');add('span',tr(k),r);add('strong',String(v??'—'),r);}
b.slots.forEach((s,i)=>{const card=add('section','',el,'slot-compact');const head=add('div','',card,'slot-head');add('strong',decoLabel(s.deco)+' · '+s.pax+' pax',head);add('span',b.slots.length+' slot'+(b.slots.length>1?' · '+(i+1)+'/'+b.slots.length:''),head);const line=add('div','',card,'slot-line');const d=add('span','',line);d.append(icon('calendar'),document.createTextNode(dateLabel(s.date)));const t=add('span','',line);t.append(icon('clock'),document.createTextNode(timeLabel(s.time)));add('small',statusLabel(s.status),card);if(s.status==='completed'&&s.id)attachShooter(card,s,el,b);});
const metrics=add('div','',el,'detail-metrics');for(const [k,v] of [['Jumlah',b.total_amount],['Dibayar',b.amount_paid],[['cancelled','expired'].includes(b.status)?'Baki rekod (bukan tuntutan)':'Baki',b.balance_amount]]){const c=add('div','',metrics);add('span',tr(k),c);add('strong',money(v),c);}add('p',tr('Deposit diperlukan: ') +money(b.deposit_amount),el,'deposit-caption');
const frameBox=add('section','',el,'detail-section');const frameHead=add('div','',frameBox);frameHead.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';const frameTitle=add('h3',tr('Tempahan Frame'),frameHead);frameTitle.style.margin='0';const frameButton=sh_sb(frameHead,'Lihat order',async()=>{const data=await frameRpc('admin_get_frames');if(!el.open||!frameBox.isConnected)return;const list=data.orders.filter(r=>r.booking_id===b.id);frameBox.replaceChildren();add('h3',tr('Tempahan Frame'),frameBox);if(!list.length)add('p',tr('Tiada order frame.'),frameBox);for(const r of list){add('p',(r.frame_ref??'—')+' · '+r.frame_size+' × '+r.quantity+' · '+money(r.total_amount)+' · '+tr(frameStatus[r.status]),frameBox);sh_sb(frameBox,'Lihat '+(r.frame_ref??'order'),async()=>{navigate(5);await loadFrames();frameDetail(r);});}});frameButton.style.cssText='width:auto;min-width:0;padding:7px 12px;min-height:34px;font-size:12px;margin:0';if(b.status==='cancelled'&&shooterOwner()){const refundBox=add('section','',el,'detail-section');refundBoxMount(refundBox,b); }const actions=add('section','',el,'detail-section');
add('h3',tr('Tindakan admin'),actions);
const feedback=add('p','',actions);feedback.setAttribute('role','status');
let actionBusy=false;
async function perform(name,args){if(actionBusy||busy)return;actionBusy=true;busy=true;actions.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);feedback.textContent=tr('Memproses…');try{const {data,error}=await db.rpc(name,args);if(error||data?.success!==true){feedback.textContent=error?.message||'Tindakan belum disahkan. Semak rekod sebelum cuba lagi.';return;}feedback.textContent='Berjaya direkodkan.';alert(name==='admin_record_balance_payment'?'Pembayaran berjaya direkodkan. Baki: '+money(data.balance_amount):name==='admin_edit_customer'?'Maklumat pelanggan berjaya dikemas kini.':name==='admin_cancel_booking'?'Tempahan dibatalkan.':name==='admin_archive_booking'?'Tempahan diarkibkan.':name==='admin_reschedule_booking'?'Reschedule berjaya.':'Sesi berjaya dikemas kini.');if(['admin_record_balance_payment','admin_complete_booking_slot'].includes(name)){await refreshOpenBooking(b,el);}else{el.close();await loadBookings(page,true);}}catch{feedback.textContent='Sambungan terganggu. Semak rekod sebelum mengulangi tindakan.';}finally{actionBusy=false;busy=false;actions.querySelectorAll('button,input,select').forEach(x=>x.disabled=false);}}
if(b.status==='confirmed'){const edit=add('button','Edit pelanggan',actions,'secondary');edit.type='button';const form=add('form','',actions,'payment-action');form.hidden=true;edit.onclick=()=>{form.hidden=!form.hidden;};for(const [label,value] of [['No. tempahan penuh',b.booking_ref]]){const l=add('label',label,form);const input=add('input','',l);input.type='text';input.value=value??'';input.readOnly=true;input.style.fontSize='12px';}const fields={};for(const [key,label,type,max] of [['customer_name','Nama','text',100],['phone','Telefon','tel',20],['email','E-mel','email',254],['notes','Nota','text',500]]){const l=add('label',label,form);const input=add('input','',l);input.type=type;input.maxLength=max;input.value=b[key]??'';input.required=key==='customer_name'||key==='phone';fields[key]=input;}const save=add('button',tr('Simpan maklumat'),form);save.type='submit';form.onsubmit=e=>{e.preventDefault();if(actionBusy||busy)return;if(!confirm(tr('Simpan perubahan maklumat pelanggan?')))return;perform('admin_edit_customer',{p_booking_id:b.id,p_name:fields.customer_name.value,p_phone:fields.phone.value,p_email:fields.email.value,p_notes:fields.notes.value});};}
if(b.status==='confirmed'&&Number(b.balance_amount)>0){const form=add('form','',actions,'payment-action');const amount=add('input','',form);amount.type='number';amount.min='0.01';amount.max=String(b.balance_amount);amount.step='0.01';amount.value=Number(b.balance_amount).toFixed(2);amount.required=true;amount.setAttribute('aria-label','Jumlah bayaran RM');const method=add('select','',form);method.setAttribute('aria-label','Kaedah bayaran');for(const [v,t] of [['cash','Tunai'],['qr','QR']]){const o=add('option',t,method);o.value=v;}const btn=add('button','Rekod bayaran',form);btn.type='submit';let key=crypto.randomUUID(),last='';form.onsubmit=e=>{e.preventDefault();if(actionBusy)return;const n=Number(amount.value);if(!Number.isFinite(n)||n<=0||n>Number(b.balance_amount))return;const signature=JSON.stringify([n,method.value]);if(last&&last!==signature){feedback.textContent='Semak semula rekod sebelum menukar bayaran selepas percubaan terdahulu.';return;}if(!confirm('Sahkan bayaran '+money(n)+' melalui '+method.value.toUpperCase()+' telah diterima?'))return;last=signature;perform('admin_record_balance_payment',{p_booking_id:b.id,p_amount:n,p_idempotency_key:key,p_payment_method:method.value,p_transaction_reference:null});};}
if(b.status==='confirmed'){b.slots.forEach((slot,i)=>{if(slot.status!=='confirmed')return;if(!slot.id){add('p','ID slot tidak diterima. Kemas kini SQL senarai tempahan dahulu.',actions);return;}const btn=add('button','Selesai Slot '+(i+1),actions,'secondary');btn.textContent=tr('Selesai Slot')+' '+(i+1);btn.type='button';btn.onclick=()=>{if(confirm(tr('Sahkan sesi Slot ')+(i+1)+tr(' telah selesai?')))perform('admin_complete_booking_slot',{p_slot_id:slot.id});};});}

if(b.cancellation_reason) section('Pembatalan',[['Sebab',b.cancellation_reason],['Nota',b.cancellation_notes]]);
if(b.archived_at) add('p',tr('Tempahan diarkibkan.'),actions);
const hist=add('button','Sejarah reschedule',actions,'secondary');hist.type='button';hist.onclick=async()=>{hist.disabled=true;try{const {data,error}=await db.rpc('admin_reschedule_history',{p_booking_id:b.id});if(error)throw error;const box=add('div','',hist.parentElement,'history-results');if(!data.length)add('p',tr('Tiada sejarah.'),box);for(const h of data){add('p',adminDateTime(h.created_at)+' · '+h.reason+' · '+money(h.previous_total)+' → '+money(h.new_total)+' · Admin: '+h.changed_by,box);for(const [label,slots] of [['Asal',h.previous_slots],['Baharu',h.new_slots]])add('p',tr(label)+': '+slots.map(s=>dateLabel(s.booking_date)+' '+timeLabel(s.slot_time)+' '+decoLabel(s.deco)+' '+s.pax+' pax').join(' / '),box);}}catch(e){feedback.textContent=e.message||tr('Sejarah gagal dimuatkan.');hist.disabled=false;}};
if(!b.archived_at&&['pending','confirmed'].includes(b.status)){const f=add('form','',actions,'payment-action');const reason=add('select','',f);for(const [v,t] of [['client_cancel','Pelanggan batal'],['mia','Tidak dapat dihubungi'],['no_show','Tidak hadir'],['other','Lain-lain']]){const o=add('option',t,reason);o.value=v;}const notes=add('input','',f);notes.placeholder=tr('Nota pembatalan');notes.maxLength=500;const btn=add('button','Batalkan tempahan',f);btn.type='submit';f.onsubmit=e=>{e.preventDefault();if(confirm(tr('Batalkan tempahan? Deposit kekal dalam rekod. Owner boleh rekod refund selepas pembatalan.')))perform('admin_cancel_booking',{p_booking_id:b.id,p_reason:reason.value,p_notes:notes.value});};}
if(!b.archived_at&&['cancelled','expired'].includes(b.status)&&isManager()){const btn=add('button','Delete / Archive',actions,'secondary');btn.type='button';btn.onclick=()=>{if(confirm(tr('Arkibkan tempahan? Rekod kewangan dikekalkan.')))perform('admin_archive_booking',{p_booking_id:b.id});};}
if(!b.archived_at&&b.status==='confirmed'&&b.slots.every(s=>s.status==='confirmed')){
 const toggle=add('button','Reschedule tempahan',actions,'secondary');toggle.type='button';const f=add('form','',actions,'payment-action');f.hidden=true;toggle.onclick=()=>{f.hidden=!f.hidden;};
 const fields=[];let preview=null;let rescheduleConfig=null;const configStatus=add('p','',f);const configCopy=(ms,en)=>adminLanguage==='en'?en:ms;const rescheduleTime=(v)=>String(v??'').slice(0,5);const rangeLabel=(v,id)=>{const start=rescheduleTime(v),m=/^(\d{2}):(\d{2})$/.exec(start),duration=Number(rescheduleConfig?.[id]?.session_minutes);if(!m||!Number.isInteger(duration)||duration<1)return start;const end=(Number(m[1])*60+Number(m[2])+duration)%1440;return start+' – '+String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0');};const summary=add('p','',f);const invalidate=()=>{preview=null;summary.textContent=tr('Semak harga sebelum simpan.');};
 for(const [i,s] of b.slots.entries()){const group=add('div','',f);add('strong','Slot '+(i+1),group);const date=add('input','',add('label',tr('Tarikh'),group));date.type='date';date.value=s.date;date.required=true;const deco=add('select','',add('label',tr('Dekorasi'),group));const current=add('option',decoLabel(s.deco),deco);current.value=s.deco;deco.value=s.deco;deco.disabled=true;const time=add('select','',add('label',tr('Masa'),group));time.hidden=true;const picker=add('div','',group,'slot-picker');const toggle=add('button',timeLabel(s.time),picker,'slot-picker-toggle');toggle.type='button';toggle.setAttribute('aria-expanded','false');const grid=add('div','',picker,'reschedule-time-grid');grid.hidden=true;const setOpen=v=>{grid.hidden=!v;toggle.setAttribute('aria-expanded',String(v));};toggle.onclick=()=>{if(!busy&&!actionBusy)setOpen(grid.hidden);};grid.setAttribute('role','group');grid.setAttribute('aria-label',tr('Pilih masa slot ')+(i+1));const renderTimes=()=>{toggle.textContent=time.selectedOptions[0]?.textContent||tr('Pilih masa');grid.replaceChildren();const buckets=[['Sesi pagi',[]],['Sesi tengah hari & petang',[]],['Sesi malam',[]]];for(const o of time.options){if(!o.value)continue;const h=Number(o.value.slice(0,2));buckets[h<12?0:h<18?1:2][1].push(o);}for(const [label,opts] of buckets){if(!opts.length)continue;add('small',tr(label),grid,'slot-grid-heading');const row=add('div','',grid,'slot-grid-row');for(const o of opts){const btn=add('button',o.textContent,row,'slot-grid-button');btn.type='button';btn.setAttribute('aria-pressed',String(time.value===o.value));btn.onclick=()=>{if(busy||actionBusy||loading)return;time.value=o.value;toggle.textContent=o.textContent;setOpen(false);invalidate();for(const x of grid.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x===btn));};}}};const initial=add('option',timeLabel(s.time),time);initial.value=s.time;const pax=add('input','',add('label',tr('Pax'),group));pax.type='number';pax.min=1;pax.step=1;pax.required=true;pax.value=s.pax;const paxHint=add('small','',group);const updatePaxLimit=()=>{const c=rescheduleConfig?.[deco.value];const max=Number(c?.max_pax);if(!Number.isInteger(max)||max<1){pax.removeAttribute('max');pax.setCustomValidity(configCopy('Konfigurasi backdrop belum tersedia.','Backdrop configuration unavailable.'));paxHint.textContent=pax.validationMessage;return;}pax.max=max;paxHint.textContent=configCopy('Maksimum ','Maximum ')+max+' pax · '+c.session_minutes+' min + '+c.buffer_minutes+' min buffer';pax.setCustomValidity(Number(pax.value)>max?configCopy('Maksimum ','Maximum ')+max+' pax':'');};updatePaxLimit();pax.addEventListener('input',updatePaxLimit);let seq=0;let loading=false;const status=add('small','',group);status.setAttribute('role','status');const load=async(preserve=false)=>{const token=++seq;const previous=preserve?time.value:'';loading=true;invalidate();toggle.textContent=tr('Memuatkan slot…');grid.replaceChildren();add('small',tr('Memuatkan slot…'),grid);time.replaceChildren();const placeholder=add('option',tr('Memuatkan slot…'),time);placeholder.value='';time.disabled=true;status.textContent='';try{if(!date.value){placeholder.textContent=tr('Pilih tarikh dahulu');return;}if(rescheduleConfig?.[deco.value]?.timing_locked!==true){placeholder.textContent=configCopy('Timing belum dikunci','Timing not locked');return;}const {data,error}=await db.rpc('admin_available_slots',{p_booking_id:b.id,p_deco:deco.value,p_date:date.value});if(token!==seq)return;if(error)throw error;placeholder.textContent=data.length?'Pilih masa':'Tiada slot kosong';for(const slot of data){const o=add('option',rangeLabel(slot.slot_time,deco.value),time);o.value=slot.slot_time;if(previous&&String(previous).slice(0,5)===String(slot.slot_time).slice(0,5))time.value=o.value;}if(!data.length)status.textContent=tr('Tiada slot kosong untuk pilihan ini.');}catch(e){if(token!==seq)return;placeholder.textContent=tr('Slot gagal dimuatkan');status.textContent='Semakan gagal. Tukar tarikh atau dekorasi untuk cuba lagi.';}finally{if(token===seq){loading=false;time.disabled=false;renderTimes();}}};date.onchange=()=>load();deco.onchange=()=>{updatePaxLimit();load();};fields.push({date,deco,time,pax,load,updatePaxLimit,original:s.deco,isLoading:()=>loading});}
 let initialLoaded=false,configLoading=false;f.addEventListener('satwo-open',async()=>{if(initialLoaded||configLoading)return;configLoading=true;configStatus.textContent=configCopy('Memuatkan konfigurasi backdrop…','Loading backdrop configuration…');try{const publicResult=await db.rpc('satwo_get_public_backdrop_config');if(publicResult.error)throw publicResult.error;const publicConfig=publicResult.data||{};const registryResult=await db.rpc('satwo_get_backdrop_registry');const rows=!registryResult.error&&Array.isArray(registryResult.data)?registryResult.data.filter(r=>!r.is_archived):Object.keys(publicConfig).map(id=>({id}));const entries=await Promise.all(rows.map(async r=>{const base=publicConfig[r.id]||{};let timing={};try{const result=await db.rpc('satwo_get_backdrop_timing',{p_deco:r.id});if(!result.error&&result.data?.id===r.id)timing=result.data;}catch{}return [r.id,{...base,...timing,max_pax:r.max_pax??base.max_pax,name:r.name||decoLabel(r.id)}];}));rescheduleConfig=Object.fromEntries(entries);if(!f.isConnected)return;for(const field of fields){field.deco.replaceChildren();for(const [id,c] of entries){if(c.timing_locked!==true&&id!==field.original)continue;const o=add('option',c.name,field.deco);o.value=id;}if(!Array.from(field.deco.options).some(o=>o.value===field.original)){const o=add('option',decoLabel(field.original),field.deco);o.value=field.original;}field.deco.value=field.original;field.deco.disabled=false;field.updatePaxLimit();field.load(true);}initialLoaded=true;configStatus.textContent=configCopy('Hanya backdrop dengan timing dikunci boleh dipilih untuk pindah slot.','Only backdrops with locked timing are available for moves.');}catch(e){configStatus.textContent=configCopy('Konfigurasi gagal dimuatkan. Tutup dan buka semula reschedule.','Configuration failed to load. Close and reopen reschedule.');}finally{configLoading=false;}}); const reason=add('input','',add('label',tr('Sebab reschedule (optional)'),f));reason.placeholder=tr('Nyatakan sebab jika perlu');reason.maxLength=500;let override=null;if(isManager()){const l=add('label',adminLanguage==='en'?'Admin / Owner override rescheduling limit':'Owner: pintas had penjadualan semula',f);override=add('input','',l);override.type='checkbox';}
 const review=add('button',tr('Preview harga'),f);review.type='button';const save=add('button',tr('Sahkan reschedule'),f);save.type='submit';f.addEventListener('input',invalidate);f.addEventListener('change',invalidate);
 const args=()=>({p_booking_id:b.id,p_slots:fields.map(x=>({booking_date:x.date.value,deco:x.deco.value,slot_time:x.time.value,pax:Number(x.pax.value)})),p_reason:reason.value,p_override:!!override?.checked});
 review.onclick=async()=>{if(!initialLoaded)return;if(fields.some(x=>x.isLoading()||!x.time.value)){summary.textContent=tr('Tunggu semakan dan pilih masa untuk semua slot.');return;}if(!f.reportValidity()||busy||actionBusy)return;const a=args();preview=null;review.disabled=true;try{const {data,error}=await db.rpc('admin_reschedule_booking',{...a,p_preview:true});if(error||!data?.success)throw error||Error(tr('Preview gagal'));if(JSON.stringify(a)!==JSON.stringify(args()))return;preview={signature:JSON.stringify(a),total:data.total_amount};summary.textContent=tr('Harga asal ')+money(data.previous_total)+' · Baharu '+money(data.total_amount)+' · Diskaun '+money(data.discount_amount)+' · Deposit '+money(data.deposit_amount)+' · Baki '+money(data.balance_amount)+(data.short_notice?tr(' · Notis pendek (24–48 jam)'):'');}catch(e){summary.textContent=e.message||tr('Preview gagal.');}finally{review.disabled=false;}};
 f.onsubmit=e=>{e.preventDefault();if(!initialLoaded||!f.reportValidity())return;if(fields.some(x=>x.isLoading()||!x.time.value)){summary.textContent=tr('Pilih masa yang tersedia dahulu.');return;}const a=args();if(!preview||preview.signature!==JSON.stringify(a)){summary.textContent=tr('Preview harga dahulu.');return;}if(confirm(tr('Sahkan reschedule pada jumlah ')+money(preview.total)+'?'))perform('admin_reschedule_booking',{...a,p_preview:false,p_expected_total:preview.total});};
}

// Compact action groups: move existing controls without replacing their handlers.
const actionNodes=Array.from(actions.children).filter(x=>x!==feedback&&x.tagName!=='H3');
const groups=add('div','',actions,'action-groups');
const group=(title)=>{const d=add('details','',groups,'action-group');add('summary',title,d);return add('div','',d,'action-content');};
let current=null;
for(const node of actionNodes){
 const label=node.tagName==='BUTTON'?node.dataset.copyKey:'';
 if(label==='Edit pelanggan'){current=group('Edit pelanggan');current.append(node);continue;}
 if(label==='Reschedule tempahan'){current=group('Reschedule tempahan');current.append(node);continue;}
 if(label==='Sejarah reschedule'){current=group('Sejarah reschedule');current.append(node);continue;}
 if(label==='Delete / Archive'){current=group('Arkib tempahan');current.append(node);continue;}
 if(label.startsWith('Selesai Slot')){if(!current||current.parentElement.querySelector('summary').dataset.copyKey!=='Selesaikan sesi')current=group('Selesaikan sesi');current.append(node);continue;}
 if(node.tagName==='FORM'&&node.querySelector('button[type="submit"]')?.dataset.copyKey==='Rekod bayaran')current=group('Rekod pembayaran');
 if(node.tagName==='FORM'&&node.querySelector('button[type="submit"]')?.dataset.copyKey==='Batalkan tempahan')current=group('Pembatalan tempahan');
 if(!current)current=group('Maklumat tambahan');current.append(node);
}
groups.addEventListener('toggle',e=>{if(e.target.tagName==='DETAILS'&&e.target.open&&!actionBusy){for(const d of groups.querySelectorAll('details'))if(d!==e.target)d.open=false;const form=e.target.querySelector('form');if(form)form.dispatchEvent(new Event('satwo-open'));}},true);
// Remove redundant toggle buttons: the accordion itself opens the form.
for(const d of groups.querySelectorAll('details')){const content=d.querySelector('.action-content');const first=content.firstElementChild;if(first?.tagName==='BUTTON'&&['Edit pelanggan','Reschedule tempahan'].includes(first.dataset.copyKey)&&first.nextElementSibling?.tagName==='FORM'){first.nextElementSibling.hidden=false;first.remove();}}
// Keep history results inside their own group.
const phone=String(b.phone??'').replace(/[\s()+-]/g,'').replace(/^0/,'60');if(/^601\d{8,9}$/.test(phone)){const link=add('a','WhatsApp',groups,'action-link');link.prepend(icon('chat'));link.href='https://wa.me/'+phone;link.target='_blank';link.rel='noopener noreferrer';}
const order=['Rekod pembayaran','Selesaikan sesi','Reschedule tempahan','Sejarah reschedule','Edit pelanggan','WhatsApp','Pembatalan tempahan','Arkib tempahan'];const keys=['pay','check','calendar','history','edit','chat','cancel','archive'];for(const d of Array.from(groups.children)){const label=d.querySelector('summary')?.dataset.copyKey||d.textContent;const i=order.indexOf(label);d.style.order=i<0?9:i;if(d.tagName==='DETAILS'){d.querySelector('summary').prepend(icon(keys[i]));if(i>=6)d.classList.add('danger-action');}}
for(const node of groups.querySelectorAll('button,summary')){for(const child of node.childNodes){if(child.nodeType===3){const key=child.nodeValue.trim();if(Object.hasOwn(languageDictionary,key))child.nodeValue=tr(key);}}}el.hidden=false;if(!el.open)el.showModal();close.focus();}
async function refreshOpenBooking(b,dialog,slotId=null){
 if(!dialog.open){await loadBookings(page,true);return;}
 const scroll=dialog.scrollTop;
 try{
  const {data,error}=await db.rpc('list_studio_bookings_v2',{p_search:b.booking_ref,p_date:null,p_deco:null,p_status:null,p_page:0,p_archived:!!b.archived_at});
  const fresh=data?.rows?.find(x=>x.id===b.id);
  if(error||!fresh)throw Error('Rekod terkini tidak dapat dimuatkan.');
  if(!dialog.open){await loadBookings(page,true);return;}
  detail(fresh);
  const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent=tr('Berjaya direkodkan. Maklumat tempahan dikemas kini.');dialog.querySelector('.detail-top').after(notice);
  dialog.scrollTop=scroll;
  if(slotId){const box=Array.from(dialog.querySelectorAll('.shooter-assignment')).find(x=>x.dataset.slotId===slotId);if(box){try{await box.openAssignment();}catch{notice.textContent+=' Semak shooter semula untuk melihat assignment.';}}}
  await loadBookings(page,true,true);
 }catch(e){if(dialog.open){const notice=document.createElement('p');notice.setAttribute('role','alert');notice.textContent='Tindakan berjaya direkodkan, tetapi paparan terkini gagal dimuatkan. Tutup dan buka semula tempahan sebelum tindakan seterusnya.';const top=dialog.querySelector('.detail-top');top.after(notice);for(const node of Array.from(dialog.children)){if(node!==top&&node!==notice)node.remove();}}else message('Rekod berjaya disimpan. Muat semula senarai.');}
}
$('bookingDetail').addEventListener('close',()=>{$('bookingDetail').hidden=true;$('bookingDetail').replaceChildren();});
$('resetFilters').addEventListener('click',()=>{$('filters').reset();run(()=>loadBookings(0));});
async function refreshBookingBackdropFilter(){
 const select=$('decoBooking'),selected=select.value;
 let rows;try{const r=await db.rpc('satwo_get_backdrop_registry');if(!r.error&&Array.isArray(r.data))rows=r.data;}catch{}
 if(!rows){try{const r=await db.rpc('satwo_get_published_backdrops');if(!r.error&&r.data){backdropNames=r.data;rows=Object.keys(r.data).map(id=>({id}));}}catch{}}
 if(!rows)return;
 const archived=$('archiveFilter').checked;
 const choices=rows.filter(r=>archived||!r.is_archived);
 if(selected&&!choices.some(r=>r.id===selected))choices.push({id:selected});
 select.replaceChildren(new Option(tr('Semua'),''));
 for(const r of choices)select.add(new Option(r.name||decoLabel(r.id),r.id));
 select.value=selected;
}
async function loadBookings(n,keepFilters=false,keepDetail=false){if(n===0){await refreshBookingBackdropFilter();if($('ready').hidden||$('bookingsPanel').hidden)return;}if(!keepDetail)clearBookings();if(n===0&&!keepFilters)activeFilters={p_search:$('searchBooking').value.trim(),p_date:$('dateBooking').value||null,p_deco:$('decoBooking').value||null,p_status:$('statusBooking').value||null};$('bookingInfo').textContent=tr('Memuatkan…');const {data,error}=await db.rpc(bookingRpcName(),{...activeFilters,p_page:n,p_archived:isShooter()?false:$('archiveFilter').checked});if($('ready').hidden||$('bookingsPanel').hidden)return;if(error||!data){$('bookingInfo').textContent='Akses ditolak atau data gagal dimuatkan.';return;}page=n;total=data.total;$('prevBooking').parentElement.hidden=total<=25;$('bookingInfo').textContent=adminLanguage==='en'?`${total} bookings · Page ${page+1} of ${Math.max(1,Math.ceil(total/25))}`:`${total} tempahan · Halaman ${page+1} daripada ${Math.max(1,Math.ceil(total/25))}`;if(isShooter()){
 table($('bookingList'),['No. tempahan','Nama','Slot','Status','Butiran'],data.rows.map(b=>[shortRef(b.booking_ref),b.customer_name,'',statusLabel(b.status),'']));
 $('bookingList').querySelectorAll('tbody tr').forEach((r,i)=>{bookingSlotLines(r.cells[2],data.rows[i].slots);r.cells[3].replaceChildren(badgeStatus(data.rows[i].status));sh_sb(r.lastElementChild,'Lihat',async()=>detail(data.rows[i]));});
 $('bookingList').classList.remove('compact-manager-bookings');compactTable($('bookingList'),'compact-bookings');return data.rows;
 }table($('bookingList'),['No. tempahan','Nama','Telefon','Slot','Jumlah','Status','Butiran'],data.rows.map(b=>[shortRef(b.booking_ref),b.customer_name,b.phone,'',money(b.total_amount),statusLabel(b.status),'']));const rows=$('bookingList').querySelectorAll('tbody tr');rows.forEach((r,i)=>{bookingSlotLines(r.cells[3],data.rows[i].slots);sh_sb(r.lastElementChild,'Lihat',async()=>detail(data.rows[i]));r.cells[5].replaceChildren(badgeStatus(data.rows[i].status));});$('bookingList').classList.remove('compact-bookings');compactTable($('bookingList'),'compact-manager-bookings');return data.rows;}
$('filters').addEventListener('submit',e=>{e.preventDefault();run(()=>loadBookings(0));});$('prevBooking').addEventListener('click',()=>{if(page>0)run(()=>loadBookings(page-1));});$('nextBooking').addEventListener('click',()=>{if((page+1)*25<total)run(()=>loadBookings(page+1));});

document.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>document.querySelector('.nav[data-page="'+b.dataset.jump+'"]').click()));


// Schedule management: authenticated RPCs only.
const scheduleDateKey='satwo-admin-schedule-date-v1';
function validScheduleDate(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;}
function readScheduleDate(){try{const v=sessionStorage.getItem(scheduleDateKey);if(validScheduleDate(v))return v;}catch{}return new Date(Date.now()+8*3600000).toISOString().slice(0,10);}
let scheduleDate=readScheduleDate();
function setScheduleDate(v){if(!validScheduleDate(v))return false;scheduleDate=v;try{sessionStorage.setItem(scheduleDateKey,v);}catch{}return true;}
let scheduleSeq=0;
function clearSchedule(){scheduleSeq++;$('schedulePanel').replaceChildren();}
function se(tag,text,parent,cls=''){const e=document.createElement(tag);e.textContent=(['label','button','option','summary','small','dt'].includes(tag)||cls.startsWith('frame-status'))?tr(text):text;e.className=cls;parent.append(e);return e;}
function sb(text,parent,fn,cls='secondary'){const b=se('button',text,parent,cls);b.type='button';b.onclick=fn;return b;}
async function loadSchedule(){
 const seq=++scheduleSeq,root=$('schedulePanel');root.replaceChildren();
 const toolbar=se('div','',root,'schedule-toolbar');
 const date=se('input','',toolbar);date.type='date';date.setAttribute('aria-label','Tarikh jadual');date.value=scheduleDate;
 const move=n=>{const d=new Date(date.value+'T12:00:00Z');if(!Number.isFinite(+d))return;d.setUTCDate(d.getUTCDate()+n);setScheduleDate(d.toISOString().slice(0,10));run(loadSchedule);};
 sb('‹ Sebelum',toolbar,()=>move(-1));sb('Seterusnya ›',toolbar,()=>move(1));sb('Refresh',toolbar,()=>{if(setScheduleDate(date.value)){run(loadSchedule);}});date.onchange=()=>{if(setScheduleDate(date.value)){run(loadSchedule);}};
 const info=se('p',tr('Memuatkan jadual…'),root,'schedule-info');info.setAttribute('role','status');
 const {data,error}=await db.rpc('admin_get_daily_schedule',{p_date:scheduleDate});
 if(seq!==scheduleSeq||$('ready').hidden||root.hidden)return;
 if(error||data?.success!==true){info.textContent=error?.message||'Jadual gagal dimuatkan.';return;}
 info.textContent=dateLabel(data.date)+' · Public booking '+tr(data.booking_enabled?'BUKA':'TUTUP');
 const counts={total:0,booked:0,free:0,blocked:0,past:0};const metrics=se('div','',root,'schedule-metrics');const nav=se('div','',root,'schedule-slide-nav');const cols=se('div','',root,'schedule-columns schedule-horizontal');cols.tabIndex=0;cols.setAttribute('aria-label',adminLanguage==='en'?'Backdrop schedules':'Jadual backdrop');const shift=n=>cols.scrollBy({left:n*(cols.firstElementChild?.offsetWidth+12||300),behavior:'smooth'});sb('‹',nav,()=>shift(-1)).setAttribute('aria-label','Previous backdrop');se('span',adminLanguage==='en'?'Slide to view backdrops':'Leret untuk lihat backdrop',nav);sb('›',nav,()=>shift(1)).setAttribute('aria-label','Next backdrop');let drag=null;cols.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button,input,select,a'))return;drag={x:e.clientX,y:e.clientY,left:cols.scrollLeft,active:false};});cols.addEventListener('pointermove',e=>{if(!drag||!e.buttons)return;const dx=e.clientX-drag.x;if(!drag.active&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(e.clientY-drag.y)){drag.active=true;cols.setPointerCapture(e.pointerId);}if(drag.active){cols.scrollLeft=drag.left-dx;e.preventDefault();}});for(const event of ['pointerup','pointercancel','lostpointercapture'])cols.addEventListener(event,()=>{drag=null;});
 async function mutate(name,args){if(busy)return;await run(async()=>{const {data,error}=await db.rpc(name,args);if(error||data?.success!==true){info.textContent=error?.message||'Perubahan gagal. Semak jadual sebelum cuba lagi.';return;}await loadSchedule();});}
 const timingResult=await db.rpc('satwo_get_public_backdrop_config');
 if(seq!==scheduleSeq||$('ready').hidden||root.hidden)return;
 const timingConfig=timingResult.error?{}:timingResult.data||{};const timingRows=await Promise.all(Object.keys(data.decorations||{}).map(async id=>{try{const r=await db.rpc('satwo_get_backdrop_timing',{p_deco:id});return [id,!r.error&&r.data?.id===id?r.data.timing_locked:timingConfig[id]?.timing_locked];}catch{return [id,timingConfig[id]?.timing_locked];}}));if(seq!==scheduleSeq||$('ready').hidden||root.hidden)return;const locks=new Map(timingRows);
 for(const [deco,d] of Object.entries(data.decorations||{})){
 if(!d)continue;const col=se('section','',cols,'schedule-column');se('h3',d.name||decoLabel(deco),col);
 const locked=locks.get(deco);
 se('p',`${d.session_minutes} min ${adminLanguage==='en'?'session':'sesi'} + ${d.buffer_minutes} min buffer · ${d.slot_interval} min interval`,col,'schedule-info');
 if(d.is_archived)se('small',adminLanguage==='en'?'Archived':'Diarkibkan',col);
 else if(locked===false)se('small',adminLanguage==='en'?'Draft timing — lock before blocking slots.':'Timing draf — kunci sebelum sekat slot.',col);
 else if(locked===true)se('small',adminLanguage==='en'?'Timing locked':'Timing dikunci',col);
 else se('small',adminLanguage==='en'?'Timing status unavailable':'Status timing tidak tersedia',col);const list=se('div','',col,'schedule-scroll-list');list.tabIndex=0; if(d.is_closed)se('p',tr('Ditutup')+(d.reason?' · '+d.reason:''),list,'schedule-closed');
 const bookings=new Map((d.bookings||[]).map(b=>[String(b.slot_time).slice(0,5),b]));const blocks=new Map((d.blocked_slots||[]).map(b=>[String(b.slot_time).slice(0,5),b]));const slots=new Map((d.slots||[]).map(s=>[String(s.slot_time).slice(0,5),s]));for(const t of [...bookings.keys(),...blocks.keys()])if(!slots.has(t))slots.set(t,{slot_time:t,is_past:true,outside:true});
 for(const [t,s] of [...slots].sort((a,b)=>a[0].localeCompare(b[0]))){const b=bookings.get(t),bl=blocks.get(t);const status=b?b.status:bl?'blocked':s.is_past?'past':'free';counts.total++;if(b)counts.booked++;else counts[status]++;const tile=se('div','',list,'schedule-slot schedule-'+status);const end=(b||bl||s).session_end;se('strong',t+(end?' – '+String(end).slice(0,5):''),tile);se('span',b?statusLabel(b.status)+' · '+b.booking_ref+' · '+b.pax+' pax':bl?tr('Disekat'):s.is_past?tr('Telah berlalu'):tr('Kosong'),tile);if(s.outside)se('small',tr('Di luar jadual semasa'),tile);if(b){se('span',b.customer_name||'',tile);sb(adminLanguage==='en'?'View booking':'Lihat tempahan',tile,()=>run(async()=>{navigate(1);$('filters').reset();$('searchBooking').value=b.booking_ref;await loadBookings(0); }));}else if(!isShooter()&&(bl||(!s.is_past&&!d.is_closed&&!d.is_archived&&locked===true))){if(bl?.reason)se('span',bl.reason,tile);sb(bl?tr('Buka sekatan'):'Sekat slot',tile,()=>{let reason=null;if(!bl){reason=prompt(tr('Sebab sekatan (optional):'),'');if(reason===null)return;}if(!confirm((bl?tr('Buka sekatan'):tr('Sekat'))+' '+decoLabel(deco)+' '+timeLabel(t)+'?'))return;mutate('admin_set_slot_block',{p_deco:deco,p_date:scheduleDate,p_time:t,p_block:!bl,p_reason:reason});});}}
 }
 for(const [k,t] of [['total','Jumlah slot'],['booked','Ditempah'],['free','Kosong'],['blocked','Disekat'],['past','Berlalu']]){const m=se('div','',metrics);se('span',tr(t),m);se('strong',String(counts[k]),m);}
}

// Payment management: read-only authenticated RPCs.
let paymentSeq=0;
function clearPayments(){paymentSeq++;$('paymentPanel').replaceChildren();}
async function loadPayments(){
 const seq=++paymentSeq,root=$('paymentPanel');root.replaceChildren();
 if(shooterOwner()){const details=sh_se('details','',root,'payment-collection-summary');const summary=sh_se('summary',tr('Ringkasan kutipan'),details);const box=sh_se('div','',details,'payment-review payment-collection-body');details.addEventListener('toggle',()=>{if(details.open&&!box.hasChildNodes())refundTotals(box);});}
 se('p',tr('Ringkasan booking termasuk ujian · sebelum caj gateway · tunai selepas refund dan bank-in.'),root,'payment-note');
 const cards=se('div','',root,'payment-metrics');
 const info=se('p',tr('Memuatkan ringkasan…'),root,'payment-note');info.setAttribute('role','status');
 const toolbar=se('div','',root,'payment-tools');
 const reviewBox=se('section','',root,'payment-review');reviewBox.hidden=true;
 const reviewBtn=sb('Semakan pembayaran',toolbar,()=>run(async()=>{if(!reviewBox.hidden){reviewBox.hidden=true;reviewBox.replaceChildren();return;}reviewBox.hidden=false;await fetchReviews();}));
 sb('Export CSV',toolbar,()=>run(exportPayments));
 const bankBox=se('section','',root,'payment-review');bankBox.hidden=true;
 se('h3',tr('Rekod tunai dimasukkan ke bank'),bankBox);
 const bf=se('form','',bankBox,'review-form');
 const bankAmount=se('input','',se('label',tr('Jumlah (RM)'),bf));bankAmount.type='number';bankAmount.min='.01';bankAmount.step='.01';bankAmount.required=true;
 const bankName=se('input','',se('label','Bank penerima',bf));bankName.required=true;bankName.maxLength=100;
 const bankRef=se('input','',se('label','Rujukan (optional)',bf));bankRef.maxLength=200;
 const bankNotes=se('input','',se('label','Catatan (optional)',bf));bankNotes.maxLength=500;
 se('button','Sahkan bank-in',bf).type='submit';sb(tr('Tutup'),bankBox,()=>{bankBox.hidden=true;});
 const bankMsg=se('p',tr('Rekod sahaja selepas duit benar-benar dimasukkan ke bank.'),bankBox);const bankKey=crypto.randomUUID();let bankSig=null;
 bf.onsubmit=e=>{e.preventDefault();if(busy||!active()||!shooterOwner())return;const args={p_request_key:bankKey,p_amount:Number(bankAmount.value),p_bank:bankName.value.trim(),p_reference:bankRef.value.trim(),p_notes:bankNotes.value.trim()};const sig=JSON.stringify(args);if(bankSig&&bankSig!==sig){bankMsg.textContent='Semak sejarah sebelum membuat permintaan lain.';return;}if(!confirm('Sahkan tunai '+money(args.p_amount)+' telah dimasukkan ke bank?'))return;bankSig=sig;run(async()=>{try{await frameRpc('admin_record_cash_bankin',args);await loadPayments();}catch(e){bankMsg.textContent=e.message+' — semak sejarah sebelum cuba semula.';}});};
 if(shooterOwner()){
 const history=se('section','',root,'payment-review');history.hidden=true;
 sb('Sejarah bank-in',toolbar,()=>run(async()=>{history.hidden=!history.hidden;if(history.hidden)return;history.replaceChildren();const rows=await frameRpc('admin_cash_bankin_history');if(!active())return;se('h3',tr('Sejarah bank-in'),history);sb('Export CSV bank-in',history,()=>voucherCSV('satwo-bank-in.csv',['id','amount','bank','reference','notes','recorded_by','created_at'],rows));table(history,['Tarikh','Jumlah','Bank','Rujukan','Catatan'],rows.map(r=>[adminDateTime(r.created_at),money(r.amount),r.bank,r.reference||'—',r.notes||'—']));}));
 const refunds=se('section','',root,'refund-box');refunds.hidden=true;sb('Rekod refund',toolbar,()=>run(async()=>{refunds.hidden=!refunds.hidden;if(!refunds.hidden)await refundBoxMount(refunds,null);}));
 }

 const form=se('form','',root,'payment-filters');
 const input=(label,type)=>{const x=se('input','',se('label',label,form));x.type=type;return x;};
 const search=input('Carian','search');search.maxLength=100;search.placeholder=tr('Nama / no. tempahan');
 const select=(label,opts)=>{const x=se('select','',se('label',label,form));for(const [v,t] of opts){const o=se('option',t,x);o.value=v;}return x;};
 const method=select('Kaedah',[['','Semua'],['fpx','FPX'],['cash','Tunai'],['qr','QR'],['bank_transfer','Pindahan bank']]);
 const type=select('Jenis',[['','Semua'],['deposit','Deposit'],['balance','Baki']]);
 const from=input('Dari','date'),to=input('Hingga','date');
 const submit=se('button',tr('Cari'),form);submit.type='submit';
 sb('Reset',form,()=>{form.reset();run(()=>fetchRows(1));});
 const status=se('p','',root,'payment-note');status.setAttribute('role','status');
 const list=se('div','',root,'tableScroll');const pager=se('div','',root,'pager');
 let current=1,total=1,applied=null;
 const prev=sb(tr('Sebelumnya'),pager,()=>{if(current>1)run(()=>fetchRows(current-1,false));});
 const next=sb(tr('Seterusnya'),pager,()=>{if(current<total)run(()=>fetchRows(current+1,false));});
 const active=()=>seq===paymentSeq&&!root.hidden&&!$('ready').hidden;
 async function fetchRows(page,apply=true){
 if(!active())return;if(apply||!applied){if(from.value&&to.value&&from.value>to.value){status.textContent=tr('Julat tarikh tidak sah.');return;}applied={p_search:search.value.trim()||null,p_method:method.value||null,p_type:type.value||null,p_date_from:from.value||null,p_date_to:to.value||null};}
 status.textContent='Memuatkan transaksi…';list.replaceChildren();
 const {data,error}=await db.rpc('admin_list_payments',{...applied,p_page:page,p_page_size:25});if(!active())return;
 if(error||!data?.success){status.textContent=tr('Gagal memuatkan transaksi. Cuba semula.');return;}
 current=Number(data.page);total=Number(data.total_pages);status.textContent=adminLanguage==='en'?`${data.total_records} transactions · Page ${current} / ${total}`:`${data.total_records} transaksi · Halaman ${current} / ${total}`;
 table(list,['No. tempahan','Pelanggan','Tarikh bayaran','Jenis','Kaedah','Jumlah','Status tempahan','Rujukan transaksi'],(data.payments||[]).map(p=>[p.booking_ref,p.customer_name,adminDateTime(p.created_at),p.payment_type==='deposit'?'Deposit':tr('Baki'),tr(({fpx:'FPX',cash:'Tunai',qr:'QR',bank_transfer:'Pindahan bank'})[p.payment_method]||p.payment_method),money(p.amount),statusLabel(p.booking_status),p.transaction_reference||'—']));
 }
 async function fetchReviews(){
 reviewBox.replaceChildren();se('h3',tr('Semakan pembayaran'),reviewBox);const feedback=se('p',tr('Memuatkan…'),reviewBox,'payment-note');
 const {data,error}=await db.rpc('admin_payment_reviews');if(!active())return;
 if(error||!data?.success){feedback.textContent='Semakan gagal. Tutup dan buka semula.';return;}
 feedback.textContent=tr('Maksimum 200 rekod setiap kategori. Refund sebenar mesti dibuat dan disahkan di CHIP.');
 const labels={pending_review:'Menunggu semakan',refund_pending:'Menunggu refund',refunded:'Refund selesai',rescheduled:'Dijadualkan semula',resolved:'Selesai'};
 se('h4','Late payment',reviewBox);if(!data.late_payments?.length)se('p',tr('Tiada rekod late payment.'),reviewBox);
 for(const r of data.late_payments||[]){const card=se('div','',reviewBox,'review-record');se('strong',`${r.booking_ref} · ${r.customer_name} · ${money(r.amount)}`,card);se('p',`${labels[r.status]||r.status} · ${r.is_test?'TEST':'LIVE'} · ${adminDateTime(r.detected_at)}`,card);se('p','CHIP: '+r.chip_purchase_id,card);if(r.resolution_reference)se('p','Rujukan: '+r.resolution_reference,card);if(r.admin_notes)se('p','Nota: '+r.admin_notes,card);
 if(isManager()&&['pending_review','refund_pending'].includes(r.status)){const f=se('form','',card,'review-form');const ref=se('input','',se('label',tr('Rujukan refund'),f));ref.maxLength=200;ref.value=r.resolution_reference||'';const notes=se('input','',se('label',tr('Catatan'),f));notes.maxLength=1000;notes.value=r.admin_notes||'';const done=r.status==='refund_pending';ref.required=done;const btn=se('button',done?'Tandakan refund selesai':'Tandakan menunggu refund',f);btn.type='submit';f.onsubmit=e=>{e.preventDefault();if(busy||!active())return;if(done&&!ref.value.trim()){ref.focus();return;}if(!confirm(done?'Sahkan refund sebenar telah berjaya di CHIP?':'Tandakan kes menunggu refund?'))return;run(async()=>{const {data,error}=await db.rpc('admin_update_late_payment',{p_late_payment_id:r.id,p_status:done?'refunded':'refund_pending',p_reference:ref.value.trim()||null,p_notes:notes.value.trim()||null});if(error||!data?.success){feedback.textContent='Status gagal dikemas kini. Semak rekod sebelum cuba lagi.';return;}await fetchReviews();});};}}
 se('h4',tr('Cubaan bayaran perlu semakan'),reviewBox);const attempts=se('div','',reviewBox,'tableScroll');table(attempts,['Tempahan','Pelanggan','Jumlah','Mod','CHIP','Status'],(data.payment_attempts||[]).map(r=>[r.booking_ref,r.customer_name,money(r.amount),r.is_test?'TEST':'LIVE',r.chip_purchase_id,r.status]));
 }
 async function exportPayments(){
 if(!active()||!applied){status.textContent='Jalankan carian dahulu.';return;}const filters={...applied};const rows=[];let pages=1,expected=null;const ids=new Set();status.textContent='Menyediakan CSV…';
 try{for(let i=1;i<=pages;i++){const {data,error}=await db.rpc('admin_list_payments',{...filters,p_page:i,p_page_size:100});if(!active())return;if(error||!data?.success)throw Error('Export gagal.');if(i===1){pages=Number(data.total_pages);expected=Number(data.total_records);if(pages>100)throw Error('Terlalu banyak rekod. Kecilkan julat tarikh.');}if(Number(data.total_records)!==expected)throw Error('Rekod berubah semasa export. Cuba semula.');for(const r of data.payments||[]){if(ids.has(r.payment_id))throw Error('Rekod berubah semasa export. Cuba semula.');ids.add(r.payment_id);rows.push(r);}}if(rows.length!==expected)throw Error('Rekod berubah semasa export. Cuba semula.');
 const cell=v=>{let x=String(v??'');if(/^[\s\u0000-\u001f]*[=+@-]/.test(x)||/^[\t\r\n]/.test(x))x="'"+x;return '"'+x.replaceAll('"','""')+'"';};
 const lines=[['No. tempahan','Pelanggan','Tarikh Malaysia','Jenis','Kaedah','Jumlah RM','Status tempahan','Rujukan transaksi'],...rows.map(r=>[r.booking_ref,r.customer_name,adminDateTime(r.created_at),r.payment_type,r.payment_method,Number(r.amount).toFixed(2),r.booking_status,r.transaction_reference])];
 const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='satwo-transaksi-termasuk-ujian.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent=`CSV disediakan: ${rows.length} transaksi. Termasuk data ujian.`;
 }catch(e){status.textContent=e.message||'Export gagal.';}
 }
 form.onsubmit=e=>{e.preventDefault();run(()=>fetchRows(1));};
 const {data,error}=await db.rpc('admin_cash_summary');if(!active())return;
 if(error||!data?.success){info.textContent=tr('Gagal memuatkan ringkasan. Pilih Pembayaran untuk cuba semula.');}else{
 for(const [label,key] of [['Kutipan bersih','net_received'],['FPX','fpx_received'],['QR','qr_received'],['Tunai di studio','cash_on_hand'],['Refund selesai','refund_completed']]){const c=se('div','',cards,'payment-metric');se('span',tr(label),c);se('strong',money(data[key]),c);if(key==='cash_on_hand'&&shooterOwner()){const btn=sb('Masukkan ke bank',c,()=>{bankBox.hidden=false;bankAmount.focus();});btn.disabled=Number(data[key])<=0;}}
 if(shooterOwner()){
 bankAmount.value=Math.max(0,Number(data.cash_on_hand)).toFixed(2);
 bankAmount.max=String(Math.max(0,Number(data.cash_on_hand)));
 }
 if(Number(data.cash_on_hand)<0)se('p','Baki tunai negatif: semak sumber refund dan rekod tunai.',root,'payment-note');

 info.textContent=adminLanguage==='en'?`${data.transaction_count} transactions · ${data.late_payment_count} unresolved late payments · ${data.review_required_count} payment attempts require review`:`${data.transaction_count} transaksi · ${data.late_payment_count} late payment belum selesai · ${data.review_required_count} cubaan bayaran perlu semakan`;
 }

 await fetchRows(1);
}

// Restore only a server-authorized, MFA-verified session.
const refreshButton=document.createElement('button');
refreshButton.type='button';refreshButton.className='secondary refresh-data';
refreshButton.textContent='↻ Refresh data';
$('role').before(refreshButton);
const refreshStatus=document.createElement('p');refreshStatus.className='refresh-status';refreshStatus.setAttribute('role','status');
$('pageTitle').parentElement.after(refreshStatus);
async function refreshData(){
 if(busy||$('ready').hidden||document.hidden)return;
 if(document.querySelector('dialog[open]'))return;
 const current=Number(document.querySelector('.nav[aria-pressed="true"]')?.dataset.page);
 if(!Number.isInteger(current)||current<0||current>8)return;
 if(current===2&&$('schedulePanel').querySelector('details[open]')){refreshStatus.textContent=adminLanguage==='en'?'Close schedule settings before refreshing.':'Tutup tetapan jadual sebelum kemas kini.';return;}
 const backdropPanel=$('languageSettingsBody')?.querySelector('.backdrop-editor');
 if(backdropPanel?.canRefresh&&!backdropPanel.canRefresh())return;
 if(backdropPanel?.refreshTimingInPlace&&await backdropPanel.refreshTimingInPlace()){return;}
 const backdropRoute=readNav().backdrop;
 await run(async()=>{
  refreshStatus.textContent=tr('Memuatkan…');
  try{
   const a=await access();if(a.mfa_verified!==true){await reset();throw Error('Sila log masuk semula.');}if(activeRole!==a.role){await restoreNav(a,{page:defaultPage(a.role),sub:'',backdrop:null});return;}applyRole(a);
   const settingsBody=$('languageSettingsBody');
   const sub=current!==8||!settingsBody?'':settingsBody.querySelector('.appearance-editor')?'appearance':settingsBody.querySelector('.backdrop-editor')?'backdrops':settingsBody.querySelector('.booking-config')?'booking':settingsBody.querySelector('.users-permission-panel')?'users':settingsBody.querySelector('.general-settings')?'general':settingsBody.querySelector('.settings-language[open]:not([hidden])')?'language':'';
   const loaders=[loadOverview,()=>loadBookings(page,true),loadSchedule,loadPayments,loadShooters,loadFrames,loadVouchers,loadReport,()=>loadLanguageSettings(a,sub,backdropRoute),loadPhotoDeliveries];
   await loaders[current]();
   refreshStatus.textContent=(adminLanguage==='en'?'Last refresh attempt: ':'Percubaan kemas kini terakhir: ')+adminDateTime(new Date(),true);
  }catch(e){refreshStatus.textContent=(adminLanguage==='en'?'Refresh failed: ':'Kemas kini gagal: ')+e.message;throw e;}
 });
 $('languageSettingsBody')?.querySelector('.backdrop-editor')?.restoreControlState?.();
}
refreshButton.addEventListener('click',refreshData);
// Manual refresh only: use Refresh data or browser reload.
function sh_se(tag,text,parent,cls=''){const e=document.createElement(tag);e.textContent=(['label','button','option','summary','small','dt'].includes(tag)||cls.startsWith('frame-status'))?tr(text):text;e.className=cls;parent.append(e);return e;}
function sh_sb(parent,text,fn){const b=sh_se('button',tr(text),parent,'secondary');const paths={'Tambah order':'M12 5v14M5 12h14','Tambah frame':'M12 5v14M5 12h14','Katalog frame':'M3 3h18v18H3zM3 16l6-6 5 5 3-3 4 4','Order kilang':'M12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8M7.5 5.5l9 5','Sejarah bayaran kilang':'M5 3h14v18l-3-2-4 2-4-2-3 2zM8 8h8M8 12h8M8 16h5','Tambah shooter':'M12 5v14M5 12h14','Export CSV':'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5','Lihat':'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12m10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6','Edit':'m4 16 12-12 4 4L8 20H4z','Remove':'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'};if(paths[text]){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','shooter-icon');const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[text]);svg.append(path);b.prepend(svg);}b.type='button';b.onclick=()=>run(fn);return b;}
async function sh_srpc(name,args={}){const {data,error}=await db.rpc(name,args);if(error||data?.success!==true)throw Error(error?.message||'Permintaan gagal.');return data;}
function clearShooters(){const d=$('shooterDetail');if(d?.open)d.close();$('shooterPanel').replaceChildren();}
function shooterPopup(title){const d=$('shooterDetail');d.replaceChildren();const h=sh_se('div','',d,'shooter-popup-head');sh_se('h3',title,h);sh_sb(h,'Tutup',async()=>d.close());const body=sh_se('div','',d,'frame-popup-body');if(!d.open)d.showModal();return body;}
function sh_sf(parent,label,value='',type='text'){const l=sh_se('label',label,parent);const i=sh_se('input','',l);i.type=type;i.value=value??'';return i;}
function shooterOwner(){return isManager();}
async function loadShooters(){const p=$('shooterPanel');p.replaceChildren();sh_se('p',tr('Memuatkan…'),p);const d=await sh_srpc('admin_list_shooters');if(p.hidden||$('ready').hidden)return;p.replaceChildren();const rows=d.shooters;const sum=k=>rows.reduce((a,s)=>a+Number(s[k]),0);const grid=sh_se('div','',p,'shooter-metrics');for(const [label,value] of [['Shooter aktif',rows.filter(s=>s.is_active).length],['Slot assigned',sum('total_slots')],['Belum bayar',money(sum('unpaid_amount'))],['Sudah bayar',money(sum('paid_amount'))]]){const c=sh_se('div','',grid,'panel');sh_se('small',label,c);sh_se('strong',String(value),c);}const bar=sh_se('div','',p,'shooter-toolbar');if(shooterOwner())sh_sb(bar,'Tambah shooter',async()=>editShooter(null));sh_sb(bar,'Export CSV',async()=>{const fresh=(await sh_srpc('admin_list_shooters')).shooters;const fields=['name','total_slots','rate_per_slot','total_earnings','unpaid_amount','paid_amount','is_active'];const esc=v=>'"'+String(v??'').replace(/^[\s]*[=+\-@\t\r\n]/,"'$&").replace(/"/g,'""')+'"';const blob=new Blob(['\ufeff'+[fields.join(','),...fresh.map(r=>fields.map(k=>esc(({payment_method:r.is_free?'Percuma':r.payment?.method,payment_reference:r.payment?.reference,payment_date:r.payment?.created_at,order_id:r.id})[k]??r[k])).join(','))].join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='satwo-upah-termasuk-ujian.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});const wrap=sh_se('div','',p,'tableScroll');table(wrap,['Nama','Rate','Slot','Belum bayar','Sudah bayar','Status','Tindakan'],rows.map(s=>[s.name,money(s.rate_per_slot),s.total_slots,money(s.unpaid_amount),money(s.paid_amount),tr(s.is_active?'Aktif':'Tidak aktif'),'']));wrap.querySelectorAll('tbody tr').forEach((r,i)=>{sh_sb(r.lastElementChild,'Lihat',()=>historyShooter(rows[i]));if(shooterOwner()){sh_sb(r.lastElementChild,'Edit',async()=>editShooter(rows[i]));const b=sh_sb(r.lastElementChild,'Remove',async()=>{const s=rows[i];if(!confirm('Buang '+s.name+'? Rekod kerja dan upah akan dikekalkan jika ada.'))return;const d=await sh_srpc('admin_remove_shooter',{p_shooter_id:s.id});alert(d.deleted?'Shooter dipadam.':'Shooter dinyahaktifkan.');await loadShooters();});b.classList.add('shooter-danger');}});const dlg=sh_se('dialog','',p,'shooter-popup');dlg.id='shooterDetail';dlg.setAttribute('aria-label','Butiran shooter');}
function editShooter(s){const p=shooterPopup(s?tr('Edit shooter'):tr('Tambah shooter'));const f=sh_se('form','',p,'shooter-form');const n=sh_sf(f,tr('Nama'),s?.name),phone=sh_sf(f,tr('Telefon'),s?.phone,'tel'),rate=sh_sf(f,'Rate / slot',s?.rate_per_slot??45,'number'),notes=sh_sf(f,tr('Nota'),s?.notes);n.required=true;rate.required=true;rate.min='0';rate.max='10000';rate.step='.01';const active=sh_sf(f,tr('Aktif'),'','checkbox');active.checked=s?.is_active??true;sh_se('button',tr('Simpan'),f);f.onsubmit=e=>{e.preventDefault();run(async()=>{await sh_srpc('admin_save_shooter',{p_name:n.value,p_phone:phone.value,p_rate:Number(rate.value),p_active:active.checked,p_notes:notes.value,p_shooter_id:s?.id??null});await loadShooters();});};}
async function historyShooter(s){const d=await sh_srpc('admin_shooter_history',{p_shooter_id:s.id});if(!$('shooterDetail'))return;const p=shooterPopup(s.name);const w=sh_se('div','',p,'tableScroll');table(w,['Tempahan','Tarikh','Masa','Deco','Upah','Status'],d.assignments.map(a=>[a.booking_ref,dateLabel(a.booking_date),timeLabel(a.slot_time),decoLabel(a.deco),money(a.rate_amount),a.payment_status==='paid'?'Sudah bayar':'Belum bayar']));sh_se('h3',tr('Sejarah pembayaran'),p);table(sh_se('div','',p,'tableScroll'),['Tarikh','Slot','Jumlah','Kaedah','Rujukan'],d.payroll_history.map(a=>[adminDateTime(a.paid_at),a.total_slots,money(a.total_amount),a.payment_method,a.payment_reference]));const unpaid=d.assignments.filter(a=>a.payment_status==='unpaid');const amount=unpaid.reduce((n,a)=>n+Number(a.rate_amount),0);if(shooterOwner()&&unpaid.length){const f=sh_se('form','',p,'shooter-form');sh_se('strong',`Rekod upah: ${unpaid.length} slot · ${money(amount)}`,f);const method=sh_se('select','',f);for(const [v,t] of [['bank_transfer','Pindahan bank'],['cash','Tunai'],['qr','QR']])sh_se('option',t,method).value=v;const ref=sh_sf(f,'Rujukan'),notes=sh_sf(f,tr('Nota'));const syncRef=()=>{ref.required=method.value!=='cash';ref.placeholder=ref.required?'Wajib: no. rujukan transaksi':'Pilihan';};method.onchange=syncRef;syncRef();const msg=sh_se('p','',f);msg.setAttribute('role','status');const btn=sh_se('button',tr('Rekod pembayaran upah'),f);let saved=false;f.onsubmit=async e=>{e.preventDefault();if(saved||btn.disabled)return;msg.textContent='';if(method.value!=='cash'&&!ref.value.trim()){msg.textContent='Rujukan pembayaran diperlukan.';ref.focus();return;}if(!confirm('Sahkan wang '+money(amount)+' sudah dibayar kepada '+s.name+'?'))return;btn.disabled=true;try{await sh_srpc('admin_pay_shooter',{p_shooter_id:s.id,p_payment_method:method.value,p_expected_slots:unpaid.length,p_expected_amount:amount,p_payment_reference:ref.value.trim(),p_notes:notes.value});saved=true;}catch(err){msg.textContent=err.message||'Pembayaran gagal. Sila semak rekod sebelum cuba lagi.';btn.disabled=false;return;}try{await loadShooters();await historyShooter(s);const body=$('shooterDetail')?.querySelector('.frame-popup-body');if(body){const notice=document.createElement('p');notice.textContent='Pembayaran upah berjaya direkod.';notice.setAttribute('role','status');body.prepend(notice);}}catch(err){alert('Pembayaran telah direkod. Gagal memuat semula paparan. Sila refresh dan semak sejarah pembayaran.');}};}}
function attachShooter(card,slot,dialog,booking){const box=sh_se('div','',card,'shooter-assignment');box.dataset.slotId=slot.id;const openAssignment=async()=>{const d=await sh_srpc('admin_list_shooters');const histories=await Promise.all(d.shooters.map(async s=>({s,h:await sh_srpc('admin_shooter_history',{p_shooter_id:s.id})})));if(!dialog.open||!box.isConnected)return;const current=histories.find(x=>x.h.assignments.some(a=>a.slot_id===slot.id));const assignment=current?.h.assignments.find(a=>a.slot_id===slot.id);box.replaceChildren();sh_se('small',current?current.s.name+' · '+money(assignment.rate_amount)+(assignment.payroll_id?' · Sudah bayar':' · Belum bayar'):'Belum assign shooter',box);if(assignment?.payroll_id)return;const sel=sh_se('select','',box);sh_se('option',tr('Pilih shooter'),sel).value='';for(const s of d.shooters.filter(s=>s.is_active||s.id===current?.s.id))sh_se('option',s.name+' · '+money(s.rate_per_slot),sel).value=s.id;sel.value=current?.s.id??'';sh_sb(box,'Simpan assignment',async()=>{if(!sel.value)throw Error('Pilih shooter dahulu.');await sh_srpc('admin_assign_shooter',{p_slot_id:slot.id,p_shooter_id:sel.value});await refreshOpenBooking(booking,dialog,slot.id);});};box.openAssignment=openAssignment;sh_sb(box,'Semak / assign shooter',openAssignment);}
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
function clearFrames(){const p=$('framePanel');p.querySelectorAll('dialog[open]').forEach(d=>d.close());p.replaceChildren();}
async function frameRpc(name,args={}){if(isShooter()){if(name==='admin_get_frames')name='satwo_shooter_get_frames';else if(name==='list_studio_bookings_v2')name='satwo_shooter_list_bookings';}const {data,error}=await db.rpc(name,args);if(error)throw Error(error.message);return data;}
const frameStatus={new:'Tempahan baru',processing:'Tempahan baru',ready:'Sedia diambil',delivered:'Sudah diambil',cancelled:'Dibatalkan'};
Object.assign(languageDictionary,{'Tempahan baru':'New Order Placed','Sedia diambil':'Ready to Collect','Sudah diambil':'Collected','Tandakan sedia diambil':'Mark ready to collect','Tandakan sudah diambil':'Mark collected','Pengurusan lanjutan':'Advanced management','Pengurusan':'Management','Saiz frame':'Frame size','Tukar status frame?':'Change frame status?','Maklumat tambahan':'More details','WhatsApp pelanggan':'WhatsApp customer','Lihat booking asal':'View booking','Kos / cancel / refund':'Cost / cancel / refund'});
const frameStage=r=>r.status==='processing'?'new':r.status;
async function advanceFrame(r){if(!confirm(tr('Tukar status frame?')))return; if(r.status==='new')await frameRpc('admin_update_frame_status',{p_id:r.id,p_status:'processing'}); if(r.status==='new'||r.status==='processing')await frameRpc('admin_update_frame_status',{p_id:r.id,p_status:'ready'});else if(r.status==='ready')await frameRpc('admin_update_frame_status',{p_id:r.id,p_status:'delivered'});await loadFrames();}
function framePopup(title){const d=$('frameDialog');d.replaceChildren();const h=sh_se('div','',d,'shooter-popup-head');sh_se('h3',title,h);const close=sh_se('button',tr('Tutup'),h,'secondary');close.type='button';close.onclick=()=>{if(!busy)d.close();};const body=sh_se('div','',d,'frame-popup-body');if(!d.open)d.showModal();return body;}
async function loadFrames(){const p=$('framePanel');clearFrames();sh_se('p',tr('Memuatkan…'),p);const data=await frameRpc('admin_get_frames');if(p.hidden||$('ready').hidden)return;p.replaceChildren();const rows=data.orders,catalog=data.catalog;const grid=sh_se('div','',p,'shooter-metrics frame-metrics');for(const k of ['new','ready','delivered']){const c=sh_se('div','',grid,'panel frame-'+k);sh_se('small',frameStatus[k],c);sh_se('strong',String(rows.filter(r=>frameStage(r)===k).length),c);}const bar=sh_se('div','',p,'shooter-toolbar');sh_sb(bar,'Tambah order',async()=>frameOrder(catalog));const advanced=sh_se('details','',bar,'frame-advanced');advanced.hidden=isShooter();if(isShooter())advanced.style.display='none';sh_se('summary','⚙ '+tr('Pengurusan'),advanced);const menu=sh_se('div','',advanced,'frame-management-menu');sh_sb(menu,'Katalog frame',async()=>{advanced.open=false;await frameCatalog(catalog);});if(shooterOwner()){sh_sb(menu,'Order kilang',async()=>{advanced.open=false;await frameFactory(rows,catalog);});sh_sb(menu,'Sejarah bayaran kilang',async()=>{advanced.open=false;await frameFactory(rows,catalog,true);});}advanced.addEventListener('focusout',e=>{if(e.relatedTarget&&!advanced.contains(e.relatedTarget))advanced.open=false;});advanced.addEventListener('keydown',e=>{if(e.key==='Escape'){advanced.open=false;advanced.querySelector('summary').focus();}});const filter=sh_se('div','',p,'frame-filters');const search=sh_sf(filter,tr('Carian'));search.placeholder=isShooter()?(adminLanguage==='en'?'Frame ID, Booking ID, name':'ID frame, ID tempahan, nama'):tr('Frame ID, Booking ID, nama, telefon');const status=sh_se('select','',sh_se('label','Status',filter));sh_se('option',tr('Semua'),status).value='';for(const [k,v] of Object.entries(frameStatus).filter(([k])=>k!=='processing'))sh_se('option',v,status).value=k;const filtered=()=>rows.filter(r=>(!status.value||frameStage(r)===status.value)&&[r.frame_ref,r.customer_name,r.phone,r.booking_ref,r.frame_name,r.frame_size].join(' ').toLowerCase().includes(search.value.trim().toLowerCase()));if(!isShooter())sh_sb(bar,'Export CSV',async()=>{const fields=['frame_ref','booking_ref','customer_name','phone','frame_name','frame_size','quantity','unit_price','total_amount','status','notes','payment_method','payment_reference','payment_date','order_id'];const esc=v=>'"'+String(v??'').replace(/^[\s]*[=+\-@\t\r\n]/,"'$&").replace(/"/g,'""')+'"';const blob=new Blob(['\ufeff'+[fields.join(','),...filtered().map(r=>fields.map(k=>esc(({payment_method:r.is_free?'Percuma':r.payment?.method,payment_reference:r.payment?.reference,payment_date:r.payment?.created_at,order_id:r.id})[k]??r[k])).join(','))].join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='satwo-frame-termasuk-ujian.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});const wrap=sh_se('div','',p,'tableScroll');function render(){const r=filtered();table(wrap,['Frame ID','Pelanggan','Saiz frame','Kuantiti','Status','Tindakan'],r.map(x=>[x.frame_ref??'—',x.customer_name,x.frame_size,x.quantity,tr(frameStatus[x.status]),'']));wrap.querySelectorAll('tbody tr').forEach((tr,i)=>{const cell=tr.cells[4];cell.replaceChildren();sh_se('span',frameStatus[r[i].status],cell,'frame-status frame-'+r[i].status);sh_sb(tr.lastElementChild,'Lihat',async()=>frameDetail(r[i]));tr.classList.add('frame-clickable');tr.onclick=e=>{if(!e.target.closest('button'))run(async()=>frameDetail(r[i]));};});}search.oninput=()=>{render();compactTable(wrap,'compact-frames');};status.onchange=search.oninput;render();compactTable(wrap,'compact-frames');const d=sh_se('dialog','',p,'shooter-popup');d.id='frameDialog';d.setAttribute('aria-label','Pengurusan frame');}
async function frameCatalog(rows){const costs=shooterOwner()?await frameRpc('admin_get_frame_factory_costs'):null;const p=framePopup(tr('Katalog frame'));if(isOwner())sh_sb(p,'Tambah frame',async()=>frameEdit(null));const w=sh_se('div','',p,'tableScroll');table(w,['Nama','Saiz','Harga','Status','Tindakan'],rows.map(r=>[r.name,r.size,money(r.price),r.is_active?'Aktif':'Tidak aktif','']));w.querySelectorAll('tbody tr').forEach((tr,i)=>sh_sb(tr.lastElementChild,'Edit',async()=>frameEdit(rows[i])));if(costs){sh_se('h4',tr('Kos kilang seunit'),p);for(const r of rows){const x=ffMoney(p,r.name+' · '+r.size,costs.catalog.find(c=>c.frame_id===r.id)?.unit_cost??'');sh_sb(p,'Simpan kos '+r.size,async()=>{await frameRpc('admin_set_frame_factory_cost',{p_frame_id:r.id,p_unit_cost:ffAmount(x)});await frameCatalog(rows);});}}}
function frameEdit(r){const p=framePopup(r?tr('Edit frame'):tr('Tambah frame'));const f=sh_se('form','',p,'shooter-form');const name=sh_sf(f,tr('Nama'),r?.name),size=sh_sf(f,tr('Saiz'),r?.size),price=sh_sf(f,tr('Harga (RM)'),r?.price,'number'),active=sh_sf(f,tr('Aktif'),'','checkbox');name.required=size.required=price.required=true;name.maxLength=size.maxLength=100;price.min='.01';price.step='.01';price.readOnly=!isOwner();active.checked=r?.is_active??true;sh_se('button',tr('Simpan'),f);f.onsubmit=e=>{e.preventDefault();run(async()=>{await frameRpc('admin_save_frame',{p_id:r?.id??null,p_name:name.value,p_size:size.value,p_price:Number(price.value),p_active:active.checked});await loadFrames();});};}
function frameOrder(catalog){const p=framePopup(tr('Tambah order frame'));const active=catalog.filter(x=>x.is_active);if(!active.length){sh_se('p',tr('Tambah frame aktif dalam katalog dahulu.'),p);return;}const customerBox=sh_se('div','',p,'frame-customer-box');const lookup=sh_se('div','',customerBox,'frame-customer-lookup');const q=sh_sf(lookup,tr('Cari pelanggan / no. tempahan'));let booking=null;const selected=sh_se('p',tr('Belum pilih pelanggan.'),customerBox,'frame-selected-customer');const results=sh_se('div','',customerBox,'frame-customer-results');sh_sb(lookup,'Cari',async()=>{if(!q.value.trim())throw Error(tr('Masukkan nama atau no. tempahan.'));const d=await frameRpc('list_studio_bookings_v2',{p_search:q.value.trim(),p_date:null,p_deco:null,p_status:null,p_page:0,p_archived:false});results.replaceChildren();const eligible=d.rows.filter(b=>['confirmed','completed'].includes(b.status)&&!b.archived_at);if(!eligible.length)sh_se('p',tr('Tiada tempahan layak dalam hasil carian.'),results);for(const b of eligible)sh_sb(results,b.booking_ref+' · '+b.customer_name+(b.phone?' · '+b.phone:''),async()=>{booking=b;selected.textContent=b.booking_ref+' · '+b.customer_name+(b.phone?' · '+b.phone:'');results.replaceChildren();});});const f=sh_se('form','',p,'shooter-form frame-order-form');const sel=sh_se('select','',sh_se('label',tr('Frame'),f));for(const x of active)sh_se('option',x.name+' · '+x.size+' · '+money(x.price),sel).value=x.id;const qty=sh_sf(f,tr('Kuantiti'),'1','number');qty.min=1;qty.max=100;qty.step=1;qty.required=true;const method=sh_se('select','',sh_se('label',tr('Kaedah bayaran'),f));sh_se('option',tr('Tunai'),method).value='cash';sh_se('option','QR',method).value='qr';const ref=sh_sf(f,tr('Rujukan pembayaran')),notes=sh_sf(f,tr('Nota'));notes.parentElement.classList.add('frame-order-notes');const free=sh_sf(f,tr('Frame percuma'),'','checkbox');free.parentElement.classList.add('frame-order-free');free.parentElement.hidden=!isOwner();const total=sh_se('strong','',f,'frame-order-total');const amount=()=>free.checked?0:Number(active.find(x=>x.id===sel.value).price)*Number(qty.value);const refresh=()=>{total.textContent=tr('Bayaran penuh: ')+money(amount());method.disabled=ref.disabled=free.checked;};f.oninput=refresh;refresh();const record=sh_se('button',tr('Rekod order'),f,'frame-order-submit');record.type='submit';const key=crypto.randomUUID();let attempted=null;f.onsubmit=e=>{e.preventDefault();run(async()=>{if(!booking)throw Error(tr('Pilih pelanggan dahulu.'));const args={p_request_id:key,p_booking_id:booking.id,p_frame_id:sel.value,p_quantity:Number(qty.value),p_method:free.checked?null:method.value,p_reference:ref.value||null,p_notes:notes.value||null,p_free:free.checked};const sig=JSON.stringify(args);if(attempted&&attempted!==sig)throw Error(tr('Semak rekod order sebelum menukar maklumat selepas percubaan terdahulu.'));if(!confirm(free.checked?tr('Sahkan frame percuma?'):tr('Sahkan bayaran penuh ')+money(amount())+tr(' telah diterima?')))return;attempted=sig;await frameRpc('admin_create_frame_order',args);await loadFrames();});};}
function frameDetail(r){const p=framePopup('Order '+(r.frame_ref??'—'));p.classList.add('frame-slip');const stage=frameStage(r);const steps=sh_se('div','',p,'frame-steps');const stages=['new','ready','delivered'];if(stages.includes(stage)){for(const [i,k] of stages.entries()){const item=sh_se('div','',steps,i<=stages.indexOf(stage)?'done':'');sh_se('strong',i<=stages.indexOf(stage)?'✓':'○',item);sh_se('small',frameStatus[k],item);}}else sh_se('strong',tr(frameStatus[r.status]),steps);const customer=sh_se('div','',p,'frame-slip-section');sh_se('small','Pelanggan',customer);sh_se('h3',r.customer_name,customer);if(!isShooter())sh_se('small',String(r.phone??'—'),customer);const product=sh_se('div','',p,'frame-slip-section');sh_se('small',r.frame_name,product);sh_se('h2',String(r.frame_size),product);sh_se('p',tr('Kuantiti')+': '+r.quantity,product);const pay=sh_se('div','',p,'frame-slip-section');sh_se('small','Bayaran',pay);sh_se('strong',money(r.total_amount)+(isShooter()?'':' · '+(r.is_free?tr('Percuma'):String(r.payment?.method??'—').toUpperCase())),pay);if(['new','processing','ready'].includes(r.status)){const btn=sh_sb(p,r.status==='ready'?'Tandakan sudah diambil':'Tandakan sedia diambil',async()=>advanceFrame(r));btn.className='frame-primary';}const actions=sh_se('div','',p,'frame-slip-actions');const phone=String(r.phone??'').replace(/\D/g,'').replace(/^0/,'60');if(/^60\d{9,10}$/.test(phone)){const a=sh_se('a',tr('WhatsApp pelanggan'),actions,'frame-whatsapp');a.href='https://wa.me/'+phone;a.target='_blank';a.rel='noopener noreferrer';}sh_sb(actions,'Lihat booking asal',async()=>{const args={p_search:r.booking_ref,p_date:null,p_deco:null,p_status:null,p_page:0};let found;for(const archived of (isShooter()?[false]:[false,true])){const d=await frameRpc('list_studio_bookings_v2',{...args,p_archived:archived});const b=d.rows.find(x=>x.id===r.booking_id);if(b){found={b,archived};break;}}if(!found)throw Error('Booking asal tidak ditemui.');navigate(1);$('filters').reset();$('searchBooking').value=r.booking_ref;$('archiveFilter').checked=found.archived;await loadBookings(0);detail(found.b);});const more=sh_se('details','',p,'frame-slip-more');sh_se('summary','Maklumat tambahan',more);sh_se('p','Booking ID: '+r.booking_ref,more);for(const slot of (r.slots??[]))sh_se('p',dateLabel(slot.date)+' · '+timeLabel(slot.time)+' · '+decoLabel(slot.deco),more);if(!isShooter())sh_se('p',tr('Rujukan')+': '+(r.payment?.reference??'—'),more);sh_se('p',tr('Nota')+': '+(r.notes??'—'),more);if(shooterOwner())sh_sb(more,'Kos / cancel / refund',async()=>frameFinance(r));}

function clearVouchers(){const p=$('voucherPanel');p.querySelectorAll('dialog[open]').forEach(d=>d.close());p.replaceChildren();}
function voucherPopup(title){const d=$('voucherDialog');d.replaceChildren();const h=sh_se('div','',d,'shooter-popup-head');sh_se('h3',title,h);const b=sh_se('button',tr('Tutup'),h,'secondary');b.type='button';b.onclick=()=>{if(!busy)d.close();};const body=sh_se('div','',d);if(!d.open)d.showModal();return body;}
function voucherStatus(v){const now=Date.now();return !v.is_active?'Tidak aktif':v.expires_at&&Date.parse(v.expires_at)<=now?'Tamat':Date.parse(v.starts_at)>now?'Belum mula':v.usage_limit!=null&&Number(v.used_count)>=Number(v.usage_limit)?'Kuota habis':'Aktif';}
function voucherCSV(name,fields,rows){const esc=v=>'"'+String(v??'').replace(/^[\s]*[=+\-@\t\r\n]/,"'$&").replace(/"/g,'""')+'"';const url=URL.createObjectURL(new Blob(['\ufeff'+[fields.join(','),...rows.map(r=>fields.map(k=>esc(r[k])).join(','))].join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const voucherLocal=v=>v?new Date(Date.parse(v)+28800000).toISOString().slice(0,16):'';
async function loadVouchers(){clearVouchers();const p=$('voucherPanel');sh_se('p',tr('Memuatkan…'),p);const data=await frameRpc('admin_voucher_list');if(p.hidden||$('ready').hidden)return;p.replaceChildren();const rows=data.vouchers;const grid=sh_se('div','',p,'shooter-metrics');for(const [k,v] of [['Voucher aktif',rows.filter(r=>voucherStatus(r)==='Aktif').length],['Kuota digunakan',rows.reduce((n,r)=>n+Number(r.used_count),0)],['Voucher tamat',rows.filter(r=>voucherStatus(r)==='Tamat').length],['Jumlah voucher',rows.length]]){const c=sh_se('div','',grid,'panel');sh_se('small',k,c);sh_se('strong',String(v),c);}const bar=sh_se('div','',p,'shooter-toolbar');sh_sb(bar,'Tambah voucher',async()=>voucherEdit(null));sh_sb(bar,'Export CSV',async()=>voucherCSV('satwo-voucher.csv',['code','description','discount_type','discount_value','min_purchase','max_discount','usage_limit','used_count','starts_at','expires_at','is_active','allow_raya'],rows));sh_se('p',tr('Tempoh harga Raya')+' — '+(adminLanguage==='en'?'Managed in Booking Configuration.':'Diurus dalam Konfigurasi Tempahan.'),p);const q=sh_sf(p,tr('Carian voucher'));q.placeholder=tr('Kod atau keterangan');const w=sh_se('div','',p,'tableScroll');function render(){const r=rows.filter(x=>[x.code,x.description].join(' ').toLowerCase().includes(q.value.toLowerCase()));table(w,['Kod','Diskaun','Kuota','Tempoh harga Raya','Status','Tindakan'],r.map(x=>[x.code,x.discount_type==='percentage'?x.discount_value+'%':money(x.discount_value),x.used_count+' / '+(x.usage_limit??'∞'),tr(x.allow_raya?'Dibenarkan':'Tidak'),tr(voucherStatus(x)),'']));w.querySelectorAll('tbody tr').forEach((tr,i)=>{sh_sb(tr.lastElementChild,'Edit',async()=>voucherEdit(r[i]));sh_sb(tr.lastElementChild,'Lihat',async()=>voucherHistory(r[i]));});}q.oninput=render;render();const d=sh_se('dialog','',p,'shooter-popup');d.id='voucherDialog';d.setAttribute('aria-label','Pengurusan voucher');}
function voucherEdit(r){const p=voucherPopup(r?tr('Edit voucher'):tr('Tambah voucher'));const f=sh_se('form','',p,'shooter-form');const code=sh_sf(f,tr('Kod voucher'),r?.code),desc=sh_sf(f,tr('Keterangan'),r?.description);code.required=true;code.maxLength=64;code.pattern='[A-Za-z0-9_\\-]+';const type=sh_se('select','',sh_se('label',tr('Jenis diskaun'),f));sh_se('option',tr('RM tetap'),type).value='fixed';sh_se('option',tr('Peratus'),type).value='percentage';type.value=r?.discount_type??'fixed';const val=sh_sf(f,tr('Nilai diskaun'),r?.discount_value,'number'),min=sh_sf(f,tr('Minimum pembelian (RM)'),r?.min_purchase??0,'number'),max=sh_sf(f,tr('Maksimum diskaun (RM)'),r?.max_discount,'number'),limit=sh_sf(f,tr('Kuota (kosong = tanpa had)'),r?.usage_limit,'number');for(const x of [val,min,max]){x.step='.01';x.min='0';}val.min='.01';val.required=min.required=true;limit.min=1;limit.step=1;const start=sh_sf(f,tr('Mula (waktu Malaysia)'),voucherLocal(r?.starts_at??new Date().toISOString()),'datetime-local'),end=sh_sf(f,tr('Tamat (waktu Malaysia)'),voucherLocal(r?.expires_at),'datetime-local');start.required=true;const active=sh_sf(f,tr('Aktif'),'','checkbox'),raya=sh_sf(f,tr('Benarkan tempoh harga Raya'),'','checkbox');active.checked=r?.is_active??true;raya.checked=r?.allow_raya??true;sh_se('button',tr('Simpan voucher'),f);f.onsubmit=e=>{e.preventDefault();run(async()=>{if(type.value==='percentage'&&Number(val.value)>100)throw Error(tr('Peratus maksimum 100.'));if(end.value&&end.value<=start.value)throw Error(tr('Tarikh tamat mesti selepas tarikh mula.'));if(limit.value&&Number(limit.value)<Number(r?.used_count??0))throw Error(tr('Kuota tidak boleh kurang daripada penggunaan.'));await frameRpc('admin_voucher_save',{p_id:r?.id??null,p_code:code.value.trim().toUpperCase(),p_description:desc.value||null,p_type:type.value,p_value:Number(val.value),p_min:Number(min.value),p_max:max.value===''?null:Number(max.value),p_limit:limit.value===''?null:Number(limit.value),p_start:start.value+':00+08:00',p_end:end.value?end.value+':00+08:00':null,p_active:active.checked,p_allow_raya:raya.checked});await loadVouchers();});};}
async function voucherHistory(r){const p=voucherPopup(tr('Penggunaan ')+r.code);const rows=await frameRpc('admin_voucher_history',{p_id:r.id});const current=rows.filter(x=>!x.released_at);sh_se('p',tr('Diskaun rekod belum dilepaskan: ')+money(current.reduce((n,x)=>n+Number(x.discount_amount),0)),p);sh_sb(p,'Export CSV',async()=>voucherCSV('satwo-voucher-history.csv',['booking_ref','customer_name','booking_status','discount_amount','redeemed_at','released_at'],rows));const w=sh_se('div','',p,'tableScroll');table(w,['Booking ID','Pelanggan','Diskaun','Status booking','Kuota'],rows.map(x=>[x.booking_ref,x.customer_name,money(x.discount_amount),statusLabel(x.booking_status),x.released_at?'Dipulangkan':'Digunakan']));}

// Manual refunds: no transfer is initiated by this interface.
async function refundTotals(box){try{const d=await frameRpc('admin_refund_summary');if(!box.isConnected)return;sh_se('h3',tr('Kutipan booking selepas refund'),box);const grid=sh_se('div','',box,'shooter-metrics');for(const [label,key] of [['Kutipan kasar','gross_booking_received'],['Refund selesai','refund_completed'],['Menunggu refund','refund_pending'],['Kutipan bersih','net_booking_received']]){const c=sh_se('div','',grid,'panel');sh_se('small',label,c);sh_se('strong',money(d[key]),c);}sh_se('small','Semua rekod booking termasuk ujian; tidak termasuk frame, late payment atau caj gateway.',box);}catch(e){if(box.isConnected)sh_se('p',tr('Ringkasan refund gagal: ')+e.message,box);}}
async function refundBoxMount(box,b){box.replaceChildren();sh_se('h3',tr('Refund manual'),box);const msg=sh_se('p',tr('Memuatkan…'),box);try{const rows=await frameRpc('admin_booking_refunds',{p_booking_id:b?.id??null});if(!box.isConnected)return;msg.textContent=tr('Rekod sahaja. Tiada wang dipindahkan oleh sistem.');if(!box.isConnected)return;const reload=()=>refundBoxMount(box,b);const act=async(name,args)=>{try{await frameRpc(name,args);await reload();}catch(e){msg.textContent=e.message+' — semak rekod sebelum cuba semula.';}};if(b){const f=sh_se('form','',box,'shooter-form');const amount=sh_sf(f,'Jumlah refund (RM)','','number');amount.min='0.01';amount.step='0.01';amount.required=true;const reason=sh_sf(f,tr('Sebab refund'));reason.required=true;reason.maxLength=500;const btn=sh_se('button',tr('Rekod permohonan refund'),f);btn.type='submit';let key=crypto.randomUUID(),signature=null;f.onsubmit=e=>{e.preventDefault();if(busy)return;const args={p_booking_id:b.id,p_amount:Number(amount.value),p_reason:reason.value.trim(),p_request_key:key};const sig=JSON.stringify(args);if(signature&&signature!==sig){msg.textContent='Muat semula rekod sebelum mengubah permintaan terdahulu.';return;}if(!confirm('Rekod permohonan refund '+money(args.p_amount)+'? Belum ada wang dipulangkan.'))return;signature=sig;run(()=>act('admin_request_booking_refund',args));};}else{sh_sb(box,'Export CSV',async()=>voucherCSV('satwo-refund-termasuk-ujian.csv',['id','booking_ref','customer_name','phone','amount','reason','status','created_at','completed_at','method','reference'],await frameRpc('admin_booking_refunds',{p_booking_id:null})));}if(!rows.length)sh_se('p',tr('Tiada rekod refund.'),box);for(const r of rows){const card=sh_se('div','',box,'review-record');const heading=sh_se('strong',r.booking_ref+' · '+r.customer_name+' · '+money(r.amount),card);heading.style.fontSize='14px';sh_se('p',({pending:'Menunggu refund',completed:'Refund selesai',void:'Permohonan dibatalkan'})[r.status]+' · '+r.reason,card);if(r.status==='completed')sh_se('p',r.method+' · '+(r.reference||'Tiada rujukan')+' · '+adminDateTime(r.completed_at),card);if(r.status==='pending'){const f=sh_se('form','',card,'shooter-form');const method=sh_se('select','',sh_se('label',tr('Kaedah refund'),f));method.style.cssText='display:block;width:100%;min-height:40px;padding:8px;border:1px solid #d8d7ce;border-radius:8px;background:transparent;font:inherit';for(const [v,t] of [['bank_transfer','Bank transfer'],['qr','QR'],['cash','Tunai']])sh_se('option',t,method).value=v;const ref=sh_sf(f,'Rujukan transaksi (optional)');ref.required=false;ref.maxLength=200;ref.placeholder='Jika ada';sh_se('button',tr('Rekod refund selesai'),f).type='submit';f.onsubmit=e=>{e.preventDefault();if(busy||!confirm('Sahkan '+money(r.amount)+' telah benar-benar dipulangkan secara manual?'))return;run(()=>act('admin_finish_booking_refund',{p_refund_id:r.id,p_method:method.value,p_reference:ref.value.trim()}));};sh_sb(card,'Batalkan permohonan',async()=>{if(confirm('Batalkan permohonan yang belum dibayar?'))await act('admin_void_booking_refund',{p_refund_id:r.id});});}}}catch(e){msg.textContent='Refund gagal dimuatkan: '+e.message;}}

// Owner-only frame finance; server RPCs enforce authorization independently.
function ffMoney(parent,label,value=''){const x=sh_sf(parent,label,value,'number');x.min='0';x.step='.01';return x;}
function ffMethod(p){const s=sh_se('select','',sh_se('label',tr('Kaedah'),p));for(const [k,v] of [['bank_transfer','Bank transfer'],['cash','Tunai'],['qr','QR']])sh_se('option',v,s).value=k;return s;}
function ffAmount(x){if(x.value.trim()===''||!Number.isFinite(Number(x.value))||Number(x.value)<0||!x.checkValidity())throw Error('Jumlah tidak sah.');return Number(x.value);}
async function frameFinance(r){const [costs,d]=await Promise.all([frameRpc('admin_get_frame_factory_costs'),frameRpc('admin_get_frame_batch_data')]);const p=framePopup('Kewangan '+r.frame_ref);const c=costs.orders.find(x=>x.order_id===r.id), cancel=d.cancellations.find(x=>x.order_id===r.id);const refunds=d.refunds.filter(x=>x.order_id===r.id);sh_se('p','Jualan asal: '+money(r.total_amount),p);sh_se('p','Kos seunit: '+(c?.unit_cost==null?'Belum direkod':money(c.unit_cost)),p);if(c?.unit_cost==null){const x=ffMoney(p,'Kos sebenar seunit');sh_sb(p,'Simpan kos lama',async()=>{await frameRpc('admin_record_old_frame_cost',{p_order_id:r.id,p_cost:ffAmount(x)});await frameFinance(r);});}if(r.status!=='cancelled'){const reason=sh_sf(p,'Sebab pembatalan');const retain=sh_sf(p,'Kekalkan kos kilang','','checkbox');retain.checked=true;sh_sb(p,'Batalkan frame',async()=>{if(!reason.value.trim())throw Error('Masukkan sebab.');if(!confirm(tr('Batalkan frame sahaja? Refund belum dilakukan.')))return;await frameRpc('admin_cancel_frame_order',{p_order:r.id,p_reason:reason.value,p_retain_cost:retain.checked});await loadFrames();});}else{sh_se('p','Sebab: '+(cancel?.reason??'—')+' · Kos '+(cancel?.retain_cost?'dikekalkan':'digugurkan'),p);const paid=Number(r.total_amount), refunded=refunds.reduce((a,b)=>a+Number(b.amount),0);sh_se('p','Refund selesai: '+money(refunded),p);for(const t of refunds)sh_se('p',money(t.amount)+' · '+t.method+' · '+(t.reference||'Tiada rujukan')+' · '+adminDateTime(t.created_at),p);if(paid>refunded){const x=ffMoney(p,'Refund telah dipulangkan (RM)',String(paid-refunded)),m=ffMethod(p),ref=sh_sf(p,'Rujukan (optional)');const id=crypto.randomUUID();let sig;sh_sb(p,'Rekod refund selesai',async()=>{const args={p_id:id,p_order:r.id,p_amount:ffAmount(x),p_method:m.value,p_reference:ref.value};if(sig&&sig!==JSON.stringify(args))throw Error('Semak transaksi terdahulu dahulu.');if(!confirm('Sahkan wang sudah dipulangkan secara manual?'))return;sig=JSON.stringify(args);await frameRpc('admin_record_frame_refund',args);await frameFinance(r);});}}sh_sb(p,'Kembali',async()=>frameDetail(r));}
async function frameFactory(rows,catalog,history=false){
 const [c,d]=await Promise.all([frameRpc('admin_get_frame_factory_costs'),frameRpc('admin_get_frame_batch_data')]);
 const p=framePopup(history?'Sejarah bayaran kilang':'Order kilang');
 const batches=[...d.batches].sort((a,b)=>a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
 const label=b=>'FR-'+b.id.slice(0,8).toUpperCase();
 const paid=b=>d.payments.filter(x=>x.batch_id===b.id).reduce((n,x)=>n+Number(x.amount),0);
 const due=b=>Number(b.cost)-paid(b);
 const grid=sh_se('div','',p,'frame-detail-grid');for(const [k,v] of [['Kos order kilang',batches.reduce((n,b)=>n+Number(b.cost),0)],['Baki kilang',batches.reduce((n,b)=>n+due(b),0)]]){const cell=sh_se('div','',grid);sh_se('small',k,cell);sh_se('strong',money(v),cell);}
 if(!history){sh_se('h4','Order belum dimasukkan ke kumpulan kilang',p);const selected=[];const all=sh_se('input','',p);all.type='checkbox';all.setAttribute('aria-label','Pilih semua order');sh_se('span',' Pilih semua order yang mempunyai kos',p);const w=sh_se('div','',p,'tableScroll');const eligible=rows.filter(r=>!d.items.some(x=>x.order_id===r.id)&&(r.status!=='cancelled'||d.cancellations.find(x=>x.order_id===r.id)?.retain_cost));table(w,['Pilih','Frame','Saiz','Kos'],eligible.map(r=>['',r.frame_ref,r.frame_size+' × '+r.quantity,c.orders.find(x=>x.order_id===r.id)?.unit_cost==null?'Belum direkod':money(c.orders.find(x=>x.order_id===r.id).total_cost)]));
 const total=sh_se('strong','',p);const refresh=()=>{const checked=selected.filter(x=>x.input.checked);total.textContent=checked.length+' order dipilih · '+money(checked.reduce((n,x)=>n+x.cost,0));all.checked=selected.length>0&&checked.length===selected.length;all.indeterminate=checked.length>0&&checked.length<selected.length;};
 w.querySelectorAll('tbody tr').forEach((tr,i)=>{const r=eligible[i];if(!r)return;const cost=c.orders.find(x=>x.order_id===r.id);if(cost?.unit_cost==null){sh_sb(tr.cells[0],'Rekod kos',async()=>frameFinance(r));return;}const input=sh_se('input','',tr.cells[0]);input.type='checkbox';input.setAttribute('aria-label','Pilih '+r.frame_ref);input.onchange=refresh;selected.push({id:r.id,input,cost:Number(cost.total_cost)});});all.disabled=!selected.length;all.onchange=()=>{selected.forEach(x=>x.input.checked=all.checked);refresh();};refresh();const create=sh_sb(p,'Rekod order ke kilang',async()=>{const ids=selected.filter(x=>x.input.checked).map(x=>x.id);if(!ids.length)throw Error('Pilih order dahulu.');if(!confirm('Rekod '+ids.length+' order dalam satu kumpulan kilang? Tiada penghantaran automatik.'))return;await frameRpc('admin_create_frame_batch',{p_orders:ids,p_notes:''});await frameFactory(rows,catalog);});create.disabled=!selected.length;}
 sh_se('h4',history?'Rekod semua kumpulan & bayaran':'Kumpulan order kilang',p);const w=sh_se('div','',p,'tableScroll');const list=[...batches].reverse();table(w,['No. order kilang','Unit','Kos','Baki','Status',''],list.map(b=>[label(b),d.items.filter(x=>x.batch_id===b.id).reduce((n,x)=>n+Number(rows.find(r=>r.id===x.order_id)?.quantity??0),0),money(b.cost),money(due(b)),due(b)>0?'Belum selesai':'Selesai','']));w.querySelectorAll('tbody tr').forEach((tr,i)=>{const b=list[i];if(!b)return;sh_sb(tr.lastElementChild,'Lihat',async()=>{const q=framePopup(label(b));if(b.notes)sh_se('p',b.notes,q);for(const item of d.items.filter(x=>x.batch_id===b.id)){const r=rows.find(x=>x.id===item.order_id);sh_se('p',r?r.frame_ref+' · '+r.frame_size+' × '+r.quantity+' · '+tr(frameStatus[r.status]):item.order_id,q);}sh_se('p','Kos '+money(b.cost)+' · Dibayar '+money(paid(b))+' · Baki '+money(due(b)),q);for(const t of d.payments.filter(x=>x.batch_id===b.id))sh_se('p',money(t.amount)+' · '+t.method+' · '+(t.reference||'Tiada rujukan')+' · '+adminDateTime(t.created_at),q);if(due(b)>0){const x=ffMoney(q,'Bayaran kilang (RM)',due(b).toFixed(2)),m=ffMethod(q),ref=sh_sf(q,'Rujukan (optional)');const id=crypto.randomUUID();let sig;sh_sb(q,'Rekod bayaran kilang',async()=>{const args={p_id:id,p_batch:b.id,p_amount:ffAmount(x),p_method:m.value,p_reference:ref.value};if(args.p_amount<=0||args.p_amount>due(b))throw Error('Jumlah melebihi baki atau tidak sah.');if(sig&&sig!==JSON.stringify(args))throw Error('Semak transaksi terdahulu dahulu.');if(!confirm(tr('Sahkan bayaran sudah dibuat?')))return;sig=JSON.stringify(args);await frameRpc('admin_pay_frame_batch',args);await frameFactory(rows,catalog,history);});}sh_sb(q,'Kembali',async()=>frameFactory(rows,catalog,history));});});
}

function clearReport(){ $('reportBody')?.remove(); }
Object.assign(languageDictionary,{"Prestasi slot": "Slot performance", "Diarkibkan": "Archived", "Tiada backdrop.": "No backdrops.", "Belum lengkap": "Incomplete", "Kutipan bersih booking": "Net booking collections", "Kutipan bersih frame": "Net frame collections", "Anggaran lebihan": "Estimated surplus", "Lebihan tunai direkod": "Recorded cash surplus", "Nilai jualan aktif": "Active sales", "Kutipan kasar": "Gross collections", "Refund selesai": "Completed refunds", "Kutipan bersih": "Net collections", "Baki pelanggan": "Customer balance", "Kos kilang": "Factory cost", "Sudah bayar kilang": "Factory payments", "Baki batch kilang": "Outstanding factory batches", "Anggaran untung frame": "Estimated frame profit", "Kos shooter": "Shooter cost", "Sudah bayar": "Paid", "Belum bayar": "Unpaid", "Operasi": "Operations", "Jumlah kos": "Total cost", "order belum ada kos kilang. Anggaran keuntungan belum lengkap.": "orders have no factory cost. Estimated profit is incomplete.", "↓ Export CSV laporan": "↓ Export report CSV", "+ Rekod perbelanjaan": "+ Record expense", "↓ Export CSV perbelanjaan": "↓ Export expenses CSV", "Sewa": "Rent", "Dekorasi": "Decorations", "Utiliti": "Utilities", "Peralatan": "Equipment", "Lain-lain": "Other", "Sudah dibayar": "Paid", "Rujukan (optional)": "Reference (optional)", "Catatan (optional)": "Notes (optional)", "Rekod perbelanjaan ": "Record expense ", "Sahkan bayaran telah dibuat?": "Confirm payment has been made?", "Sebab pembatalan rekod (bukan refund wang):": "Reason for voiding record (not a refund):", "Laporan gagal dimuatkan: ": "Failed to load report: ", "Tanda dibayar": "Mark paid", "Batal rekod": "Void record", "Dibatalkan": "Voided", "Semua rekod termasuk data ujian. Belum termasuk caj gateway dan late payment CHIP.": "All records include test data. Gateway fees and late CHIP payments are excluded.", "Anggaran lebihan bukan untung perakaunan muktamad. Perbelanjaan tunai tidak mengubah baki tunai di studio dalam modul Pembayaran.": "Estimated surplus is not final accounting profit. Cash expenses do not change the studio cash balance in Payments."});
async function loadReport(){
 clearReport();const p=sh_se('div','',$('module'));p.id='reportBody';
 const css=sh_se('style','',p);css.textContent=`
 #reportBody{display:grid;gap:12px;min-width:0}
 #reportBody .report-pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start}
 #reportBody .report-pairs .panel,#reportBody .report-section{padding:14px 16px;margin:0;min-width:0}
 #reportBody h2{font-size:18px;margin:0 0 8px}
 #reportBody .shooter-toolbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-start;margin:4px 0}
 #reportBody button{width:auto;min-height:30px;padding:6px 11px;font-size:12px;flex:0 0 auto}
 #reportBody table{width:100%;font-size:12px;table-layout:auto}
 #reportBody th,#reportBody td{padding:7px 8px;vertical-align:middle}
 #reportBody .report-pairs th:last-child,#reportBody .report-pairs td:last-child{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
 #reportBody .report-pairs tbody tr:last-child{font-weight:600}
 #reportBody .report-details{margin:0;width:100%;min-width:0}
 #reportBody .report-detail-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;padding:7px 0;border-bottom:1px solid rgba(100,105,80,.17);font-size:12px;line-height:1.4}
 #reportBody .report-detail-row dt{margin:0;min-width:0;overflow-wrap:anywhere}
 #reportBody .report-detail-row dd{margin:0;text-align:right;white-space:nowrap;font-size:12px;font-variant-numeric:tabular-nums}
 #reportBody .report-detail-row:last-child{font-weight:600;border-bottom:0}
 #reportBody .report-slot-row{display:grid;grid-template-columns:minmax(90px,1fr) minmax(45px,2fr) auto;gap:12px;align-items:center;margin:8px 0;font-size:12px;max-width:680px}
 #reportBody .report-slot-row strong{font-size:12px!important;line-height:1.4!important;white-space:nowrap;font-weight:600;display:block;margin:0;text-align:right}
 #reportBody .report-slot-row progress{height:10px;margin:0}
 #reportBody .system-note{margin:0;text-align:left;font-size:12px}
 #reportBody form[hidden]{display:none!important}
 @media(max-width:760px){#reportBody .report-pairs{grid-template-columns:1fr}}
 `;
 if(!shooterOwner()){sh_se('p',tr('Laporan kewangan hanya untuk owner.'),p);return;}
 try{
 const [r,expenses]=await Promise.all([frameRpc('admin_financial_report'),frameRpc('admin_list_expenses')]);
 if(!p.isConnected||$('ready').hidden)return;
 const fmt=v=>v==null?tr('Belum lengkap'):money(v);
 sh_se('p',tr('Semua rekod termasuk data ujian. Belum termasuk caj gateway dan late payment CHIP.'),p,'system-note');
 const grid=sh_se('div','',p,'shooter-metrics');
 for(const [k,v] of [['Kutipan bersih booking',r.booking.net_received],['Kutipan bersih frame',r.frame.net_received],['Anggaran lebihan',r.estimated_surplus],['Lebihan tunai direkod',r.cash_surplus]]){const c=sh_se('div','',grid,'panel');sh_se('small',k,c);sh_se('strong',fmt(v),c);}
 const bar=sh_se('div','',p,'shooter-toolbar');sh_sb(bar,'↻ Refresh',loadReport);
 const groups=[['Tempahan studio',r.booking,[['sales','Nilai jualan aktif'],['gross_received','Kutipan kasar'],['refund','Refund selesai'],['net_received','Kutipan bersih'],['outstanding','Baki pelanggan']]],['Frame',r.frame,[['gross_received','Kutipan kasar'],['refund','Refund'],['net_received','Kutipan bersih'],['factory_cost','Kos kilang'],['factory_paid','Sudah bayar kilang'],['factory_outstanding','Baki batch kilang'],['estimated_profit','Anggaran untung frame']]],['Shooter',r.shooter,[['total_cost','Kos shooter'],['paid','Sudah bayar'],['outstanding','Belum bayar']]],['Operasi',r.expenses,[['total','Jumlah kos'],['paid','Sudah bayar'],['outstanding','Belum bayar']]]];
 const pairs=sh_se('div','',p,'report-pairs');const exportRows=[];for(const [title,obj,fields] of groups){const c=sh_se('div','',pairs,'panel');sh_se('h2',tr(title),c);const details=sh_se('dl','',c,'report-details');for(const [key,label] of fields){const line=sh_se('div','',details,'report-detail-row');sh_se('dt',label,line);sh_se('dd',fmt(obj[key]),line);}for(const [key,label] of fields)exportRows.push({kategori:title,butiran:label,jumlah:obj[key]??''});}
 if(r.frame.missing_cost_count)sh_se('p',r.frame.missing_cost_count+' '+tr('order belum ada kos kilang. Anggaran keuntungan belum lengkap.'),p,'system-note');
 const slot=sh_se('div','',p,'panel report-section');sh_se('h2',tr('Prestasi slot')+' · '+r.slots.total,slot);
 const backdropRows=Array.isArray(r.slots.by_backdrop)?r.slots.by_backdrop:['klasik','minimal'].map(id=>({id,name:decoLabel(id),total_slots:r.slots[id]??0}));
 for(const item of backdropRows){const name=item.name||item.id;const count=Number(item.total_slots)||0;const label=name+(item.is_archived?' · '+tr('Diarkibkan'):'');const line=sh_se('div','',slot,'report-slot-row');sh_se('span',label,line);const meter=sh_se('progress','',line);meter.setAttribute('aria-label',label);sh_se('strong',count+' '+(adminLanguage==='en'&&count!==1?'slots':'slot'),line);meter.max=Math.max(1,Number(r.slots.total));meter.value=count;meter.style.width='100%';meter.style.accentColor='#74795d';exportRows.push({kategori:tr('Prestasi slot'),butiran:label,jumlah:count});}
 if(!backdropRows.length)sh_se('p',tr('Tiada backdrop.'),slot,'system-note');
 sh_sb(bar,'↓ Export CSV laporan',async()=>voucherCSV('satwo-laporan-termasuk-ujian.csv',['kategori','butiran','jumlah'],[...exportRows,{kategori:'Ringkasan',butiran:'Anggaran lebihan',jumlah:r.estimated_surplus??''},{kategori:'Ringkasan',butiran:'Lebihan tunai',jumlah:r.cash_surplus}]));
 const ep=sh_se('div','',p,'panel report-section');sh_se('h2',tr('Perbelanjaan operasi'),ep);const eb=sh_se('div','',ep,'shooter-toolbar');const f=sh_se('form','',ep,'shooter-form');f.hidden=true;sh_sb(eb,'+ Rekod perbelanjaan',async()=>{f.hidden=!f.hidden;});
 const dt=sh_sf(f,tr('Tarikh'),new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kuala_Lumpur',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),'date');dt.required=true;
 const cat=sh_se('select','',sh_se('label',tr('Kategori'),f));for(const k of ['Sewa','Dekorasi','Utiliti','Marketing','Peralatan','Lain-lain'])sh_se('option',k,cat).value=k;
 const desc=sh_sf(f,tr('Keterangan'));desc.required=true;desc.maxLength=200;const amt=sh_sf(f,tr('Jumlah (RM)'),'','number');amt.required=true;amt.min='0.01';amt.step='0.01';const method=sh_se('select','',sh_se('label',tr('Kaedah bayaran'),f));for(const [k,v] of [['cash','Tunai'],['qr','QR'],['bank_transfer','Bank transfer'],['other','Lain-lain']])sh_se('option',v,method).value=k;
 const paid=sh_se('input','',sh_se('label','Sudah dibayar',f));paid.type='checkbox';paid.checked=true;const ref=sh_sf(f,'Rujukan (optional)');const notes=sh_sf(f,'Catatan (optional)');const save=sh_se('button',tr('Simpan perbelanjaan'),f);save.type='submit';f.onsubmit=e=>{e.preventDefault();if(busy||!f.reportValidity()||!confirm(tr('Rekod perbelanjaan ')+money(amt.value)+'?'))return;run(async()=>{await frameRpc('admin_record_expense',{p_date:dt.value,p_category:cat.value,p_description:desc.value,p_amount:Number(amt.value),p_method:method.value,p_is_paid:paid.checked,p_reference:ref.value||null,p_notes:notes.value||null});await loadReport();});};
 sh_sb(eb,'↓ Export CSV perbelanjaan',async()=>voucherCSV('satwo-perbelanjaan-termasuk-ujian.csv',['expense_date','category','description','amount','payment_method','is_paid','reference','notes','voided_at','void_reason'],expenses));
 const w=sh_se('div','',ep,'tableScroll');table(w,['Tarikh','Kategori','Keterangan','Jumlah','Status','Tindakan'],expenses.map(x=>[dateLabel(x.expense_date),tr(x.category),x.description,money(x.amount),tr(x.voided_at?'Dibatalkan':x.is_paid?'Sudah bayar':'Belum bayar'),'']));w.querySelectorAll('tbody tr').forEach((tr,i)=>{const x=expenses[i];if(x.voided_at)return;if(!x.is_paid)sh_sb(tr.lastElementChild,'Tanda dibayar',async()=>{if(confirm(tr('Sahkan bayaran telah dibuat?'))){await frameRpc('admin_expense_mark_paid',{p_id:x.id});await loadReport();}});sh_sb(tr.lastElementChild,'Batal rekod',async()=>{const reason=prompt(tr('Sebab pembatalan rekod (bukan refund wang):'));if(reason?.trim()){await frameRpc('admin_void_expense',{p_id:x.id,p_reason:reason.trim()});await loadReport();}});});
 sh_se('p',tr('Anggaran lebihan bukan untung perakaunan muktamad. Perbelanjaan tunai tidak mengubah baki tunai di studio dalam modul Pembayaran.'),p,'system-note');
 }catch(e){if(p.isConnected){p.replaceChildren();sh_se('p',tr('Laporan gagal dimuatkan: ')+(e.message||tr('Ralat')),p);sh_sb(p,'Cuba semula',loadReport);}}
}

// 22B: owner-controlled language preferences; translations are introduced separately.
function clearLanguageSettings(){ $('languageSettingsBody')?.remove(); }
async function loadLanguageSettings(a,restoreSub='',restoreBackdrop=null){
 clearLanguageSettings();
 const panel=$('module');panel.querySelector('p').hidden=true;
 const body=sh_se('div','',panel);body.id='languageSettingsBody';
 const en=tr('Tetapan Studio')==='Studio Settings';
 const copy=(ms,eng)=>en?eng:ms;
 sh_se('p',copy('Urus konfigurasi dan pilihan studio anda.','Manage your studio preferences and configuration.'),body,'settings-intro');
 const grid=sh_se('div','',body,'settings-grid');
 const items=[
 ['Tetapan umum','General Settings','Nama, logo, telefon dan alamat','Studio name, logo, phone and address','M3 10h18v11H3z M2 10l3-7h14l3 7 M9 21v-7h6v7'],
 ['Penampilan website','Website Appearance','Warna, font, gambar dan kandungan','Colours, typography, images and content','M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h5a3 3 0 0 0 3-3c0-4-4-7-9-7 M7 10h.01 M11 7h.01 M16 8h.01'],
 ['Pengurusan dekorasi','Backdrop Management','Gambar, nama dan paparan','Images, names and visibility','M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M15 7h.01'],
 ['Harga & pakej','Pricing & Packages','Harga slot, deposit dan harga Raya','Slot prices, deposits and Raya pricing','M3 5h18v14H3z M3 9h18 M7 15h4'],
 ['Konfigurasi tempahan','Booking Configuration','Waktu operasi dan tempoh sesi','Operating hours and session duration','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2'],
 ['Notifikasi','Notifications','WhatsApp dan peringatan','WhatsApp and reminders','M3 4h18v13H9l-6 4z'],
 ['Terma & syarat','Terms & Conditions','Polisi tempahan dan pembatalan','Booking and cancellation policies','M5 3h10l4 4v14H5z M8 11h8 M8 15h8'],
 ['Bahasa & Lokalisasi','Language & Localization','Bahasa admin dan website','Admin and booking website language','M3 5h12 M9 3v2 M5 8c2 5 5 7 9 9 M13 5c-1 6-5 10-10 13 M14 21l4-10 4 10 M16 17h4'],
 ['Pengguna & akses','Users & Permissions','Akses owner, admin dan shooter','Owner, admin and shooter access','M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z M9 12l2 2 4-4']];
 const language=sh_se('details','',body,'settings-language');
 const summary=sh_se('summary',tr('Bahasa & Lokalisasi'),language);summary.style.display='none';
 const showLanguage=(open)=>{language.open=open;language.style.display=open?'':'none';grid.hidden=open;saveNav(8,open?'language':'');};
 language.style.display='none';
 if(restoreSub==='language')showLanguage(true);
 for(const [i,item] of items.entries()){
  const active=[3,8].includes(i)?isOwner():isManager();
  const tile=sh_se(active?'button':'div','',grid,'settings-tile');
  if(active){tile.type='button';tile.onclick=()=>{if(i===0){openGeneralSettings(body,grid,language,copy);return;}if(i===1){openAppearance(body,grid,language,copy);return;}if(i===2){openBackdrops(body,grid,language,copy);return;}if(i===3){openPricing(body,grid,language,copy);return;}
if(i===4){run(()=>openBookingConfiguration(body,grid,language,copy));return;}if(i===5){run(()=>openWhatsAppTemplates(body,grid,language,copy));return;}if(i===6){openTerms(body,grid,language,copy);return;}if(i===8){run(()=>openUserPermissions(body,grid,language,copy));return;}showLanguage(true);};}
  const ico=sh_se('span','',tile,'settings-icon');ico.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+item[4]+'"/></svg>';
  const words=sh_se('span','',tile,'settings-copy');sh_se('strong',copy(item[0],item[1]),words);sh_se('span',copy(item[2],item[3]),words,'settings-desc');
  sh_se('span',active?'›':copy('Owner sahaja','Owner only'),tile,'settings-state');
 }
 const languageBody=sh_se('div','',language,'settings-language-body');
 const languageBack=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),languageBody,'general-back');languageBack.type='button';languageBack.onclick=()=>showLanguage(false);
 sh_se('h2',tr('Bahasa & Lokalisasi'),languageBody);
 if(!isManager())return;
 const status=sh_se('p',tr('Memuatkan tetapan…'),languageBody);status.setAttribute('role','status');
 try{
  const data=await frameRpc('satwo_get_language_settings');
  if(!body.isConnected)return;
  if(!['ms','en'].includes(data?.admin_language)||!['ms','en'].includes(data?.booking_language))throw Error(tr('Tetapan bahasa tidak sah.'));
  status.textContent='';
  const form=sh_se('form','',languageBody,'language-form');
  function field(label,description,value){
   const l=sh_se('label',label,form);const select=sh_se('select','',l);
   for(const [v,t] of [['ms','Bahasa Melayu'],['en','English']]){const o=sh_se('option',t,select);o.value=v;}
   select.value=value;sh_se('small',description,l);return select;
  }
  const admin=field(tr('Bahasa Admin Dashboard'),tr('Bahasa pengurusan studio.'),data.admin_language);
  const booking=field(tr('Bahasa Website Booking'),tr('Bahasa untuk semua pelanggan.')+(adminLanguage==='en'?'':' Edit ayat di Penampilan website.'),data.booking_language);
  sh_se('p',tr('Pelanggan tidak boleh menukar bahasa.'),form);
  const save=sh_se('button',tr('Simpan tetapan'),form);save.type='submit';
  form.onsubmit=e=>{e.preventDefault();run(async()=>{
   status.textContent=tr('Menyimpan…');admin.disabled=booking.disabled=true;
   try{const result=await frameRpc('satwo_set_language_settings',{p_admin_language:admin.value,p_booking_language:booking.value});
    if(result?.admin_language!==admin.value||result?.booking_language!==booking.value)throw Error(tr('Pengesahan simpan gagal.'));
    applyAdminLanguage(result.admin_language);$('pageTitle').textContent=tr('Tetapan Studio');await loadLanguageSettings(a,'language');const notice=$('languageSettingsBody')?.querySelector('[role=status]');if(notice){notice.textContent=tr('Tetapan bahasa berjaya disimpan.');}
   }catch(err){status.textContent=tr('Gagal menyimpan: ')+err.message;}finally{admin.disabled=booking.disabled=false;}
  });};
 }catch(err){status.textContent=tr('Gagal memuatkan tetapan: ')+err.message;}
 if(body.isConnected&&isManager()){const openers={general:openGeneralSettings,appearance:openAppearance,backdrops:openBackdrops,whatsapp:openWhatsAppTemplates,terms:openTerms,booking:openBookingConfiguration,...(isOwner()?{pricing:openPricing,users:openUserPermissions}:{})};if(Object.hasOwn(openers,restoreSub))await openers[restoreSub](body,grid,language,copy,restoreBackdrop);}
}

async function openUserPermissions(body,grid,language,copy){
 if(!isOwner())throw Error(copy('Owner sahaja','Owner only'));
 saveNav(8,'users');if(body.querySelector('.users-permission-panel'))return;
 grid.hidden=true;language.hidden=true;
 const panel=sh_se('section','',body,'general-settings users-permission-panel');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');back.type='button';back.onclick=()=>{panel.remove();grid.hidden=false;language.hidden=false;saveNav(8);};
 sh_se('h2',copy('Pengguna & akses','Users & Permissions'),panel);
 sh_se('p',copy('Jemput pengguna dan urus akses di sini. Maksimum dua Owner aktif.','Invite users and manage their access here. Up to two active Owners.'),panel,'users-intro');
 const status=sh_se('p','',panel,'users-status');status.setAttribute('role','status');
 const filters=sh_se('div','',panel,'users-filters');
 filters.setAttribute('role','group');filters.setAttribute('aria-label',copy('Tapis akses pengguna','Filter user access'));
 let filter='all',cachedRows=[];
 const filterButtons=new Map();
 for(const [key,label] of [['all',copy('Semua','All')],['active',copy('Aktif','Active')],['inactive',copy('Tidak aktif','Inactive')]]){
  const btn=sh_se('button',label,filters,'secondary users-filter');btn.type='button';btn.setAttribute('aria-pressed',String(key===filter));
  btn.onclick=()=>{if(busy)return;filter=key;renderRows();};filterButtons.set(key,{btn,label});
 }
 const list=sh_se('div','',panel,'tableScroll users-table');
 const invite=sh_se('form','',panel,'users-form');
 sh_se('h3',copy('Jemput pengguna','Invite user'),invite);
 const fields=sh_se('div','',invite,'users-fields');
 const inviteEmail=sh_sf(fields,copy('E-mel pengguna','User email'),'','email');inviteEmail.required=true;inviteEmail.maxLength=254;inviteEmail.autocomplete='off';
 function roleField(parent){const sel=sh_se('select','',sh_se('label','Role',parent));for(const [r,title] of [['owner','Owner'],['admin','Admin'],['shooter','Shooter']]){const option=sh_se('option','',sel);option.textContent=title;option.value=r;}sel.value='shooter';return sel;}
 const inviteRole=roleField(fields);
 const buttons=sh_se('div','',invite,'users-buttons');
 const linkBtn=sh_se('button',copy('Jana pautan jemputan','Create invite link'),buttons);linkBtn.type='submit';linkBtn.value='link';
 const emailBtn=sh_se('button',copy('Hantar emel jemputan','Send email invite'),buttons,'secondary');emailBtn.type='submit';emailBtn.value='email';
 sh_se('p',copy('Kongsi pautan secara peribadi, atau hantar emel jika penghantaran SMTP telah disediakan.','Share the link privately, or send email if SMTP delivery is configured.'),invite,'users-hint');
 const linkBox=sh_se('div','',panel,'users-link');linkBox.hidden=true;
 const linkTitle=sh_se('strong','',linkBox);
 const linkField=sh_se('input','',linkBox);linkField.type='text';linkField.readOnly=true;linkField.autocomplete='off';linkField.setAttribute('aria-label',copy('Pautan jemputan','Invitation link'));
 const copyLink=sh_se('button',copy('Salin pautan','Copy link'),linkBox,'secondary');copyLink.type='button';
 copyLink.onclick=async()=>{if(!linkField.value)return;try{await navigator.clipboard.writeText(linkField.value);status.textContent=copy('Pautan disalin. Kongsi hanya dengan pengguna yang dijemput.','Link copied. Share only with the invited user.');}catch{linkField.focus();linkField.select();status.textContent=copy('Tekan Ctrl+C untuk salin pautan.','Press Ctrl+C to copy the link.');}};
 sh_se('p',copy('Pautan ini ialah akses sekali guna. Jangan kongsi dalam group atau secara awam.','This is a one-time sign-in link. Never share it publicly or in a group.'),linkBox,'users-hint');
 const editToggle=sh_se('button',copy('Urus akaun sedia ada','Manage existing account'),panel,'secondary users-edit-toggle');editToggle.type='button';
 const edit=sh_se('form','',panel,'users-form');edit.hidden=true;
 sh_se('h3',copy('Ubah atau beri akses','Edit or grant access'),edit);
 const editFields=sh_se('div','',edit,'users-fields users-edit-fields');
 const email=sh_sf(editFields,copy('E-mel akaun sedia ada','Existing account email'),'','email');email.required=true;email.maxLength=254;
 const role=roleField(editFields);
 const enabledLabel=sh_se('label',copy('Akses aktif','Active access'),editFields,'users-check');const enabled=sh_se('input','',enabledLabel);enabled.type='checkbox';enabled.checked=true;
 const submit=sh_se('button',copy('Simpan akses','Save access'),edit);submit.type='submit';
 editToggle.onclick=()=>{edit.hidden=!edit.hidden;if(!edit.hidden)email.focus();};
 function clearLink(){linkField.value='';linkBox.hidden=true;}
 function canDelete(row){return row.is_self===false&&row.is_active===false&&['admin','shooter'].includes(row.role)&&typeof row.user_id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(row.user_id);}
 function renderRows(){
  if(!panel.isConnected)return;
  const rows=cachedRows.filter(r=>filter==='all'||(filter==='active'?r.is_active===true:r.is_active===false));
  for(const [key,{btn,label}] of filterButtons){
   const count=key==='all'?cachedRows.length:cachedRows.filter(r=>r.is_active===(key==='active')).length;
   btn.textContent=label+' ('+count+')';btn.setAttribute('aria-pressed',String(key===filter));
  }
  const roleLabel={owner:'Owner',admin:'Admin',shooter:'Shooter'};
  const state=r=>!r.is_active?copy('Tidak aktif','Inactive'):r.invite_pending?copy('Menunggu jemputan','Invitation pending'):!r.email_confirmed?copy('Belum sah','Not verified'):copy('Aktif','Active');
  table(list,[copy('E-mel','Email'),'Role',copy('Status','Status'),copy('Tindakan','Action')],rows.map(r=>[r.email+(r.is_self?copy(' (Anda)',' (You)'):''),roleLabel[r.role]||r.role,state(r),'']));
  if(!rows.length)list.textContent=copy('Tiada pengguna dalam senarai ini.','No users in this list.');
  list.querySelectorAll('tbody tr').forEach((tr,i)=>{
   const row=rows[i];const statusCell=tr.cells[2];statusCell.replaceChildren(sh_se('span',state(row),statusCell,'user-state '+(!row.is_active?'user-inactive':row.invite_pending||!row.email_confirmed?'user-pending':'user-active')));if(row.is_self)return;
   const cell=tr.lastElementChild;cell.classList.add('user-actions');
   sh_sb(cell,'Edit',async()=>{edit.hidden=false;email.value=row.email;role.value=row.role;enabled.checked=row.is_active;email.focus();});
   if(canDelete(row)){
    const del=sh_se('button',copy('Padam','Delete'),cell,'secondary users-delete');del.type='button';
    del.setAttribute('aria-label',copy('Padam akses ','Delete access for ')+row.email);
    del.onclick=()=>openDelete(row);
   }
   if(row.is_active&&row.invite_pending){
    sh_sb(cell,copy('Pautan baharu','New invite link'),async()=>{if(confirm(copy('Jana pautan baharu? Pautan lama tidak lagi boleh digunakan.','Create a new link? The previous link may no longer work.')))await performInvite(row.email,row.role,'resend','link');});
    sh_sb(cell,copy('Hantar semula emel','Resend email'),async()=>{if(confirm(copy('Hantar semula emel jemputan?','Resend invitation email?')))await performInvite(row.email,row.role,'resend','email');});
   }
  });
  compactTable(list,'compact-users');
 }
 async function refresh(){
  const rows=await frameRpc('satwo_list_user_access');if(!panel.isConnected)return;if(!Array.isArray(rows))throw Error('Invalid access response');
  cachedRows=rows;renderRows();
 }
 function openDelete(row){
  if(!isOwner()||busy||!panel.isConnected||!canDelete(row)||panel.querySelector('dialog[open]'))return;
  const dialog=sh_se('dialog','',panel,'users-delete-dialog');
  const title=sh_se('h3',copy('Padam akses pengguna?','Delete user access?'),dialog);title.id='usersDeleteTitle';dialog.setAttribute('aria-labelledby',title.id);
  sh_se('strong',row.email,dialog,'users-delete-target');
  sh_se('p',copy('Akses studio akan dibuang daripada senarai. Akaun log masuk dan sejarah kerja kekal. Anda boleh beri akses semula melalui Urus akaun sedia ada.','Studio access will be removed from the list. The login account and work history will remain. You can grant access again through Manage existing account.'),dialog);
  const actions=sh_se('div','',dialog,'users-delete-actions');
  const cancel=sh_se('button',copy('Batal','Cancel'),actions,'secondary');cancel.type='button';cancel.autofocus=true;cancel.onclick=()=>dialog.close();
  const confirmDelete=sh_se('button',copy('Padam akses','Delete access'),actions,'users-delete-confirm');confirmDelete.type='button';
  dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  confirmDelete.onclick=()=>{if(busy||!dialog.open||!isOwner())return;void run(async()=>{
   if(!cachedRows.some(r=>r.user_id===row.user_id&&canDelete(r))){dialog.close();status.textContent=copy('Akses telah berubah. Muat semula senarai.','Access changed. Refresh the list.');return;}
   status.textContent=copy('Memadam akses…','Deleting access…');clearLink();
   let verified=false;
   try{
    const result=await frameRpc('satwo_delete_user_access',{p_user_id:row.user_id});
    if(result?.success!==true||result?.access_deleted!==true||result?.user_id!==row.user_id)throw Error(copy('Pengesahan padam gagal.','Delete verification failed.'));
    verified=true;
    if(email.value.trim().toLowerCase()===row.email.toLowerCase()){email.value='';role.value='shooter';enabled.checked=true;edit.hidden=true;}
    cachedRows=cachedRows.filter(r=>r.user_id!==row.user_id);renderRows();
    await refresh();
    if(cachedRows.some(r=>r.user_id===row.user_id))throw Error(copy('Akses muncul semula. Semak status terkini.','Access reappeared. Review the latest status.'));
    status.textContent=copy('Akses pengguna berjaya dipadam.','User access deleted.');
   }catch(err){
    if(!verified){try{await refresh();}catch{cachedRows=[];renderRows();}}
    status.textContent=(verified?copy('Padam diterima. Semak senarai semula: ','Delete accepted. Review the list: '):copy('Tidak dapat mengesahkan padam. Semak senarai sebelum cuba lagi: ','Unable to verify deletion. Review the list before retrying: '))+(err.message||String(err));
   }finally{if(dialog.open)dialog.close();}
  });};
  dialog.showModal();
 }
 async function performInvite(target,chosenRole,action,delivery){
  const normalized=target.trim().toLowerCase();clearLink();status.textContent=copy('Memproses jemputan…','Preparing invitation…');
  try{
   const {data,error}=await db.functions.invoke('admin-invite-user',{body:{email:normalized,role:chosenRole,action,delivery}});
   if(error){let detail;try{detail=await error.context?.json();}catch{}throw Error(detail?.error||copy('Jemputan gagal. Semak senarai sebelum cuba semula.','Invitation failed. Review the list before retrying.'));}
   if(data?.success!==true)throw Error(copy('Jemputan tidak dapat disahkan.','Invitation not verified.'));
   if(delivery==='link'){
    const u=new URL(data.link);if(u.origin!=='https://satwostudio.com'||u.pathname!=='/staff-setup.html'||!/^#invite=[A-Za-z0-9_-]{20,256}$/.test(u.hash)||u.search)throw Error('Invalid invitation link');
    linkTitle.textContent=copy('Pautan untuk ','Invite link for ')+normalized;
    linkField.value=u.href;linkBox.hidden=false;linkField.focus();
   }
   inviteEmail.value='';inviteRole.value='shooter';
   status.textContent=delivery==='link'?copy('Jemputan dan akses disediakan. Salin pautan di bawah.','Invitation and access created. Copy the link below.'):copy('Permintaan emel diterima. Semak peti masuk penerima.','Email request accepted. Check the recipient inbox.');
   try{await refresh();}catch{status.textContent+=copy(' Muat semula untuk melihat status.',' Refresh to see the status.');}
  }catch(err){status.textContent=err.message;try{await refresh();}catch{}}
 }
 invite.onsubmit=e=>{e.preventDefault();if(busy||!invite.reportValidity())return;const delivery=e.submitter?.value==='email'?'email':'link';if(inviteRole.value==='owner'&&!confirm(copy('Berikan akses penuh Owner termasuk urusan pengguna?','Grant full Owner access, including user management?')))return;void run(()=>performInvite(inviteEmail.value,inviteRole.value,'invite',delivery));};
 edit.onsubmit=e=>{e.preventDefault();if(busy||!edit.reportValidity())return;if(!confirm(copy('Sahkan perubahan akses akaun ini?','Confirm this account access change?')))return;void run(async()=>{
  status.textContent=copy('Menyimpan akses…','Saving access…');clearLink();
  try{const r=await frameRpc('satwo_set_user_access',{p_email:email.value.trim(),p_role:role.value,p_active:enabled.checked});if(r?.success!==true)throw Error('Access update not verified');await refresh();status.textContent=copy('Akses berjaya dikemas kini.','Access updated.');email.value='';role.value='shooter';enabled.checked=true;edit.hidden=true;}
  catch(err){status.textContent=err.message;}
 });};
 try{await refresh();}catch(err){status.textContent=err.message;}
}

async function openGeneralSettings(body,grid,language,copy){
 saveNav(8,'general');
 if(body.querySelector('.general-settings'))return;
 grid.hidden=true;language.hidden=true;
 const panel=sh_se('section','',body,'general-settings');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');back.type='button';back.onclick=()=>{panel.remove();grid.hidden=false;language.hidden=false;saveNav(8,language.open?'language':'');};
 sh_se('h2',copy('Tetapan umum','General Settings'),panel);
 const status=sh_se('p',copy('Memuatkan…','Loading…'),panel,'general-status');status.setAttribute('role','status');
 try{
 const data=await frameRpc('satwo_get_general_settings');if(!panel.isConnected)return;
 const form=sh_se('form','',panel,'general-form');const fields={};
 const groups=[['Identiti studio','Studio identity',[['studio_name','Nama studio','Studio name','text']]],['Maklumat hubungan','Contact information',[['whatsapp_number','Nombor WhatsApp','WhatsApp number','tel'],['email','Emel','Email address','email'],['address','Alamat studio','Studio address','text'],['google_maps_url','Pautan Google Maps','Google Maps link','url']]],['Media sosial','Social media',[['instagram_url','Instagram','Instagram','url'],['tiktok_url','TikTok','TikTok','url'],['facebook_url','Facebook','Facebook','url']]]];
 for(const [ms,en,items] of groups){const section=sh_se('section','',form,'general-section');sh_se('h3',copy(ms,en),section);const row=sh_se('div','',section,'general-fields');for(const [key,m,e,type] of items){const input=sh_sf(row,copy(m,e),data?.[key]??(key==='studio_name'?"sa'two studio":''),type);input.maxLength=key.endsWith('_url')?2048:500;fields[key]=input;if(key==='studio_name')input.required=true;}}
 const visibility=sh_se('section','',form,'general-section');sh_se('h3',copy('Paparan footer','Footer visibility'),visibility);const switches=sh_se('div','',visibility,'general-fields');
 for(const [key,ms,en] of [['show_whatsapp','WhatsApp Kami','WhatsApp Us'],['show_location','Lokasi Studio','Studio Location'],['show_instagram','Instagram','Instagram'],['show_facebook','Facebook','Facebook'],['show_tiktok','TikTok','TikTok']]){const label=sh_se('label',copy(ms,en),switches);const select=sh_se('select','',label);for(const [v,m,e] of [['true','Papar','Show'],['false','Sembunyi','Hide']]){const opt=sh_se('option',copy(m,e),select);opt.value=v;}select.value=data?.[key]==='false'?'false':'true';fields[key]=select;}
 const identity=form.querySelector('.general-section');
 const logo=sh_se('div','',identity,'general-logo');
 sh_se('span',copy('Logo studio','Studio logo'),logo,'general-logo-title');
 const visual=sh_se('div','',logo,'general-logo-visual');
 const preview=sh_se('img','',visual,'general-logo-preview');preview.alt=copy('Pratonton logo','Logo preview');
 const empty=sh_se('span',copy('Tiada logo','No logo'),visual,'general-logo-empty');
 const controls=sh_se('div','',logo,'general-logo-controls');
 const file=sh_se('input','',controls);file.type='file';file.accept='image/jpeg,image/png,image/webp';file.setAttribute('aria-label',copy('Pilih logo','Choose logo'));
 const choose=sh_se('button',copy('Muat naik logo','Upload logo'),controls,'general-logo-choose');choose.type='button';choose.onclick=()=>file.click();file.hidden=true;
 const remove=sh_se('button',copy('Buang logo','Remove logo'),controls,'secondary');remove.type='button';
 sh_se('small',copy('JPEG, PNG, WEBP · Maksimum 2 MB','JPEG, PNG, WEBP · Maximum 2 MB'),controls);
 let savedLogo=data?.logo_url||'',pendingFile=null,removed=false;
 const renderLogo=()=>{const url=removed?'':savedLogo;preview.hidden=!url;empty.hidden=!!url;remove.disabled=!url&&!pendingFile;choose.textContent=url?copy('Tukar logo','Change logo'):copy('Muat naik logo','Upload logo');if(url)preview.src=url;else preview.removeAttribute('src');};
 renderLogo();
 file.onchange=()=>{const f=file.files[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>2097152||!f.size){file.value='';pendingFile=null;renderLogo();status.textContent=copy('Fail tidak sah. Maksimum 2 MB.','Invalid file. Maximum 2 MB.');return;}pendingFile=f;removed=false;const reader=new FileReader();reader.onload=()=>{if(pendingFile!==f)return;preview.src=reader.result;preview.hidden=false;empty.hidden=true;remove.disabled=false;choose.textContent=copy('Tukar logo','Change logo');};reader.readAsDataURL(f);status.textContent=copy('Tekan Simpan tetapan untuk memuat naik logo.','Press Save settings to upload the logo.');};
 remove.onclick=()=>{pendingFile=null;file.value='';removed=true;renderLogo();status.textContent=copy('Tekan Simpan tetapan untuk membuang logo.','Press Save settings to remove the logo.');};
 const save=sh_se('button',copy('Simpan tetapan','Save settings'),form,'general-save');save.type='submit';status.textContent='';
 form.onsubmit=async e=>{e.preventDefault();if(save.disabled||!form.reportValidity())return;const values=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value.trim()]));if(!values.studio_name){status.textContent=copy('Nama studio diperlukan.','Studio name is required.');return;}for(const [k,v] of Object.entries(values)){if(k.endsWith('_url')&&v&&!/^https:\/\//i.test(v)){status.textContent=copy('Gunakan pautan HTTPS.','Use HTTPS links.');return;}}save.disabled=true;back.disabled=true;file.disabled=true;choose.disabled=true;remove.disabled=true;Object.values(fields).forEach(f=>f.disabled=true);status.textContent=copy('Menyimpan…','Saving…');try{values.logo_url=removed?'':savedLogo;if(pendingFile){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[pendingFile.type];const path='logos/'+crypto.randomUUID()+'.'+ext;const bucket=db.storage.from('studio-branding');const result=await bucket.upload(path,pendingFile,{contentType:pendingFile.type,upsert:false});if(result.error)throw Error(result.error.message);values.logo_url=bucket.getPublicUrl(path).data.publicUrl;}await frameRpc('satwo_set_general_settings',{p_general:values});const verified=await frameRpc('satwo_get_general_settings');if(Object.keys(values).some(k=>verified?.[k]!==values[k]))throw Error(copy('Pengesahan simpan gagal.','Save verification failed.'));savedLogo=values.logo_url;pendingFile=null;removed=false;file.value='';renderLogo();status.textContent=copy('Tetapan berjaya disimpan.','Settings saved successfully.');}catch(err){status.textContent=copy('Gagal menyimpan: ','Unable to save: ')+err.message;}finally{save.disabled=false;back.disabled=false;file.disabled=false;choose.disabled=false;remove.disabled=!pendingFile&&(removed||!savedLogo);Object.values(fields).forEach(f=>f.disabled=false);}};
 }catch(err){status.textContent=copy('Gagal memuatkan: ','Unable to load: ')+err.message;}
}

async function openAppearance(body,grid,language,copy){
 saveNav(8,'appearance');
 if(body.querySelector('.appearance-editor'))return;
 grid.hidden=true;language.hidden=true;
 const panel=sh_se('section','',body,'appearance-editor');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');
 back.type='button';back.onclick=()=>{panel.remove();grid.hidden=false;language.hidden=false;saveNav(8,language.open?'language':'');};
 sh_se('h2',copy('Penampilan website','Website Appearance'),panel);
 const status=sh_se('p',copy('Memuatkan…','Loading…'),panel);status.setAttribute('role','status');
 try{
 const data=await frameRpc('satwo_get_appearance_settings');if(!panel.isConnected)return;if(!data||!data.draft||!data.published)throw Error('Missing appearance settings');
 let draft=structuredClone(data.draft),published=structuredClone(data.published),working=structuredClone(draft);
 const defaults={primary:'#64664e',accent:'#e6dccc',background:'#f5f1e9',card:'#fffdf8',text:'#292b25',button:'#64664e'};
 const labels={primary:['Utama','Primary'],accent:['Aksen','Accent'],background:['Latar belakang','Background'],card:['Kad','Card'],text:['Teks','Text'],button:['Butang','Button']};
 const layout=sh_se('div','',panel,'appearance-layout');const editor=sh_se('div','',layout,'appearance-card');const preview=sh_se('div','',layout,'appearance-card');
 const colourHeading=sh_se('h3',copy('Tema & warna','Theme & Colours'),editor);sh_se('h3',copy('Pratonton langsung','Live preview'),preview);
 const state=sh_se('p','',editor);const inputs={},hexInputs={},presetButtons=[];
 const mock=sh_se('div','',preview,'appearance-mock');const hero=sh_se('div','',mock,'appearance-hero');sh_se('small',"sa’two studio",hero);sh_se('h2','Koleksi Raya 2027',hero);sh_se('p','Abadikan kenangan bersama keluarga.',hero);const cta=sh_se('span','Tempah Sekarang',hero,'appearance-cta');const cards=sh_se('div','',mock,'appearance-sample');sh_se('strong','Pilihan Dekorasi',cards);const sample=sh_se('div','Klasik  ·  Minimal',cards,'appearance-sample-card');
 const actions=sh_se('div','',panel,'appearance-actions');const reset=sh_se('button',copy('Reset warna','Reset colours'),actions);const save=sh_se('button',copy('Simpan draf','Save draft'),actions);const publish=sh_se('button',copy('Terbitkan','Publish changes'),actions);[reset,save,publish].forEach(b=>b.type='button');
 const canonical=o=>JSON.stringify(Object.keys(o||{}).sort().map(k=>[k,typeof o[k]==='object'&&o[k]!==null?canonical(o[k]):o[k]]));
 const equal=(a,b)=>canonical(a)===canonical(b);let busy=false;
 const colour=k=>/^#[0-9a-f]{6}$/i.test(working.colors?.[k]||'')?working.colors[k]:defaults[k];
 const contrast=c=>{const v=c.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]>.179?'#000000':'#ffffff';};
 const fonts=['Playfair Display','Cormorant Garamond','Libre Baskerville','DM Serif Display','Inter','Montserrat','Poppins','Lato','DM Sans','Manrope','Georgia','Arial','System Default'];
 const typeDefaults={heading_font:'Georgia',body_font:'System Default',button_font:'System Default',heading_size:36,body_size:16,button_size:14,heading_weight:700,body_weight:400,button_weight:500};
 const typeInputs={},typeReadouts={},typeButtons=[];
 const typeValue=k=>working.typography?.[k]??typeDefaults[k];
 const family=f=>f==='System Default'?'system-ui, sans-serif':`"${f}", ${['Georgia','Playfair Display','Cormorant Garamond','Libre Baskerville','DM Serif Display'].includes(f)?'serif':'sans-serif'}`;
 function loadFont(f,w){if(['Georgia','Arial','System Default'].includes(f))return;const weight=f==='DM Serif Display'?400:w;const key=f+'-'+weight;if(document.querySelectorAll('link[data-appearance-font]').length&&Array.from(document.querySelectorAll('link[data-appearance-font]')).some(l=>l.dataset.appearanceFont===key))return;const link=document.createElement('link');link.rel='stylesheet';link.dataset.appearanceFont=key;link.href='https://fonts.googleapis.com/css2?family='+encodeURIComponent(f).replace(/%20/g,'+')+':wght@'+weight+'&display=swap';document.head.append(link);}
 function renderType(){for(const k of Object.keys(typeInputs)){typeInputs[k].value=String(typeValue(k));typeInputs[k].disabled=busy;if(typeReadouts[k])typeReadouts[k].textContent=typeValue(k)+' px';}typeButtons.forEach(b=>b.disabled=busy);for(const [role,els] of [['heading',[hero.querySelector('h2'),cards.querySelector('strong')]],['body',[hero.querySelector('p'),hero.querySelector('small'),sample]],['button',[cta]]]){const f=typeValue(role+'_font'),w=typeValue(role+'_weight');loadFont(f,w);for(const el of els){el.style.fontFamily=family(f);el.style.fontWeight=w;const px=(el===cards.querySelector('strong')?typeValue(role+'_size')*.65:el===hero.querySelector('small')?typeValue(role+'_size')*.75:typeValue(role+'_size'))+'px';el.style.fontSize='min('+px+', var(--sat-preview-font-limit, '+px+'))';}}cta.style.border='1px solid '+contrast(colour('button'));}
 function render(){renderContent();for(const k of Object.keys(defaults)){inputs[k].value=colour(k);if(document.activeElement!==hexInputs[k]||busy)hexInputs[k].value=colour(k).toUpperCase();inputs[k].disabled=hexInputs[k].disabled=busy;}mock.style.background=colour('background');mock.style.color=colour('text');hero.style.background=colour('primary');hero.style.color=contrast(colour('primary'));cta.style.background=colour('button');cta.style.color=contrast(colour('button'));sample.style.background=colour('card');sample.style.borderColor=colour('accent');state.textContent=!equal(working,draft)?copy('Perubahan belum disimpan','Unsaved changes'):!equal(draft,published)?copy('Draf belum diterbitkan','Unpublished draft'):copy('Draf dan published sepadan','Draft and published in sync');save.disabled=busy||equal(working,draft);publish.disabled=busy||!equal(working,draft)||equal(draft,published);reset.disabled=back.disabled=busy;presetButtons.forEach(b=>b.disabled=busy);hero.querySelectorAll("small,p,h2").forEach(el=>el.style.color=contrast(colour("primary")));cards.querySelector("strong").style.color=colour("text");renderType();renderHero();renderHighlights();}
 const presets=[['Olive & Cream',Object.values(defaults)],['Sage & Linen',['#465B4B','#A9B8A0','#F1EFE5','#FFFCF5','#29372D','#465B4B']],['Mocha & Sand',['#60483D','#C6A88D','#F3E9DC','#FFFAF3','#382C26','#60483D']],['Midnight & Gold',['#23354D','#C9AA70','#F4F0E7','#FFFCF6','#253044','#23354D']],['Burgundy & Blush',['#693E48','#D8B4B5','#F7ECE9','#FFFAF8','#432B32','#693E48']],['Charcoal & Ivory',['#30332F','#B7AD98','#F1EFE8','#FFFDF7','#292B27','#30332F']]];
 sh_se('h4',copy('Cadangan kombinasi warna','Suggested colour combinations'),editor,'appearance-preset-title');const presetGrid=sh_se('div','',editor,'appearance-presets');
 for(const [name,values] of presets){const btn=sh_se('button','',presetGrid,'appearance-preset');btn.type='button';presetButtons.push(btn);sh_se('span',name,btn);const swatches=sh_se('span','',btn,'appearance-swatches');values.forEach(c=>{const sw=sh_se('i','',swatches);sw.style.background=c;});btn.onclick=()=>{working.colors=Object.fromEntries(Object.keys(defaults).map((k,i)=>[k,values[i]]));render();};}
 for(const k of Object.keys(defaults)){const row=sh_se('div','',editor,'appearance-colour');sh_se('span',copy(...labels[k]),row);const input=sh_se('input','',row);input.type='color';input.setAttribute('aria-label',copy(...labels[k]));inputs[k]=input;const hex=sh_se('input','',row,'appearance-hex');hex.type='text';hex.maxLength=7;hex.spellcheck=false;hex.setAttribute('aria-label',copy(...labels[k])+' HEX');hexInputs[k]=hex;const apply=v=>{working.colors={...(working.colors||{}),[k]:v.toLowerCase()};render();};input.oninput=()=>apply(input.value);hex.oninput=()=>{const v=hex.value.trim();if(/^#?[0-9a-f]{6}$/i.test(v)){hex.removeAttribute('aria-invalid');apply(v.startsWith('#')?v:'#'+v);}else hex.setAttribute('aria-invalid','true');};hex.onblur=()=>{hex.value=colour(k).toUpperCase();hex.removeAttribute('aria-invalid');};hex.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();hex.blur();}};}

 const typeSection=sh_se('section','',editor,'appearance-type');sh_se('h3',copy('Tipografi','Typography'),typeSection);
 sh_se('h4',copy('Cadangan kombinasi font','Suggested font combinations'),typeSection,'appearance-preset-title');const typeGrid=sh_se('div','',typeSection,'appearance-presets');
 for(const [name,h,b] of [['Classic Editorial','Playfair Display','Inter'],['Luxury Minimal','Cormorant Garamond','Montserrat'],['Modern Clean','Poppins','Inter'],['Timeless Elegance','Libre Baskerville','Lato']]){const btn=sh_se('button','',typeGrid,'appearance-preset');btn.type='button';typeButtons.push(btn);sh_se('strong',name,btn);sh_se('span',h+' + '+b,btn);btn.onclick=()=>{working.typography={...typeDefaults,...working.typography,heading_font:h,body_font:b,button_font:b};render();};}
 for(const [role,ms,en] of [['heading','Tajuk','Heading'],['body','Isi','Body'],['button','Butang','Button']]){const group=sh_se('div','',typeSection,'appearance-type-group');sh_se('h4',copy(ms,en),group);for(const field of ['font','size','weight']){const k=role+'_'+field;const label=sh_se('label','',group);sh_se('span',copy(...({font:['Font','Font'],size:['Saiz','Size'],weight:['Ketebalan','Weight']}[field])),label);let input;if(field==='size'){typeReadouts[k]=sh_se('small','',label);input=sh_se('input','',label);input.type='range';input.min=10;input.max=96;input.step=1;}else{input=sh_se('select','',label);for(const v of field==='font'?fonts:[300,400,500,600,700,800]){const opt=sh_se('option',String(v),input);opt.value=String(v);}}typeInputs[k]=input;input.oninput=()=>{working.typography={...working.typography,[k]:field==='font'?input.value:Number(input.value)};render();};}}
 const typeReset=sh_se('button',copy('Reset tipografi','Reset typography'),typeSection,'appearance-type-reset');typeReset.type='button';typeButtons.push(typeReset);typeReset.onclick=()=>{delete working.typography;render();};
 sh_se('small',copy('Font web memerlukan internet. Ketebalan bergantung pada font.','Web fonts require internet. Available weights depend on the font.'),typeSection);


 const contentDefaults={header_name:"SA'TWO STUDIO",header_button:'Tempah Sesi',hero_eyebrow:'KOLEKSI RAYA 2027',hero_heading:'Seindah kenangan,\nsehangat kebersamaan.',hero_description:'Abadikan senyuman dan keindahan Syawal bersama insan tersayang.',hero_button:'Terokai Koleksi Kami',hero_location:'JOHOR BAHRU, MALAYSIA',collection_eyebrow:'KOLEKSI STUDIO',collection_heading:'Dua suasana, seribu kenangan.',collection_description:'Pilih dekorasi untuk melengkapi kenangan Raya anda.',booking_eyebrow:'TEMPAHAN SESI',booking_heading:'Abadikan kenangan anda.',booking_description:'Pilih dekorasi, tarikh dan masa yang sesuai untuk anda sekeluarga.',reservation_popup_heading:'Sahkan pilihan sesi',reservation_popup_description:'Slot yang dipilih akan disimpan sementara selama 15 minit. Masa bermula selepas slot disahkan. Selesaikan maklumat dan bayaran deposit dalam tempoh ini.',footer_tagline:'Setiap detik, sebuah kenangan.',footer_copyright:"© 2027 sa'two studio. Hak cipta terpelihara."};
 const contentSection=sh_se('section','',editor,'appearance-type appearance-content');sh_se('h3',copy('Kandungan website','Website Content'),contentSection);
 const englishDefaults={header_name:contentDefaults.header_name,header_button:'Book a Session',hero_eyebrow:'RAYA COLLECTION 2027',hero_heading:'Beautiful memories, warm togetherness.',hero_description:'Capture the smiles and beauty of Syawal with your loved ones.',hero_button:'Explore Our Collections',hero_location:contentDefaults.hero_location,collection_eyebrow:'STUDIO COLLECTIONS',collection_heading:'Two settings, a thousand memories.',collection_description:'Choose a setting to complete your Raya memories.',booking_eyebrow:'SESSION BOOKING',booking_heading:'Capture your memories.',booking_description:'Choose a setting, date and time that suit your family.',reservation_popup_heading:'Confirm your session selection',reservation_popup_description:'Your selected sessions will be held for 15 minutes once confirmed. Complete your details and deposit payment within this time.',footer_tagline:'Every moment, a memory.',footer_copyright:'© 2027 sa’two studio. All rights reserved.'};
 let contentLanguage='ms', selected=null, section='content';
 const contentKey=()=>contentLanguage==='en'?'content_en':'content';
 const liveLanguage=sh_se('p',copy('Bahasa website aktif: menyemak…','Live website language: checking…'),contentSection,'appearance-live-language');
 void frameRpc('satwo_get_booking_language').then(value=>{liveLanguage.textContent=copy('Bahasa website aktif: ','Live website language: ')+(value==='en'?'English':value==='ms'?'Bahasa Melayu':copy('Tidak diketahui','Unknown'));}).catch(()=>{liveLanguage.textContent=copy('Bahasa website aktif: tidak dapat disemak','Live website language: unavailable');});
 sh_se('small',copy('Edit kandungan mengikut bahasa. Tab ini tidak menukar bahasa website aktif. Tukar bahasa aktif di Bahasa & Lokalisasi.','Edit content by language. These tabs do not change the live website language. Change it in Language & Localization.'),contentSection);
 const contentTabs=sh_se('div','',contentSection,'appearance-language-tabs');
 const tabButtons={};
 for(const [key,label] of [['ms',copy('Edit BM','Edit BM Content')],['en',copy('Edit English','Edit English Content')]]){const b=sh_se('button',label,contentTabs);b.type='button';tabButtons[key]=b;b.onclick=()=>{contentLanguage=key;render();};}
 const previewLanguage=sh_se('small','',preview);preview.insertBefore(previewLanguage,mock);
 const contentInputs={},contentNodes={};
 const headerMock=sh_se('div','',mock,'appearance-content-header');mock.prepend(headerMock);contentNodes.header_name=sh_se('strong','',headerMock);contentNodes.header_button=sh_se('span','',headerMock);
 contentNodes.hero_eyebrow=hero.querySelector('small');contentNodes.hero_heading=hero.querySelector('h2');contentNodes.hero_description=hero.querySelector('p');contentNodes.hero_button=cta;contentNodes.hero_location=sh_se('small','',hero);
 contentNodes.collection_eyebrow=sh_se('small','',cards);cards.prepend(contentNodes.collection_eyebrow);contentNodes.collection_heading=cards.querySelector('strong');contentNodes.collection_description=sh_se('p','',cards);cards.insertBefore(contentNodes.collection_description,sample);
 const bookingMock=sh_se('div','',mock,'appearance-sample');contentNodes.booking_eyebrow=sh_se('small','',bookingMock);contentNodes.booking_heading=sh_se('strong','',bookingMock);contentNodes.booking_description=sh_se('p','',bookingMock);
 const reservationPopupMock=sh_se('div','',mock,'appearance-sample');contentNodes.reservation_popup_heading=sh_se('strong','',reservationPopupMock);contentNodes.reservation_popup_description=sh_se('p','',reservationPopupMock);
 const footerMock=sh_se('div','',mock,'appearance-content-footer');contentNodes.footer_tagline=sh_se('p','',footerMock);contentNodes.footer_copyright=sh_se('small','',footerMock);
 for(const [prefix,ms,en,fields] of [['header','Header','Header',['name','button']],['hero','Hero','Hero',['eyebrow','heading','description','button','location']],['collection','Koleksi','Collection',['eyebrow','heading','description']],['booking','Tempahan','Booking',['eyebrow','heading','description']],['reservation_popup','Popup pengesahan slot','Slot confirmation popup',['heading','description']],['footer','Footer','Footer',['tagline','copyright']]]){const group=sh_se('div','',contentSection,'appearance-type-group');sh_se('h4',copy(ms,en),group);for(const field of fields){const k=prefix+'_'+field;const label=sh_se('label','',group);sh_se('span',copy(...({name:['Nama','Name'],button:['Teks butang','Button text'],eyebrow:['Teks kecil','Eyebrow'],heading:['Tajuk','Heading'],description:['Penerangan','Description'],location:['Lokasi','Location'],tagline:['Tagline','Tagline'],copyright:['Hak cipta','Copyright']}[field])),label);const input=sh_se(['description','heading'].includes(field)?'textarea':'input','',label);input.maxLength=field==='description'?1000:200;if(input.tagName==='TEXTAREA')input.rows=3;else input.type='text';contentInputs[k]=input;input.oninput=()=>{working[contentKey()]={...working[contentKey()],[k]:input.value};render();};}if(prefix==='reservation_popup')sh_se('small',copy('Kosong menggunakan ayat asal. Teks sahaja; masa reservation kekal 15 minit.','Blank uses the default text. Copy only; the reservation window remains 15 minutes.'),group);}
 const contentReset=sh_se('button',copy('Reset kandungan','Reset content'),contentSection,'appearance-type-reset');contentReset.type='button';contentReset.onclick=()=>{working[contentKey()]={};render();};
 function renderContent(){for(const [key,b] of Object.entries(tabButtons)){b.disabled=busy;b.setAttribute('aria-pressed',String(key===contentLanguage));}previewLanguage.textContent=contentLanguage==='en'?'English':'Bahasa Melayu';const fallback=contentLanguage==='en'?englishDefaults:contentDefaults;for(const k of Object.keys(contentDefaults)){const value=working[contentKey()]?.[k]??fallback[k];if(contentInputs[k].value!==value)contentInputs[k].value=value;contentInputs[k].disabled=busy;contentNodes[k].textContent=k.startsWith("reservation_popup_")&&!(typeof value==="string"&&value.trim())?fallback[k]:value;}contentReset.disabled=busy;headerMock.style.background=footerMock.style.background=colour('primary');headerMock.style.color=footerMock.style.color=contrast(colour('primary'));contentNodes.hero_location.style.color=contrast(colour('primary'));headerMock.querySelectorAll('strong,span').forEach(el=>el.style.color=contrast(colour('primary')));footerMock.querySelectorAll('p,small').forEach(el=>el.style.color=contrast(colour('primary')));for(const [k,node] of Object.entries(contentNodes)){const role=k.endsWith('_heading')?'heading':k.endsWith('_button')?'button':'body';node.style.fontFamily=family(typeValue(role+'_font'));node.style.fontWeight=typeValue(role+'_weight');const px=(typeValue(role+'_size')*(k==='hero_heading'?1:k.endsWith('_heading')?.65:k.endsWith('_eyebrow')||k.endsWith('_location')||k.endsWith('_copyright')?.75:1))+'px';node.style.fontSize='min('+px+', var(--sat-preview-font-limit, '+px+'))';}}


 const imageDefaults={hero_image_url:'',hero_image_position:'center',hero_overlay:40};
 const imageValue=k=>working.hero_image?.[k]??imageDefaults[k];
 const imageSection=sh_se('section','',editor,'appearance-type');sh_se('h3',copy('Gambar hero','Hero Image'),imageSection);
 const imageGroup=sh_se('div','',imageSection,'appearance-type-group');
 const thumb=sh_se('img','',imageGroup,'appearance-hero-thumb');thumb.alt=copy('Pratonton gambar','Image preview');
 const file=sh_se('input','',imageGroup);file.type='file';file.accept='image/jpeg,image/png,image/webp';file.hidden=true;
 const choose=sh_se('button',copy('Muat naik gambar','Upload image'),imageGroup);choose.type='button';choose.onclick=()=>file.click();
 const remove=sh_se('button',copy('Buang gambar','Remove image'),imageGroup);remove.type='button';
 sh_se('small','JPEG, PNG, WEBP · Max 5 MB',imageGroup);
 const position=sh_se('select','',sh_se('label',copy('Kedudukan gambar','Image position'),imageGroup));for(const [v,m,e] of [['left','Kiri','Left'],['center','Tengah','Center'],['right','Kanan','Right']])sh_se('option',copy(m,e),position).value=v;
 const overlayLabel=sh_se('label',copy('Lapisan gelap','Dark overlay'),imageGroup);const readout=sh_se('small','',overlayLabel);const overlay=sh_se('input','',overlayLabel);overlay.type='range';overlay.min=0;overlay.max=100;overlay.step=1;
 const imageReset=sh_se('button',copy('Reset gambar hero','Reset hero image'),imageSection);imageReset.type='button';
 const setImage=(k,v)=>{working.hero_image={...imageDefaults,...working.hero_image,[k]:v};render();};
 position.onchange=()=>setImage('hero_image_position',position.value);overlay.oninput=()=>setImage('hero_overlay',Number(overlay.value));remove.onclick=()=>setImage('hero_image_url','');imageReset.onclick=()=>{delete working.hero_image;render();};
 function safeImage(v){try{const u=new URL(v);return u.origin==='https://llqzgseaxhrgpihphhcq.supabase.co'&&u.pathname.startsWith('/storage/v1/object/public/studio-hero/')?u.href:'';}catch{return '';}}
 function renderHero(){const url=safeImage(imageValue('hero_image_url'));thumb.hidden=!url;if(url)thumb.src=url;else thumb.removeAttribute('src');position.value=imageValue('hero_image_position');overlay.value=imageValue('hero_overlay');readout.textContent=overlay.value+'%';choose.textContent=url?copy('Tukar gambar','Replace image'):copy('Muat naik gambar','Upload image');[choose,file,position,overlay,imageReset].forEach(el=>el.disabled=busy);remove.disabled=busy||!url;hero.classList.toggle('has-hero-image',!!url);const align=['left','center','right'].includes(position.value)?position.value:'center';hero.style.setProperty('--hero-preview-position',align+' center');thumb.style.objectPosition=align+' center';if(url){const opacity=Number(overlay.value)/100;hero.style.setProperty('--hero-preview-image',`linear-gradient(rgba(0,0,0,${opacity}),rgba(0,0,0,${opacity})),url(${JSON.stringify(url)})`);hero.querySelectorAll('small,p,h2').forEach(el=>el.style.color='#fff');}else{hero.style.removeProperty('--hero-preview-image');} }
 file.onchange=()=>{const f=file.files[0];file.value='';if(!f||busy)return;const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];if(!ext||!f.size||f.size>5242880){status.textContent=copy('Fail tidak sah. Maksimum 5 MB.','Invalid file. Maximum 5 MB.');return;}action(async()=>{const bucket=db.storage.from('studio-hero');const path=crypto.randomUUID()+'.'+ext;const result=await bucket.upload(path,f,{contentType:f.type,upsert:false});if(result.error)throw Error(result.error.message);const url=bucket.getPublicUrl(path).data.publicUrl;if(!safeImage(url))throw Error('Invalid hero image URL');working.hero_image={...imageDefaults,...working.hero_image,hero_image_url:url};});};


 const highlightDefaults={ms:{heading_1:'{session_minutes} MINIT',description_1:'Tempoh sesi fotografi',heading_2:'1–{included_pax} ORANG',description_2:'Termasuk dalam harga asas',heading_3:'{backdrop_count} DEKORASI',description_3:'Konsep Raya eksklusif'},en:{heading_1:'{session_minutes} MINUTES',description_1:'Photography session duration',heading_2:'1–{included_pax} GUESTS',description_2:'Included in base price',heading_3:'{backdrop_count} BACKDROPS',description_3:'Exclusive Raya concepts'}};
 const highlightSection=sh_se('section','',editor,'appearance-type');
 sh_se('h3','Studio Highlights',highlightSection);
 const highlightGroup=sh_se('div','',highlightSection,'appearance-type-group');
 const visibilityLabel=sh_se('label','',highlightGroup,'highlight-visibility');
 const highlightVisible=sh_se('input','',visibilityLabel);highlightVisible.type='checkbox';
 sh_se('span',copy('Paparkan Studio Highlights','Show Studio Highlights'),visibilityLabel);
 const highlightLang=sh_se('select','',sh_se('label',copy('Bahasa caption','Caption language'),highlightGroup));
 for(const [v,t] of [['ms','Bahasa Melayu'],['en','English']])sh_se('option',t,highlightLang).value=v;
 bookingUiSelect(highlightLang,'appearance.highlights.language','ms');
 const highlightInputs={};let activeHighlight=null;
 const highlightValue=k=>working.studio_highlights?.[highlightLang.value]?.[k]??highlightDefaults[highlightLang.value][k];
 function setHighlight(k,v){const lang=highlightLang.value;working.studio_highlights={...working.studio_highlights,[lang]:{...working.studio_highlights?.[lang],[k]:v}};render();}
 const highlightModes={},highlightTokens=['{session_minutes}','{included_pax}','{backdrop_count}'];
 const manualHeadings={};
 for(let i=1;i<=3;i++){
  const group=sh_se('div','',highlightSection,'appearance-type-group');sh_se('h4','Highlight 0'+i,group);
  const k='heading_'+i,token=highlightTokens[i-1];
  const mode=sh_se('select','',sh_se('label',copy('Mod paparan','Display mode'),group));
  sh_se('option',copy('Auto — ikut tetapan','Auto — use settings'),mode).value='auto';
  sh_se('option',copy('Custom — teks manual','Custom — manual text'),mode).value='custom';
  highlightModes[k]=mode;
  mode.onchange=()=>{const lang=highlightLang.value,cacheKey=lang+k,old=highlightValue(k);if(mode.value==='auto'){manualHeadings[cacheKey]=old;setHighlight(k,highlightDefaults[lang][k]);}else{setHighlight(k,manualHeadings[cacheKey]??old.replace(/1[–-]\{included_pax\}/g,'').replace(/\{(?:session_minutes|included_pax|backdrop_count)\}/g,'').trim());}highlightInputs[k].focus();};
  for(const field of ['heading','description']){const key=field+'_'+i;const label=sh_se('label',field==='heading'?copy('Tajuk / nilai','Heading / value'):copy('Penerangan','Description'),group);const input=sh_se('input','',label);input.type='text';input.maxLength=field==='heading'?100:200;highlightInputs[key]=input;input.onfocus=()=>{activeHighlight=input;};input.oninput=()=>setHighlight(key,input.value);}
 }
 sh_se('small',copy('Auto menggunakan pemboleh ubah. Custom: masukkan nilai dan unit sendiri. Paparan sahaja, bukan peraturan tempahan.','Auto uses variables. Custom: enter your own value and unit. Display only; booking rules are unchanged.'),highlightSection);

 const highlightButtons=[];
 const highlightReset=sh_se('button',copy('Reset caption bahasa ini','Reset captions for this language'),highlightSection,'appearance-type-reset');highlightReset.type='button';highlightButtons.push(highlightReset);
 highlightReset.onclick=()=>{const lang=highlightLang.value;working.studio_highlights={...working.studio_highlights,[lang]:{...highlightDefaults[lang]}};render();};
 highlightVisible.onchange=()=>{working.studio_highlights={...working.studio_highlights,visible:highlightVisible.checked};render();};
 highlightLang.addEventListener('change',()=>{activeHighlight=null;render();});
 function renderHighlights(){highlightVisible.checked=working.studio_highlights?.visible!==false;highlightVisible.disabled=highlightLang.disabled=busy;for(const [k,input] of Object.entries(highlightInputs)){const v=highlightValue(k);if(input.value!==v)input.value=v;input.disabled=busy;}for(const [k,mode] of Object.entries(highlightModes)){mode.value=highlightValue(k).includes(highlightTokens[Number(k.slice(-1))-1])?'auto':'custom';mode.disabled=busy;}highlightButtons.forEach(b=>b.disabled=busy);}

 // Keep the existing controls mounted so collapsing never discards edits.
 const colourSection=sh_se('section','',editor);
 editor.insertBefore(colourSection,colourHeading);
 while(colourSection.nextElementSibling && colourSection.nextElementSibling!==typeSection){colourSection.append(colourSection.nextElementSibling);}
 editor.classList.add('appearance-accordion-editor');
 for(const [section,initialOpen,stateKey] of [[colourSection,true,'colours'],[typeSection,false,'typography'],[contentSection,false,'content'],[imageSection,false,'images'],[highlightSection,false,'highlights']]){
   const heading=section.querySelector(':scope > h3');
   const details=sh_se('details','',editor,'appearance-accordion');
   editor.insertBefore(details,section);
   const summary=sh_se('summary','',details);summary.textContent=heading.textContent;
   heading.remove();details.append(section);section.classList.add('appearance-accordion-body');
   bookingUiDetails(details,'appearance.'+stateKey+'.open',initialOpen);
 }
 reset.onclick=()=>{delete working.colors;render();};
 async function action(fn){busy=true;render();status.textContent=copy('Memproses…','Working…');try{await fn();status.textContent=copy('Berjaya.','Success.');}catch(e){status.textContent=e.message;state.textContent=e.message;alert(copy('Operasi gagal: ','Operation failed: ')+e.message);}finally{busy=false;render();}}
 save.onclick=()=>action(async()=>{const payload=structuredClone(working);const r=await frameRpc('satwo_save_appearance_draft',{p_appearance:payload});if(!equal(r?.draft,payload))throw Error('Draft verification failed');const verified=await frameRpc('satwo_get_appearance_settings');if(!equal(verified?.draft,payload))throw Error('Saved draft could not be verified');draft=structuredClone(verified.draft);});
 publish.onclick=()=>{if(!confirm(copy('Terbitkan draf yang disimpan?','Publish the saved draft?')))return;action(async()=>{const current=await frameRpc('satwo_get_appearance_settings');if(!equal(current.draft,draft))throw Error(copy('Draf berubah. Buka semula editor.','Draft changed. Reopen editor.'));const r=await frameRpc('satwo_publish_appearance');published=structuredClone(r.published);if(!equal(published,draft))throw Error('Published draft differs; reopen editor');});};
 back.onclick=()=>{if(!equal(working,draft)&&!confirm(copy('Buang perubahan belum disimpan?','Discard unsaved changes?')))return;panel.remove();grid.hidden=false;language.hidden=false;saveNav(8,language.open?'language':'');};
 status.textContent=copy('Terbitkan draf untuk mengemas kini kandungan website pelanggan.','Publish the saved draft to update customer website content.');render();
 }catch(e){status.textContent=e.message;}
}

async function openBackdrops(body,grid,language,copy,restoreBackdrop=null){
 saveNav(8,'backdrops',restoreBackdrop);
 if(body.querySelector('.backdrop-editor'))return;
 grid.hidden=language.hidden=true;
 const panel=sh_se('section','',body,'backdrop-editor');
 const button=(parent,label,fn)=>{const b=sh_se('button',label,parent);b.type='button';b.onclick=fn;return b;};
 const back=button(panel,copy('‹ Kembali ke tetapan','‹ Back to settings'),()=>{panel.remove();grid.hidden=language.hidden=false;saveNav(8,language.open?'language':'');});back.className='general-back';
 const registryHeader=sh_se('div','',panel,'registry-header');
 sh_se('h2',copy('Pengurusan dekorasi','Backdrop Management'),registryHeader);
 const addRegistry=button(registryHeader,copy('+ Tambah dekorasi','+ Add Backdrop'),()=>registryForm());addRegistry.disabled=true;
 const registryArea=sh_se('div','',panel,'registry-area');
 let archiveView=restoreBackdrop?.archiveView===true; let registry=[],registryBusy=false, refreshCollections=async()=>{}, registryReady=false, refreshControls=()=>{};
 const registryStatus=sh_se('p','',registryArea);registryStatus.setAttribute('role','status');
 const registryCards=sh_se('div','',registryArea,'registry-cards');
 const fields=[['name','Nama','Name'],['base_price','Harga biasa (RM)','Normal price (RM)'],['raya_price','Harga Raya (RM)','Raya price (RM)'],['included_pax','Pax termasuk','Included guests'],['max_pax','Pax maksimum','Maximum guests'],['extra_pax_price','Caj tambahan (RM)','Extra guest (RM)'],['deposit_amount','Deposit (RM)','Deposit (RM)']];
 async function registryLoad(){const result=await frameRpc('satwo_get_backdrop_registry');if(!Array.isArray(result))throw Error('Invalid registry response');registry=result;registryRender();await refreshCollections();}
 function registryRender(){registryCards.replaceChildren();addRegistry.disabled=registryBusy||!registryReady;}

 async function registryAction(fn){if(registryBusy)return;registryBusy=true;registryRender();refreshControls();registryStatus.textContent=copy('Memproses…','Working…');try{await fn();registryReady=false;try{await registryLoad();registryStatus.textContent=copy('Berjaya.','Success.');}catch(e){registryStatus.textContent=copy('Disimpan; muat semula untuk semak: ','Saved; reload to verify: ')+e.message;}}catch(e){registryStatus.textContent=e.message;}finally{registryBusy=false;registryRender();if(registryReady)refreshControls();}}
 function registryForm(r){if(registryBusy||!panel.isConnected)return;const dialog=document.createElement('dialog');dialog.className='registry-dialog';panel.append(dialog);const form=sh_se('form','',dialog);sh_se('h3',r?copy('Edit konfigurasi','Edit configuration'):copy('Tambah dekorasi','Add Backdrop'),form);const inputs={};function field(k,label,value,type='text'){const l=sh_se('label',label,form);const i=sh_se('input','',l);i.type=type;i.value=value??'';i.required=true;if(type==='number'){i.min=k.endsWith('pax')?'1':'0';i.step=k.endsWith('pax')?'1':'0.01';}inputs[k]=i;return i;}for(const [k,ms,en] of fields){if(!r&&!['name','max_pax'].includes(k))continue;const i=field(k,copy(ms,en),r?.[k]??(k==='max_pax'?15:''),k==='name'?'text':'number');if(k==='name')i.maxLength=80;else if(r&&!isOwner())i.readOnly=true;}sh_se('small',copy('Registry sahaja. Belum mengubah harga atau tempahan website.','Registry only. Does not change live pricing or bookings.'),form);const actions=sh_se('div','',form,'registry-form-actions');button(actions,copy('Batal','Cancel'),()=>dialog.close());const submit=sh_se('button',copy('Simpan','Save'),actions);submit.type='button';const message=sh_se('p','',form);message.setAttribute('role','status');message.style.color='#a33';const cancel=actions.querySelector('button');async function submitRegistry(e){e.preventDefault();e.stopPropagation();if(submit.disabled||registryBusy)return;if(!form.reportValidity())return;const args={p_id:r?r.id:(inputs.name.value.trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48)||'backdrop')+'-'+crypto.randomUUID().slice(0,8),p_name:inputs.name.value.trim(),p_max_pax:Number(inputs.max_pax.value)};if(!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(args.p_id)||!args.p_name||!Number.isInteger(args.p_max_pax)||args.p_max_pax<1){message.textContent='Check backdrop ID, name and maximum guests.';return;}if(r)for(const k of ['base_price','raya_price','included_pax','extra_pax_price','deposit_amount'])args['p_'+k]=Number(inputs[k].value);submit.disabled=cancel.disabled=true;registryBusy=true;message.textContent='Saving…';let saved=false;try{await frameRpc(r?'satwo_edit_backdrop':'satwo_add_backdrop',args);saved=true;registryReady=false;await registryLoad();dialog.close();registryStatus.textContent='Success.';}catch(err){message.textContent=(saved?'Saved; refresh before retrying: ':'Unable to save: ')+(err.message||String(err));if(saved)cancel.disabled=false;}finally{registryBusy=false;registryRender();refreshControls();if(!saved)submit.disabled=cancel.disabled=false;}}submit.onclick=submitRegistry;form.onsubmit=submitRegistry;dialog.addEventListener('cancel',e=>{if(registryBusy)e.preventDefault();});dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();}
 registryCards.hidden=true;

 const status=sh_se('p',copy('Memuatkan…','Loading…'),panel);status.setAttribute('role','status');
 try{
 const data=await frameRpc('satwo_get_backdrop_settings');if(!panel.isConnected)return;
 if(!data?.draft||!data?.published||!Object.values(data.draft).every(v=>Array.isArray(v.images)))throw Error('Missing gallery settings');
 let draft=structuredClone(data.draft),published=structuredClone(data.published),working=structuredClone(draft),busy=false;
 const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
 const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
 const bucket=db.storage.from('studio-backdrops');const urls=new Map();
 let contentLanguage=restoreBackdrop?.contentLanguage==='en'?'en':'ms', selected=typeof restoreBackdrop?.selected==='string'?restoreBackdrop.selected:null, section=['content','gallery','display','timing'].includes(restoreBackdrop?.section)?restoreBackdrop.section:'content';
 const liveLanguage=sh_se('p',copy('Bahasa website aktif: menyemak…','Live website language: checking…'),panel,'appearance-live-language');
 void frameRpc('satwo_get_booking_language').then(value=>{liveLanguage.textContent=copy('Bahasa website aktif: ','Live website language: ')+(value==='en'?'English':value==='ms'?'Bahasa Melayu':copy('Tidak diketahui','Unknown'));}).catch(()=>{liveLanguage.textContent=copy('Bahasa website aktif: tidak dapat disemak','Live website language: unavailable');});
 const langNote=sh_se('small',copy('Tab ini hanya mengedit kandungan. Tukar bahasa aktif di Bahasa & Lokalisasi.','These tabs edit content only. Change the live language in Language & Localization.'),panel);
 const tabs=sh_se('div','',panel,'appearance-language-tabs');const tabButtons={};
 for(const [key,label] of [['ms',copy('Edit BM','Edit BM Content')],['en',copy('Edit English','Edit English Content')]]){tabButtons[key]=button(tabs,label,()=>{contentLanguage=key;render();});}
 const defaults={klasik:{display_name:'Classic',description:'Rediscover nostalgia in a warm setting inspired by heritage and tradition.'},minimal:{display_name:'Minimal',description:'Beauty in simplicity, with a soft, modern and elegant touch.'}};
 const localized=(id,key)=>contentLanguage==='en'?(working[id][key+'_en']??defaults[id]?.[key]??working[id][key]):working[id][key];
 const editorNav=sh_se('div','',panel,'collection-editor-nav');const editorHeader=sh_se('div','',editorNav,'collection-editor-header');const collectionBack=button(editorHeader,copy('‹ Kembali ke koleksi','‹ Back to collections'),()=>{selected=null;render();});const sectionTabs=sh_se('div','',editorNav,'appearance-language-tabs');for(const [k,l] of [['content','Content'],['gallery','Gallery'],['display','Display'],['timing',copy('Masa','Timing')]])button(sectionTabs,l,()=>{section=k;render();}).dataset.section=k;panel.insertBefore(editorNav,liveLanguage);const languageTools=sh_se('div','',editorNav,'collection-language-tools');editorHeader.append(liveLanguage);languageTools.append(tabs,langNote);editorNav.insertBefore(languageTools,sectionTabs);const cards=sh_se('div','',panel,'backdrop-cards');const actions=sh_se('div','',panel,'backdrop-actions');
 const collectionTabs=sh_se('div','',panel,'appearance-language-tabs');panel.insertBefore(collectionTabs,cards);const activeTab=button(collectionTabs,'Active',()=>{archiveView=false;render();});const archivedTab=button(collectionTabs,'Archived',()=>{archiveView=true;render();});
 const save=button(actions,copy('Simpan draf','Save draft'),()=>act(async()=>{const payload=structuredClone(working);const r=await frameRpc('satwo_save_backdrop_draft',{p_backdrops:payload});if(!equal(r?.draft,payload))throw Error('Draft verification failed');const verified=await frameRpc('satwo_get_backdrop_settings');if(!equal(verified?.draft,payload))throw Error('Saved draft differs');draft=structuredClone(verified.draft);}));
 const publish=button(actions,copy('Terbitkan','Publish changes'),()=>{if(!confirm(copy('Terbitkan draf yang disimpan?','Publish saved draft?')))return;act(async()=>{const current=await frameRpc('satwo_get_backdrop_settings');if(!equal(current.draft,draft))throw Error('Draft changed; reopen editor');const r=await frameRpc('satwo_publish_backdrops');if(!equal(r?.published,draft))throw Error('Published draft differs; reopen editor');published=structuredClone(r.published);});});
 function sync(){save.disabled=busy||registryBusy||!registryReady||equal(working,draft);publish.disabled=busy||registryBusy||!registryReady||!equal(working,draft)||equal(draft,published);back.disabled=busy||registryBusy;activeTab.disabled=archivedTab.disabled=busy||registryBusy||!registryReady;addRegistry.disabled=busy||registryBusy||!registryReady||!equal(working,draft);Object.entries(tabButtons).forEach(([key,btn])=>{btn.disabled=busy;btn.setAttribute('aria-pressed',String(key===contentLanguage));});}
 async function act(fn){if(busy||registryBusy||!registryReady)return;busy=true;const controls=[...panel.querySelectorAll('input,textarea,select,button')].map(e=>[e,e.disabled]);controls.forEach(([e])=>e.disabled=true);status.textContent=copy('Memproses…','Working…');try{await fn();status.textContent=copy('Berjaya.','Success.');}catch(e){status.textContent=e.message;}finally{busy=false;controls.forEach(([e,wasDisabled])=>{if(e.isConnected)e.disabled=wasDisabled;});if(panel.isConnected){render();sync();}}}
 async function showImage(img,path){try{let entry=urls.get(path);if(!entry||entry.until<Date.now()){const r=await bucket.createSignedUrl(path,300);if(r.error)throw r.error;entry={url:r.data.signedUrl,until:Date.now()+240000};urls.set(path,entry);}if(img.isConnected)img.src=entry.url;}catch(e){img.alt=copy('Gambar gagal dimuatkan','Image unavailable');}}
 function render(){if(!panel.isConnected)return;if(selected&&(!Object.hasOwn(working,selected)||registry.some(r=>r.id===selected&&r.is_archived)))selected=null;saveNav(8,'backdrops',{selected,section,contentLanguage,archiveView});cards.replaceChildren();collectionTabs.hidden=!!selected;actions.hidden=(!!selected&&section==='timing')||(!selected&&archiveView&&equal(working,draft));activeTab.textContent=copy('Aktif','Active')+' ('+registry.filter(r=>!r.is_archived).length+')';archivedTab.textContent=copy('Arkib','Archived')+' ('+registry.filter(r=>r.is_archived).length+')';activeTab.setAttribute('aria-pressed',String(!archiveView));archivedTab.setAttribute('aria-pressed',String(archiveView));editorNav.hidden=!selected;tabs.hidden=!selected;langNote.hidden=tabs.hidden;liveLanguage.hidden=!selected;languageTools.hidden=!selected;registryHeader.hidden=!!selected;cards.classList.toggle('collection-single',!!selected);sectionTabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===section)));if(!selected&&archiveView){const archived=registry.filter(r=>r.is_archived);if(!archived.length)sh_se('p',copy('Tiada dekorasi diarkibkan.','No archived backdrops.'),cards);for(const r of archived){const c=sh_se('section','',cards,'backdrop-card collection-summary');const v=r.archived_gallery?.draft;const preview=sh_se('div','',c,'backdrop-preview');preview.style.background=v?.placeholder_color||'#858c65';sh_se('strong','ARCHIVED',preview);sh_se('h3',r.name,c);sh_se('p',(Array.isArray(v?.images)?v.images.length+' images':'Gallery backup unavailable')+' · '+r.max_pax+' pax · Booking disabled',c);const ready=()=>!busy&&!registryBusy&&registryReady&&equal(working,draft);const cardActions=sh_se('div','',c,'collection-card-actions');const restore=button(cardActions,copy('Pulihkan','Restore Backdrop'),()=>{if(!ready()){registryStatus.textContent='Save draft first.';return;}if(confirm('Restore '+r.name+' as hidden with booking disabled?'))void registryAction(()=>frameRpc('satwo_restore_backdrop',{p_id:r.id}));});restore.disabled=!ready()||!v;const del=button(cardActions,copy('Padam kekal','Delete Permanently'),()=>{if(!ready())return;if(prompt('Permanently delete '+r.name+' and its gallery backup? Type DELETE to confirm.')==='DELETE')void registryAction(()=>frameRpc('satwo_delete_backdrop',{p_id:r.id}));});del.classList.add('backdrop-delete');del.disabled=!ready()||r.booking_enabled||['klasik','minimal'].includes(r.id);}sync();return;}if(!selected){for(const id of Object.keys(working).sort((a,b)=>working[a].display_order-working[b].display_order)){const v=working[id],r=registry.find(x=>x.id===id);const c=sh_se('section','',cards,'backdrop-card collection-summary');const preview=sh_se('div','',c,'backdrop-preview');preview.style.background=v.placeholder_color;if(v.visible&&!v.coming_soon&&v.image_path){const img=sh_se('img','',preview);img.alt=v.display_name;showImage(img,v.image_path);}else sh_se('strong',!v.visible?'Hidden':v.coming_soon?'COMING SOON':v.display_name,preview);sh_se('h3',v.display_name,c);sh_se('p',v.images.length+'/6 images · '+(r?r.max_pax+' pax':'—')+' · '+(v.visible?'Visible':'Hidden'),c);const cardActions=sh_se('div','',c,'collection-card-actions');button(cardActions,'Edit Backdrop',()=>{selected=id;section='content';render();});if(r&&!r.is_archived&&!r.booking_enabled&&!['klasik','minimal'].includes(id)){const archive=button(cardActions,copy('Arkib','Archive'),()=>{if(!equal(working,draft)){status.textContent=copy('Simpan draf dahulu.','Save draft first.');return;}if(confirm(copy('Arkib dekorasi ini?','Archive this backdrop?')))registryAction(()=>frameRpc('satwo_archive_backdrop',{p_id:id}));});archive.disabled=registryBusy||busy||!registryReady;}}sync();return;}for(const id of [selected].sort((a,b)=>working[a].display_order-working[b].display_order)){
 const v=working[id];const card=sh_se('section','',cards,'backdrop-card collection-detail section-'+section);const heading=sh_se('h3',localized(id,'display_name')+' · '+v.images.length+'/6',card);
 if(section==='timing'){heading.textContent=v.display_name;void renderTiming(card,id);continue;}

 const preview=sh_se('div','',card,'backdrop-preview');preview.style.background=v.placeholder_color;
 if(v.visible&&!v.coming_soon&&v.image_path){const img=sh_se('img','',preview);img.alt=localized(id,'display_name');showImage(img,v.image_path);}else sh_se('strong',!v.visible?(contentLanguage==='en'?'Hidden':'Disembunyikan'):v.coming_soon?(contentLanguage==='en'?'COMING SOON':'AKAN DATANG'):localized(id,'display_name'),preview);
 const previewText=sh_se('div','',card,'backdrop-local-preview');sh_se('small',contentLanguage==='en'?'English':'Bahasa Melayu',previewText);const previewName=sh_se('h3',localized(id,'display_name'),previewText);const previewDesc=sh_se('p',localized(id,'description'),previewText);
 preview.hidden=section!=='content';previewText.hidden=section!=='content';const gallery=sh_se('div','',card,'backdrop-gallery');gallery.hidden=section!=='gallery';
 if(section==='gallery')v.images.forEach((path,i)=>{const cell=sh_se('div','',gallery,'backdrop-cell');const img=sh_se('img','',cell);img.alt=String(i+1);showImage(img,path);sh_se('small',path===v.image_path?'COVER':String(i+1),cell);button(cell,copy('Jadikan cover','Set cover'),()=>{v.image_path=path;render();}).disabled=path===v.image_path;
 const move=d=>{[v.images[i],v.images[i+d]]=[v.images[i+d],v.images[i]];render();};const nav=sh_se('div','',cell,'backdrop-move');button(nav,'←',()=>move(-1)).disabled=i===0;button(nav,'→',()=>move(1)).disabled=i===v.images.length-1;
 const upload=sh_se('input','',cell);upload.type='file';upload.accept='image/jpeg,image/png,image/webp';upload.hidden=true;button(cell,copy('Ganti','Replace'),()=>upload.click());upload.onchange=()=>addFiles(id,[...upload.files],i);
 button(cell,copy('Buang','Remove'),()=>{v.images.splice(i,1);if(v.image_path===path)v.image_path=v.images[0]||'';if(!v.images.length)v.coming_soon=true;render();});});
 const file=sh_se('input','',card);file.type='file';file.accept='image/jpeg,image/png,image/webp';file.multiple=true;file.hidden=true;const addImages=button(card,copy('+ Tambah gambar','+ Add images'),()=>file.click());addImages.disabled=v.images.length>=6;addImages.hidden=section!=='gallery';file.onchange=()=>addFiles(id,[...file.files]);sh_se('small','JPEG / PNG / WebP · 5 MB max',card).hidden=section!=='gallery';
 for(const [key,label,type] of [['display_name',copy('Nama paparan','Display name'),'text'],['description',copy('Penerangan','Description'),'textarea'],['placeholder_color',copy('Warna placeholder','Placeholder colour'),'color']]){const l=sh_se('label',label,card,'backdrop-field field-'+key);l.hidden=type==='color'?section!=='display':section!=='content';const input=sh_se(type==='textarea'?'textarea':'input','',l);if(type!=='textarea')input.type=type;input.value=type==='color'?v[key]:localized(id,key);if(type!=='color')input.maxLength=key==='display_name'?80:1000;input.oninput=()=>{const target=type!=='color'&&contentLanguage==='en'?key+'_en':key;if(target==='display_name_en'&&!input.value.trim())delete v[target];else v[target]=input.value;sync();if(type==='color')preview.style.background=input.value;else{heading.textContent=localized(id,'display_name')+' · '+v.images.length+'/6';previewName.textContent=localized(id,'display_name');previewDesc.textContent=localized(id,'description');if(v.visible&&!v.coming_soon){const img=preview.querySelector('img');const strong=preview.querySelector('strong');if(img)img.alt=localized(id,'display_name');if(strong)strong.textContent=localized(id,'display_name');}}};}
 for(const [key,label] of [['coming_soon','Coming Soon'],['visible',copy('Papar pada website','Show on website')]]){const l=sh_se('label','',card,'backdrop-toggle');const info=sh_se('span','',l);sh_se('strong',label,info);sh_se('small',key==='coming_soon'?copy('Papar placeholder menggantikan galeri.','Show a placeholder instead of the gallery.'):copy('Kawal paparan dekorasi, bukan tempahan.','Controls website visibility, not booking availability.'),info);l.hidden=section!=='display';const input=sh_se('input','',l);input.type='checkbox';input.checked=v[key];input.onchange=()=>{v[key]=input.checked;render();};}
 const order=Object.keys(working).sort((a,b)=>working[a].display_order-working[b].display_order);const pos=order.indexOf(id);const ordering=sh_se('div','',card,'backdrop-move');ordering.hidden=section!=='display';for(const [delta,label] of [[-1,copy('Naik','Move earlier')],[1,copy('Turun','Move later')]]){const b=button(ordering,label,()=>{const other=working[order[pos+delta]];if(!other)return;[v.display_order,other.display_order]=[other.display_order,v.display_order];render();});b.disabled=!order[pos+delta];}

 }sync();}
 async function renderTiming(card,id,existingRoot=null,notice=''){
 const t=copy;const root=existingRoot||sh_se('div','',card,'timing-editor');const status=existingRoot?root.querySelector('[role="status"]'):sh_se('p',t('Memuatkan…','Loading…'),root);status.setAttribute('role','status');status.style.cssText='display:block!important;min-height:1.5em;margin:0;overflow-wrap:anywhere';
 let data;try{data=await frameRpc('satwo_get_backdrop_timing',{p_deco:id});if(!data||data.id!==id)throw Error('Invalid timing response');}catch(e){status.textContent=e.message;return;}if(!root.isConnected)return;
 root.replaceChildren(status);status.textContent=notice;const head=sh_se('div','',root,'timing-head');sh_se('h3',t('Tempoh sesi & buffer','Session & Buffer'),head);sh_se('strong',data.permanently_locked?t('Dikunci kekal','Permanently locked'):data.timing_locked?t('Dikunci','Locked'):t('Belum dikunci','Unlocked'),head,'timing-state');
 const allowed=data.can_manage_timing===true&&!data.booking_enabled&&!data.public_booking_enabled&&!data.is_archived&&!data.has_blocked_slots&&!data.permanently_locked;
 const fields=sh_se('div','',root,'timing-fields');function field(label,value,min,max){const l=sh_se('label',label,fields);const i=sh_se('input','',l);i.type='number';i.min=min;i.max=max;i.step='1';i.required=true;i.value=value;i.disabled=!allowed||data.timing_locked;return i;}
 const session=field(t('Tempoh sesi (minit)','Session duration (min)'),data.session_minutes,5,480),buffer=field(t('Tempoh buffer (minit)','Buffer duration (min)'),data.buffer_minutes,0,120);
 if(data.uses_default_session||data.uses_default_buffer)sh_se('small',t('Menggunakan tetapan lalai studio sehingga disimpan atau dikunci.','Using studio defaults until saved or locked.'),root);
 const total=sh_se('strong','',root,'timing-total');const bar=sh_se('div','',root,'timing-bar');const a=sh_se('span','',bar),b=sh_se('span','',bar);const controls=sh_se('div','',root,'timing-actions');
 let pending=false;const valid=()=>session.value!==''&&buffer.value!==''&&session.checkValidity()&&buffer.checkValidity();const dirty=()=>Number(session.value)!==Number(data.session_minutes)||Number(buffer.value)!==Number(data.buffer_minutes);
 const needsSave=()=>dirty()||data.uses_default_session===true||data.uses_default_buffer===true;
 const saveTiming=button(controls,t('Simpan timing','Save timing'),()=>mutate('satwo_set_backdrop_timing',{p_session_minutes:Number(session.value),p_buffer_minutes:Number(buffer.value)}));
 const lockTiming=button(controls,data.timing_locked?t('Buka kunci','Unlock timing'):t('Kunci timing','Lock timing'),()=>{if(confirm(data.timing_locked?t('Buka kunci timing dekorasi ini?','Unlock this backdrop timing?'):t('Kunci timing yang disimpan? Selepas tempahan pertama, timing tidak boleh diubah.','Lock saved timing? After the first booking, timing cannot be changed.')))void mutate(data.timing_locked?'satwo_unlock_backdrop_timing':'satwo_lock_backdrop_timing',{});});
 function update(){const ok=valid(),x=Number(session.value),y=Number(buffer.value);total.textContent=ok?t('Jumlah interval: ','Total slot interval: ')+(x+y)+' min':'—';a.style.flex=ok?String(x):'1';b.style.flex=ok?String(y):'1';a.textContent=ok?x+'m':'';b.textContent=ok&&y?y+'m':'';b.hidden=ok&&y===0;saveTiming.disabled=pending||!allowed||data.timing_locked||!ok||!needsSave();lockTiming.disabled=pending||!allowed||!ok||dirty();}
 session.oninput=buffer.oninput=update;update();sh_se('p',t('Timing dikunci kekal selepas tempahan pertama, termasuk tempahan yang dibatalkan atau dipadam.','Timing becomes permanently locked after the first booking, including cancelled or deleted bookings.'),root,'timing-note');if(!allowed)sh_se('small',t('Edit memerlukan akses Owner, tempahan ditutup dan tiada slot disekat atau kunci kekal.','Editing requires Owner access, closed bookings and no blocked slots or permanent lock.'),root);
 async function mutate(rpc,args){
 if(pending||busy||registryBusy||!allowed||!valid())return;
 if(rpc==='satwo_set_backdrop_timing'&&(data.timing_locked||!needsSave()))return;
 if(rpc!=='satwo_set_backdrop_timing'&&dirty())return;
 pending=true;busy=true;
 const navControls=[back,collectionBack,...sectionTabs.querySelectorAll('button'),...Object.values(tabButtons)];
 const previous=navControls.map(e=>[e,e.disabled]);
 previous.forEach(([e])=>e.disabled=true);
 session.readOnly=buffer.readOnly=true;update();
 status.textContent=t('Memproses…','Working…');
 let saved=false;
 try{
 await frameRpc(rpc,{p_deco:id,...args});saved=true;
 if(root.isConnected&&selected===id&&section==='timing'){
 saveNav(8,'backdrops',{selected,section,contentLanguage,archiveView});
 await renderTiming(card,id,root,t('Berjaya disimpan.','Saved successfully.'));
 }
 }catch(e){if(root.isConnected)status.textContent=(saved?t('Disimpan; muat semula untuk semak. ','Saved; refresh to verify. '):'')+e.message;}
 finally{
 pending=false;busy=false;
 previous.forEach(([e,d])=>{if(e.isConnected)e.disabled=d;});
 if(session.isConnected){session.readOnly=buffer.readOnly=false;update();if(saved){session.disabled=buffer.disabled=saveTiming.disabled=lockTiming.disabled=true;status.textContent=t('Disimpan; tekan Refresh data untuk semak.','Saved; use Refresh data to verify.');}}
 if(panel.isConnected)sync();
 }
 }

 }
 function addFiles(id,files,replace){if(!files.length||busy)return;const v=working[id];if((replace===undefined&&v.images.length+files.length>6)||files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||!f.size||f.size>5242880)){status.textContent=copy('Fail tidak sah atau melebihi had 6 gambar / 5 MB.','Invalid files or gallery limit exceeded (6 images / 5 MB).');return;}act(async()=>{for(const f of files){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];const path=id+'/'+crypto.randomUUID()+'.'+ext;const r=await bucket.upload(path,f,{contentType:f.type,upsert:false});if(r.error)throw Error(r.error.message);if(replace!==undefined){if(v.image_path===v.images[replace])v.image_path=path;v.images[replace]=path;}else{v.images.push(path);if(!v.image_path)v.image_path=path;}}});}
 back.onclick=()=>{if(busy||registryBusy)return;if(!equal(working,draft)&&!confirm(copy('Buang perubahan belum disimpan?','Discard unsaved changes?')))return;panel.remove();grid.hidden=language.hidden=false;saveNav(8,language.open?'language':'');};
 panel.refreshTimingInPlace=async()=>{if(section!=='timing'||!selected)return false;const root=cards.querySelector('.timing-editor');if(!root)return false;if(busy||registryBusy)return true;const id=selected;const card=root.parentElement;const y=window.scrollY;busy=true;const controls=[...panel.querySelectorAll('button,input')].map(e=>[e,e.disabled]);controls.forEach(([e])=>e.disabled=true);refreshButton.disabled=true;try{const a=await access();if(a.mfa_verified!==true){await reset();throw Error('MFA diperlukan.');}if(root.isConnected&&selected===id&&section==='timing'){await renderTiming(card,id,root);saveNav(8,'backdrops',{selected,section,contentLanguage,archiveView});refreshStatus.textContent=(adminLanguage==='en'?'Last refresh attempt: ':'Percubaan kemas kini terakhir: ')+adminDateTime(new Date(),true);}}catch(e){refreshStatus.textContent=e.message;}finally{busy=false;controls.forEach(([e,d])=>{if(e.isConnected)e.disabled=d;});refreshButton.disabled=false;if(panel.isConnected){sync();window.scrollTo(0,y);}}return true;};
 panel.restoreControlState=sync;panel.canRefresh=()=>!busy&&!registryBusy&&(equal(working,draft)||confirm(copy('Buang perubahan belum disimpan?','Discard unsaved changes?')));refreshControls=()=>{render();sync();};refreshCollections=async()=>{const latest=await frameRpc('satwo_get_backdrop_settings');if(!latest?.draft||!latest?.published||!registry.filter(r=>!r.is_archived).every(r=>Array.isArray(latest.draft[r.id]?.images)))throw Error('Gallery registry mismatch; reopen editor');draft=structuredClone(latest.draft);published=structuredClone(latest.published);working=structuredClone(draft);if(selected&&!Object.hasOwn(working,selected))selected=null;registryReady=true;render();};await registryLoad();status.textContent=copy('Pratonton admin sahaja. Simpan draf sebelum terbitkan.','Admin preview only. Save draft before publishing.');render();
 }catch(e){status.textContent=e.message;}
}

async function openPricing(body,grid,language,copy){
 if(!isOwner())throw Error(copy('Owner sahaja','Owner only'));
 saveNav(8,'pricing'); if(body.querySelector('.pricing-editor'))return;
 grid.hidden=language.hidden=true;
 const panel=sh_se('section','',body,'pricing-editor');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');back.type='button';back.onclick=()=>{panel.remove();grid.hidden=language.hidden=false;saveNav(8);};
 sh_se('h2',copy('Harga & pakej','Pricing & Packages'),panel);
 sh_se('p',copy('Urus harga dan kapasiti setiap dekorasi.','Manage pricing and capacity for each backdrop.'),panel);
 sh_se('p',copy('Harga ini digunakan untuk tempahan baharu. Harga khas mengikut tarikh boleh mengatasi kadar biasa dan Raya.','These rates apply to new bookings. Date-specific special pricing may override normal and Raya rates.'),panel,'pricing-note');
 const status=sh_se('p','',panel);status.setAttribute('role','status');const cards=sh_se('div','',panel,'pricing-cards');
 const fields=[['base_price','Harga biasa','Normal price'],['raya_price','Harga Raya','Raya price'],['deposit_amount','Deposit','Deposit'],['included_pax','Pax termasuk','Included pax'],['max_pax','Pax maksimum','Maximum pax'],['extra_pax_price','Caj tambahan pax','Extra pax']];
 const isPax=k=>k==='included_pax'||k==='max_pax';let busy=false;
 async function load(){status.textContent=copy('Memuatkan…','Loading…');const rows=await frameRpc('satwo_get_backdrop_registry');if(!Array.isArray(rows))throw Error('Invalid registry response');let prefixes=[],prefixError='';try{prefixes=await frameRpc('satwo_get_booking_prefixes');if(!Array.isArray(prefixes))throw Error('Invalid prefix response');}catch(e){prefixes=[];prefixError=e.message;}if(!panel.isConnected)return;cards.replaceChildren();for(const r of rows.filter(x=>!x.is_archived)){const card=sh_se('article','',cards,'pricing-card');const head=sh_se('div','',card,'pricing-head');sh_se('h3',r.name,head);const edit=sh_se('button',copy('Edit harga','Edit pricing'),head);edit.type='button';edit.disabled=!!r.booking_enabled;edit.onclick=()=>openEdit(r);const metrics=sh_se('div','',card,'pricing-metrics');for(const [k,ms,en] of fields){const cell=sh_se('div','',metrics);sh_se('small',copy(ms,en),cell);sh_se('strong',isPax(k)?`${r[k]} pax`:money(r[k]),cell);}const ref=prefixes.find(x=>x.backdrop_id===r.id);const refBox=sh_se('div','',card,'prefix-summary');const info=sh_se('div','',refBox);sh_se('small',copy('Prefix tempahan','Booking prefix'),info);sh_se('strong',ref?.booking_prefix||'—',info);sh_se('small',copy('Rujukan seterusnya: ','Next reference: ')+(ref?.next_reference||'—'),info);const prefixEdit=sh_se('button',copy('Edit prefix','Edit prefix'),refBox);prefixEdit.type='button';prefixEdit.disabled=!!r.booking_enabled||!!prefixError;prefixEdit.onclick=()=>openPrefix(r,ref);if(r.booking_enabled)sh_se('small',copy('Harga dikunci semasa tempahan aktif.','Pricing locked while booking is enabled.'),card);}if(!cards.children.length)sh_se('p',copy('Tiada dekorasi aktif.','No active backdrops.'),cards);status.textContent=prefixError?copy('Prefix gagal dimuatkan: ','Unable to load prefixes: ')+prefixError:'';}
 function openPrefix(r,ref){
 if(busy||panel.querySelector('dialog'))return;
 const dialog=sh_se('dialog','',panel,'registry-dialog prefix-dialog');const form=sh_se('form','',dialog);
 sh_se('h3',copy('Prefix tempahan — ','Booking prefix — ')+r.name,form);
 const label=sh_se('label',copy('Prefix tempahan','Booking prefix'),form);const input=sh_se('input','',label);input.type='text';input.required=true;input.maxLength=12;input.autocomplete='off';input.value=ref?.booking_prefix||'';input.pattern='[A-Z][A-Z0-9\\-]{0,10}[A-Z]';input.oninput=()=>{input.value=input.value.toUpperCase();preview.textContent=input.value===ref?.booking_prefix?(ref?.next_reference||'—'):copy('Disahkan selepas simpan','Verified after saving');};
 const previewBox=sh_se('div','',form,'prefix-preview');sh_se('small',copy('Rujukan seterusnya','Next reference'),previewBox);const preview=sh_se('strong',ref?.next_reference||'—',previewBox);
 sh_se('p',copy('Rujukan tempahan lama kekal. Prefix lama yang digunakan semula menyambung nombor asal.','Existing booking references remain unchanged. Reusing an old prefix resumes its original sequence.'),form);
 const msg=sh_se('p','',form);msg.setAttribute('role','status');const actions=sh_se('div','',form,'registry-form-actions');const cancel=sh_se('button',copy('Batal','Cancel'),actions);cancel.type='button';cancel.onclick=()=>dialog.close();const save=sh_se('button',copy('Simpan prefix','Save prefix'),actions);save.type='submit';
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
 form.onsubmit=async e=>{e.preventDefault();if(busy)return;const value=input.value.trim().toUpperCase();if(!/^[A-Z][A-Z0-9-]{0,10}[A-Z]$/.test(value)){msg.textContent=copy('Format prefix tidak sah.','Invalid prefix format.');return;}if(value===ref?.booking_prefix){dialog.close();return;}busy=true;input.disabled=save.disabled=cancel.disabled=back.disabled=true;msg.textContent=copy('Menyimpan…','Saving…');let saved=false;try{const result=await frameRpc('satwo_update_booking_prefix',{p_backdrop_id:r.id,p_prefix:value});saved=true;if(result?.backdrop_id!==r.id||result?.booking_prefix!==value)throw Error('Save verification failed');dialog.close();await load();status.textContent=copy('Prefix berjaya disimpan.','Prefix saved successfully.');}catch(err){if(saved){dialog.close();cards.replaceChildren();status.textContent=copy('Muat semula untuk semak prefix: ','Reload to verify prefix: ')+err.message;}else msg.textContent=err.message;}finally{busy=false;input.disabled=save.disabled=cancel.disabled=back.disabled=false;}};dialog.showModal();
 }
 function openEdit(r){if(busy||panel.querySelector('dialog'))return;const dialog=sh_se('dialog','',panel,'registry-dialog pricing-dialog');const form=sh_se('form','',dialog);sh_se('h3',copy('Edit harga — ','Edit pricing — ')+r.name,form);const inputs={};for(const [k,ms,en] of fields){const l=sh_se('label',copy(ms,en)+(isPax(k)?'':' (RM)'),form);const i=sh_se('input','',l);i.type='number';i.required=true;i.min=isPax(k)?'1':'0';i.step=isPax(k)?'1':'0.01';i.value=r[k];inputs[k]=i;}const msg=sh_se('p','',form);msg.setAttribute('role','status');const actions=sh_se('div','',form,'registry-form-actions');const cancel=sh_se('button',copy('Batal','Cancel'),actions);cancel.type='button';cancel.onclick=()=>dialog.close();const save=sh_se('button',copy('Simpan','Save'),actions);save.type='submit';dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});form.onsubmit=async e=>{e.preventDefault();if(busy||!form.reportValidity())return;const args={p_id:r.id,p_name:r.name};for(const [k] of fields){const v=Number(inputs[k].value);if(!Number.isFinite(v)||v<0||(isPax(k)&&(!Number.isInteger(v)||v<1)))return;args['p_'+k]=v;}if(args.p_max_pax<args.p_included_pax){msg.textContent=copy('Pax maksimum mesti sekurang-kurangnya pax termasuk.','Maximum pax must be at least included pax.');return;}if(args.p_deposit_amount>Math.min(args.p_base_price,args.p_raya_price)){msg.textContent=copy('Deposit tidak boleh melebihi harga sesi.','Deposit cannot exceed session price.');return;}busy=true;save.disabled=cancel.disabled=back.disabled=true;msg.textContent=copy('Menyimpan…','Saving…');let saved=false;try{const result=await frameRpc('satwo_edit_backdrop',args);saved=true;if(result?.id!==r.id||fields.some(([k])=>Number(result[k])!==args['p_'+k]))throw Error('Save verification failed');dialog.close();await load();status.textContent=copy('Harga berjaya disimpan.','Pricing saved successfully.');}catch(err){if(saved){dialog.close();cards.replaceChildren();status.textContent=copy('Muat semula untuk semak harga: ','Reload to verify pricing: ')+err.message;}else msg.textContent=err.message;}finally{busy=false;save.disabled=cancel.disabled=back.disabled=false;}};dialog.showModal();}
 try{await load();}catch(e){status.textContent=e.message;}
}

// Dedicated photo delivery; WhatsApp wording is independent of UI locale.
function photoText(ms,en){return adminLanguage==='en'?en:ms;}
const photoDefault="Assalamualaikum & salam sejahtera 😊\n\nTerima kasih kerana memilih sa'two studio. Gambar sesi fotografi anda ({booking_ref}) telah siap.\n\nMuat turun gambar melalui pautan berikut:\n{drive_url}\n\nTerima kasih dan Selamat Hari Raya!";
let photoFilter={status:'awaiting',search:'',date:'',deco:'',page:0};
async function loadPhotoDeliveries(){
 const p=$('photoPanel'),t=photoText,f=photoFilter;
 p.replaceChildren();sh_se('p',t('Memuatkan…','Loading…'),p);
 const data=await frameRpc('admin_list_photo_deliveries',{p_status:f.status,p_search:f.search,p_date:f.date||null,p_deco:f.deco||null,p_page:f.page});
 if(p.hidden||$('ready').hidden)return;
 if(!Array.isArray(data?.rows))throw Error('Invalid delivery response');
 if(f.page>0&&!data.rows.length){f.page--;return loadPhotoDeliveries();}
 p.replaceChildren();
 const tabs=sh_se('div','',p,'photo-tabs');
 for(const [key,label,count] of [['awaiting',t('Menunggu pautan','Awaiting Link'),data.awaiting_count],['delivered',t('Sudah dihantar','Delivered'),data.delivered_count]]){
 const b=sh_sb(tabs,label+' · '+count,async()=>{f.status=key;f.page=0;await loadPhotoDeliveries();});b.classList.toggle('photo-active',f.status===key);b.setAttribute('aria-pressed',String(f.status===key));}
 const form=sh_se('form','',p,'filters photo-filters');
 const q=sh_sf(form,t('Carian','Search'),f.search);q.maxLength=100;q.placeholder=t('Nama, telefon, no. tempahan','Name, phone, booking no.');
 const date=sh_sf(form,t('Tarikh sesi','Session date'),f.date,'date');
 const deco=sh_se('select','',sh_se('label',t('Dekorasi','Backdrop'),form));sh_se('option',t('Semua','All'),deco).value='';
 const ids=new Set([...Object.keys(backdropNames),...data.rows.flatMap(r=>r.slots.map(s=>s.deco)),...(f.deco?[f.deco]:[])]);for(const id of ids)sh_se('option',decoLabel(id),deco).value=id;deco.value=f.deco;
 sh_se('button',t('Cari','Search'),form).type='submit';sh_sb(form,'Reset',async()=>{Object.assign(f,{search:'',date:'',deco:'',page:0});await loadPhotoDeliveries();});
 form.onsubmit=e=>{e.preventDefault();run(async()=>{Object.assign(f,{search:q.value.trim(),date:date.value,deco:deco.value,page:0});await loadPhotoDeliveries();});};
 const w=sh_se('div','',p,'tableScroll');table(w,[t('No. tempahan','Booking no.'),t('Pelanggan','Customer'),t('Sesi','Sessions'),...(f.status==='delivered'?[t('Dihantar pada','Delivered at')]:[]),t('Tindakan','Actions')],data.rows.map(r=>[r.booking_ref,r.customer_name,r.slots.map(s=>s.date.split('-').reverse().join('/')+' · '+timeLabel(s.time)+' · '+decoLabel(s.deco)).join(' / '),...(f.status==='delivered'?[adminDateTime(r.delivered_at)]:[]),'']));
 w.querySelectorAll('tbody tr').forEach((row,i)=>sh_sb(row.lastElementChild,f.status==='delivered'?t('Lihat','View'):t('Urus','Manage'),async()=>openPhotoDelivery(data.rows[i])));
 const pager=sh_se('div','',p,'pager');sh_se('span',`${f.page+1} / ${Math.max(1,Math.ceil(data.total/25))}`,pager);sh_sb(pager,t('Sebelumnya','Previous'),async()=>{if(f.page>0){f.page--;await loadPhotoDeliveries();}});sh_sb(pager,t('Seterusnya','Next'),async()=>{if((f.page+1)*25<data.total){f.page++;await loadPhotoDeliveries();}});
}
async function openPhotoDelivery(r){
 const master=r.delivery_status==='delivered'?null:await getPhotoMaster();
 if($('photoPanel').hidden||$('ready').hidden)return;
 const t=photoText,p=$('photoPanel'),d=sh_se('dialog','',p,'shooter-popup photo-dialog');d.addEventListener('close',()=>d.remove(),{once:true});
 sh_se('h3',r.booking_ref,d);sh_se('p',r.customer_name+' · '+r.phone,d);
 const input=sh_sf(d,'Google Drive link',r.drive_url||'','url');input.maxLength=2048;
 const previewLabel=sh_se('strong',t('Pratonton mesej WhatsApp','WhatsApp message preview'),d);
 const preview=sh_se('pre','',d,'photo-message');const status=sh_se('p','',d);status.setAttribute('role','status');
 const render=()=>{preview.textContent=renderPhotoMessage(master||'',{drive_url:input.value.trim(),booking_ref:r.booking_ref,customer_name:r.customer_name});};input.oninput=render;render();
 const controls=sh_se('div','',d,'photo-controls');let saved=r.drive_url||'',opened=false;
 const valid=()=>/^https:\/\/drive\.google\.com\/[^\s]+$/.test(input.value.trim())&&input.value.trim().length<=2048;
 const save=async()=>{if(!valid())throw Error(t('Pautan Google Drive tidak sah.','Invalid Google Drive link.'));const result=await frameRpc('admin_save_photo_delivery',{p_booking_id:r.id,p_drive_url:input.value.trim()});if(!result?.success)throw Error('Save failed');saved=result.delivery.drive_url;opened=false;status.textContent=t('Pautan disimpan.','Link saved.');};
 if(r.delivery_status==='delivered'){input.readOnly=true;previewLabel.hidden=true;preview.hidden=true;sh_se('p',t('Dihantar: ','Delivered: ')+adminDateTime(r.delivered_at),d);}else{
 sh_sb(controls,t('Simpan pautan','Save link'),save);
 sh_sb(controls,t('Buka WhatsApp','Open WhatsApp'),async()=>{if(!valid()||saved!==input.value.trim())throw Error(t('Simpan pautan dahulu.','Save link first.'));if(!preview.textContent.includes(saved))throw Error(t('Masukkan pautan dalam mesej.','Include the link in the message.'));let phone=String(r.phone||'').replace(/\D/g,'');if(/^01\d{8,9}$/.test(phone))phone='6'+phone;if(!/^601\d{8,9}$/.test(phone))throw Error('Invalid phone number');window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(preview.textContent.toWellFormed?preview.textContent.toWellFormed():preview.textContent),'_blank','noopener,noreferrer');opened=true;status.textContent=t('Sahkan selepas mesej dihantar.','Confirm after sending the message.');});
 sh_sb(controls,t('Sahkan dihantar','Confirm sent'),async()=>{if(!opened||saved!==input.value.trim())throw Error(t('Buka WhatsApp dahulu.','Open WhatsApp first.'));if(!confirm(t('Mesej sudah dihantar kepada pelanggan?','Has the message been sent to the customer?')))return;const result=await frameRpc('admin_mark_photo_delivered',{p_booking_id:r.id,p_drive_url:saved});if(!result?.success)throw Error('Confirmation failed');d.close();await loadPhotoDeliveries();});
 }
 sh_sb(controls,t('Tutup','Close'),async()=>d.close());d.showModal();
}

function renderPhotoMessage(body,values){return body.replace(/\{(drive_url|booking_ref|customer_name)\}/g,(_,k)=>values[k]||'');}
async function getPhotoMaster(){const data=await frameRpc('admin_get_whatsapp_template',{p_template_key:'photo_delivery'});const text=data?.template?.message_body;if(typeof text!=='string'||!text.includes('{drive_url}'))throw Error(photoText('Templat WhatsApp tidak sah.','Invalid WhatsApp template.'));return text;}
async function openWhatsAppTemplates(body,grid,language,copy){
 grid.hidden=true;language.style.display='none';saveNav(8,'whatsapp');
 const panel=sh_se('section','',body,'whatsapp-template-editor');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');back.type='button';back.onclick=()=>{panel.remove();grid.hidden=false;saveNav(8);};
 sh_se('h2',copy('Notifikasi','Notifications'),panel);
 sh_se('p',copy('WhatsApp API belum disambungkan. Notifikasi automatik tidak aktif.','WhatsApp API not connected. Automatic notifications are disabled.'),panel);
 const status=sh_se('p',copy('Memuatkan…','Loading…'),panel);status.setAttribute('role','status');
 const common=['customer_name','booking_ref'];
 const configs=[['booking_confirmation','Pengesahan tempahan','Booking Confirmation',[...common,'session_details','total_amount','amount_paid','balance_amount']],['booking_reminder','Peringatan tempahan','Booking Reminder',[...common,'session_details','balance_amount','studio_location']],['photo_delivery','Penghantaran gambar','Photo Delivery',[...common,'drive_url']]];
 const samples={customer_name:'Ahmad',booking_ref:'ST-K0002',session_details:'10/03/2027 · 3:00 PM · Klasik',total_amount:'160.00',amount_paid:'50.00',balance_amount:'110.00',studio_location:'[Lokasi studio]',drive_url:'https://drive.google.com/drive/folders/example'};
 try{const results=await Promise.all(configs.map(c=>frameRpc('admin_get_whatsapp_template',{p_template_key:c[0]})));if(!panel.isConnected)return;
 if(results.some(r=>!r?.success||typeof r.template?.message_body!=='string'))throw Error('Template unavailable');status.textContent='';
 for(const [i,c] of configs.entries()){
 const [key,ms,en,keys]=c;const data=results[i].template;
 const section=sh_se('details','',panel,'notification-template');sh_se('summary',copy(ms,en),section);
 const form=sh_se('form','',section);const area=sh_se('textarea','',sh_se('label',copy('Mesej','Message'),form));area.rows=10;area.maxLength=4000;area.required=true;area.value=data.message_body;
 const tokens=sh_se('div','',form,'photo-controls');for(const k of keys){const token='{'+k+'}';const b=sh_se('button',token,tokens,'secondary');b.type='button';b.onclick=()=>{area.setRangeText(token,area.selectionStart,area.selectionEnd,'end');render();area.focus();};}
 sh_se('small',copy('Bahasa mesej tidak diterjemahkan.','Message language is not translated.'),form);
 sh_se('strong',copy('Pratonton contoh','Sample preview'),form);const preview=sh_se('pre','',form,'photo-message');const render=()=>{preview.textContent=area.value.replace(/\{([a-z_]+)\}/g,(m,k)=>keys.includes(k)?samples[k]:m);};area.oninput=render;render();
 const feedback=sh_se('p','',form);feedback.setAttribute('role','status');const save=sh_se('button',copy('Simpan templat','Save template'),form);save.type='submit';form.onsubmit=e=>{e.preventDefault();run(async()=>{save.disabled=true;try{const result=await frameRpc('admin_save_whatsapp_template',{p_template_key:key,p_message_body:area.value});if(!result?.success)throw Error('Save failed');feedback.textContent=copy('Templat disimpan.','Template saved.');}catch(e){feedback.textContent=e.message;}finally{save.disabled=false;}});};
 }
 sh_se('h3',copy('Tetapan peringatan','Reminder Settings'),panel);const form=sh_se('form','',panel);const time=sh_se('input','',sh_se('label',copy('Waktu Malaysia (sehari sebelum sesi)','Malaysia time (one day before session)'),form));time.type='time';time.required=true;time.value=String(results[1].template.reminder_time||'10:00').slice(0,5);const feedback=sh_se('p','',form);feedback.setAttribute('role','status');const save=sh_se('button',copy('Simpan waktu','Save time'),form);save.type='submit';form.onsubmit=e=>{e.preventDefault();run(async()=>{save.disabled=true;try{const r=await frameRpc('admin_save_whatsapp_reminder_time',{p_reminder_time:time.value+':00'});if(!r?.success)throw Error('Save failed');feedback.textContent=copy('Waktu disimpan.','Time saved.');}catch(e){feedback.textContent=e.message;}finally{save.disabled=false;}});};
 sh_se('h3',copy('Sejarah notifikasi','Notification History'),panel);sh_se('p',copy('Tersedia selepas integrasi API.','Available after API integration.'),panel);
 }catch(e){status.textContent=e.message;}
}

// Build an editable snapshot, never a live or automatically published policy.
function buildTermsDraft(rows){
 if(!Array.isArray(rows)||!rows.length)throw Error('No active backdrop configuration');
 const num=(v,k,min,max,integer=false)=>{
  if((typeof v!=='number'&&typeof v!=='string')||String(v).trim()==='')throw Error('Missing '+k);
  const n=Number(v);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error('Invalid '+k);return n;
 };
 const money=v=>'RM'+v.toFixed(2);
 const list=rows.map(r=>{
  const name=String(r.name||'').replace(/\s+/g,' ').trim();if(!name)throw Error('Missing backdrop name');
  const included=num(r.included_pax,'included pax',0,10000,true);
  const max=num(r.max_pax,'maximum pax',Math.max(1,included),10000,true);
  return {name,included,max,normal:money(num(r.base_price,'normal price',0,1e9)),raya:money(num(r.raya_price,'Raya price',0,1e9)),deposit:money(num(r.deposit_amount,'deposit',0,1e9)),extra:money(num(r.extra_pax_price,'extra pax charge',0,1e9)),duration:num(r.session_minutes,'session minutes',5,480,true)};
 });
 const lines=fn=>list.map(r=>'• '+r.name+': '+fn(r)).join('\n');
 const ms=[
  '01. Tempahan & Deposit\nDeposit bagi setiap slot diperlukan untuk mengesahkan tempahan. Tempahan disahkan selepas bayaran berjaya disahkan oleh sistem.\n'+lines(r=>r.deposit+' / slot'),
  '02. Harga & Baki Bayaran\nKadar asas setiap slot:\n'+lines(r=>'Biasa '+r.normal+' | Raya '+r.raya)+'\nHarga khas mengikut tarikh, caj tambahan dan promosi yang berkenaan akan dipaparkan semasa tempahan. Baki bayaran dijelaskan di studio melalui tunai atau QR.',
  '03. Sesi Fotografi\nTempoh sesi fotografi bagi setiap slot:\n'+lines(r=>r.duration+' minit')+'\nMasa buffer antara sesi bukan sebahagian daripada tempoh fotografi pelanggan.',
  '04. Bilangan Tetamu & Caj Tambahan\n'+lines(r=>r.included+' pax termasuk, maksimum '+r.max+' pax, tambahan '+r.extra+' / pax selepas had termasuk')+'\nKanak-kanak di bawah umur 5 tahun tidak dikira dalam jumlah pax. Keperluan slot tambahan tertakluk kepada pilihan tempahan yang disahkan.',
  '05. Kehadiran & Kelewatan\nSila hadir mengikut masa tempahan.\n[TETAPKAN: polisi kelewatan, tempoh toleransi dan kesan kepada sesi.]',
  '06. Pembatalan & Pemulangan Deposit\n[TETAPKAN: syarat pembatalan, kelayakan refund dan polisi jika studio membatalkan sesi.]',
  '07. Penjadualan Semula\n[TETAPKAN: notis minimum, had pertukaran dan caj jika ada.]',
  '08. Penghantaran Foto\n[TETAPKAN: tempoh dan kaedah penghantaran, tempoh akses pautan jika berkenaan.]',
  "09. Pengesahan & Peringatan Tempahan\nPelanggan bersetuju menerima pengesahan dan peringatan tempahan melalui WhatsApp daripada sa’two studio. Pelanggan boleh menghubungi pihak studio untuk menarik balik persetujuan atau meminta kaedah komunikasi alternatif."
 ];
 const en=[
  '01. Booking & Deposit\nA deposit per slot is required to confirm a booking. A booking is confirmed once payment has been verified by the system.\n'+lines(r=>r.deposit+' / slot'),
  '02. Pricing & Remaining Balance\nBase rates per slot:\n'+lines(r=>'Normal '+r.normal+' | Raya '+r.raya)+'\nApplicable date-specific pricing, additional charges and promotions will be displayed during booking. The remaining balance is payable at the studio by cash or QR.',
  '03. Photography Session\nPhotography duration per slot:\n'+lines(r=>r.duration+' minutes')+'\nThe buffer between sessions is not part of the customer’s photography session.',
  '04. Guest Count & Additional Charges\n'+lines(r=>r.included+' guests included, maximum '+r.max+' guests, '+r.extra+' / additional guest beyond the included count')+'\nChildren under 5 are not included in the guest count. Additional slot requirements are subject to the confirmed booking selection.',
  '05. Attendance & Lateness\nPlease arrive according to your booked time.\n[SET: late arrival policy, grace period and effect on session duration.]',
  '06. Cancellation & Deposit Refund\n[SET: cancellation terms, refund eligibility and the policy if the studio cancels.]',
  '07. Rescheduling\n[SET: minimum notice, rescheduling limit and applicable fees.]',
  '08. Photo Delivery\n[SET: delivery timeframe and method, link access duration if applicable.]',
  "09. Booking Confirmation & Reminders\nCustomers agree to receive booking confirmations and reminders via WhatsApp from sa’two studio. Customers may contact the studio to withdraw consent or request an alternative communication method."
 ];
 return {ms:ms.join('\n\n'),en:en.join('\n\n')};
}

async function openTerms(body,grid,language,copy){
 if(body.querySelector('.terms-editor'))return;
 saveNav(8,'terms');grid.hidden=true;language.hidden=true;
 const panel=sh_se('section','',body,'general-settings terms-editor');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');back.type='button';
 let data,working=false;const fields={};
 const payload=()=>Object.fromEntries(['ms','en'].map(l=>[l,{title:fields[l].title.value,body:fields[l].body.value}]));
 const dirty=()=>data&&fields.en&&['ms','en'].some(l=>['title','body'].some(k=>fields[l][k].value!==data.draft[l][k]));
 back.onclick=()=>{if(working||dirty()&&!confirm(copy('Buang perubahan belum disimpan?','Discard unsaved changes?')))return;panel.remove();grid.hidden=false;language.hidden=false;saveNav(8);};
 sh_se('h2',copy('Terma & syarat','Terms & Conditions'),panel);
 const status=sh_se('p',copy('Memuatkan…','Loading…'),panel,'general-status');status.setAttribute('role','status');
 try{data=await frameRpc('satwo_get_terms_settings');if(!panel.isConnected)return;if(!data?.draft||!data?.published)throw Error('Missing terms settings');
 const meta=sh_se('p','',panel,'terms-meta');
 const generator=sh_se('section','',panel,'terms-generator');
 sh_se('h3',copy('Jana template T&C','Generate T&C template'),generator);
 sh_se('p',copy('Isi kedua-dua bahasa daripada tetapan backdrop aktif. Anda boleh edit semua ayat sebelum simpan atau terbitkan. Harga dan tempoh ialah snapshot semasa; jana semula selepas perubahan tetapan jika perlu.','Fill both languages from current non-archived backdrop settings. Edit any text before saving or publishing. Pricing and timing are snapshots; regenerate after settings change if needed.'),generator);
 const genActions=sh_se('div','',generator,'terms-generator-actions');
 const generate=sh_se('button',copy('Jana T&C','Generate T&C'),genActions);generate.type='button';
 const undo=sh_se('button',copy('Undo template','Undo generation'),genActions,'secondary');undo.type='button';undo.disabled=true;
 sh_se('small',copy('Polisi yang belum ditetapkan ditandakan [TETAPKAN]. Lengkapkan kedua-dua bahasa sebelum terbit. Mengedit teks tidak mengubah peraturan sistem.','Unconfirmed policies are marked [SET]. Complete both languages before publishing. Editing text does not change system rules.'),generator);
 let previousBodies=null;
 const form=sh_se('form','',panel,'general-form');form.onsubmit=e=>e.preventDefault();
 for(const l of ['ms','en']){const section=sh_se('section','',form,'general-section');sh_se('h3',l==='ms'?'Bahasa Melayu':'English',section);fields[l]={};for(const k of ['title','body']){const label=sh_se('label',k==='title'?copy('Tajuk','Title'):copy('Kandungan','Content'),section);const el=sh_se(k==='title'?'input':'textarea','',label);el.value=data.draft[l][k];el.required=true;el.maxLength=k==='title'?200:20000;if(k==='body')el.rows=12;fields[l][k]=el;}}
 const actions=sh_se('div','',form,'terms-actions');const save=sh_se('button',copy('Simpan draf','Save Draft'),actions);const publish=sh_se('button',copy('Terbitkan','Publish'),actions);const preview=sh_se('button',copy('Pratonton','Preview'),actions);for(const b of [save,publish,preview])b.type='button';
 const view=sh_se('section','',panel,'general-section');view.hidden=true;const history=sh_se('section','',panel,'general-section');
 const render=()=>{meta.textContent=copy('Versi diterbitkan: ','Published version: ')+data.published.version+' · '+new Date(data.published.published_at).toLocaleString(copy('ms-MY','en-MY'),{timeZone:'Asia/Kuala_Lumpur'});history.replaceChildren();sh_se('h3',copy('Sejarah versi','Version history'),history);for(const h of data.history||[])sh_se('p','V'+h.version+' · '+new Date(h.published_at).toLocaleString(copy('ms-MY','en-MY'),{timeZone:'Asia/Kuala_Lumpur'}),history);};render();status.textContent='';
 function busy(value){working=value;for(const el of form.querySelectorAll('input,textarea,button'))el.disabled=value;generate.disabled=value;undo.disabled=value||!previousBodies;}
 function setBodies(bodies){for(const l of ['ms','en'])fields[l].body.value=bodies[l];view.hidden=true;}
 generate.onclick=async()=>{
  if(working||!confirm(copy('Gantikan kandungan BM dan English dengan template baharu? Tajuk dan versi diterbitkan kekal.','Replace both draft bodies with a new template? Titles and published version stay unchanged.')))return;
  busy(true);status.textContent=copy('Membaca tetapan semasa…','Reading current settings…');
  try{
   const registry=await frameRpc('satwo_get_backdrop_registry');if(!Array.isArray(registry))throw Error('Invalid backdrop registry');
   const active=registry.filter(r=>r.is_archived===false);
   const rows=await Promise.all(active.map(async r=>{const t=await frameRpc('satwo_get_backdrop_timing',{p_deco:r.id});if(!t||t.id!==r.id)throw Error('Invalid backdrop timing');return {...r,session_minutes:t.session_minutes};}));
   const generated=buildTermsDraft(rows);
   if(!panel.isConnected)return;
   if(Object.values(generated).some(v=>v.length>20000))throw Error('Template too long');
   previousBodies={ms:fields.ms.body.value,en:fields.en.body.value};setBodies(generated);
   status.textContent=copy('Template dijana. Isi polisi bertanda [TETAPKAN] dan semak kedua-dua bahasa. Belum disimpan atau diterbitkan.','Template generated. Complete [SET] policies and review both languages. Not saved or published.');
  }catch(e){status.textContent=copy('Gagal menjana: ','Unable to generate: ')+e.message;}
  finally{busy(false);}
 };
 undo.onclick=()=>{if(working||!previousBodies||!confirm(copy('Pulihkan kandungan sebelum template terakhir dijana?','Restore the bodies from before the last generation?')))return;setBodies(previousBodies);previousBodies=null;undo.disabled=true;status.textContent=copy('Kandungan sebelumnya dipulihkan.','Previous content restored.');};
 preview.onclick=()=>{view.hidden=!view.hidden;view.replaceChildren();if(!view.hidden){const p=payload();for(const l of ['ms','en']){sh_se('h3',p[l].title,view);sh_se('p',p[l].body,view,'terms-preview-body');}}};
 async function persist(doPublish){if(working||!form.reportValidity())return;if(doPublish&&Object.values(payload()).some(v=>/\[(?:TETAPKAN|SET)\s*:/i.test(v.body))){status.textContent=copy('Lengkapkan semua polisi [TETAPKAN] / [SET] dalam kedua-dua bahasa sebelum terbit.','Complete all [TETAPKAN] / [SET] policies in both languages before publishing.');return;}if(doPublish&&!confirm(copy('Terbitkan kandungan ini kepada pelanggan?','Publish this content to customers?')))return;const p=payload();busy(true);try{const result=await frameRpc('satwo_save_terms',{p_content:p,p_publish:doPublish,p_expected_updated_at:data.draft_updated_at});if(!result?.draft||!result?.published)throw Error('Missing save result');data=result;previousBodies=null;render();view.hidden=true;status.textContent=doPublish?copy('Terma diterbitkan.','Terms published.'):copy('Draf disimpan.','Draft saved.');}catch(e){status.textContent=copy('Gagal: ','Failed: ')+e.message;}finally{busy(false);}}
 save.onclick=()=>persist(false);publish.onclick=()=>persist(true);
 }catch(e){status.textContent=copy('Gagal memuatkan: ','Unable to load: ')+e.message;}
}

// Local UI preferences only; no booking data is stored here.
function bookingUiRead(key,fallback){
 try{return localStorage.getItem('satwo.bookingUI.v1.'+key)??fallback;}catch{return fallback;}
}
function bookingUiWrite(key,value){
 try{localStorage.setItem('satwo.bookingUI.v1.'+key,String(value));}catch{}
}
function bookingUiDetails(box,key,defaultOpen){
 box.open=bookingUiRead(key,defaultOpen?'1':'0')==='1';
 box.addEventListener('toggle',()=>{if(box.isConnected)bookingUiWrite(key,box.open?'1':'0');});
}
function bookingUiSelect(select,key,fallback){
 const saved=bookingUiRead(key,fallback);
 if(Array.from(select.options).some(o=>o.value===saved))select.value=saved;
 select.addEventListener('change',()=>bookingUiWrite(key,select.value));
}

async function openBookingConfiguration(body,grid,language,copy){
 saveNav(8,'booking');
 if(body.querySelector('.booking-config'))return;
 grid.hidden=true;
 language.hidden=true;

 const panel=sh_se('section','',body,'general-settings booking-config');
 const back=sh_se('button',copy('‹ Kembali ke tetapan','‹ Back to settings'),panel,'general-back');
 back.type='button';
 back.onclick=()=>{
  panel.remove();
  grid.hidden=false;
  language.hidden=false;
  saveNav(8);
 };

 sh_se('h2',copy('Konfigurasi Tempahan','Booking Configuration'),panel);
 sh_se('p',copy('Urus waktu operasi dan tempoh tempahan studio.','Manage studio operating hours and booking periods.'),panel);

 const status=sh_se('p',copy('Memuatkan…','Loading…'),panel,'general-status');
 status.setAttribute('role','status');

 try{
  const data=await frameRpc('satwo_get_booking_configuration');
  if(!panel.isConnected)return;
  if(!data)throw Error('Invalid configuration');

  status.textContent=copy('Tempahan awam: ','Public booking: ')+(data.booking_enabled?copy('BUKA','OPEN'):copy('TUTUP','CLOSED'));

  sh_se('h3',copy('Pengurusan Tempahan','Booking Management'),panel,'bc-group-title');
  void mountBookingControl(panel,copy,status);
  sh_se('h3',copy('Operasi Studio','Studio Operations'),panel,'bc-group-title');
  let defaultSession=Number(data.session_minutes),defaultBuffer=Number(data.buffer_minutes);

  const form=sh_se('form','',panel,'general-form bc-operations');
  const fields={};

  function section(ms,en,key){
   const box=sh_se('details','',form,'general-section');
   bookingUiDetails(box,key,true);
   sh_se('summary',copy(ms,en),box);
   return sh_se('div','',box,'general-fields');
  }

  function field(parent,key,ms,en,type){
   const value=data[key]??'';
   const input=sh_sf(parent,copy(ms,en),type==='time'?String(value).slice(0,5):value,type);
   fields[key]=input;
   return input;
  }

  const period=section('Tempoh Tempahan','Booking Period','period');
  const mode=sh_se('select','',sh_se('label',copy('Mod operasi','Operation mode'),period));

  for(const [v,ms,en] of [
   ['seasonal','Mengikut musim','Seasonal Booking'],
   ['all_year','Sepanjang tahun','All Year Booking']
  ]){
   const option=sh_se('option',copy(ms,en),mode);
   option.value=v;
  }

  mode.value=data.booking_mode;
  fields.booking_mode=mode;

  const start=field(period,'booking_start_date','Tarikh mula','Start date','date');
  const end=field(period,'booking_end_date','Tarikh tamat','End date','date');

 function syncMode(){

    const seasonal=mode.value==='seasonal';

    start.disabled=end.disabled=!seasonal;
    start.required=end.required=seasonal;

    start.closest('label').hidden=!seasonal;
    end.closest('label').hidden=!seasonal;

}

  mode.onchange=syncMode;
  syncMode();

  const hours=section('Waktu Operasi','Operating Hours','hours');
  field(hours,'opening_time','Waktu buka','Opening time','time').required=true;
  field(hours,'closing_time','Waktu tutup','Closing time','time').required=true;
  field(hours,'break_start','Rehat mula','Break start','time');
  field(hours,'break_end','Rehat tamat','Break end','time');

  const raya=section('Konfigurasi Raya','Raya Configuration','raya');
  const rayaDate=field(raya,'raya_first_date','Tarikh Raya pertama','First day of Raya','date');
  rayaDate.required=true;
  const rayaDays=sh_se('select','',sh_se('label',copy('Tempoh harga Raya','Raya Pricing Duration'),raya));
  rayaDays.required=true;
  for(let n=1;n<=7;n++){
   const option=sh_se('option',copy(`${n} hari${n===2?' (Lalai)':''}`,`${n} ${n===1?'day':'days'}${n===2?' (Default)':''}`),rayaDays);
   option.value=String(n);
  }
  rayaDays.value=String(data.raya_pricing_days??'');
  fields.raya_pricing_days=rayaDays;if(!isOwner()){rayaDate.readOnly=true;rayaDays.disabled=true;}
  const rayaPreview=sh_se('div','',raya,'raya-preview');
  rayaPreview.setAttribute('aria-live','polite');
  function syncRaya(){
   rayaPreview.replaceChildren();
   const n=Number(rayaDays.value),date=rayaDate.value;
   if(!date||!Number.isInteger(n)||n<1||n>7){sh_se('p',copy('Pilih tarikh dan tempoh yang sah.','Select a valid date and duration.'),rayaPreview);return;}
   const formatDate=offset=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toLocaleDateString(adminLanguage==='en'?'en-GB':'ms-MY',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});};
   sh_se('small',copy('Tempoh harga Raya','Raya Pricing Period'),rayaPreview);
   sh_se('strong',n===1?formatDate(0):formatDate(0)+' – '+formatDate(n-1),rayaPreview);
   for(let i=0;i<n;i++){
    const row=sh_se('div','',rayaPreview,'raya-preview-row');
    sh_se('span',copy('Raya hari '+(i+1),'Raya Day '+(i+1)),row);
    sh_se('span',formatDate(i),row);
   }
   sh_se('small',copy('Selepas tempoh Raya: ','After Raya pricing period: ')+formatDate(n),rayaPreview);
  }
  rayaDate.addEventListener('input',syncRaya);
  rayaDays.addEventListener('change',syncRaya);
  syncRaya();
  const rayaRates=sh_se('div','',raya,'raya-rates');
  sh_se('h4',copy('Ringkasan harga','Pricing Overview'),rayaRates);
  const rayaRateTable=sh_se('div',copy('Memuatkan…','Loading…'),rayaRates,'tableScroll');
  sh_se('small',copy('Kadar asas setiap dekorasi. Harga khas mengikut tarikh boleh mengatasi kadar ini. Ubah harga di Harga & Pakej.','Base rates per backdrop. Date-specific special pricing may override these rates. Edit rates in Pricing & Packages.'),rayaRates);


  const save=sh_se('button',copy('Simpan konfigurasi','Save Configuration'),form);
  save.type='submit';
  let savingConfig=false;
  let configurationUnverified=false;
  function readConfigFields(){
   const config=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value||null]));
   config.raya_pricing_days=Number(rayaDays.value);
   if(config.booking_mode==='all_year')config.booking_start_date=config.booking_end_date=null;
   return config;
  }
  let savedConfigSnapshot=JSON.stringify(readConfigFields());
  function syncConfigSave(){
   save.disabled=savingConfig||configurationUnverified||JSON.stringify(readConfigFields())===savedConfigSnapshot;
   save.textContent=savingConfig?copy('Sedang menyimpan…','Saving…'):copy('Simpan konfigurasi','Save Configuration');
  }
  form.addEventListener('input',syncConfigSave);
  form.addEventListener('change',syncConfigSave);
  syncConfigSave();
const dayOffSection=sh_se('details','',panel,'general-section day-off-section');
const timingHint=sh_se('p',copy('Tempoh sesi dan buffer setiap dekorasi diurus dalam Pengurusan Dekorasi → Timing.','Session and buffer for each backdrop are managed in Backdrop Management → Timing.'),panel,'bc-timing-hint');
bookingUiDetails(dayOffSection,'dayOffManagement',true);
sh_se('summary',copy('Pengurusan Hari Cuti','Day Off Management'),dayOffSection);

sh_se('p',copy(
    'Urus hari cuti studio tanpa mengubah jadual operasi asal.',
    'Manage studio days off without changing the original operating schedule.'
),dayOffSection);

const dayOffBody=sh_se('div','',dayOffSection,'general-fields');
  const closureType=sh_se('select','',
    sh_se('label',copy('Jenis cuti','Closure Type'),dayOffBody));

for(const [value,ms,en] of [
    ['specific_date','Tarikh tertentu','Specific Date'],
    ['date_range','Julat tarikh','Date Range'],
    ['weekly','Cuti mingguan','Weekly Day Off']
]){
    const option=sh_se('option',copy(ms,en),closureType);
    option.value=value;
}

const dayOffBackdrop=sh_se('select','',
    sh_se('label',copy('Dekorasi','Backdrop'),dayOffBody));

const allBackdrops=sh_se('option',
    copy('Semua dekorasi','All Backdrops'),dayOffBackdrop);

allBackdrops.value='';

const dayOffStart=sh_sf(dayOffBody,
    copy('Tarikh mula','Start Date'),'','date');

const dayOffEnd=sh_sf(dayOffBody,
    copy('Tarikh tamat','End Date'),'','date');

const dayOffWeekday=sh_se('select','',
    sh_se('label',copy('Hari','Weekday'),dayOffBody));

for(const [value,ms,en] of [
    [1,'Isnin','Monday'],
    [2,'Selasa','Tuesday'],
    [3,'Rabu','Wednesday'],
    [4,'Khamis','Thursday'],
    [5,'Jumaat','Friday'],
    [6,'Sabtu','Saturday'],
    [7,'Ahad','Sunday']
]){
    const option=sh_se('option',copy(ms,en),dayOffWeekday);
    option.value=value;
}

const dayOffReason=sh_sf(dayOffBody,
    copy('Sebab (pilihan)','Reason (Optional)'),'','text');

dayOffReason.maxLength=500;

function syncDayOffType(){
    const weekly=closureType.value==='weekly';
    const range=closureType.value==='date_range';

    dayOffStart.closest('label').hidden=weekly;
    dayOffEnd.closest('label').hidden=!range;
    dayOffWeekday.closest('label').hidden=!weekly;

    dayOffStart.disabled=weekly;
    dayOffEnd.disabled=!range;
    dayOffWeekday.disabled=!weekly;
}

closureType.onchange=syncDayOffType;
syncDayOffType();
  const dayOffAdd=sh_se('button',
    copy('+ Tambah Hari Cuti','+ Add Day Off'),
    dayOffSection);

dayOffAdd.type='button';
dayOffAdd.disabled=true;

const dayOffStatus=sh_se('p','',dayOffSection,'general-status');
dayOffStatus.setAttribute('role','status');

const dayOffDetails=sh_se('details','',dayOffSection,'day-off-details');
bookingUiDetails(dayOffDetails,'dayOffList',false);
const dayOffSummary=sh_se('summary',copy('Senarai Hari Cuti','Scheduled Day Offs'),dayOffDetails);
const dayOffList=sh_se('div','',dayOffDetails,'day-off-list');

let dayOffRegistry=[];
let dayOffBusy=false;
let dayOffReady=false;

const weekdayNames=[
    copy('Isnin','Monday'),
    copy('Selasa','Tuesday'),
    copy('Rabu','Wednesday'),
    copy('Khamis','Thursday'),
    copy('Jumaat','Friday'),
    copy('Sabtu','Saturday'),
    copy('Ahad','Sunday')
];

async function loadDayOffs(){

    const rows=await frameRpc('satwo_get_day_offs');

    if(!Array.isArray(rows)){
        throw Error('Invalid day off response.');
    }

    if(!panel.isConnected)return;

    dayOffList.replaceChildren();
    dayOffSummary.textContent=copy('Senarai Hari Cuti','Scheduled Day Offs')+' ('+rows.length+')';

    if(!rows.length){
        sh_se('p',copy(
            'Tiada hari cuti ditetapkan.',
            'No scheduled day offs.'
        ),dayOffList);
        return;
    }

    for(const row of rows){

        const card=sh_se('article','',
            dayOffList,'day-off-row');

       const backdropName=row.backdrop_id
    ? decoLabel(row.backdrop_id)
    : copy('Semua dekorasi','All Backdrops');

        const dateLabel=row.closure_type==='weekly'
            ? copy('Setiap ','Every ')+weekdayNames[row.weekday-1]
            : row.closure_type==='date_range'
                ? row.start_date+' — '+row.end_date
                : row.start_date;

        const info=sh_se('div','',card,'day-off-info');
        sh_se('strong',dateLabel,info);
        sh_se('p',backdropName+(row.reason?' · '+row.reason:''),info);

        const remove=sh_se('button',
            '🗑',card,'secondary day-off-remove');
        remove.title=copy('Buang hari cuti','Remove Day Off');
        remove.setAttribute('aria-label',remove.title+' '+dateLabel);

        remove.type='button';

        remove.onclick=()=>{

            if(dayOffBusy||!dayOffReady)return;

            if(!confirm(copy(
                'Buang sekatan hari cuti ini?',
                'Remove this day off restriction?'
            )))return;

            void dayOffAction(async()=>{
                await frameRpc('satwo_remove_day_off',{
                    p_id:row.id
                });
            });
        };
    }
}

async function dayOffAction(action){

    if(dayOffBusy||!dayOffReady)return;

    dayOffBusy=true;
    dayOffAdd.disabled=true;

    dayOffStatus.textContent=copy(
        'Memproses…','Processing…'
    );

    let saved=false;

    try{

        await action();
        saved=true;

        await loadDayOffs();

        dayOffStatus.textContent=copy(
            'Berjaya dikemas kini.',
            'Updated successfully.'
        );

    }catch(err){

        dayOffStatus.textContent=saved
            ? copy(
                'Disimpan. Sila reload untuk semakan: ',
                'Saved. Reload to verify: '
              )+err.message
            : err.message;

        if(saved)dayOffReady=false;

    }finally{

        dayOffBusy=false;
        dayOffAdd.disabled=!dayOffReady;

    }
}

dayOffAdd.onclick=()=>{

    if(dayOffBusy||!dayOffReady)return;

    const type=closureType.value;
    const weekly=type==='weekly';
    const range=type==='date_range';

    if(!weekly&&!dayOffStart.value){
        dayOffStatus.textContent=copy(
            'Sila pilih tarikh.',
            'Please select a date.'
        );
        return;
    }

    if(range&&(
        !dayOffEnd.value||
        dayOffEnd.value<dayOffStart.value
    )){
        dayOffStatus.textContent=copy(
            'Julat tarikh tidak sah.',
            'Invalid date range.'
        );
        return;
    }

    const payload={
        p_closure_type:type,
        p_backdrop_id:dayOffBackdrop.value||null,
        p_start_date:weekly?null:dayOffStart.value,
        p_end_date:weekly?null:
            range?dayOffEnd.value:dayOffStart.value,
        p_weekday:weekly?Number(dayOffWeekday.value):null,
        p_reason:dayOffReason.value.trim()||null
    };

    if(!confirm(copy(
        'Sahkan penambahan hari cuti?',
        'Confirm adding this day off?'
    )))return;

    void dayOffAction(async()=>{
        await frameRpc('satwo_add_day_off',payload);
    });
};

async function initDayOffs(){

    dayOffStatus.textContent=copy(
        'Memuatkan…','Loading…'
    );

    try{

        const registry=await frameRpc(
            'satwo_get_backdrop_registry'
        );

        if(!Array.isArray(registry)){
            throw Error('Invalid backdrop registry.');
        }

        if(!panel.isConnected)return;

        dayOffRegistry=registry;
        table(rayaRateTable,[copy('Dekorasi','Backdrop'),copy('Biasa','Normal'),copy('Raya','Raya')],registry.filter(r=>!r.is_archived).map(r=>[r.name,money(r.base_price),money(r.raya_price)]));

        for(const row of registry.filter(
            r=>!r.is_archived
        )){
            const option=sh_se(
    'option',decoLabel(row.id),dayOffBackdrop
);
option.value=row.id;
        }

        await loadDayOffs();

        dayOffReady=true;
        dayOffAdd.disabled=false;
        dayOffStatus.textContent='';

    }catch(err){

        if(!dayOffRegistry.length)rayaRateTable.textContent=copy('Harga gagal dimuatkan. Sila refresh.','Unable to load rates. Please refresh.');
        dayOffReady=false;
        dayOffAdd.disabled=true;
        dayOffStatus.textContent=err.message;

    }
}

void initDayOffs();
sh_se('h3',copy('Pengalaman Pelanggan','Customer Experience'),panel,'bc-group-title');
void mountAvailabilityMessages(panel,copy);
void mountBookingNotes(panel,copy);
  form.onsubmit=e=>{
   e.preventDefault();
   if(busy||save.disabled||!form.reportValidity())return;
   const config=readConfigFields();
   savingConfig=true;
   syncConfigSave();
   const fieldStates=Object.values(fields).map(input=>[input,input.disabled]);
   fieldStates.forEach(([input])=>input.disabled=true);
   void run(async()=>{
    if(!Number.isInteger(config.raya_pricing_days)||config.raya_pricing_days<1||config.raya_pricing_days>7)return;
    config.session_minutes=defaultSession;
    config.buffer_minutes=defaultBuffer;

    if(config.booking_mode==='all_year'){
     config.booking_start_date=null;
     config.booking_end_date=null;
    }

    try{
     const latest=await frameRpc('satwo_get_booking_configuration');
     if(latest?.session_minutes==null||latest?.buffer_minutes==null)throw Error('Invalid default timing');
     config.session_minutes=Number(latest.session_minutes);
     config.buffer_minutes=Number(latest.buffer_minutes);
     const saved=await frameRpc('satwo_save_booking_configuration',{p_config:config});
     if(Number(saved?.raya_pricing_days)!==config.raya_pricing_days||saved?.raya_first_date!==config.raya_first_date)throw Error(copy('Simpanan belum dapat disahkan.','Save could not be verified.'));
     if(!panel.isConnected)return;
     panel.remove();
     await openBookingConfiguration(body,grid,language,copy);
     alert(copy('Konfigurasi berjaya disimpan.','Configuration saved successfully.'));
    }catch(err){
     if(!panel.isConnected)return;
     const rayaConflict=/Active customer reservations are affected by the Raya pricing configuration change/i.test(err.message||'');
     const conflict=/Future bookings or blocked slots exist/i.test(err.message||'');
     const message=rayaConflict?copy('Konfigurasi Raya tidak disimpan kerana terdapat tempahan slot sementara yang terjejas.','Raya configuration not saved because active slot reservations are affected.'):conflict?copy('Konfigurasi tidak disimpan. Tempahan atau slot disekat sedia ada mungkin terjejas.','Configuration not saved. Existing bookings or blocked slots may be affected.'):copy('Konfigurasi gagal disimpan: ','Configuration could not be saved: ')+err.message;
     try{
      const current=await frameRpc('satwo_get_booking_configuration');
      if(!panel.isConnected)return;
      if(!current||current.session_minutes==null)throw Error('Invalid configuration');
      for(const [key,input] of Object.entries(fields)){const value=current[key]??'';input.value=input.type==='time'?String(value).slice(0,5):String(value);}
      defaultSession=Number(current.session_minutes);defaultBuffer=Number(current.buffer_minutes);syncMode();syncRaya();
      savedConfigSnapshot=JSON.stringify(readConfigFields());
      status.textContent=message+' '+copy('Nilai sebenar dimuat semula. Tempoh sesi: ','Saved values restored. Session duration: ')+current.session_minutes+copy(' minit.',' minutes.');
     }catch(readError){configurationUnverified=true;status.textContent=message+' '+copy('Tidak dapat mengesahkan nilai database. Sila refresh.','Could not verify saved values. Please refresh.');}
    }
   }).finally(()=>{
    if(!panel.isConnected)return;
    savingConfig=false;
    fieldStates.forEach(([input,disabled])=>input.disabled=disabled);
    syncMode();
    syncConfigSave();
   });
  };

 }catch(err){
  status.textContent=err.message;
 }
}

// Booking Control: independent owner-only RPCs; never save through the configuration form.
async function mountBookingControl(panel,copy,pageStatus){
 const section=sh_se('details','',panel,'general-section booking-control');
 bookingUiDetails(section,'bookingControl',true);
 sh_se('summary',copy('Kawalan Tempahan','Booking Control'),section);
 const head=sh_se('div','',section,'bc-head');
 sh_se('p',copy('Perubahan suis disimpan serta-merta selepas pengesahan.','Switch changes are saved immediately after confirmation.'),head);
 const refresh=sh_se('button',copy('Muat semula','Refresh'),head,'bc-refresh');refresh.type='button';
 const message=sh_se('p','',section,'general-status');message.setAttribute('role','status');
 const content=sh_se('div','',section,'bc-content');
 let busy=false;
 function toggle(parent,label,enabled,disabled,action){
  const controls=sh_se('div','',parent,'bc-switch-group');
  const status=sh_se('span',enabled?copy('BUKA','OPEN'):copy('TUTUP','CLOSED'),controls,'bc-switch-label');status.setAttribute('aria-hidden','true');
  const button=sh_se('button','',controls,'bc-toggle');
  button.type='button';button.setAttribute('role','switch');button.setAttribute('aria-label',label);button.setAttribute('aria-checked',String(enabled));button.disabled=disabled;
  button.onclick=()=>void action();
 }
 function render(data){
  if(data?.success!==true||!data.global||!Array.isArray(data.backdrops))throw Error('Invalid booking control response');
  const g=data.global;content.replaceChildren();
  pageStatus.textContent=copy('Tempahan awam: ','Public booking: ')+(g.booking_enabled?copy('BUKA','OPEN'):copy('TUTUP','CLOSED'));
  const global=sh_se('div','',content,'bc-card bc-global');const row=sh_se('div','',global,'bc-row');
  sh_se('strong',copy('Tempahan awam','Public Booking'),row);
  toggle(row,copy('Tempahan awam','Public Booking'),g.booking_enabled,g.booking_enabled?g.active_reservations>0:g.eligible_backdrops===0,()=>change('satwo_set_global_booking_enabled',{p_enabled:!g.booking_enabled},copy('tempahan awam','public booking')));
  sh_se('p',copy('Reservasi aktif: ','Active reservations: ')+g.active_reservations+' · '+copy('Dekorasi layak dan aktif: ','Eligible enabled backdrops: ')+g.eligible_backdrops,global,'bc-meta');
  if(g.booking_enabled&&g.active_reservations>0)sh_se('small',copy('Tunggu reservasi aktif tamat sebelum menutup tempahan.','Wait for active reservations to finish before closing booking.'),global);
  if(!g.booking_enabled&&!g.eligible_backdrops)sh_se('small',copy('Aktifkan sekurang-kurangnya satu dekorasi yang layak dahulu.','Enable at least one eligible backdrop first.'),global);
  sh_se('h3',copy('Kawalan setiap dekorasi','Individual Backdrop Control'),content);
  for(const b of data.backdrops){
   const card=sh_se('div','',content,'bc-card bc-backdrop');const line=sh_se('div','',card,'bc-row');const info=sh_se('div','',line,'bc-info');sh_se('strong',b.name,info);
   const last=g.booking_enabled&&b.eligible_to_enable&&b.booking_enabled&&g.eligible_backdrops===1;
   toggle(line,b.name,b.booking_enabled,b.booking_enabled?(b.active_reservations>0||last):!b.eligible_to_enable,()=>change('satwo_set_backdrop_booking_enabled',{p_deco:b.id,p_enabled:!b.booking_enabled},b.name));
   sh_se('p',`${b.session_minutes??'–'} / ${b.buffer_minutes??'–'} `+copy('minit sesi / buffer','minutes session / buffer')+' · '+copy('Reservasi: ','Reservations: ')+b.active_reservations,info,'bc-meta');
   sh_se('small',b.permanently_locked?copy('Masa dikunci kekal','Timing permanently locked'):b.timing_locked?copy('Masa dikunci','Timing locked'):copy('Masa belum dikunci','Timing unlocked'),info);
   if(b.booking_enabled&&!b.publicly_bookable)sh_se('small',copy('Belum menerima tempahan awam','Not accepting public bookings'),info);
   if(!b.visible||b.coming_soon)sh_se('small',copy('Semak visibility dan Coming Soon dalam Backdrop Management.','Check visibility and Coming Soon in Backdrop Management.'),card);
   if(last)sh_se('small',copy('Tutup tempahan awam atau aktifkan dekorasi lain dahulu.','Close public booking or enable another backdrop first.'),card);
   if(b.active_reservations>0)sh_se('small',copy('Reservasi aktif dilindungi.','Active reservations protected.'),card);
  }
 }
 async function load(action,args){
  if(busy||!panel.isConnected)return;busy=true;refresh.disabled=true;content.replaceChildren();message.textContent=copy('Memuatkan…','Loading…');
  let failure='';
  try{
   if(action){try{await frameRpc(action,args);}catch(err){failure=err.message;}}
   const data=await frameRpc('satwo_get_booking_control');if(!panel.isConnected)return;render(data);
   message.textContent=failure?copy('Perubahan gagal: ','Change failed: ')+failure:action?copy('Status terkini dimuat semula.','Current status refreshed.'):'';
  }catch(err){if(panel.isConnected){content.replaceChildren();message.textContent=(failure?failure+' · ':'')+copy('Status tidak dapat disahkan. Muat semula: ','Status could not be verified. Refresh: ')+err.message;pageStatus.textContent=copy('Status tempahan belum disahkan.','Booking status unverified.');}}
  finally{busy=false;refresh.disabled=false;}
 }
 function change(action,args,label){
  if(busy)return;
  if(!confirm((args.p_enabled?copy('Buka ','Open '):copy('Tutup ','Close '))+label+'?'))return;
  return load(action,args);
 }
 refresh.onclick=()=>void load();await load();
}

// Availability captions: separate save from booking configuration.
async function mountAvailabilityMessages(panel,copy){
 const section=sh_se('details','',panel,'general-section availability-messages');
 bookingUiDetails(section,'availability',true);
 sh_se('summary',copy('Mesej Ketersediaan','Availability Messages'),section);
 sh_se('p',copy('Ubah mesej yang dipaparkan kepada pelanggan.','Customize customer booking messages.'),section);
 const status=sh_se('p',copy('Memuatkan…','Loading…'),section,'general-status');status.setAttribute('role','status');
 const defaults={day_off:['Studio ditutup pada tarikh ini. Sila pilih tarikh lain.','The studio is closed on this date. Please select another date.'],fully_booked:['Semua slot telah ditempah. Sila pilih tarikh lain.','All sessions are fully booked. Please select another date.'],booking_closed:['Tempahan akan dibuka tidak lama lagi.','Bookings will open soon.'],no_available_slots:['Tiada sesi tersedia pada tarikh ini.','No sessions are available on this date.']};
 try{
 const saved=await frameRpc('satwo_get_availability_messages');if(!section.isConnected)return;
 const draft={};for(const [key,values] of Object.entries(defaults)){draft[key]={};for(const [i,lang] of ['ms','en'].entries()){const old=saved?.[key]?.[lang];draft[key][lang]={mode:'custom',custom:old?.mode==='custom'&&old.custom?.trim()?old.custom:old?.mode==='short'?({day_off:['Studio ditutup.','Studio closed.'],fully_booked:['Slot penuh.','Fully booked.'],booking_closed:['Tempahan ditutup.','Bookings closed.'],no_available_slots:['Tiada slot.','No available slots.']}[key][i]):values[i]};}}
 const form=sh_se('form','',section,'general-form');form.classList.add('availability-form');
 const type=sh_se('select','',sh_se('label',copy('Jenis mesej','Message type'),form));
 for(const [key,ms,en] of [['day_off','Hari cuti','Day Off'],['fully_booked','Slot penuh','Fully Booked'],['booking_closed','Tempahan ditutup','Booking Closed'],['no_available_slots','Tiada slot tersedia','No Available Slots']]){sh_se('option',copy(ms,en),type).value=key;}
 const lang=sh_se('select','',sh_se('label',copy('Bahasa caption','Caption language'),form));for(const [key,label] of [['ms','Bahasa Melayu'],['en','English']])sh_se('option',label,lang).value=key;bookingUiSelect(lang,'availabilityLanguage',adminLanguage==='en'?'en':'ms');
 bookingUiSelect(type,'availabilityType',type.value);
 const input=sh_se('textarea','',sh_se('label',copy('Mesej tersuai','Custom caption'),form,'availability-caption'));input.rows=2;input.maxLength=300;input.required=true;input.style.cssText='width:100%;box-sizing:border-box;resize:vertical;font:inherit;padding:10px;border:1px solid #d8d5c8;border-radius:8px;background:transparent;color:inherit';
 const count=sh_se('small','',form,'availability-count');
 const buttons=sh_se('div','',form,'availability-actions');
 const reset=sh_se('button',copy('Reset mesej','Reset caption'),buttons,'secondary');reset.type='button';reset.style.width='auto';
 const save=sh_se('button',copy('Simpan mesej','Save Messages'),buttons);save.type='submit';save.style.width='auto';
 function render(){input.value=draft[type.value][lang.value].custom;update();}
 function update(){count.textContent=input.value.length+' / 300';}
 type.onchange=lang.onchange=render;input.oninput=()=>{draft[type.value][lang.value].custom=input.value;update();status.textContent='';};
 reset.onclick=()=>{draft[type.value][lang.value].custom=defaults[type.value][lang.value==='en'?1:0];render();status.textContent=copy('Caption direset. Simpan untuk terapkan.','Caption reset. Save to apply.');};
 form.onsubmit=e=>{e.preventDefault();for(const [key,langs] of Object.entries(draft))for(const [l,entry] of Object.entries(langs)){if(!entry.custom.trim()||entry.custom.length>300){type.value=key;lang.value=l;render();input.focus();status.textContent=copy('Caption mesti mengandungi 1–300 aksara.','Caption must contain 1–300 characters.');return;}}run(async()=>{try{const payload=JSON.parse(JSON.stringify(draft));await frameRpc('satwo_save_availability_messages',{p_messages:payload});if(section.isConnected)status.textContent=copy('Mesej berjaya disimpan.','Messages saved successfully.');}catch(err){status.textContent=err.message;}});};
 render();status.textContent='';
 }catch(err){status.textContent=err.message;}
}

// Per-backdrop booking notes, independent of pricing and schedule.
async function mountBookingNotes(panel,copy){
 const section=sh_se('details','',panel,'general-section booking-notes');
 bookingUiDetails(section,'notes',false);
 sh_se('summary',copy('Nota Tempahan','Booking Notes'),section);
 sh_se('p',copy('Ubah nota pelanggan mengikut dekorasi.','Customize customer notes for each backdrop.'),section);
 const status=sh_se('p',copy('Memuatkan…','Loading…'),section,'general-status');status.setAttribute('role','status');
 try{
 const [registry,saved]=await Promise.all([frameRpc('satwo_get_backdrop_registry'),frameRpc('satwo_get_booking_notes')]);
 if(!section.isConnected)return;
 if(!Array.isArray(registry)||!saved||typeof saved!=='object')throw Error('Invalid booking notes response');
 const rows=registry.filter(r=>!r.is_archived);if(!rows.length){status.textContent=copy('Tiada dekorasi.','No backdrops.');return;}
 const form=sh_se('form','',section,'general-form availability-form');
 const deco=sh_se('select','',sh_se('label',copy('Dekorasi','Backdrop'),form));
 for(const r of rows){const name=backdropNames[r.id]?.display_name||r.name||decoLabel(r.id);sh_se('option',name,deco).value=r.id;}
 const lang=sh_se('select','',sh_se('label',copy('Bahasa caption','Caption language'),form));
 for(const [k,label] of [['ms','Bahasa Melayu'],['en','English']])sh_se('option',label,lang).value=k;
 bookingUiSelect(lang,'notesLanguage',adminLanguage==='en'?'en':'ms');
 bookingUiSelect(deco,'notesBackdrop',deco.value);
 function defaults(id,l){const r=rows.find(x=>x.id===id);const two=Number(r?.max_pax)>15;return l==='en'?{pax_note:'Additional charge of RM{extra_pax_price} per person after {included_pax} guests. {backdrop_name}: maximum {max_pax} guests.'+(two?' Two sessions required above 15 guests.':''),children_note:'Children under 5 years old are not included in the guest count.'}:{pax_note:'Caj tambahan RM{extra_pax_price} seorang selepas {included_pax} orang. {backdrop_name}: maksimum {max_pax} orang.'+(two?' Dua slot diperlukan melebihi 15 orang.':''),children_note:'Kanak-kanak di bawah umur 5 tahun tidak dikira dalam jumlah orang.'};}
 const draft={};for(const r of rows){draft[r.id]={};for(const l of ['ms','en']){const d=defaults(r.id,l);draft[r.id][l]={};for(const k of Object.keys(d))draft[r.id][l][k]=typeof saved[r.id]?.[l]?.[k]==='string'&&saved[r.id][l][k].trim()?saved[r.id][l][k]:d[k];}}
 const inputs={},counts={},modes={},manual={};
 const current=()=>draft[deco.value][lang.value];
 const isAuto=k=>current()[k]===defaults(deco.value,lang.value)[k];
 function field(k,ms,en){
 const mode=sh_se('select','',sh_se('label',copy(ms,en)+' — '+copy('Mod paparan','Display mode'),form,'availability-caption'));
 sh_se('option',copy('Auto — ikut tetapan','Auto — use settings'),mode).value='auto';
 sh_se('option',copy('Custom — teks manual','Custom — manual text'),mode).value='custom';modes[k]=mode;
 const label=sh_se('label',copy(ms,en),form,'availability-caption');const input=sh_se('textarea','',label);input.rows=2;input.maxLength=500;inputs[k]=input;counts[k]=sh_se('small','',form,'availability-count');
 const key=()=>JSON.stringify([deco.value,lang.value,k]);
 mode.onchange=()=>{const selected=mode.value;if(selected==='auto'){manual[key()]=current()[k];current()[k]=defaults(deco.value,lang.value)[k];}else{current()[k]=manual[key()]??current()[k];}render();if(selected==='custom'){mode.value='custom';input.readOnly=false;input.focus();}status.textContent='';};
 input.oninput=()=>{current()[k]=input.value;counts[k].textContent=input.value.length+' / 500';status.textContent='';};
 }
 field('pax_note','Maklumat tambahan pax','Additional pax information');
 field('children_note','Polisi kanak-kanak','Children policy');
 const actions=sh_se('div','',form,'availability-actions');const reset=sh_se('button',copy('Reset nota','Reset Notes'),actions,'secondary');reset.type='button';const save=sh_se('button',copy('Simpan nota','Save Notes'),actions);save.type='submit';
 function render(){for(const k of Object.keys(inputs)){inputs[k].value=draft[deco.value][lang.value][k];counts[k].textContent=inputs[k].value.length+' / 500';modes[k].value=isAuto(k)?'auto':'custom';inputs[k].readOnly=isAuto(k);}}
 deco.onchange=lang.onchange=()=>{render();status.textContent='';};reset.onclick=()=>{draft[deco.value][lang.value]=defaults(deco.value,lang.value);render();status.textContent=copy('Nota direset. Simpan untuk terapkan.','Notes reset. Save to apply.');};
 form.onsubmit=e=>{e.preventDefault();const id=deco.value;const payload=JSON.parse(JSON.stringify(draft[id]));run(async()=>{try{await frameRpc('satwo_save_booking_notes',{p_backdrop_id:id,p_notes:payload});if(section.isConnected)status.textContent=copy('Nota dekorasi berjaya disimpan.','Backdrop notes saved successfully.');}catch(err){status.textContent=err.message;}});};
 sh_se('p',copy('Simpan nota untuk setiap dekorasi secara berasingan. Nota kosong menggunakan ayat asal apabila integrasi pelanggan siap.','Save each backdrop separately. Blank notes use the original text once customer integration is ready.'),section);
 render();status.textContent='';
 }catch(err){status.textContent=err.message;}
}
