
// SATWO STUDIO BOOKING SYSTEM 2027
// Version 0.3 - Interactive Time Slot Grid
// SUPABASE CONNECTION
const SUPABASE_URL = "https://llqzgseaxhrgpihphhcq.supabase.co";
const BOOKING_GATEWAY_URL = "https://satwo-booking-gateway.zulfadhlizainudin91.workers.dev/booking";
const SUPABASE_KEY = "sb_publishable_gzfwRj5_LJn7PPUCCQsmLw_4z7tymZt";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);
// Published website appearance; never read or apply admin drafts.
let bookingLanguage = 'ms';
let publishedTerms = null;
// Reserve-copy comes only from the published appearance RPC, never admin drafts.
const reservationPopupDefaults = {
    ms: {heading: "Sahkan pilihan sesi", description: "Slot yang dipilih akan disimpan sementara selama 15 minit. Masa bermula selepas slot disahkan. Selesaikan maklumat dan bayaran deposit dalam tempoh ini."},
    en: {heading: "Confirm your session selection", description: "Your selected sessions will be held for 15 minutes once confirmed. Complete your details and deposit payment within this time."}
};
let publishedReservationCopy = {};
function readReservationCopy(content){
    const out={};
    if (!content || typeof content!=="object" || Array.isArray(content)) return out;
    for (const [key,limit] of [["heading",200],["description",1000]]){
        const name="reservation_popup_"+key;
        const value=Object.hasOwn(content,name)?content[name]:null;
        if(typeof value==="string" && value.trim() && value.length<=limit)out[key]=value.trim();
    }
    return out;
}
function reservationPopupText(){
    return {...reservationPopupDefaults[bookingLanguage==="en"?"en":"ms"],...publishedReservationCopy};
}
const bookingCopy = {
  "Pilihan dekorasi": "Select a setting",
  "Pilih dekorasi": "Select a setting",
  "Pilih tarikh": "Select a date",
  "Pilih masa sesi": "Select a session time",
  "Sila pilih dekorasi dan tarikh dahulu.": "Please select a setting and date first.",
  "Slot Pertama": "First Session",
  "Belum dipilih": "Not selected",
  "Ubah Masa": "Change Time",
  "+ Tambah Slot": "+ Add Session",
  "− Buang Slot Tambahan": "− Remove Additional Session",
  "Pilih masa slot tambahan": "Select an additional session time",
  "Jumlah orang": "Number of guests",
  "Caj tambahan RM15 seorang selepas 8 orang.": "An additional RM15 applies per guest beyond 8 guests.",
  "*Kanak-kanak di bawah umur 5 tahun tidak dikira dalam jumlah orang.": "*Children under 5 are not included in the guest count.",
  "Ringkasan Tempahan": "Booking Summary",
  "Dekorasi": "Setting",
  "Tarikh": "Date",
  "Slot Kedua": "Second Session",
  "Jumlah slot": "Number of sessions",
  "Harga sesi": "Session Price",
  "Caj tambahan": "Additional Charges",
  "Jumlah bayaran": "Total Amount",
  "Teruskan Tempahan": "Continue Booking",
  "Paparan percubaan sahaja. Tempahan dan pembayaran dalam talian belum dibuka.": "Preview only. Online booking and payment are not yet open.",
  "LANGKAH 2 DARIPADA 4": "STEP 2 OF 4",
  "Maklumat Pelanggan": "Customer Details",
  "Sila lengkapkan maklumat anda untuk meneruskan tempahan.": "Please complete your details to continue booking.",
  "Nama penuh *": "Full name *",
  "Masukkan nama penuh": "Enter your full name",
  "Nombor WhatsApp *": "WhatsApp number *",
  "Contoh: 0123456789": "Example: 0123456789",
  "Saya juga bersetuju menerima pengesahan dan peringatan tempahan melalui WhatsApp daripada sa'two studio.": "I also agree to receive booking confirmations and reminders via WhatsApp from sa'two studio.",
  "Jika tidak mahu menerima WhatsApp, hubungi studio untuk bantuan tempahan melalui e-mel. Anda boleh menarik balik persetujuan pada bila-bila masa.": "If you prefer not to receive WhatsApp messages, contact the studio for booking assistance by email. You may withdraw consent at any time.",
  "Alamat e-mel *": "Email address *",
  "nama@email.com": "name@email.com",
  "Catatan tambahan (pilihan)": "Additional notes (optional)",
  "Sebarang permintaan khas...": "Any special requests...",
  "Kembali": "Back",
  "Teruskan ke Pembayaran": "Continue to Payment",
  "LANGKAH 3 DARIPADA 4": "STEP 3 OF 4",
  "Pembayaran Deposit": "Deposit Payment",
  "Sila semak jumlah bayaran anda sebelum meneruskan pembayaran.": "Please review your payment amount before proceeding.",
  "Kod voucher (pilihan)": "Voucher code (optional)",
  "Semak voucher": "Check voucher",
  "Jumlah tempahan": "Booking Total",
  "Deposit setiap slot": "Deposit per session",
  "Deposit perlu dibayar": "Deposit Due",
  "Baki bayaran": "Remaining Balance",
  "Tempahan hanya disahkan setelah pembayaran deposit berjaya diterima.": "Your booking is confirmed only after successful deposit payment.",
  "Saya telah membaca, memahami dan bersetuju dengan": "I have read, understood and agree to the",
  "Terma & Syarat Tempahan.": "Booking Terms & Conditions.",
  "FPX sahaja. Masa 15 minit bermula selepas slot disahkan. Selesaikan pembayaran sebelum masa tamat.": "FPX only. The 15-minute window starts after session confirmation. Complete payment before it expires.",
  "Mod ujian. FPX sahaja. Masa 15 minit bermula selepas slot disahkan. Selesaikan pembayaran sebelum masa tamat.": "Test mode. FPX only. The 15-minute window starts after session confirmation. Complete payment before it expires.",
  "Bayar Deposit": "Pay Deposit",
  "Terma & Syarat Tempahan": "Booking Terms & Conditions",
  "01. Tempahan & Deposit": "01. Booking & Deposit",
  "Deposit sebanyak RM50 bagi setiap slot diperlukan untuk mengesahkan tempahan.": "A deposit of RM50 per session is required to confirm your booking.",
  "02. Sesi Fotografi": "02. Photography Session",
  "Setiap sesi fotografi berdurasi 20 minit.": "Each photography session lasts 20 minutes.",
  "03. Caj Tambahan": "03. Additional Charges",
  "Caj tambahan RM15 dikenakan bagi setiap orang selepas 8 orang. Kanak-kanak di bawah umur 5 tahun tidak dikira dalam jumlah orang.": "An additional RM15 applies per guest beyond 8 guests. Children under 5 are not included in the guest count.",
  "Terma dan syarat penuh akan dikemas kini sebelum tempahan rasmi dibuka.": "Full terms and conditions will be updated before bookings officially open.",
  "Tutup": "Close",
  "Sila pilih dekorasi, tarikh dan masa slot pertama dahulu.": "Please select a setting, date and first session time first.",
  "Sedang menyemak slot...": "Checking available sessions...",
  "Gagal menyemak slot. Cuba semula.": "Unable to check sessions. Please try again.",
  "Tiada slot tersedia atau tempahan belum dibuka.": "No sessions available or bookings are not yet open.",
  "Studio ditutup pada tarikh ini. Sila pilih tarikh lain.": "The studio is closed on this date. Please select another date.",
"Tiada sesi tersedia pada tarikh ini. Sila pilih tarikh lain.": "No sessions are available on this date. Please select another date.",
  "Tarikh tidak sah": "Invalid date",
  " Klasik: maksimum 25 orang dengan 2 slot.": " Klasik: maximum 25 guests with 2 sessions.",
  " Minimal: maksimum 15 orang.": " Minimal: maximum 15 guests.",
  "Ada kod voucher?": "Have a voucher code?",
  "Buang voucher": "Remove voucher",
  "Pengesahan sedang dimuatkan. Sila cuba semula jika tidak muncul.": "Verification is loading. Please try again if it does not appear.",
  "Tiada voucher dipilih.": "No voucher selected.",
  "Sedang menyemak...": "Checking...",
  "Voucher belum dapat disahkan.": "Voucher could not be verified.",
  "Voucher sah. Harga asal: ": "Valid voucher. Original price: ",
  " · Diskaun: ": " · Discount: ",
  "Semakan voucher terganggu.": "Voucher check interrupted.",
  "Sedang menyediakan pembayaran. Jangan tutup halaman.": "Preparing payment. Do not close this page.",
  "Tempahan tidak dapat diproses.": "Booking could not be processed.",
  " Cuba semula tanpa mengubah maklumat.": " Please retry without changing your details.",
  "Sedang membawa anda ke pembayaran FPX. Jika tidak dialihkan, tekan pautan di bawah.": "Redirecting to FPX payment. If not redirected, use the link below.",
  "Teruskan ke CHIP": "Continue to CHIP",
  "Sambungan terganggu. Cuba semula tanpa mengubah maklumat.": "Connection interrupted. Retry without changing your details."
};
function tr(text) { return bookingLanguage === 'en' ? (bookingCopy[text] ?? text) : text; }
function translateBookingControls() {
    if (bookingLanguage !== 'en') return;
    for (const root of document.querySelectorAll('.booking-container, #customer-step, #payment-step, #terms-modal')) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
            const node = walker.currentNode;
            const raw = node.nodeValue;
            const key = raw.trim().replace(/\s+/g, ' ');
            const count = key.match(/^(\d+) (orang|slot|sesi)$/);
            const value = bookingCopy[key] ?? (count ? count[1] + (count[2] === 'orang' ? (count[1] === '1' ? ' guest' : ' guests') : (count[1] === '1' ? ' session' : ' sessions')) : null);
            if (value !== null) node.nodeValue = raw.replace(/\S[\s\S]*\S|\S/, value);
        }
        for (const el of root.querySelectorAll('[placeholder]')) el.placeholder = tr(el.placeholder);
    }
}

