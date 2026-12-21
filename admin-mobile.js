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
 nav.addEventListener('click',e=>{if(e.target.closest('button.nav')&&shell.classList.contains('sat-menu-open')){const target=e.target.closest('button.nav');if(target.getAttribute('aria-pressed')==='true')close();else {const observer=new MutationObserver(()=>{if(target.getAttribute('aria-pressed')==='true'){observer.disconnect();close();}});observer.observe(target,{attributes:true,attributeFilter:['aria-pressed']});setTimeout(()=>observer.disconnect(),5000);}}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
 // Mobile back navigation: keep one browser history guard and an in-app route stack.
 const mobile=matchMedia('(max-width:760px)');
 const back=document.createElement('button');back.type='button';back.className='sat-mobile-back';back.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg><span></span>';shell.querySelector('article').prepend(back);
 let routes=[],last=null,restoring=null,guard=false;
 const active=()=>document.body.classList.contains('dashboard')&&mobile.matches;
 const current=()=>({page:nav.querySelector('[aria-pressed="true"]')?.dataset.page||'0',menu:shell.classList.contains('sat-menu-open')});
 const same=(a,b)=>a&&b&&a.page===b.page&&a.menu===b.menu;
 function arm(){if(history.state?.satMobileGuard){guard=true;return;}history.pushState({...history.state,satMobileGuard:true},'');guard=true;}
 function track(){if(!active()){routes=[];last=null;restoring=null;back.hidden=true;return;}const now=current();if(last&&last.page!==now.page&&now.menu&&!restoring){close();now.menu=false;}if(!last){last=now;arm();}else if(!same(last,now)){if(restoring&&now.page===restoring.page){if(restoring.menu){shell.classList.add('sat-menu-open');menu.setAttribute('aria-expanded','true');now.menu=true;}restoring=null;}else if(!restoring){if(!(last.menu&&!now.menu&&last.page===now.page&&routes.length&&same(routes[routes.length-1],now)))routes.push(last);if(routes.length>50)routes.shift();}last=now;}back.hidden=!now.menu&&now.page==='0'&&!routes.length;back.querySelector('span').textContent=document.documentElement.lang==='en'?'Back':'Kembali';}
 function goBack(){if(!active())return;const dialog=[...document.querySelectorAll('dialog[open]')].pop();if(dialog){if(typeof dialog.requestClose==='function')dialog.requestClose();else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();return;}const settingsBack=[...document.querySelectorAll('#module .general-back')].find(b=>b.getClientRects().length&&!b.disabled);if(settingsBack){settingsBack.click();return;}if(restoring)return;const now=current();let target=routes.pop();if(now.menu&&(!target||target.page!==now.page)){if(target)routes.push(target);target={page:now.page,menu:false};}if(!target){if(now.page==='0')return;target={page:'0',menu:false};}const source=nav.querySelector(`[data-page="${target.page}"]`);if(!source||source.hidden||source.disabled||source.style.display==='none')return;if(target.page===now.page){shell.classList.toggle('sat-menu-open',target.menu);menu.setAttribute('aria-expanded',String(target.menu));last=current();track();}else{restoring=target;close();source.click();setTimeout(()=>{if(restoring===target){restoring=null;last=current();track();}},5000);}window.scrollTo(0,0);}
 back.addEventListener('click',goBack);
 window.addEventListener('popstate',()=>{if(!active()){guard=false;return;}arm();goBack();});
 new MutationObserver(track).observe(shell,{attributes:true,attributeFilter:['class']});
 new MutationObserver(track).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 new MutationObserver(track).observe(document.body,{attributes:true,attributeFilter:['class']});
 mobile.addEventListener('change',track);track();
 function sync(){const en=document.documentElement.lang==='en'||nav.querySelector('[data-page="1"]').textContent.trim()==='Bookings';for(const {source,b,label,ms,en:english} of items){b.hidden=source.hidden||source.style.display==='none';b.disabled=source.disabled;label.textContent=en?english:ms;b.setAttribute('aria-pressed',source.getAttribute('aria-pressed')==='true'?'true':'false');}if(!document.body.classList.contains('dashboard'))close();}
 new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,childList:true,characterData:true,attributeFilter:['hidden','style','disabled','aria-pressed']});new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});sync();
})();
