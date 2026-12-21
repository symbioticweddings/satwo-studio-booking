(() => {
 const shell=document.querySelector('.shell'), aside=shell?.querySelector('aside');
 if(!aside)return;
 const nav=aside.querySelector('nav');
 const bar=document.createElement('div');bar.className='sat-mobile-bar';bar.setAttribute('role','navigation');bar.setAttribute('aria-label','Mobile navigation');
 const items=[];
 for(const [page,ms,en] of [[0,'Utama','Home'],[1,'Tempahan','Booking'],[2,'Jadual','Schedule']]){
 const source=nav.querySelector(`[data-page="${page}"]`);if(!source)continue;
 const b=document.createElement('button');b.type='button';b.append(source.querySelector('svg').cloneNode(true));const label=document.createElement('span');b.append(label);bar.append(b);items.push({source,b,label,ms,en});
 b.addEventListener('click',()=>{if(source.hidden||source.disabled||source.style.display==='none')return;close();source.click();});
 }
 const menu=document.createElement('button');menu.type='button';menu.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Menu</span>';menu.setAttribute('aria-expanded','false');bar.append(menu);shell.append(bar);
 function close(){shell.classList.remove('sat-menu-open');menu.setAttribute('aria-expanded','false');}
 menu.addEventListener('click',()=>{const open=shell.classList.toggle('sat-menu-open');menu.setAttribute('aria-expanded',String(open));});
 nav.addEventListener('click',e=>{if(e.target.closest('button.nav'))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 function sync(){const en=document.documentElement.lang==='en'||nav.querySelector('[data-page="1"]').textContent.trim()==='Bookings';for(const {source,b,label,ms,en:english} of items){b.hidden=source.hidden||source.style.display==='none';b.disabled=source.disabled;label.textContent=en?english:ms;b.setAttribute('aria-pressed',source.getAttribute('aria-pressed')==='true'?'true':'false');}if(!document.body.classList.contains('dashboard'))close();}
 new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['hidden','style','disabled','aria-pressed']});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});sync();
})();