async function loadBookingLanguage() {
    try {
        const {data,error} = await supabaseClient.rpc('satwo_get_booking_language');
        if (error) throw error;
        bookingLanguage = data === 'en' ? 'en' : 'ms';
    } catch (error) { console.warn('Booking language unavailable; using Malay.', error); }
    document.documentElement.lang = bookingLanguage;
    if (bookingLanguage !== 'en') return;
    translateBookingControls();
    document.title = "SA'TWO STUDIO | Raya Collection 2027";
    const copy = {
        '.header .nav-button':'Book a Session', '.hero .eyebrow':'RAYA COLLECTION 2027',
        '.hero h1':'Beautiful memories, warm togetherness.', '.hero p':'Capture the smiles and beauty of Syawal with your loved ones.',
        '.hero .primary-button':'Explore Our Collections', '#collection .section-heading .eyebrow':'STUDIO COLLECTIONS',
        '#collection .section-heading h2':'Many settings, a thousand memories.', '#collection .section-heading p':'Choose a setting to complete your Raya memories.',
        '#booking .section-heading .eyebrow':'SESSION BOOKING', '#booking .section-heading h2':'Capture your memories.',
        '#booking .section-heading p':'Choose a setting, date and time that suit your family.',
        'footer p':'Every moment, a memory.', 'footer span':"© 2027 sa’two studio. All rights reserved."
    };
    for (const [selector,value] of Object.entries(copy)) { const el=document.querySelector(selector); if(el) el.textContent=value; }

}
// Highlights use published settings only; either async response may arrive first.
let publishedHighlights = {};
let highlightMetrics = {session_minutes:'—',included_pax:'—',backdrop_count:'—'};
function renderStudioHighlights() {
    const root = document.querySelector('.session-info');
    if (!root) return;
    root.hidden = publishedHighlights.visible === false;
    const en = bookingLanguage === 'en';
    const defaults = en ? ['{session_minutes} MINUTES','Photography session duration','1–{included_pax} GUESTS','Included in the base price','{backdrop_count} BACKDROPS','Exclusive Raya concepts'] : ['{session_minutes} MINIT','Tempoh sesi fotografi','1–{included_pax} ORANG','Termasuk dalam harga asas','{backdrop_count} DEKORASI','Konsep Raya eksklusif'];
    const saved = publishedHighlights[bookingLanguage] || {};
    const keys = ['heading_1','description_1','heading_2','description_2','heading_3','description_3'];
    root.querySelectorAll('strong, span').forEach((el,i) => {
        const value = typeof saved[keys[i]] === 'string' ? saved[keys[i]] : defaults[i];
        el.textContent = value.replace(/1[–-]\{included_pax\}/g, () => highlightMetrics.included_pax === '—' ? '—' : '1–' + highlightMetrics.included_pax.split('–')[0]).replace(/\{(session_minutes|included_pax|backdrop_count)\}/g, (_,key) => highlightMetrics[key]);
    });
}
function updateHighlightMetrics(entries, configs) {
    const active = entries.filter(([id,item]) => !item.coming_soon && configs[id]?.id === id);
    const range = values => values.length && values.every(v => Number.isInteger(v) && v > 0) ? (Math.min(...values) === Math.max(...values) ? String(values[0]) : `${Math.min(...values)}–${Math.max(...values)}`) : '—';
    const eligible = entries.filter(([,item]) => !item.coming_soon);
    highlightMetrics = {
        session_minutes: active.length === eligible.length ? range(active.map(([id])=>validBackdropTiming(configs[id]) ? configs[id].session_minutes : null)) : '—',
        included_pax: active.length === eligible.length && active.length && active.every(([id])=>Number.isInteger(configs[id].included_pax) && configs[id].included_pax > 0) ? String(Math.min(...active.map(([id])=>configs[id].included_pax))) : '—',
        backdrop_count: String(entries.length)
    };
    renderStudioHighlights();
}
function clearCachedPublishedColours() {
    const root = document.documentElement;
    for (const key of ["--olive", "--sand", "--background", "--surface", "--dark", "--border", "--muted", "--theme-button", "--theme-button-text", "--theme-primary-text"]) root.style.removeProperty(key);
    root.classList.remove('published-colours');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#f5f1e9');
    try { localStorage.removeItem('satwo:published-colours:v1'); } catch {}
}
async function loadPublishedColours() {
    try {
        const { data, error } = await supabaseClient.rpc('satwo_get_published_appearance');
        if (error) throw error;
        publishedHighlights = data?.studio_highlights || {};
        renderStudioHighlights();
        applyPublishedContent(bookingLanguage === 'en' ? data?.content_en : data?.content);
        applyPublishedHeroImage(data?.hero_image);
        applyPublishedTypography(data?.typography);
        const colors = data?.colors;
        if (!colors || typeof colors !== 'object' || Array.isArray(colors)) { clearCachedPublishedColours(); return; }
        const defaults = {primary:'#64664e', accent:'#e6dccc', background:'#f5f1e9', card:'#fffdf8', text:'#292b25', button:'#64664e'};
        const valid = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
        const c = Object.fromEntries(Object.entries(defaults).map(([k,v]) => [k, valid(colors[k]) ? colors[k] : v]));
        if (!Object.keys(defaults).some(k => valid(colors[k]))) { clearCachedPublishedColours(); return; }
        const contrast = hex => {
            const rgb = hex.slice(1).match(/../g).map(x => parseInt(x,16)/255).map(x => x <= .04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
            return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2] > .179 ? '#000000' : '#ffffff';
        };
        const root = document.documentElement;
        const vars = {'--olive':c.primary,'--sand':c.accent,'--background':c.background,'--surface':c.card,'--dark':c.text,'--border':c.accent,'--muted':c.text,'--theme-button':c.button,'--theme-button-text':contrast(c.button),'--theme-primary-text':contrast(c.primary)};
        for (const [key,value] of Object.entries(vars)) root.style.setProperty(key,value);
        root.classList.add('published-colours');
        try { localStorage.setItem('satwo:published-colours:v1', JSON.stringify(vars)); } catch {}
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content',c.background);
    } catch (error) {
        console.warn('Published colours unavailable; using default theme.', error);
    }
}
function applyPublishedHeroImage(settings) {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    hero.classList.remove('has-published-hero-image');
    hero.style.removeProperty('--published-hero-image');
    hero.style.removeProperty('--published-hero-position');
    const raw = settings?.hero_image_url;
    if (typeof raw !== 'string' || !raw) return;
    let url;
    try { url = new URL(raw); } catch { return; }
    if (url.origin !== SUPABASE_URL || url.username || url.password || url.search || url.hash ||
        !/^\/storage\/v1\/object\/public\/studio-hero\/(hero\/)?[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(url.pathname)) return;
    const position = ['left','center','right'].includes(settings.hero_image_position) ? settings.hero_image_position : 'center';
    const value = settings.hero_overlay;
    const opacity = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100,value))/100 : .4;
    hero.style.setProperty('--published-hero-image', `linear-gradient(rgba(0,0,0,${opacity}),rgba(0,0,0,${opacity})),url(${JSON.stringify(url.href)})`);
    hero.style.setProperty('--published-hero-position', position+' center');
    hero.classList.add('has-published-hero-image');
}
function applyPublishedContent(content) {
    publishedReservationCopy=readReservationCopy(content);
    if (!content || typeof content !== 'object' || Array.isArray(content)) return;
    const selectors = {
        header_name: '.header .logo', header_button: '.header .nav-button',
        hero_eyebrow: '.hero .eyebrow', hero_heading: '.hero h1',
        hero_description: '.hero p', hero_button: '.hero .primary-button',
        hero_location: '.hero .hero-location',
        collection_eyebrow: '#collection .section-heading .eyebrow',
        collection_heading: '#collection .section-heading h2',
        collection_description: '#collection .section-heading p',
        booking_eyebrow: '#booking .section-heading .eyebrow',
        booking_heading: '#booking .section-heading h2',
        booking_description: '#booking .section-heading p',
        footer_tagline: 'footer p', footer_copyright: 'footer span'
    };
    for (const [key, selector] of Object.entries(selectors)) {
        if (!Object.prototype.hasOwnProperty.call(content, key) || typeof content[key] !== 'string') continue;
        const element = document.querySelector(selector);
        if (element) element.textContent = content[key];
    }
}
function applyPublishedTypography(type) {
    if (!type || typeof type !== 'object' || Array.isArray(type)) return;
    const fonts = ['Playfair Display','Cormorant Garamond','Libre Baskerville','DM Serif Display','Inter','Montserrat','Poppins','Lato','DM Sans','Manrope','Georgia','Arial','System Default'];
    const serif = ['Georgia','Playfair Display','Cormorant Garamond','Libre Baskerville','DM Serif Display'];
    const weights = [300,400,500,600,700,800];
    const root = document.documentElement;
    const defaults = {heading:['Georgia',36,700],body:['System Default',16,400],button:['System Default',14,500]};
    for (const [role, fallback] of Object.entries(defaults)) {
        const f = fonts.includes(type[role+'_font']) ? type[role+'_font'] : fallback[0];
        const rawSize = type[role+'_size'];
        const size = Number.isInteger(rawSize) && rawSize >= 10 && rawSize <= 96 ? rawSize : fallback[1];
        const w = weights.includes(type[role+'_weight']) ? type[role+'_weight'] : fallback[2];
        const family = f === 'System Default' ? 'system-ui, sans-serif' : `"${f}", ${serif.includes(f) ? 'serif' : 'sans-serif'}`;
        if (!['Georgia','Arial','System Default'].includes(f)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family='+encodeURIComponent(f).replace(/%20/g,'+')+':wght@'+(f==='DM Serif Display'?400:w)+'&display=swap';
            if (!Array.from(document.querySelectorAll('link')).some(el=>el.href===link.href)) document.head.append(link);
        }
        root.style.setProperty('--published-'+role+'-font',family);
        root.style.setProperty('--published-'+role+'-size',size+'px');
        root.style.setProperty('--published-'+role+'-weight',String(w));
    }
    root.classList.add('published-typography');
}
function setupCollectionCarousel() {
    const grid=document.getElementById('published-collections');
    const nav=document.querySelector('.collection-nav');
    const prev=document.getElementById('collection-prev'), next=document.getElementById('collection-next');
    if (!grid || !nav || !prev || !next) return;
    if (bookingLanguage==='en') { prev.setAttribute('aria-label','Previous collection'); next.setAttribute('aria-label','Next collection'); }
    const update=()=>{ const max=grid.scrollWidth-grid.clientWidth; nav.hidden=max<=2; prev.disabled=grid.scrollLeft<=2; next.disabled=grid.scrollLeft>=max-2; };
    const move=dir=>{const card=grid.querySelector('.deco-card'); if(card) grid.scrollBy({left:dir*(card.getBoundingClientRect().width+parseFloat(getComputedStyle(grid).columnGap||0)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
    prev.onclick=()=>move(-1); next.onclick=()=>move(1);
    // Native touch scrolling remains untouched; mouse drag uses a movement threshold.
    let drag=null, suppressClick=false;
    grid.addEventListener('pointerdown', e=>{
        if(e.pointerType!=='mouse' || e.button!==0) return;
        suppressClick=false;
        if(grid.scrollWidth-grid.clientWidth<=2) return;
        drag={id:e.pointerId,x:e.clientX,left:grid.scrollLeft,active:false};
    });
    window.addEventListener('pointermove', e=>{
        if(!drag || e.pointerId!==drag.id) return;
        const dx=e.clientX-drag.x;
        if(!drag.active && Math.abs(dx)<7) return;
        if(!drag.active){
            drag.active=true;
            grid.classList.add('is-dragging');
            grid.setPointerCapture(e.pointerId);
            window.getSelection()?.removeAllRanges();
        }
        e.preventDefault();
        grid.scrollLeft=drag.left-dx;
    },{passive:false});
    function finishDrag(e){
        if(!drag || (e && e.pointerId!==drag.id)) return;
        const state=drag; drag=null;
        if(!state.active) return;
        suppressClick=true;
        const left=grid.scrollLeft, max=grid.scrollWidth-grid.clientWidth;
        const first=grid.querySelector('.deco-card');
        const stops=[0,max,...Array.from(grid.querySelectorAll('.deco-card'),card=>Math.min(max,Math.max(0,card.getBoundingClientRect().left-first.getBoundingClientRect().left)))];
        const target=stops.reduce((a,b)=>Math.abs(b-left)<Math.abs(a-left)?b:a,0);
        grid.classList.remove('is-dragging');
        if(grid.hasPointerCapture(state.id)) grid.releasePointerCapture(state.id);
        grid.scrollTo({left:target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
        setTimeout(()=>{suppressClick=false;},0);
    }
    window.addEventListener('pointerup',finishDrag);
    window.addEventListener('pointercancel',finishDrag);
    window.addEventListener('blur',()=>finishDrag());
    grid.addEventListener('lostpointercapture',finishDrag);
    grid.addEventListener('dragstart',e=>e.preventDefault());
    grid.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();}},true);

    grid.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update); if(typeof ResizeObserver!=='undefined') new ResizeObserver(update).observe(grid);
    update();
}
function openBackdropGallery(name,paths,trigger) {
    const dialog=document.getElementById('backdrop-lightbox');
    const img=dialog.querySelector('img'), status=dialog.querySelector('.gallery-status');
    const prev=dialog.querySelector('.gallery-prev'), next=dialog.querySelector('.gallery-next');
    const close=dialog.querySelector('.gallery-close'), counter=dialog.querySelector('.gallery-position');
    const en=bookingLanguage==='en'; let index=0, version=0, drag=null;
    const cache=new Map();
    const wrap=i=>(i+paths.length)%paths.length;
    dialog.querySelector('h2').textContent=name;
    close.setAttribute('aria-label',en?'Close gallery':'Tutup galeri');
    prev.setAttribute('aria-label',en?'Previous image':'Gambar sebelumnya');
    next.setAttribute('aria-label',en?'Next image':'Gambar seterusnya');
    function preload(i){
        i=wrap(i);
        if(cache.has(i)) return cache.get(i);
        const task=(async()=>{
            let url;
            if(i===0 && trigger.querySelector('img')?.src) url=trigger.querySelector('img').src;
            else {
                const {data,error}=await supabaseClient.storage.from('studio-backdrops').createSignedUrl(paths[i],3600);
                if(error || !data?.signedUrl) throw new Error('Image unavailable');
                url=data.signedUrl;
            }
            const picture=new Image(); picture.src=url;
            await picture.decode(); return picture;
        })();
        cache.set(i,task);
        task.catch(()=>{if(cache.get(i)===task)cache.delete(i);});
        return task;
    }
    async function render(){
        const token=++version, current=index;
        status.textContent=en?'Loading image…':'Memuatkan gambar…';
        counter.textContent=`${index+1} / ${paths.length}`;
        prev.disabled=next.disabled=paths.length<2;
        try {
            const picture=await preload(current);
            if(token!==version || !dialog.open)return;
            img.src=picture.src; img.alt=name+' — '+(current+1); img.hidden=false; status.textContent='';
            if(!matchMedia('(prefers-reduced-motion: reduce)').matches) img.animate([{opacity:.65},{opacity:1}],{duration:150});
        } catch {if(token===version && dialog.open){img.hidden=true;status.textContent=en?'Image unavailable':'Gambar tidak tersedia';}}
        if(token===version && dialog.open && paths.length>1){
            void preload(current+1).catch(()=>{}); void preload(current-1).catch(()=>{});
        }
    }
    function move(dir){if(paths.length>1){index=wrap(index+dir);void render();}}
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);close.onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
    dialog.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}};
    const stage=dialog.querySelector('.gallery-stage');
    stage.ondragstart=e=>e.preventDefault();
    stage.onpointerdown=e=>{if(!e.isPrimary || e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);};
    stage.onpointerup=e=>{if(!drag || drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy))move(dx<0?1:-1);};
    stage.onpointercancel=stage.onlostpointercapture=()=>{drag=null;};
    const oldOverflow=document.body.style.overflow;
    dialog.onclose=()=>{version++;drag=null;cache.clear();img.removeAttribute('src');img.hidden=true;document.body.style.overflow=oldOverflow;trigger.focus({preventScroll:true});};
    dialog.showModal();document.body.style.overflow='hidden';close.focus();void render();
}
const selectableBackdrops = new Map();
function validBackdropTiming(config) {
    return Number.isInteger(config?.session_minutes) && config.session_minutes >= 5 && config.session_minutes <= 480 &&
        Number.isInteger(config?.buffer_minutes) && config.buffer_minutes >= 0 && config.buffer_minutes <= 120 &&
        config.slot_interval === config.session_minutes + config.buffer_minutes;
}
function selectedTiming() {
    const config = selectableBackdrops.get(deco.value)?.config;
    return validBackdropTiming(config) ? config : null;
}
let publicBookingNotes = {};
async function loadPublishedCollections() {
    const grid = document.getElementById('published-collections');
    const en = bookingLanguage === 'en';
    const node = (tag, cls, text) => {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text !== undefined) el.textContent = text;
        return el;
    };
    grid.replaceChildren(node('p', '', en ? 'Loading collections…' : 'Memuatkan koleksi…'));
    try {
        const configRequest = Promise.resolve(supabaseClient.rpc('satwo_get_public_backdrop_config')).then(({data,error}) => {
            if (error || !data || typeof data !== 'object' || Array.isArray(data)) throw error || new Error('Invalid public pricing');
            return data;
        }).catch(error => { console.warn('Public pricing unavailable',error); return {}; });
        const notesRequest = Promise.resolve(supabaseClient.rpc('satwo_get_booking_notes')).then(({data,error}) => {
            if (error || !data || typeof data !== 'object' || Array.isArray(data)) throw error || new Error('Invalid booking notes');
            return data;
        }).catch(error => { console.warn('Booking notes unavailable',error); return {}; });
        const [{data,error}, publicConfig, notes] = await Promise.all([
            supabaseClient.rpc('satwo_get_published_backdrops'), configRequest, notesRequest
        ]);
        publicBookingNotes = notes;
        if (error || !data || typeof data !== 'object' || Array.isArray(data)) throw error || new Error('Invalid collections');
        const entries = Object.entries(data).filter(([id,item]) => /^[a-z0-9][a-z0-9_-]{0,63}$/.test(id) && item?.visible === true).sort((a,b)=>a[1].display_order-b[1].display_order || a[0].localeCompare(b[0]));
        updateHighlightMetrics(entries, publicConfig);
        grid.replaceChildren();
        selectableBackdrops.clear();
        deco.replaceChildren(new Option(en ? 'Select a setting' : 'Pilih dekorasi', ''));
        if (!entries.length) grid.append(node('p','',en?'No collections available yet.':'Belum ada koleksi tersedia.'));
        for (const [i,[id,item]] of entries.entries()) {
            const name = (en ? item.display_name_en || item.display_name : item.display_name) || id;
            const description = (en ? item.description_en ?? item.description : item.description) || '';
            const card = node('article','deco-card');
            const image = node('div','deco-image');
            if (/^#[0-9a-f]{6}$/i.test(item.placeholder_color)) image.style.backgroundColor = item.placeholder_color;
            const placeholder = node('span','',item.coming_soon ? (en?'COMING SOON':'BAKAL MENJELANG') : (en?'IMAGE UNAVAILABLE':'GAMBAR BELUM TERSEDIA'));
            image.append(placeholder);
            const content = node('div','deco-content');
            content.append(node('span','eyebrow',(en?'COLLECTION ':'KOLEKSI ')+String(i+1).padStart(2,'0')),node('h3','',name),node('p','',description));
            const legacy = {klasik:'Klasik',minimal:'Minimal'};
            const config = Object.hasOwn(publicConfig,id) ? publicConfig[id] : null;
            const amount = config?.base_price;
            if (config?.id === id && typeof amount === 'number' && Number.isFinite(amount) && amount >= 0) {
                const formatted = amount.toLocaleString('en-MY',{minimumFractionDigits: Number.isInteger(amount)?0:2,maximumFractionDigits:2});
                content.append(node('span','price',(en?'From RM':'Dari RM')+formatted+(en?' / session':' / sesi')));
            } else {
                content.append(node('span','price',en?'Price unavailable':'Harga belum tersedia'));
            }
            // Private testing may select published, configured backdrops even while closed.
            // The server still validates the private key and booking availability.
            const fallbackMax = {klasik:25,minimal:15,'modern-century-3f559f43':15};
            const max = Number(config?.max_pax ?? fallbackMax[id]);
            const validConfig = config?.id === id && Number.isSafeInteger(max) && max > 0 && max <= 1000 && validBackdropTiming(config);
            if (validConfig && max <= 25 && !item.coming_soon && (bookingFlowEnabled || Object.hasOwn(legacy,id))) {
                selectableBackdrops.set(id,{name,max,config});
                deco.add(new Option(name,id));
                const button = node('button','select-button',(en?'Select ':'Pilih ')+name);
                button.type='button'; button.dataset.deco=id; content.append(button);
            } else {
                content.append(node('span','',en?'Booking not available yet':'Tempahan belum tersedia'));
            }
            card.append(image,content); grid.append(card);
            const validPath = path => typeof path === 'string' && path.startsWith(id+'/') && /^[A-Za-z0-9_-]{1,150}\.(jpg|jpeg|png|webp)$/.test(path.slice(id.length+1));
            const paths = [...new Set([item.image_path,...(Array.isArray(item.images)?item.images:[])].filter(validPath))].slice(0,6);
            if (!item.coming_soon && paths.length) {
                void supabaseClient.storage.from('studio-backdrops').createSignedUrl(paths[0],3600).then(({data,error})=>{
                    if(error || !data?.signedUrl) return;
                    const img=node('img',''); img.alt=name; img.loading='eager';
                    const trigger=node('button','gallery-trigger'); trigger.type='button';
                    trigger.setAttribute('aria-label',(en?'View gallery: ':'Lihat galeri: ')+name);
                    trigger.append(img,node('span','gallery-count',(en?'View gallery':'Lihat galeri')+' · '+paths.length));
                    trigger.onclick=()=>openBackdropGallery(name,paths,trigger);
                    img.addEventListener('load',()=>image.replaceChildren(trigger),{once:true});
                    img.addEventListener('error',()=>console.warn('Backdrop cover image failed to load:',id),{once:true});
                    img.src=data.signedUrl;
                }).catch(()=>{});
            }
        }
        updatePaxOptions();
        updateSummary();
        setupCollectionCarousel();
    } catch(error) {
        console.warn('Published collections unavailable',error);
        grid.replaceChildren(node('p','',en?'Unable to load collections. Please refresh.':'Koleksi tidak dapat dimuatkan. Sila muat semula.'));
    }
}
const initialPresentation = loadBookingLanguage().then(()=>Promise.allSettled([loadPublishedColours(),loadPublishedCollections(),loadPublishedTerms(),loadFooterContacts()]));

// Temporary private testing access. Key stays in memory only.
let privateTestKey = "", livePilotKey = "";
const bookingParams = new URLSearchParams(location.search);
const privateTestRequested = bookingParams.get("private-test") === "1";
const livePilotRequested = bookingParams.get("live-pilot") === "1";
if (privateTestRequested && !livePilotRequested) {
    const entered = window.prompt("Private testing sa'two studio — masukkan private test key:");
    if (entered && /^[a-f0-9]{64}$/i.test(entered.trim())) {
        privateTestKey = entered.trim();
    }
}

if (livePilotRequested && !privateTestRequested) {
    const entered = window.prompt("PILOT LIVE SA'TWO STUDIO — BAYARAN SEBENAR, BUKAN TEST MODE. Masukkan live pilot key:");
    if(entered && /^[a-f0-9]{64}$/.test(entered.trim())) livePilotKey=entered.trim();
}
const bookingFlowEnabled = privateTestRequested && livePilotRequested ? false :
    privateTestRequested ? !!privateTestKey : livePilotRequested ? !!livePilotKey : true;
const bookingMode = privateTestKey ? "test" : "live";
const bookingHeaders = () => ({"Content-Type":"application/json",...((privateTestKey||livePilotKey)?{"x-private-test-key":privateTestKey||livePilotKey}:{})});
if(privateTestKey) document.querySelector(".payment-note").textContent="Mod ujian. FPX sahaja. Masa 15 minit bermula selepas slot disahkan. Selesaikan pembayaran sebelum masa tamat.";
if(livePilotRequested) document.querySelector(".payment-note").textContent="PILOT LIVE. Ini pembayaran sebenar, bukan test mode. Satu slot sahaja; semak deposit sebelum bayar.";
// The passkey is never stored. Reservation and original checkout recovery data
// remain in this tab's sessionStorage, not in localStorage or the URL.
let holdClient = null, holdOpsReady = false, holdBusy = false, holdMessage = "";
const holdText = (ms,en) => bookingLanguage === "en" ? en : ms;
async function reservationRequest(body){
    if (!bookingFlowEnabled) throw Error("PRIVATE_TEST_REQUIRED");
    const r = await fetch(BOOKING_GATEWAY_URL, {
        method:"POST",headers:bookingHeaders(),
        body:JSON.stringify({...body,...(livePilotRequested?{live_pilot:true}:{})}),signal:AbortSignal.timeout(45000)
    });
    const data = await r.json();
    if(!data || typeof data.success !== "boolean" || (data.success && (!r.ok || r.headers.get("X-Satwo-Gateway")!=="verified"))) throw Error("UNVERIFIED_RESPONSE");
    return data;
}
if(bookingFlowEnabled) {
    try {holdClient = new SatwoReservation.ReservationClient({storage:sessionStorage,crypto,request:reservationRequest,mode:bookingMode});}
    catch {holdClient = null;}
}
function currentHold(){return holdClient?.state.hold;}
function checkoutLocked(){return Boolean(holdClient?.state.checkout);}
function selectionLocked(){return holdBusy || checkoutLocked() || !!holdClient?.state.uncertain || !!holdClient?.state.pending || !!holdClient?.state.intent || (!!currentHold() && (!holdClient?.clockVerified || currentHold().status==="converted")) || (bookingFlowEnabled && !holdOpsReady);}
function holdMatches(){
    const h=currentHold();
    if(!holdClient||!holdOpsReady||holdBusy||holdClient.storageFailed||holdClient.state.uncertain||holdClient.state.pending||holdClient.state.intent||!h||h.status!=="active"||holdClient.remaining()<=0)return false;
    const s=h.slots;
    return s[0]?.deco===deco.value&&s[0]?.booking_date===date.value&&s[0]?.slot_time===time.value&&
        s.length===(hasExtraSlot?2:1)&&(!hasExtraSlot||s[1]?.slot_time===extraSlotTime);
}

async function gatewayAvailability(decoValue, dateValue) {
    if(!bookingFlowEnabled) return {data:[],error:null};
    try {
        const response = await fetch(BOOKING_GATEWAY_URL, {
            method: "POST",
            headers: bookingHeaders(),
            body: JSON.stringify({action: privateTestKey?"private_availability":"public_availability", deco: decoValue, date: dateValue,...(livePilotRequested?{live_pilot:true}:{})}),
            signal: AbortSignal.timeout(15000)
        });
        const result = await response.json();
        if (!response.ok || response.headers.get("X-Satwo-Gateway") !== "verified" || result.success !== true || !Array.isArray(result.slots)) return {data: null, error: true};
        return {data: result.slots, error: null};
    } catch { return {data: null, error: true}; }
}

const settings = {
    normalPrice: 160,
    rayaPrice: 220,
    includedPax: 8,
    extraPaxPrice: 15,
    maxPax: 15,
    sessionDuration: 20,
    slotInterval: 30,
    openingTime: 9 * 60,
    closingTime: 23 * 60 + 30,
    breakStart: 18 * 60,
    breakEnd: 20 * 60,

    // Temporary demo dates
    startDate: "2027-02-08",
    endDate: "2027-03-19",
    rayaDates: [
        "2027-03-10",
        "2027-03-11"
    ]
};

const deco = document.getElementById("deco");
const date = document.getElementById("date");
const time = document.getElementById("time");
const pax = document.getElementById("pax");
const timeSlots = document.getElementById("time-slots");

const firstSlotCompact =
    document.getElementById("first-slot-compact");

const firstSlotSelectedTime =
    document.getElementById("first-slot-selected-time");

const editFirstSlotBtn =
    document.getElementById("edit-first-slot");

function collapseFirstSlot() {
    if (!time.value || !selectedTiming()) return;

    const [hours, minutes] = time.value.split(":").map(Number);
    const start = hours * 60 + minutes;

    firstSlotSelectedTime.textContent =
        formatTime(start) + " – " +
        formatTime(start + selectedTiming().session_minutes);

    timeSlots.hidden = true;
    firstSlotCompact.hidden = false;
}

function expandFirstSlot() {
    timeSlots.hidden = false;
    firstSlotCompact.hidden = true;
}

editFirstSlotBtn.addEventListener("click", () => {
    expandFirstSlot();
});

// Extra slot elements
const extraSlotSection =
  document.getElementById("extra-slot-section");

const addSlotBtn =
  document.getElementById("add-slot-btn");

const extraSlotContainer =
  document.getElementById("extra-slot-container");

const extraTimeSlots =
  document.getElementById("extra-time-slots");

// Masa slot kedua
let extraSlotTime = "";
let hasExtraSlot = false;
function resetExtraSlot() {
  extraSlotTime = "";
  hasExtraSlot = false;

  extraSlotContainer.hidden = true;
  extraTimeSlots.innerHTML = "";

  addSlotBtn.textContent = tr("+ Tambah Slot");
}
// Paparkan butang tambah slot apabila dekorasi dan tarikh dipilih
function updateExtraSlotSection() {
  const ready = Boolean(
    deco.value && date.value && date.checkValidity()
  );

  extraSlotSection.hidden = livePilotRequested || !ready;
}

// Buka atau tutup pilihan slot kedua
addSlotBtn.addEventListener("click", async () => {
  if (livePilotRequested || selectionLocked()) return;
  if (!deco.value || !date.value || !time.value) {
    alert(tr("Sila pilih dekorasi, tarikh dan masa slot pertama dahulu."));
    return;
  }

  if (hasExtraSlot) {
    if(bookingFlowEnabled && currentHold()?.slots.length === 2) {
        await mutateExtra(null);
        return;
    }
    resetExtraSlot();
    expandFirstSlot();
  } else {
    hasExtraSlot = true;
      generateExtraTimeSlots();
    extraSlotContainer.hidden = false;
    addSlotBtn.textContent = tr("− Buang Slot Tambahan");
      collapseFirstSlot();
  }

  updateSummary();
});
const summaryDeco = document.getElementById("summary-deco");
const summaryDate = document.getElementById("summary-date");
const summaryTime = document.getElementById("summary-time");
const summaryPax = document.getElementById("summary-pax");

const basePrice = document.getElementById("base-price");
const extraPrice = document.getElementById("extra-price");
const totalPrice = document.getElementById("total-price");

date.disabled = true;
date.value = "";

function buildRayaDates(config) {
    const first = config.raya_first_date;
    const days = config.raya_pricing_days;
    if (typeof first !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(first) ||
        !Number.isInteger(days) || days < 1 || days > 7) {
        throw new Error("Invalid Raya pricing configuration");
    }
    const start = new Date(first + "T00:00:00Z");
    if (!Number.isFinite(start.getTime()) || start.toISOString().slice(0, 10) !== first) {
        throw new Error("Invalid Raya first date");
    }
    const dates = Array.from({length: days}, (_, i) => {
        const day = new Date(start.getTime());
        day.setUTCDate(day.getUTCDate() + i);
        return day.toISOString().slice(0, 10);
    });
    if (dates[dates.length - 1] !== config.raya_pricing_end_date) {
        throw new Error("Inconsistent Raya pricing end date");
    }
    return dates;
}

async function loadPublicBookingConfiguration() {
    try {
        const { data, error } = await supabaseClient.rpc(
            "satwo_get_public_booking_configuration"
        );

        if (error || !data) {
            throw new Error("Booking configuration unavailable");
        }

        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kuala_Lumpur",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(new Date());

        const toMinutes = value => {
            if (!value) return null;
            const [h, m] = value.split(":").map(Number);
            return h * 60 + m;
        };

        if (data.booking_mode === "seasonal") {
            if (!data.booking_start_date || !data.booking_end_date) {
                throw new Error("Invalid booking period");
            }

            settings.startDate =
                data.booking_start_date > today
                    ? data.booking_start_date
                    : today;

            settings.endDate = data.booking_end_date;
        } else if (data.booking_mode === "all_year") {
            settings.startDate = today;
            settings.endDate = "";
        } else {
            throw new Error("Invalid booking mode");
        }

        settings.rayaDates = buildRayaDates(data);

        settings.sessionDuration = Number(data.session_minutes);
        settings.slotInterval =
            Number(data.session_minutes) +
            Number(data.buffer_minutes);

        settings.openingTime = toMinutes(data.opening_time);
        settings.closingTime = toMinutes(data.closing_time);
        settings.breakStart = toMinutes(data.break_start);
        settings.breakEnd = toMinutes(data.break_end);

        date.min = settings.startDate;

        if (settings.endDate) {
            date.max = settings.endDate;
        } else {
            date.removeAttribute("max");
        }

        date.disabled = Boolean(
            settings.endDate &&
            settings.endDate < settings.startDate
        );

        updateSummary();

    } catch (error) {
        date.disabled = true;
        console.error("Booking configuration error:", error);
    }
}

const initialConfig = loadPublicBookingConfiguration();
function generateExtraTimeSlots() {
  extraTimeSlots.innerHTML = "";
  if (!time.value) return;

  const selectedTime = time.value;

  timeSlots.querySelectorAll(".slot-button").forEach(slot => {
    const slotTime = slot.dataset.time;

    // Jangan benarkan masa yang sama dengan Slot 1
    const minutes = value => { const [h,m] = value.split(':').map(Number); return h*60+m; };
    const timing = selectedTiming();
    if (!timing || Math.abs(minutes(slotTime)-minutes(selectedTime)) !== timing.slot_interval) return;

    const button = document.createElement("button");

    button.type = "button";
    button.className = "slot-button";
    button.textContent = slot.textContent;
    button.dataset.time = slotTime;
    button.setAttribute("aria-pressed", String(slotTime===extraSlotTime));
    button.classList.toggle("active",slotTime===extraSlotTime);

    button.addEventListener("click", async () => {
      if(selectionLocked()) return;
      if(bookingFlowEnabled&&currentHold()){await mutateExtra(slotTime);return;}
      extraTimeSlots.querySelectorAll(".slot-button").forEach(item => {
        item.classList.remove("active");
        item.setAttribute("aria-pressed", "false");
      });

      button.classList.add("active");
      button.setAttribute("aria-pressed", "true");

      extraSlotTime = slotTime;
      updateSummary();
    });

    extraTimeSlots.appendChild(button);
  });
  if (!extraTimeSlots.children.length) extraTimeSlots.textContent = bookingLanguage === "en" ? "No adjacent session available." : "Tiada slot bersebelahan tersedia.";
}
// Format currency

function formatMoney(amount) {
    return "RM" + amount.toFixed(2);
}

// Malay time format

function formatTime(minutes) {
    const hours = Math.floor(minutes / 60) % 24;
    const mins = minutes % 60;

    let period;

    if (hours === 0) {
        period = "tengah malam";
    } else if (hours < 12) {
        period = "pagi";
    } else if (hours === 12) {
        period = "tengah hari";
    } else if (hours < 19) {
        period = "petang";
    } else {
        period = "malam";
    }

    return (hours % 12 || 12) + ":" +
        String(mins).padStart(2, "0") +
        " " + period;
}

// Internal 24-hour format

function formatTimeValue(minutes) {
    return String(Math.floor(minutes / 60))
        .padStart(2, "0") + ":" +
        String(minutes % 60).padStart(2, "0");
}

// Malay date format

function formatDate(value) {
    if (!value) return tr("Belum dipilih");

    return new Date(value + "T00:00:00")
        .toLocaleDateString(bookingLanguage === "en" ? "en-MY" : "ms-MY", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

// Generate interactive time slots

let slotRequestId = 0;

async function generateSlots() {
    const requestId = ++slotRequestId;

    timeSlots.innerHTML = "";
    const held=currentHold();
    const retained=held?.status==="active" && held.slots[0]?.deco===deco.value && held.slots[0]?.booking_date===date.value;
    time.value = retained ? held.slots[0].slot_time : "";
    if(retained&&held.slots.length===2){
        hasExtraSlot=true;extraSlotTime=held.slots[1].slot_time;
        extraSlotContainer.hidden=false;addSlotBtn.textContent=tr("− Buang Slot Tambahan");collapseFirstSlot();
    } else expandFirstSlot();
    updateSummary();

    if (!selectedTiming() || !deco.value || !date.value ||
        !date.checkValidity()) {

        timeSlots.innerHTML = `
            <p class="slot-placeholder">
                Sila pilih dekorasi dan tarikh dahulu.
            </p>
        `;

        return;
    }
timeSlots.textContent = tr("Sedang menyemak slot...");

const { data: fetchedAvailable, error: availabilityError } =
    await gatewayAvailability(deco.value.toLowerCase(), date.value);
if (requestId !== slotRequestId) return;
const owned = currentHold()?.status==="active" ? currentHold().slots.filter(s=>s.deco===deco.value&&s.booking_date===date.value) : [];
const available = [...(Array.isArray(fetchedAvailable)&&!availabilityError?fetchedAvailable:[]),...owned];
const error = availabilityError && !owned.length;
timeSlots.innerHTML = "";
if (error || !Array.isArray(available) || !available.length) {

    let message = "Tiada slot tersedia atau tempahan belum dibuka.";

    if (error || !Array.isArray(available)) {
        message = "Gagal menyemak slot. Cuba semula.";
    } else {
        try {
            const { data: closure, error: closureError } =
                await supabaseClient.rpc(
                    "satwo_get_public_closure_status",
                    {
                        p_deco: deco.value.toLowerCase(),
                        p_date: date.value
                    }
                );

            if (requestId !== slotRequestId) return;

            if (!closureError) {
                if (closure === "day_off" || closure === "closed") {
                    message = "Studio ditutup pada tarikh ini. Sila pilih tarikh lain.";
                } else if (closure === "no_closure" && privateTestKey) {
                    message = "Tiada sesi tersedia pada tarikh ini. Sila pilih tarikh lain.";
                }
            }
        } catch (err) {
            console.warn("Closure status unavailable", err);
        }
    }

    if (requestId !== slotRequestId) return;

    timeSlots.textContent = tr(message);
    updateSummary();
    return;
}
const grid = document.createElement("div"); grid.className = "slot-grid";
for (const value of [...new Set(available.map(x => String(x.slot_time).slice(0,5)))].sort()) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) continue;
    const button = document.createElement("button");
    button.type = "button"; button.className = "slot-button";
    button.dataset.time = value;
    const [hours, minutes] = value.split(":").map(Number);
    button.textContent = formatTime(hours * 60 + minutes);
    button.setAttribute("aria-pressed", String(time.value===value));
    button.classList.toggle("active",time.value===value);
    button.onclick = async () => {
        if(selectionLocked())return;
        if(bookingFlowEnabled){await selectPrimary({deco:deco.value,booking_date:date.value,slot_time:value});return;}
        grid.querySelectorAll("button").forEach(b => {b.classList.toggle("active", b === button); b.setAttribute("aria-pressed", String(b === button));});
        time.value = value;
        if (hasExtraSlot) generateExtraTimeSlots();
        updateSummary();
    };
    grid.appendChild(button);
}
timeSlots.appendChild(grid);
    const note = document.createElement("p");

    note.className = "booking-note";

    note.textContent =
        bookingLanguage === "en"
            ? `Each photography session lasts ${selectedTiming().session_minutes} minutes.`
            : `Setiap sesi fotografi berdurasi ${selectedTiming().session_minutes} minit.`;

    timeSlots.appendChild(note);
    if(hasExtraSlot) generateExtraTimeSlots();
    if(holdOpsReady) syncHoldUI();
}

// Calculate booking price

let priceQuote = null, priceKey = '', priceSeq = 0;
function quoteKey() { return JSON.stringify([deco.value,date.value,time.value,pax.value,hasExtraSlot,extraSlotTime]); }
function quoteEligible() {
    const n = Number(pax.value), timing = selectedTiming();
    const minutes = t => { const [h,m] = t.split(':').map(Number); return h*60+m; };
    return !date.disabled && date.value && date.checkValidity() && time.value && timing && Number.isInteger(n) && n > 0 && n <= (selectableBackdrops.get(deco.value)?.max ?? 0) && (hasExtraSlot ? !!extraSlotTime && Math.abs(minutes(time.value)-minutes(extraSlotTime)) === timing.slot_interval : n <= 15);
}
function validMoney(v) { return v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v)>=0; }
async function fetchQuote() {
    if (!quoteEligible()) throw Error('Invalid selection');
    const args = {p_deco:deco.value.toLowerCase(),p_date:date.value,p_pax:Number(pax.value)};
    const two = hasExtraSlot;
    const requests = [supabaseClient.rpc('calculate_slot_price',args)];
    if(two) requests.push(supabaseClient.rpc('calculate_slot_price',{...args,p_pax:1}));
    const rows = await Promise.all(requests);
    for(const r of rows) if(r.error || !r.data || !['base_price','extra_charge','total_amount','deposit_amount'].every(k=>validMoney(r.data[k]))) throw Error('Invalid price');
    const a=rows[0].data, b=rows[1]?.data;
    const total=Number(a.total_amount)+(b?Number(b.total_amount):0);
    const deposit=Number(a.deposit_amount)+(b?Math.min(Number(a.deposit_amount),Number(b.total_amount)):0);
    const extra=Number(a.extra_charge), base=total-extra;
    if(deposit>total || base<0) throw Error('Invalid totals');
    return {total,deposit,balance:total-deposit,extra,base};
}
function calculatePrice() {
    const n=Number(pax.value), count=hasExtraSlot&&extraSlotTime?2:1;
    document.getElementById('summary-slot-count').textContent=(time.value?count:0)+(bookingLanguage==='en'?' sessions':' slot');
    summaryPax.textContent=n+(bookingLanguage==='en'?' guests':' orang');
    const key=quoteKey();
    if(key!==priceKey){
        priceKey=key; priceQuote=null; const seq=++priceSeq;
        if(quoteEligible()) void fetchQuote().then(q=>{if(seq!==priceSeq||key!==quoteKey())return;priceQuote=q;calculatePrice();updateContinueButton();refreshPaymentOnBookingChange();}).catch(()=>{if(seq!==priceSeq)return;priceKey='';totalPrice.textContent=bookingLanguage==='en'?'Price unavailable. Reselect session.':'Harga tidak tersedia. Pilih semula slot.';updateContinueButton();});
    }
    const q=priceQuote;
    basePrice.textContent=q?formatMoney(q.base)+' ('+count+' slot)':'—';
    extraPrice.textContent=q?formatMoney(q.extra):'—';
    totalPrice.textContent=q?formatMoney(q.total):'—';
}

// Update booking summary

let refreshPaymentOnBookingChange = () => {};
function updateSummary() {

    summaryDeco.textContent =
        selectableBackdrops.get(deco.value)?.name || tr("Belum dipilih");

    summaryDate.textContent =
        date.checkValidity()
            ? formatDate(date.value)
            : tr("Tarikh tidak sah");

    if (time.value && selectedTiming()) {

        const [hours, minutes] =
            time.value.split(":").map(Number);

        const start = hours * 60 + minutes;

        summaryTime.textContent =
            formatTime(start) + " – " +
            formatTime(start + selectedTiming().session_minutes);

    } else {

        summaryTime.textContent =
            tr("Belum dipilih");
    }

    document.querySelectorAll(".select-button")
        .forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.deco === deco.value
            );
        });

    const extraTimeSummary =
    document.getElementById("summary-extra-time");

if (extraTimeSummary) {
    const extraRow = extraTimeSummary.closest(".summary-row");

    if (hasExtraSlot && extraSlotTime && selectedTiming()) {
        const [h, m] = extraSlotTime.split(":").map(Number);
        const extraStart = h * 60 + m;

        extraTimeSummary.textContent =
            formatTime(extraStart) + " – " +
            formatTime(extraStart + selectedTiming().session_minutes);

        extraRow.style.display = "";
    } else {
        extraTimeSummary.textContent = tr("Belum dipilih");
        extraRow.style.display = "none";
    }
}

calculatePrice();
updateExtraSlotSection();

if (document.getElementById("continue-booking")) {
    updateContinueButton();
}
refreshPaymentOnBookingChange();
}

// Collection selection

document.getElementById('published-collections').addEventListener('click', async event => {
    const button = event.target.closest('button.select-button');
    if (!button || !selectableBackdrops.has(button.dataset.deco) || selectionLocked()) return;
    await changeBookingSelection(button.dataset.deco,date.value);
    document.getElementById('booking').scrollIntoView({behavior:'smooth'});
});

// Event listeners

deco.addEventListener("change", async () => {
    await changeBookingSelection(deco.value,date.value);
});
date.addEventListener("change", async () => {
    await changeBookingSelection(deco.value,date.value);
});
function updatePaxOptions() {
  const selected = selectableBackdrops.get(deco.value);
  const max = selected?.max ?? 15;
  const previous = Number(pax.value) || 8;
  pax.replaceChildren();
  for (let n=1;n<=max;n++) {
    pax.add(new Option(n + (bookingLanguage === 'en' ? (n===1?' guest':' guests') : ' orang'),String(n)));
  }
  pax.value = String(Math.min(previous,max));
  renderBookingNotes(selected);
}
function renderBookingNotes(selected) {
  const en = bookingLanguage === 'en';
  const config = selected?.config;
  const validNumber = (value, min) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) >= min;
  const included = validNumber(config?.included_pax, 1) ? Number(config.included_pax) : null;
  const extra = validNumber(config?.extra_pax_price, 0) ? Number(config.extra_pax_price) : null;
  const values = {backdrop_name:selected?.name, max_pax:selected?.max, included_pax:included, extra_pax_price:extra};
  const saved = selected && Object.hasOwn(publicBookingNotes,deco.value) ? publicBookingNotes[deco.value]?.[bookingLanguage] : null;
  let fallback = '';
  if (selected && included !== null && extra !== null) fallback = en ? `Additional charge of RM${extra} per person after ${included} guests.` : `Caj tambahan RM${extra} seorang selepas ${included} orang.`;
  else fallback = en ? 'Additional charges depend on the selected setting.' : 'Caj tambahan mengikut dekorasi yang dipilih.';
  if (selected) fallback += en ? ` ${selected.name}: maximum ${selected.max} guests.` : ` ${selected.name}: maksimum ${selected.max} orang.`;
  const two = selected?.max > 15;
  const twoText = en ? 'Two sessions required above 15 guests.' : 'Dua slot diperlukan melebihi 15 orang.';
  if (two) fallback += ' ' + twoText;
  function resolve(template, defaultText) {
    if (typeof template !== 'string' || !template.trim()) return defaultText;
    let unresolved = false;
    const result = template.replace(/\{([a-z_]+)\}/g, (match,key) => {
      if (!Object.hasOwn(values,key) || values[key] == null) { unresolved = true; return match; }
      return String(values[key]);
    });
    return unresolved ? defaultText : result;
  }
  const caption = resolve(saved?.pax_note, fallback);
  document.getElementById('pax-limit-note').textContent = caption;
  const child = resolve(saved?.children_note, en ? 'Children under 5 years old are not included in the guest count.' : 'Kanak-kanak di bawah umur 5 tahun tidak dikira dalam jumlah orang.');
  document.getElementById('children-policy-note').textContent = child.startsWith('*') ? child : '*' + child;
}
pax.addEventListener("change", () => {
    if(bookingFlowEnabled&&holdClient&&currentHold()?.status==="active"&&!selectionLocked()){
        try{holdClient.state.pax=Number(pax.value);holdClient.save();}
        catch{holdMessage=holdText("Simpanan sesi tidak tersedia.","Session storage unavailable.");}
    }
    updateSummary();if(holdOpsReady)syncHoldUI();
});

// Initialize prototype

// Initialize prototype


console.log("SATWO Studio V0.3 Ready");


// Customer booking navigation

const continueBookingBtn =
    document.getElementById("continue-booking");

const customerStep =
    document.getElementById("customer-step");

const backToBookingBtn =
    document.getElementById("back-to-booking");

function updateContinueButton() {

    const guestCount = Number(pax.value);

    const secondSlotReady =
        hasExtraSlot && !!extraSlotTime;

    const maxGuests =
        Math.min(selectableBackdrops.get(deco.value)?.max ?? 0, secondSlotReady ? Infinity : 15);

    const ready =
        bookingFlowEnabled && (holdMatches() || draftReady()) && !checkoutLocked() &&
        quoteEligible() && !!priceQuote && priceKey === quoteKey() &&
        selectableBackdrops.has(deco.value) &&
        !!deco.value &&
        !!date.value &&
        date.checkValidity() &&
        !!time.value &&
        guestCount > 0 &&
        guestCount <= maxGuests &&
        (!hasExtraSlot || secondSlotReady);

    continueBookingBtn.disabled = !ready;
}

// Slot clicks are provisional. Only an explicit confirmation may start a hold.
function draftReady(){
    return bookingFlowEnabled && !!holdClient && holdOpsReady && !holdClient.storageFailed &&
        !currentHold() && !selectionLocked();
}
function showCustomerStep(){
    if (!holdMatches() || checkoutLocked()) return;
    paymentStep.hidden=true;customerStep.hidden=false;
    customerStep.scrollIntoView({behavior:"smooth",block:"start"});
}
continueBookingBtn.addEventListener("click", () => {
    updateContinueButton();
    if(continueBookingBtn.disabled)return;
    if(holdMatches()){showCustomerStep();return;}
    if(draftReady())openReservationConfirmation();
});

backToBookingBtn.addEventListener("click", () => {
    if(checkoutLocked()||holdBusy||submitting)return;
    paymentStep.hidden = true;
    customerStep.hidden = true;

    document.getElementById("booking")
        .scrollIntoView({
            behavior: "smooth"
        });
});

updatePaxOptions();
generateSlots();
updateSummary();
updateExtraSlotSection();
updateContinueButton();
// Customer form validation

const customerForm = customerStep.querySelector("form");
const paymentBtn = document.getElementById("continue-payment");

const nameInput = customerForm.querySelector('input[type="text"]');
const phoneInput = customerForm.querySelector('input[type="tel"]');
const emailInput = document.getElementById("customer-email");
const WHATSAPP_NOTICE_VERSION = "satwo-wa-booking-v1";
// Preserve the backend notice-version contract and explicit agreement action.
// No consent is inferred from entering a phone number or from payment alone.
// The visible notice offers assisted booking by email for customers declining.
const whatsappNoticeChoice = () => !livePilotRequested && agreeTerms.checked === true ? WHATSAPP_NOTICE_VERSION : null;

function validateCustomerForm() {

    const validName =
        nameInput.value.trim().length >= 2;

    const phone =
        phoneInput.value.replace(/[\s-]/g, "");

    const validPhone = /^01\d{8,9}$/.test(phone.replace(/^\+?60/, "0"));

    const validEmail =
        emailInput.value.trim() !== "" &&
        emailInput.checkValidity();

    paymentBtn.disabled =
        !(validName && validPhone && validEmail);
}

customerForm.addEventListener("input", validateCustomerForm);

customerForm.addEventListener("submit", (event) => {
    event.preventDefault();
});

validateCustomerForm();

// Payment deposit calculation

const paymentStep =
    document.getElementById("payment-step");

const backToCustomerBtn =
    document.getElementById("back-to-customer");



function updatePaymentSummary() {
    voucherApproved = ""; voucherSequence++;
    document.getElementById("voucher-message").textContent = "";

    calculatePrice();

    const slotCount =
        hasExtraSlot && extraSlotTime ? 2 : 1;

    const bookingTotal = priceQuote?.total;
    const deposit = priceQuote?.deposit;
    const balance = priceQuote?.balance;

    document.getElementById("payment-slots")
        .textContent = slotCount + (bookingLanguage === "en" ? (slotCount === 1 ? " session" : " sessions") : " sesi");

    document.getElementById("payment-total")
        .textContent = (bookingTotal == null ? "—" : formatMoney(bookingTotal));

    document.getElementById("payment-deposit")
        .textContent = (deposit == null ? "—" : formatMoney(deposit));

    document.getElementById("payment-balance")
        .textContent = (balance == null ? "—" : formatMoney(balance));
}

paymentBtn.addEventListener("click", () => {

    validateCustomerForm();
    updateContinueButton();

    if (paymentBtn.disabled ||
        continueBookingBtn.disabled || !holdMatches()) return;

    updatePaymentSummary();
    document.getElementById("voucher-message").textContent = "";

    customerStep.hidden = true;
    paymentStep.hidden = false;
    initTurnstile();
    updateDepositButton();
    if (voucherInput.value.trim()) document.getElementById("check-voucher").click();

    paymentStep.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

backToCustomerBtn.addEventListener("click", () => {
    if(checkoutLocked()||holdBusy||submitting)return;
    paymentStep.hidden = true;
    customerStep.hidden = false;

    customerStep.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});
// Refresh payment summary when booking changes


// Terms and Conditions

const termsDialog = document.querySelector("dialog.terms-modal");
const openTermsBtn = document.getElementById("open-terms");
const closeTermsBtn = document.getElementById("close-terms");
const agreeTerms = document.getElementById("agree-terms");
const payDepositBtn = document.getElementById("pay-deposit");
if (livePilotRequested) {
    document.getElementById("whatsapp-consent-notice").hidden = true;
    agreeTerms.removeAttribute("aria-describedby");
}
// A changed recipient requires a fresh agreement.
phoneInput.addEventListener("input", () => {
    agreeTerms.checked = false;
    updateDepositButton();
});


async function loadPublishedTerms() {
    const status = document.getElementById('terms-status');
    try {
        const {data,error} = await supabaseClient.rpc('satwo_get_published_terms');
        const version = Number(data?.version), content = data?.content?.[bookingLanguage];
        if(error || !Number.isSafeInteger(version) || version < 1 || typeof content?.title !== 'string' || !content.title.trim() || typeof content?.body !== 'string' || !content.body.trim()) throw Error('Terms unavailable');
        if(publishedTerms?.version !== version || publishedTerms?.language !== bookingLanguage) agreeTerms.checked = false;
        publishedTerms = {version, language:bookingLanguage};
        document.getElementById('terms-title').textContent = content.title;
        document.querySelector('.terms-content').textContent = content.body;
        document.getElementById('terms-version').textContent = (bookingLanguage==='en'?'Version ':'Versi ')+version;
        status.textContent = ''; agreeTerms.disabled = false;
    } catch {
        publishedTerms = null; agreeTerms.checked = false; agreeTerms.disabled = true;
        status.textContent = bookingLanguage==='en'?'Terms unavailable. Open the terms to retry.':'Terma tidak tersedia. Buka terma untuk cuba semula.';
    }
    updateDepositButton();
}
openTermsBtn.addEventListener("click", async () => {
    if(!publishedTerms) await loadPublishedTerms();
    if(publishedTerms) termsDialog.showModal();
});

closeTermsBtn.addEventListener("click", () => {
    termsDialog.close();
});

function updateDepositButton() {
    payDepositBtn.disabled = !holdMatches() || checkoutLocked() || holdClient.remaining()<120 || !publishedTerms || !agreeTerms.checked || !securityToken || submitting || continueBookingBtn.disabled || (voucherInput.value.trim() !== "" && voucherApproved !== voucherSignature());
}

agreeTerms.addEventListener("change", updateDepositButton);

backToCustomerBtn.addEventListener("click", () => {
    agreeTerms.checked = false;
    updateDepositButton();
});

const voucherInput = document.getElementById("voucher-code");
// Keep voucher optional and visually secondary; preserve existing controls.
const voucherGroup = voucherInput.closest('.form-group');
const paymentSummaryBox = paymentStep.querySelector('.payment-summary');
if (voucherGroup && paymentSummaryBox) {
    const disclosure = document.createElement('details');
    disclosure.style.cssText = 'margin: 14px 0 18px; font-size: 0.9rem;';
    const label = document.createElement('summary');
    label.textContent = tr("Ada kod voucher?");
    label.style.cssText = 'cursor:pointer; color: #62664e; padding: 6px 0;';
    disclosure.append(label);
    paymentSummaryBox.after(disclosure);
    disclosure.append(voucherGroup);
    voucherGroup.style.marginTop = '10px';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = tr("Buang voucher");
    remove.style.cssText = 'background:none;border:0;text-decoration:underline;cursor:pointer;color:#62664e;padding:6px 0;';
    voucherGroup.append(remove);
    remove.addEventListener('click', () => {
        voucherInput.value = '';
        voucherInput.dispatchEvent(new Event('input', {bubbles:true}));
        disclosure.open = false;
    });
    voucherInput.addEventListener('input', () => { if (voucherInput.value.trim()) disclosure.open = true; });
}
let voucherApproved = "", voucherSequence = 0;
function voucherSignature() { return JSON.stringify([voucherInput.value.trim().toUpperCase(),deco.value,date.value,time.value,hasExtraSlot,extraSlotTime,pax.value]); }
let securityToken = "", submitting = false, widgetId = null;
const checkoutMessage = document.getElementById("checkout-message");
// Match Turnstile's documented minimum widths; compact uses a taller, narrow widget.
function chooseTurnstileSize(host) {
    const size=host.clientWidth<300 || window.matchMedia("(max-width: 480px)").matches
        ? "compact" : "flexible";
    host.dataset.turnstileSize=size;
    return size;
}
function initTurnstile() {
    if (widgetId !== null) return;
    if (!window.turnstile) { checkoutMessage.textContent = tr("Pengesahan sedang dimuatkan. Sila cuba semula jika tidak muncul."); setTimeout(() => { if (!paymentStep.hidden && window.turnstile) initTurnstile(); }, 1500); return; }
    const host=document.getElementById("turnstile-widget");
    widgetId = window.turnstile.render(host, {
        sitekey: "0x4AAAAAAGdlSQzwEhPiJvlj", action: "booking",
        size:chooseTurnstileSize(host), theme:"light",
        callback: token => {securityToken = token; updateDepositButton();},
        "expired-callback": () => {securityToken = ""; updateDepositButton();},
        "error-callback": () => {securityToken = ""; updateDepositButton();}
    });
}
updateDepositButton();
// Read-only server voucher preview; booking remains authoritative.
voucherInput.addEventListener("input", () => { lastBookingSignature = voucherSignature(); updatePaymentSummary(); updateDepositButton(); });
let lastBookingSignature = voucherSignature();
refreshPaymentOnBookingChange = () => {
    const current = voucherSignature();
    if (current === lastBookingSignature) return;
    lastBookingSignature = current;
    if(checkoutLocked()) return;
    agreeTerms.checked = false;
    updatePaymentSummary();
    updateDepositButton();
    if (!paymentStep.hidden) {
        paymentStep.hidden = true;
        customerStep.hidden = true;
    }
};
document.getElementById("check-voucher").onclick = async () => {
    updatePaymentSummary(); updateDepositButton();
    const message = document.getElementById("voucher-message");
    const code = voucherInput.value.trim().toUpperCase();
    if (!code) {message.textContent = tr("Tiada voucher dipilih."); return;}
    const signature = voucherSignature(), seq = ++voucherSequence;
    message.closest("details")?.setAttribute("open", "");
    message.textContent = tr("Sedang menyemak...");
    try {
        const {data,error} = await supabaseClient.rpc("preview_booking_voucher", {p_code:code,p_deco:deco.value.toLowerCase(),p_date:date.value,p_pax:Number(pax.value),p_slot_count:hasExtraSlot && extraSlotTime ? 2 : 1});
        if (seq !== voucherSequence || signature !== voucherSignature()) return;
        if (error || data?.valid !== true) {message.textContent = (bookingLanguage === "en" ? tr("Voucher belum dapat disahkan.") : data?.message || tr("Voucher belum dapat disahkan.")); return;}
        for (const [id,amount] of [["payment-total",data.total_amount],["payment-deposit",data.deposit_amount],["payment-balance",data.balance_after_deposit]]) document.getElementById(id).textContent = formatMoney(Number(amount));
        voucherApproved = signature;
        message.textContent = tr("Voucher sah. Harga asal: ") + formatMoney(Number(data.subtotal)) + tr(" · Diskaun: ") + formatMoney(Number(data.discount_amount));
        updateDepositButton();
    } catch {if (seq === voucherSequence) message.textContent = tr("Semakan voucher terganggu.");}
};
payDepositBtn.addEventListener("click", async () => {
    validateCustomerForm();updateContinueButton();
    if(payDepositBtn.disabled||submitting||!holdMatches()||checkoutLocked()||!publishedTerms||!securityToken||paymentBtn.disabled||!agreeTerms.checked) return;
    const approvedKey=quoteKey(), approvedSignature=voucherSignature(), token=securityToken;
    const amounts=["payment-total","payment-deposit","payment-balance"].map(id=>document.getElementById(id).textContent);
    const approved=amounts.map(v=>/^RM\d+\.\d{2}$/.test(v)?Math.round(Number(v.slice(2))*100):NaN);
    const payload={customer_name:nameInput.value.trim(),phone:phoneInput.value,email:emailInput.value.trim(),notes:document.getElementById("customer-note").value,voucher_code:voucherInput.value.trim().toUpperCase(),pax:Number(pax.value),terms_accepted:true,terms_version:publishedTerms.version,terms_language:publishedTerms.language,whatsapp_opt_in_version:whatsappNoticeChoice()};
    submitting=true;syncHoldUI();updateDepositButton();backToCustomerBtn.disabled=true;
    checkoutMessage.textContent=tr("Sedang menyediakan pembayaran. Jangan tutup halaman.");
    try{
        const fresh=await fetchQuote();
        if(approvedKey!==quoteKey()||approvedSignature!==voucherSignature()||!priceQuote||JSON.stringify(fresh)!==JSON.stringify(priceQuote)||!holdMatches()||!agreeTerms.checked||token!==securityToken||payload.customer_name!==nameInput.value.trim()||payload.phone!==phoneInput.value||payload.email!==emailInput.value.trim()||payload.notes!==document.getElementById("customer-note").value||payload.terms_version!==publishedTerms?.version||payload.terms_language!==publishedTerms?.language||payload.whatsapp_opt_in_version!==whatsappNoticeChoice()){
            priceKey="";calculatePrice();agreeTerms.checked=false;
            checkoutMessage.textContent=holdText("Maklumat berubah. Semak semula tempahan.","Details changed. Review your booking again.");return;
        }
        if(payload.voucher_code){
            const {data,error}=await supabaseClient.rpc("preview_booking_voucher",{p_code:payload.voucher_code,p_deco:deco.value.toLowerCase(),p_date:date.value,p_pax:payload.pax,p_slot_count:hasExtraSlot?2:1});
            if(error||data?.valid!==true||!SatwoReservation.approvedMatch(data,approved)||voucherSignature()!==approvedSignature||!holdMatches()){
                agreeTerms.checked=false;voucherApproved="";checkoutMessage.textContent=holdText("Harga voucher perlu disemak semula.","Voucher price must be reviewed again.");return;
            }
        }
        holdClient.setCheckout(payload,approved);
        await processCheckout(token);
    }catch{
        checkoutMessage.textContent=holdText("Sambungan terganggu. Semak status pembayaran sebelum mencuba lagi.","Connection interrupted. Check payment status before trying again.");
    }finally{
        submitting=false;securityToken="";if(widgetId!==null)try{window.turnstile.reset(widgetId);}catch{}
        syncHoldUI();updateDepositButton();
    }
});

async function loadFooterContacts(){
 const {data,error}=await supabaseClient.rpc('satwo_get_footer_contacts');if(error||!data)return;
 const icons={whatsapp:'<path d="M20 11.5a8 8 0 0 1-12 7L4 20l1.2-4A8 8 0 1 1 20 11.5Z"/><path d="M9 8c-2 2 3 7 5 6l1-1-2-1-1 1-2-2 1-1-1-2Z"/>',location:'<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".7"/>',facebook:'<path d="M14 21v-8h3l.5-4H14V7c0-1 .5-2 2-2h2V2h-3c-3 0-5 2-5 5v2H7v4h3v8"/>',tiktok:'<path d="M14 3v13a5 5 0 1 1-5-5v3a2 2 0 1 0 2 2V3h3c1 3 3 4 6 4v3c-2 0-4-1-6-2"/>'};
 const safe=v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}};
 let phone=String(data.whatsapp_number||'').replace(/[\s()+-]/g,'');if(phone.startsWith('0'))phone='60'+phone.slice(1);
 const items=[['whatsapp',/^\d{8,15}$/.test(phone)?'https://wa.me/'+phone:null,bookingLanguage==='en'?'WhatsApp Us':'WhatsApp Kami'],['location',safe(data.google_maps_url),bookingLanguage==='en'?'Studio Location':'Lokasi Studio'],['instagram',safe(data.instagram_url),'Instagram'],['facebook',safe(data.facebook_url),'Facebook'],['tiktok',safe(data.tiktok_url),'TikTok']];
 for(const [key,url,label] of items){if(!url||data['show_'+key]==='false')continue;const group=document.getElementById(key==='whatsapp'||key==='location'?'footer-contact':'footer-social');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',label);a.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>';if(group.id==='footer-contact')a.append(document.createTextNode(label));group.append(a);group.hidden=false;}
}

// Reservation integration for both modes. The backend controls access.
const holdPanel=document.getElementById("reservation-panel");
const holdStatus=document.getElementById("reservation-status");
const holdCountdown=document.getElementById("reservation-countdown");
const holdRetry=document.getElementById("reservation-retry");
const holdRelease=document.getElementById("reservation-release");
let appliedDeco="",appliedDate="",recoveringExpiry=false;
function setHoldMessage(ms,en){holdMessage=holdText(ms,en);}
function syncHoldUI(){
    if(!bookingFlowEnabled){holdPanel.hidden=true;return;}
    const hold=currentHold(),pending=holdClient?.state.pending,intent=holdClient?.state.intent,uncertain=holdClient?.state.uncertain,locked=checkoutLocked();
    const busy=holdBusy||submitting;
    const blocked=selectionLocked()||busy||!holdClient||holdClient.storageFailed;
    const remain=holdClient?.remaining()||0;
    const active=hold?.status==="active"&&holdClient?.clockVerified;
    const timed=holdClient?.clockVerified&&["active","converted"].includes(hold?.status);
    holdPanel.hidden=!(busy||hold||pending||intent||holdMessage||locked||!holdClient||holdClient?.storageFailed);
    const statusMessage=holdMessage||(
        busy?holdText("Sedang menyemak tempahan slot…","Checking your reservation…"):
        locked?holdText("Semak tempahan asal. Jangan buat bayaran kedua.","Check your original booking. Do not pay twice."):
        (pending||intent)?holdText("Pilihan slot belum disahkan sepenuhnya. Semak semula permintaan asal.","Session selection is not fully confirmed. Retry the original request."):
        active?holdText("Slot ditempah sementara","Session temporarily reserved"):
        holdText("Sila pilih slot.","Select a session."));
    if(holdStatus.textContent!==statusMessage)holdStatus.textContent=statusMessage;
    holdCountdown.hidden=!timed;
    const text=String(Math.floor(remain/60)).padStart(2,"0")+":"+String(remain%60).padStart(2,"0");
    if(holdCountdown.textContent!==text) holdCountdown.textContent=text;
    holdCountdown.classList.toggle("reservation-urgent",remain<120);
    if(active&&!locked&&!busy&&remain<120&&!holdMessage)holdStatus.textContent=holdText("Masa untuk pembayaran hampir tamat.","Not enough time to begin payment.");
    holdRetry.hidden=!(locked||pending||intent||uncertain||(hold&&!holdClient.clockVerified));
    holdRetry.disabled=busy||!holdOpsReady||!holdClient||holdClient.storageFailed;
    holdRetry.textContent=locked?holdText("Semak / sambung pembayaran","Check / resume payment"):holdText("Semak semula","Retry verification");
    holdRelease.hidden=!hold||locked||intent||uncertain||!holdClient?.clockVerified||hold.status!=="active";
    holdRelease.disabled=busy||!holdOpsReady||!holdClient||holdClient.storageFailed;
    holdRelease.textContent=holdText("Lepaskan slot","Release session");
    deco.disabled=blocked;date.readOnly=blocked;pax.disabled=blocked;
    for(const el of document.querySelectorAll(".slot-button,.select-button,#add-slot-btn,#edit-first-slot"))el.disabled=blocked;
    backToBookingBtn.disabled=busy||locked;backToCustomerBtn.disabled=busy||locked;
    for(const el of [nameInput,phoneInput,emailInput,document.getElementById("customer-note"),voucherInput])el.readOnly=busy||locked;
    document.getElementById("check-voucher").disabled=busy||locked;
    agreeTerms.disabled=busy||locked||!publishedTerms;
    updateContinueButton();updateDepositButton();
}
function rememberSelection(){
    appliedDeco=deco.value;appliedDate=date.value;
}
function restoreSelection(){
    deco.value=appliedDeco;date.value=appliedDate;
}
function resetUnreserved(){
    time.value="";resetExtraSlot();expandFirstSlot();
    agreeTerms.checked=false;customerStep.hidden=true;paymentStep.hidden=true;
    updateSummary();
}
async function runHoldTask(work){
    if(holdBusy||submitting||!holdOpsReady||!holdClient||holdClient.storageFailed)return;
    holdBusy=true;holdMessage="";syncHoldUI();
    try{await work();}
    catch{
        setHoldMessage("Tempahan slot belum dapat disahkan. Semak semula atau pilih slot selepas status disahkan.","Your reservation could not be verified. Retry or choose a session once its status is confirmed.");
        if(!currentHold()&&!holdClient.state.pending&&!holdClient.state.intent)try{resetUnreserved();await generateSlots();}catch{}
    }finally{
        holdBusy=false;syncHoldUI();updateSummary();
    }
}
async function displayActiveHold(){
    const hold=currentHold();
    if(!hold||hold.status!=="active")return;
    const first=hold.slots[0];
    if(!selectableBackdrops.has(first.deco))throw Error("SETTING_UNAVAILABLE");
    deco.value=first.deco;date.value=first.booking_date;time.value=first.slot_time;
    updatePaxOptions();
    if(holdClient.state.pax && Number(holdClient.state.pax)<=Number(selectableBackdrops.get(first.deco)?.max))pax.value=String(holdClient.state.pax);
    rememberSelection();
    resetExtraSlot();
    if(hold.slots[1]){
        hasExtraSlot=true;extraSlotTime=hold.slots[1].slot_time;extraSlotContainer.hidden=false;
        addSlotBtn.textContent=tr("− Buang Slot Tambahan");collapseFirstSlot();
    }
    await generateSlots();
    updateSummary();
}
async function reservationCaptcha(){
    const dialog=document.getElementById("reservation-captcha-dialog");
    const box=document.getElementById("reservation-captcha");
    const cancel=document.getElementById("reservation-captcha-cancel");
    const previousFocus=document.activeElement;
    document.getElementById("reservation-captcha-title").textContent=holdText("Pengesahan keselamatan","Security verification");
    document.getElementById("reservation-captcha-copy").textContent=holdText(
        "Lengkapkan pengesahan di bawah untuk meneruskan tempahan.",
        "Complete the verification below to continue your booking.");
    cancel.textContent=holdText("Kembali","Go back");
    box.replaceChildren();
    box.hidden=false;
    let renderId=null, cancelled=false, finishActive=null;
    const cancelVerification=()=>{cancelled=true;finishActive?.("CAPTCHA_CANCELLED");};
    const escapeVerification=event=>{event.preventDefault();cancelVerification();};
    cancel.addEventListener("click",cancelVerification);
    dialog.addEventListener("cancel",escapeVerification);
    try{
        if(!dialog.open)dialog.showModal();
        // Measure the visible dialog; don't size or restyle the provider's iframe.
        const size=chooseTurnstileSize(box);
        for(let i=0;i<40&&!window.turnstile&&!cancelled;i++)await new Promise(r=>setTimeout(r,250));
        if(cancelled)throw Error("CAPTCHA_CANCELLED");
        if(!window.turnstile)throw Error("CAPTCHA_UNAVAILABLE");
        return await new Promise((resolve,reject)=>{
            let finished=false, timeout;
            const finish=(err,token)=>{
                if(finished)return;
                finished=true;clearTimeout(timeout);
                err?reject(Error(err)):resolve(token);
            };
            finishActive=finish;
            timeout=setTimeout(()=>finish("CAPTCHA_TIMEOUT"),120000);
            try {renderId=window.turnstile.render(box,{
                sitekey:"0x4AAAAAAGdlSQzwEhPiJvlj",action:"reservation",
                size,theme:"light",
                callback:token=>typeof token==="string"&&token.length>0?finish(null,token):finish("CAPTCHA_FAILED"),
                "expired-callback":()=>finish("CAPTCHA_EXPIRED"),
                "error-callback":()=>finish("CAPTCHA_FAILED"),
                "timeout-callback":()=>finish("CAPTCHA_TIMEOUT")
            });}catch{finish("CAPTCHA_UNAVAILABLE");}
        });
    }finally{
        finishActive=null;
        cancel.removeEventListener("click",cancelVerification);
        dialog.removeEventListener("cancel",escapeVerification);
        if(renderId!==null)try{window.turnstile.remove(renderId);}catch{}
        box.hidden=true;box.replaceChildren();delete box.dataset.turnstileSize;
        if(dialog.open)dialog.close();
        if(previousFocus instanceof HTMLElement && previousFocus.isConnected && !previousFocus.disabled)
            try{previousFocus.focus({preventScroll:true});}catch{}
    }
}
async function createHold(slot){
    const keepPax=Number(pax.value);
    setHoldMessage("Sila lengkapkan pengesahan untuk menempah slot.","Complete verification to reserve the session.");syncHoldUI();
    const token=await reservationCaptcha();
    setHoldMessage("Sedang menempah slot…","Reserving session…");syncHoldUI();
    const hold=await holdClient.create(slot,token);
    if(hold.status!=="active"||holdClient.remaining()<=0){
        if(["released","expired"].includes(hold.status)){holdClient.clear();resetUnreserved();await generateSlots();}
        setHoldMessage("Tempahan slot asal telah tamat. Sila pilih semula.","The original reservation expired. Choose another session.");return;
    }
    holdClient.state.pax=keepPax;holdClient.save();
    holdMessage="";
    await displayActiveHold();
}
function markDraftPrimary(slot){
    if(slot.deco!==deco.value||slot.booking_date!==date.value)return false;
    const buttons=[...timeSlots.querySelectorAll(".slot-button")];
    if(!buttons.some(b=>b.dataset.time===slot.slot_time))return false;
    if(time.value===slot.slot_time)return true;
    time.value=slot.slot_time;
    extraSlotTime="";
    for(const b of buttons){
        const active=b.dataset.time===slot.slot_time;
        b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));
    }
    if(hasExtraSlot)generateExtraTimeSlots();
    holdMessage="";
    updateSummary();syncHoldUI();
    return true;
}
async function selectPrimary(slot){
    if(selectionLocked()||!holdClient||holdClient.storageFailed)return;
    if(SatwoReservation.sameSlot(currentHold()?.slots[0],slot)&&currentHold()?.status==="active")return;
    if(!currentHold()){markDraftPrimary(slot);return;}
    // Changing the first slot releases the old reservation, but the replacement
    // is a draft again. Never silently start a new timer.
    await runHoldTask(async()=>{
        await holdClient.release();
        resetUnreserved();await generateSlots();
        if(!markDraftPrimary(slot))setHoldMessage("Slot ini tidak lagi tersedia. Sila pilih masa lain.","This session is no longer available. Choose another time.");
    });
}
async function changeBookingSelection(nextDeco,nextDate){
    if(!bookingFlowEnabled){
        resetExtraSlot();deco.value=nextDeco;date.value=nextDate;updatePaxOptions();rememberSelection();await generateSlots();return;
    }
    if(selectionLocked()||!holdClient){restoreSelection();return;}
    if(nextDeco===appliedDeco&&nextDate===appliedDate)return;
    if(!currentHold()){
        holdMessage="";
        resetUnreserved();
        deco.value=nextDeco;date.value=nextDate;rememberSelection();updatePaxOptions();
        await generateSlots();syncHoldUI();
        return;
    }
    restoreSelection();
    await runHoldTask(async()=>{
        await holdClient.release();
        resetUnreserved();
        deco.value=nextDeco;date.value=nextDate;rememberSelection();updatePaxOptions();await generateSlots();
    });
}
async function verifyHeldState(){
    const h=await holdClient.get();
    if(["released","expired"].includes(h.status)&&!checkoutLocked()){
        holdClient.clear();resetUnreserved();await generateSlots();
        setHoldMessage("Tempahan slot telah tamat atau dilepaskan. Sila pilih semula.","Reservation expired or released. Choose another session.");
    }else if(h.status==="active"){await displayActiveHold();holdMessage="";}
    else if(h.status==="converted"){
        if(checkoutLocked())showCheckoutRecovery();
        else setHoldMessage("Tempahan telah ditukar kepada booking. Hubungi studio untuk semakan.","Reservation already converted. Contact the studio for verification.");
    }
    return h;
}
async function mutateExtra(slotTime){
    if(selectionLocked()||!currentHold()||currentHold().status!=="active")return;
    if(slotTime&&currentHold().slots[1]?.slot_time===slotTime)return;
    const slot=slotTime?{deco:deco.value,booking_date:date.value,slot_time:slotTime}:null;
    await runHoldTask(async()=>{
        try{
            if(currentHold().slots.length===2)await holdClient.change("remove");
            if(slot)await holdClient.change("add",slot);
            await displayActiveHold();
            holdMessage="";
        }catch{
            try{await verifyHeldState();setHoldMessage("Slot tambahan tidak dapat disahkan. Semak pilihan slot yang masih ditempah.","Additional session not confirmed. Review the sessions still reserved.");}
            catch{throw Error("RESERVATION_CHANGE_UNVERIFIED");}
        }
    });
}
function showCheckoutRecovery(){
    if(!checkoutLocked())return;
    const original=holdClient.state.checkout;
    customerStep.hidden=true;paymentStep.hidden=false;
    for(const [i,id] of ["payment-total","payment-deposit","payment-balance"].entries())document.getElementById(id).textContent=formatMoney(original.approved[i]/100);
    document.getElementById("payment-slots").textContent=String(currentHold()?.slots.length||1)+holdText(" sesi"," session(s)");
    setHoldMessage("Semak tempahan asal. Jangan buat bayaran kedua.","Check your original booking. Do not pay twice.");
    checkoutMessage.textContent=holdText("Lengkapkan pengesahan jika diperlukan, kemudian tekan Semak / sambung pembayaran.","Complete verification if needed, then select Check / resume payment.");
    initTurnstile();syncHoldUI();
}
// A known checkout with no verified time left must check the original booking,
// never start a new payment or discard the saved checkout based on the clock alone.
function openOriginalConfirmation(){
    const token=holdClient?.state.checkout?.confirmation_token;
    if(!/^[0-9a-f]{64}$/.test(token||""))return false;
    sessionStorage.setItem("satwo_confirmation_token",token);
    window.location.assign("confirmation.html");
    return true;
}
async function processCheckout(token){
    const result=await holdClient.pay(token);
    if(result.success!==true){
        if(["booking_inactive","checkout_expired","RESERVATION_INACTIVE_VERIFIED"].includes(result.code)&&openOriginalConfirmation())return;
        if(result.code==="RESERVATION_INACTIVE_VERIFIED"){
            holdClient.clear();resetUnreserved();await generateSlots();
            setHoldMessage("Reservation asal telah tamat tanpa ditukar kepada booking. Sila pilih slot semula.","The original reservation expired without conversion. Select another session.");
            return;
        }
        if(result.code==="RESERVATION_TIME_INSUFFICIENT_VERIFIED"){
            holdClient.state.checkout=null;holdClient.save();
            agreeTerms.checked=false;
            setHoldMessage("Masa untuk pembayaran tidak mencukupi. Lepaskan slot atau tunggu sehingga tamat.","Not enough time to start payment. Release the session or wait for expiry.");
            checkoutMessage.textContent=holdMessage;return;
        }
        if(["TERMS_VERSION_CHANGED","TERMS_REQUIRED"].includes(result.code)){
            // Clear the previous checkout only after confirming conversion did not occur.
            const h=await holdClient.get();
            if(h.status==="active"){
                const original=holdClient.state.checkout.payload;
                holdClient.state.checkout=null;holdClient.save();
                await displayActiveHold();nameInput.value=original.customer_name;phoneInput.value=original.phone;emailInput.value=original.email;
                document.getElementById("customer-note").value=original.notes;voucherInput.value=original.voucher_code;
                customerStep.hidden=false;paymentStep.hidden=true;validateCustomerForm();
                agreeTerms.checked=false;publishedTerms=null;await loadPublishedTerms();
                checkoutMessage.textContent=holdText("Terma dikemas kini. Sila semak dan bersetuju semula.","Terms updated. Review and agree again.");
                if(publishedTerms)termsDialog.showModal();
                holdMessage="";return;
            }
        }
        const review=["PAYMENT_REVIEW_REQUIRED","payment_review_required","await_payment_verification","booking_inactive","checkout_expired","insufficient_checkout_time","INSUFFICIENT_CHECKOUT_TIME","CONFIRMATION_UNAVAILABLE","PAYMENT_VERIFICATION_PENDING"].includes(result.code);
        setHoldMessage(review?"Status pembayaran belum muktamad. Jangan bayar lagi; semak status atau hubungi studio.":"Tempahan asal masih disimpan. Semak / sambung pembayaran.",review?"Payment status is not final. Do not pay again; check status or contact the studio.":"Original booking retained. Check / resume payment.");
        checkoutMessage.textContent=result.code==="TURNSTILE_FAILED"?holdText("Lengkapkan pengesahan baharu, kemudian tekan Semak / sambung pembayaran.","Complete a new verification, then select Check / resume payment."):holdMessage;
        return;
    }
    holdClient.state.checkout.confirmation_token=result.confirmation_token;
    holdClient.save();
    sessionStorage.setItem("satwo_confirmation_token",result.confirmation_token);
    if(result.payment_status==="paid"){
        checkoutMessage.textContent=holdText("Pembayaran telah disahkan.","Payment confirmed.");
        window.location.assign("confirmation.html");return;
    }
    checkoutMessage.textContent=tr("Sedang membawa anda ke pembayaran FPX. Jika tidak dialihkan, tekan pautan di bawah.");
    const link=document.createElement("a");link.href=result.checkout_url;link.className="primary-button";link.textContent=tr("Teruskan ke CHIP");
    checkoutMessage.append(document.createElement("br"),link);
    window.location.assign(result.checkout_url);
}
holdRetry.addEventListener("click",async()=>{
    if(!holdClient||holdBusy||submitting)return;
    if(checkoutLocked()){
        if((!holdClient.clockVerified||holdClient.remaining()<=0)&&openOriginalConfirmation())return;
        showCheckoutRecovery();submitting=true;syncHoldUI();checkoutMessage.textContent=tr("Sedang menyediakan pembayaran. Jangan tutup halaman.");
        try{await processCheckout(securityToken);}
        catch{setHoldMessage("Semakan belum selesai. Jangan bayar sekali lagi. Hubungi studio jika masalah berterusan.","Verification incomplete. Do not pay again. Contact the studio if the issue persists.");checkoutMessage.textContent=holdMessage;}
        finally{submitting=false;securityToken="";if(widgetId!==null)try{window.turnstile.reset(widgetId);}catch{}syncHoldUI();}
        return;
    }
    const recoveringSelection=!!holdClient.state.intent;
    await runHoldTask(async()=>{
        if(holdClient.state.intent)await reserveConfirmedSelection(holdClient.state.intent);
        else if(holdClient.state.pending)await createHold(holdClient.state.pending.slot);
        else if(currentHold())await verifyHeldState();
    });
    if(recoveringSelection&&holdMatches())showCustomerStep();
});
holdRelease.addEventListener("click",()=>{
    if(selectionLocked())return;
    void runHoldTask(async()=>{
        await holdClient.release();resetUnreserved();await generateSlots();
        setHoldMessage("Slot dilepaskan. Sila pilih slot baharu.","Session released. Select another session.");
    });
});
async function expireHold(){
    if(recoveringExpiry||holdBusy||submitting||checkoutLocked()||!holdClient||!currentHold()||currentHold().status!=="active"||!holdClient.clockVerified||holdClient.remaining()>0)return;
    recoveringExpiry=true;
    try{await runHoldTask(async()=>{
        await holdClient.release();resetUnreserved();await generateSlots();
        setHoldMessage("Masa tempahan tamat. Sila pilih slot semula.","Reservation expired. Please select another session.");
    });}finally{recoveringExpiry=false;}
}
async function restoreReservation(){
    holdOpsReady=true;rememberSelection();
    if(!bookingFlowEnabled)return;
    if(!holdClient||holdClient.storageFailed){
        setHoldMessage("Simpanan sesi tidak tersedia. Tempahan disekat demi keselamatan.","Session storage is unavailable. Booking is blocked for safety.");syncHoldUI();return;
    }
    if(checkoutLocked()){
        try{await holdClient.get();}catch{}
        showCheckoutRecovery();return;
    }
    if(holdClient.state.intent){
        const intent=holdClient.state.intent;
        // Do not start or extend a confirmed request automatically after refresh.
        // A retry must recover the same request/selected group.
        if(currentHold()){
            try{await holdClient.get();}catch{}
        }
        const first=intent.primary;
        if(selectableBackdrops.has(first.deco)){
            deco.value=first.deco;date.value=first.booking_date;rememberSelection();updatePaxOptions();
            await generateSlots();
        }
        setHoldMessage("Pilihan slot asal belum disahkan sepenuhnya. Tekan Semak semula.","Original session selection is not fully confirmed. Select Retry verification.");
    }else if(holdClient.state.pending){
        const slot=holdClient.state.pending.slot;
        if(selectableBackdrops.has(slot.deco)){deco.value=slot.deco;date.value=slot.booking_date;rememberSelection();updatePaxOptions();await generateSlots();}
        setHoldMessage("Permintaan slot asal belum disahkan. Tekan Semak semula.","Original reservation request is unverified. Select Retry verification.");
    }else if(currentHold()){
        await runHoldTask(verifyHeldState);
    }
    syncHoldUI();
}
// Reservation consent dialog: original sa'two theme, with the final draft summary.
const reservationDialog=document.getElementById("reservation-confirm-dialog");
const reservationConfirm=document.getElementById("reservation-confirm-yes");
const reservationCancel=document.getElementById("reservation-confirm-no");
let confirmationDraft=null;
function chosenSelection(){
    const first={deco:deco.value,booking_date:date.value,slot_time:time.value};
    return {primary:first,extra:hasExtraSlot&&extraSlotTime?{...first,slot_time:extraSlotTime}:null,pax:Number(pax.value)};
}
function openReservationConfirmation(){
    if(!draftReady()||!quoteEligible()||!priceQuote||priceKey!==quoteKey())return;
    const selection=chosenSelection();
    if(!SatwoReservation.validSelection(selection))return;
    confirmationDraft={selection,key:quoteKey(),total:priceQuote.total};
    const popupCopy=reservationPopupText();
    document.getElementById("reservation-confirm-title").textContent=popupCopy.heading;
    document.getElementById("reservation-confirm-copy").textContent=popupCopy.description;
    document.getElementById("reservation-confirm-setting").textContent=selectableBackdrops.get(deco.value).name+" · "+formatDate(date.value);
    const items=[selection.primary,...(selection.extra?[selection.extra]:[])];
    const times=items.map(slot=>{const [h,m]=slot.slot_time.split(":").map(Number);const start=h*60+m;return formatTime(start)+" – "+formatTime(start+selectedTiming().session_minutes);});
    document.getElementById("reservation-confirm-times").textContent=times.join("  /  ");
    document.getElementById("reservation-confirm-guests").textContent=holdText(selection.pax+" orang",selection.pax+" guests");
    document.getElementById("reservation-confirm-total").textContent=formatMoney(priceQuote.total);
    document.getElementById("reservation-confirm-total-label").textContent=holdText("Jumlah anggaran","Estimated total");
    reservationConfirm.textContent=holdText("Sahkan & teruskan","Confirm & continue");
    reservationCancel.textContent=holdText("Semak semula","Review selection");
    if(!reservationDialog.open)reservationDialog.showModal();
}
reservationCancel.addEventListener("click",()=>{confirmationDraft=null;reservationDialog.close();});
reservationDialog.addEventListener("cancel",()=>{confirmationDraft=null;});
async function reserveConfirmedSelection(selection){
    const result=await holdClient.reserveSelection(selection,async()=>{
        setHoldMessage("Sila lengkapkan pengesahan untuk menempah pilihan slot.","Complete verification to reserve your selected sessions.");syncHoldUI();
        const token=await reservationCaptcha();
        setHoldMessage("Sedang mengesahkan pilihan slot…","Confirming your selected sessions…");syncHoldUI();
        return token;
    });
    if(result.status!=="active"){
        resetUnreserved();await generateSlots();
        setHoldMessage("Pilihan slot tidak dapat disimpan sepenuhnya. Slot sementara telah dilepaskan atau tamat. Sila pilih masa semula.","The full selection could not be reserved. Temporary sessions were released or expired. Select a time again.");return;
    }
    holdMessage="";
    await displayActiveHold();
}
reservationConfirm.addEventListener("click",async()=>{
    const draft=confirmationDraft;
    confirmationDraft=null;reservationDialog.close();
    if(!draft||!draftReady()||!quoteEligible()||priceKey!==draft.key||quoteKey()!==draft.key||priceQuote?.total!==draft.total){
        setHoldMessage("Pilihan atau harga berubah. Sila semak semula sebelum meneruskan.","The selection or price changed. Please review before continuing.");syncHoldUI();return;
    }
    await runHoldTask(()=>reserveConfirmedSelection(draft.selection));
    if(holdMatches())showCustomerStep();
});
if(bookingFlowEnabled){
    // Block interaction until published configuration/collections are loaded and saved state is checked.
    syncHoldUI();
    Promise.allSettled([initialPresentation,initialConfig]).then(restoreReservation);
    setInterval(()=>{syncHoldUI();if(!holdClient?.state.uncertain)void expireHold();},1000);
    document.addEventListener("visibilitychange",()=>{
        if(document.visibilityState==="visible"&&holdOpsReady&&!selectionLocked()&&currentHold()?.status==="active")void runHoldTask(verifyHeldState);
    });
}else holdOpsReady=true;
