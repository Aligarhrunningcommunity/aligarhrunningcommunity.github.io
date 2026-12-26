
/* ARC application logic: database + gallery. */
(() => {
  'use strict';
  const $ = (/** @type {string} */ id) => document.getElementById(id);
  const client = () => window.arcSupabase;
  const DEFAULT_EDITION = {editionNum:'9',editionTag:'#Week9',reportingTime:'5:30 AM',startTime:'6:00 AM',venueName:'Habitat Centre',venueSub:'Near University Circle / Lal Diggi, Aligarh',routeDesc:'5 KM Circle Loop (Spot par announce hoga)'};
  /* ---------- Registration settings (yahan se badlein) ---------- */
  const FREE_CLOSED=true; // free run dobara kholne ke liye false karein
  const RACE_CLOSE=0; // 0 = registration abhi band
  const FIRST_NOTICE=Date.parse('2026-12-27T00:00:00+05:30'); // pehli warning: raat 12 baje
  const MAX_TOTAL=0; // 0 = registration poori tarah band
  let isFull=true;
  const REG_CLOSED=true; // sab registration band
  const raceOpen=()=>!REG_CLOSED&&!isFull&&Date.now()<RACE_CLOSE;
  const closedReason=()=>REG_CLOSED?'Registration बंद हो चुका है।':isFull?'Participant limit पूरी हो गई है।':'समय पूरा हो गया है।';
  // 27 December 2026 = Week 11; har Sunday 9 baje ke baad agla week
  function setWeek(){const n=11+Math.round((nextCommunityRun()-new Date(2026,11,27))/(7*864e5));DEFAULT_EDITION.editionNum=edition.editionNum=String(n);DEFAULT_EDITION.editionTag=edition.editionTag='#Week'+n;}
  function raceMessage(){
    if(!raceOpen())return '⛔ REGISTRATION CLOSED — सभी registration बंद हैं।';
    const now=Date.now(),step=15*60*1000;
    if(now<FIRST_NOTICE)return '⚠️ रेस रजिस्ट्रेशन आज रात 12:00 बजे तक। जल्दी करें!';
    const until=Math.min(RACE_CLOSE,FIRST_NOTICE+(Math.floor((now-FIRST_NOTICE)/step)+1)*step);
    return '⏰ समय बढ़ाया गया: रेस रजिस्ट्रेशन '+new Date(until).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).toUpperCase()+' तक।';
  }
  let photos=[], edition={...DEFAULT_EDITION};
  const esc = (/** @type {any} */ value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function notify(/** @type {string} */ title,/** @type {string} */ message){let box=$('arcNotice');if(!box){box=document.createElement('div');box.id='arcNotice';box.className='fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] rounded-xl bg-slate-900 border border-slate-700 px-5 py-3 text-sm text-white shadow-xl';document.body.appendChild(box);}box.textContent=title+': '+message;box.classList.remove('hidden');setTimeout(()=>box.classList.add('hidden'),4000);}
  function ready(){if(!client()){notify('Setup needed','supabase.js mein Publishable Key daalein aur page reload karein.');return false;}return true;}
  function applyEdition(){const c=edition;c.venueName=String(c.venueName).replace(/\s*\([^)]*[\u0900-\u097F][^)]*\)/g,'');const set=(/** @type {string} */ id,/** @type {any} */ v)=>{if($(id))$(id).textContent=v;};set('hero-edition-tag',`Upcoming Edition ${c.editionTag}`);set('hero-edition-badge',`#${c.editionNum}`);set('hero-edition-title',`Aligarh Sunday Run #${c.editionNum}`);set('hero-venue-name',c.venueName);set('hero-venue-sub',c.venueSub||'Aligarh');set('hero-schedule-desc',`${c.reportingTime} Reporting • 5:50 AM Warm-Up • ${c.startTime} Run Start`);set('hero-display-reporting',c.reportingTime);set('hero-display-start',c.startTime);set('hero-route-desc',c.routeDesc||'5 KM Run');}
  async function loadEdition(){const {data,error}=await client().from('arc_settings').select('setting_value').eq('setting_key','edition').maybeSingle();if(error)throw error;if(data?.setting_value)edition={...DEFAULT_EDITION,...data.setting_value,editionNum:DEFAULT_EDITION.editionNum,editionTag:DEFAULT_EDITION.editionTag,reportingTime:DEFAULT_EDITION.reportingTime,startTime:DEFAULT_EDITION.startTime};applyEdition();}
  
  async function loadStats(){
    const {data,error}=await client().rpc('arc_public_stats');
    if(error){console.error('Stats load error:',error);return;}
    const set=(/** @type {string} */ id,/** @type {any} */ v)=>{if($(id))$(id).textContent=String(v??0);};
    const map={'stat-total':'total','stat-male':'male','stat-female':'female','stat-age-under18':'u18','stat-age-18-25':'a18_25','stat-age-26-40':'a26_40','stat-age-40plus':'a40plus'};
    isFull=Number(data?.total)>=MAX_TOTAL;
    if(isFull)window.dispatchEvent(new Event('arc-full'));
    Object.entries(map).forEach(([id,k])=>set(id,data?.[k]));
    set('hero-roster-count',`${data?.total??0} Runners Registered`);
  }
  const UPI_ID='suryavanshi.nikhil3@ybl';
  /* ---------- Event dates & success / already-registered card ---------- */
  const RACE_DATE_LABEL='27 December 2026, Sunday'; // Community Run Race
  const EMAIL='aligarhrunningcommunity@gmail.com';
  const HELP=`Madad: +91 75007 03457, +91 79062 19340, ${EMAIL}`;
  const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const fmtDate=(/** @type {Date} */ d)=>`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${DAYS[d.getDay()]}`;
  // Community Run har Sunday hota hai: agle Sunday ki date nikalta hai (Sunday ko 9 AM ke baad agla Sunday).
  function nextCommunityRun(){const now=new Date();const d=new Date(now.getFullYear(),now.getMonth(),now.getDate());let add=(7-d.getDay())%7;if(add===0&&now.getHours()>=9)add=7;d.setDate(d.getDate()+add);return d;}
  const row=(/** @type {string} */ icon,/** @type {string} */ label,/** @type {string} */ value)=>`<div class="flex items-start gap-3"><span class="text-lg leading-6" aria-hidden="true">${icon}</span><div class="min-w-0"><p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">${esc(label)}</p><p class="text-sm font-bold text-white break-words">${esc(value)}</p></div></div>`;
  function renderCard(/** @type {any} */ o,/** @type {boolean} */ append=false){
    const box=$('result');if(!box)return;
    const isRace=o.event==='race',title=isRace?'Community Run Race':'Community Run';
    const wrap=(/** @type {string} */ color,/** @type {string} */ head,/** @type {string} */ body)=>`<div class="rounded-2xl border ${color} p-5 space-y-4"><div class="text-center"><p class="text-xl font-black text-white">${head}</p></div>${body}<p class="text-xs text-slate-400 text-center break-words">${esc(HELP)}</p></div>`;
    const text=(/** @type {string} */ t)=>`<p class="text-sm text-slate-200 text-center">${t}</p>`;
    const grid=(/** @type {string} */ rows)=>`<div class="grid sm:grid-cols-2 gap-3">${rows}</div>`;
    const details=()=>row('🏃','Event',title)+row('📅','Date',isRace?RACE_DATE_LABEL:fmtDate(nextCommunityRun()))+row('⏰','Reporting',edition.reportingTime)+row('🤸','Warm-Up','5:50 AM')+row('🏁','Start',edition.startTime)+row('📍','Venue',edition.venueName+(edition.venueSub?' — '+edition.venueSub:''))+row('🛣️','Route',edition.routeDesc||'5 KM');
    let html;
    if(o.status==='error')html=wrap('border-rose-500/50 bg-rose-500/10','Status nahi mil paya',text('Thodi der baad dobara koshish karein.'));
    else if(o.status==='notfound')html=wrap('border-rose-500/50 bg-rose-500/10','Registration nahi mila',text('Wahi number aur email daalein jo registration ke time diya tha.'));
    else if(o.status==='failed')html=wrap('border-rose-500/60 bg-rose-500/10','❌ Registration save nahi hua',text('Dobara payment mat karein. Is box ka screenshot organizer ko bhejein.')+`<p class="text-sm font-bold text-rose-300 text-center break-words">${esc(o.step)}: ${esc(o.message)}</p>`);
    else if(o.status==='pending')html=wrap('border-amber-400/60 bg-amber-500/10','📝 Race registration mil gaya',(o.name?text(esc(o.name)+', aapki details aur payment proof mil gaye hain.'):'')+grid(details()+row('🎟️','Fee','₹100'))+`<div class="rounded-2xl border-2 border-amber-400 bg-amber-500/20 p-5 text-center space-y-2"><p class="text-3xl font-black text-amber-300">⏳ VERIFICATION PENDING</p><p class="text-base font-bold text-white">Organizer aapka payment verify karenge. Zyada se zyada 3–4 ghante lagenge.</p><p class="text-sm text-slate-200">Verify hone ke baad hi registration confirm hoga. Bib number aur receipt dekhne ke liye isi page par number aur email daal kar status check karein.</p></div>`);
    else if(o.status==='rejected')html=wrap('border-rose-500/50 bg-rose-500/10','❌ Payment verify nahi hua',text(esc(o.reject_note||'UTR ya screenshot match nahi hua.'))+text('Sahi UTR aur screenshot ke saath form dobara submit karein. Dobara payment karne se pehle organizer se baat karein.'));
    else if(o.status==='verified')html=wrap('border-emerald-500/60 bg-emerald-500/10','🎉 Payment verified, registration confirmed',`<div class="rounded-2xl border border-orange-500/60 p-4 text-center"><p class="text-sm text-orange-300 font-bold">Your Bib Number</p><p class="font-display text-5xl font-black tracking-[0.25em] text-white">${esc(o.bib)}</p></div><p class="font-black text-white text-center">Payment Receipt</p>`+grid(row('🧾','Receipt No',o.invoice_no)+row('👤','Name',o.name)+row('💰','Amount Paid','₹100 (UPI)')+row('🔢','UTR',o.utr_last4?'XXXXXXXX'+o.utr_last4:'-')+row('✅','Verified On',o.verified_at?new Date(o.verified_at).toLocaleString('en-IN'):'-')+details())+`<button type="button" data-print class="no-print w-full rounded-xl bg-emerald-500 py-3 font-bold text-black">Receipt save / print karein</button>`);
    else html=wrap('border-emerald-500/60 bg-emerald-500/10','🎉 Registration confirmed',(o.bib?`<div class="rounded-2xl border border-orange-500/60 p-4 text-center"><p class="text-sm text-orange-300 font-bold">Your Bib Number</p><p class="font-display text-5xl font-black tracking-[0.25em] text-white">${esc(o.bib)}</p><p class="text-xs text-slate-300 mt-1">Is number ko save ya screenshot kar lein.</p></div>`:'')+(o.name?text(esc(o.name)+', aapka Community Run registration ho gaya hai.'):'')+grid(details()+row('🎟️','Fee','Free')));
    if(append)box.insertAdjacentHTML('beforeend','<div class="mt-4"></div>'+html);else box.innerHTML=html;
    box.querySelectorAll('[data-print]').forEach(p=>{if(!p.dataset.on){p.dataset.on='1';p.addEventListener('click',()=>window.print());}});
    if(!append)box.scrollIntoView({behavior:'smooth',block:'start'});
  }
  async function showStatus(/** @type {string} */ phone,/** @type {string} */ email,/** @type {string} */ event){const {data,error}=await client().rpc('arc_my_status',{p_phone:phone,p_email:email,p_event:event});if(error){renderCard({status:'error',event});return;}renderCard(data?{...data,event}:{status:'notfound',event});}
  // Screenshot ko chhota JPEG banata hai (location jaisi hidden photo info bhi hat jaati hai).
  async function toJpeg(/** @type {File} */ file){
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();img.src=url;await img.decode();
      const k=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');
      c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);
      return await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('image')),'image/jpeg',0.82));
    }finally{URL.revokeObjectURL(url);}
  }
  async function uploadScreenshot(/** @type {File} */ file,/** @type {string} */ phone){
    const blob=await toJpeg(file);
    const rnd=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(16).padStart(2,'0')).join('');
    const path=`race/${phone}-${rnd}.jpg`;
    const {error}=await client().storage.from('arc-payments').upload(path,blob,{contentType:'image/jpeg',upsert:false});
    if(error)throw error;
    return path;
  }
  async function handleRegistration(/** @type {any} */ e){e.preventDefault();if(!ready())return;const v=(/** @type {string} */ id)=>$(id).value.trim();
    if(v('website'))return; // bot trap
    const event=v('event'),name=v('fullName'),phone=v('whatsapp').replace(/\D/g,''),email=v('email').toLowerCase(),age=Number(v('age')),gender=v('gender'),utr=event==='race'?v('utr'):null,file=$('screenshot').files[0];
    if(name.length<2||!/^[6-9]\d{9}$/.test(phone)||!/^\S+@\S+\.\S+$/.test(email)||!(age>=8&&age<=90)||!gender){notify('Check details','Saari details sahi bharein.');return;}
    if(event==='race'){
      if(!/^\d{12}$/.test(utr)){notify('Payment','12 digit ka UTR bharein.');return;}
      if(!file||!file.type.startsWith('image/')||file.size>10*1024*1024){notify('Payment','Payment ka screenshot lagayein (photo, 10 MB tak).');return;}
    }
    if(!$('agree').checked){notify('Sahmati zaroori','Sehat aur zimmedari wale box par tick karein.');return;}
    if(age<18&&!$('parentOk').checked){$('parentRow').classList.remove('hidden');notify('Parents ki anumati','18 se kam umar ke liye parents wala box tick karein.');return;}
    if(event==='community'&&FREE_CLOSED){notify('Closed','Registration band ho chuka hai.');return;}
    if(ready())await loadStats();
    if(!raceOpen()){notify('Closed','Race registration band ho chuka hai. '+closedReason());return;}
    const btn=e.submitter||e.target.querySelector('[type=submit]');btn.disabled=true;
    let step='Screenshot upload';
    try{
      let path=null;
      if(event==='race'){notify('Please wait','Screenshot upload ho raha hai.');path=await uploadScreenshot(file,phone);}
      step='Details save';
      const {data,error}=await client().rpc('arc_register',{p_name:name,p_phone:phone,p_email:email,p_age:age,p_gender:gender,p_event:event,p_area:v('locationArea')||'Aligarh',p_utr:utr,p_screenshot:path});
      if(error)throw error;
      if(data.result==='utr_used'){notify('Payment','Ye UTR pehle se use ho chuka hai.');return;}
      if(data.result==='exists'){await showStatus(phone,email,event);return;}
      if(event==='race')renderCard({status:'pending',event,name});
      else{const st=await client().rpc('arc_my_status',{p_phone:phone,p_email:email,p_event:event});renderCard({status:'confirmed',...(st.data||{}),event,name});}
      e.target.reset();$('payBox').classList.add('hidden');await loadStats();
    }catch(err){console.error(err);renderCard({status:'failed',event,step,message:String(err&&err.message||err)});}
    finally{btn.disabled=false;}
  }
  // Sehat, refund aur parent permission wale boxes
  function setupConsent(){
    const form=$('registrationForm'),btn=form&&form.querySelector('[type=submit]');if(!btn)return;
    const box=document.createElement('div');box.className='space-y-3 text-left';
    const line=(/** @type {string} */ id,/** @type {string} */ t)=>`<label class="flex items-start gap-3 rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm text-slate-200 cursor-pointer"><input id="${id}" type="checkbox" class="mt-1 h-5 w-5 shrink-0 accent-emerald-500"><span>${t}</span></label>`;
    box.innerHTML=line('agree','Main daudne ke liye fit hoon aur apni sehat aur apni zimmedari par hissa le raha/rahi hoon. *')
      +`<div id="parentRow" class="hidden">${line('parentOk','Meri umar 18 saal se kam hai aur main apne maa-baap (parents) ki anumati se hissa le raha/rahi hoon. *')}</div>`
      +'<p id="refundNote" class="hidden rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 text-sm font-bold text-amber-200">Race fee ₹100 wapas nahi hogi. Race radd (cancel) hone par paise lautaye jayenge. Register karke aap is niyam se sahmat hain.</p>';
    btn.parentNode.insertBefore(box,btn);
    $('agree').required=true;
    const update=()=>{const age=Number($('age').value),minor=age>0&&age<18;$('parentRow').classList.toggle('hidden',!minor);$('parentOk').required=minor;if(!minor)$('parentOk').checked=false;$('refundNote').classList.toggle('hidden',$('event').value!=='race');};
    $('age').addEventListener('input',update);$('age').addEventListener('change',update);$('event').addEventListener('change',update);
    form.addEventListener('reset',()=>setTimeout(update));
    update();
  }
  // Do button: New Registration aur Already Registered
  function setupTabs(){
    const form=$('registrationForm'),result=$('result');if(!form||!result)return;
    const tabs=document.createElement('div');tabs.className='grid grid-cols-2 gap-3 mb-5';
    tabs.innerHTML='<button type="button" id="tabNew"></button><button type="button" id="tabOld"></button>';
    const panel=document.createElement('div');panel.id='lookup';panel.className='hidden space-y-3 text-left';
    const field='w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white';
    panel.innerHTML=`<p class="text-sm text-slate-300">Wahi number aur email daalein jo registration ke time diya tha.</p><input id="oldPhone" type="tel" inputmode="numeric" maxlength="10" placeholder="10 digit mobile number" class="${field}"><input id="oldEmail" type="email" placeholder="Email" class="${field}"><button type="button" id="oldCheck" class="w-full rounded-xl bg-emerald-500 py-3 font-black text-black">Mera status dekhein</button>`;
    form.parentNode.insertBefore(tabs,form);
    form.parentNode.insertBefore(panel,form.nextSibling);
    panel.parentNode.insertBefore(result,panel.nextSibling);
    $('tabNew').textContent='📝 New Registration';$('tabOld').textContent='🔍 Already Registered';
    const show=(/** @type {boolean} */ old)=>{
      form.classList.toggle('hidden',old);panel.classList.toggle('hidden',!old);result.innerHTML='';
      const on='rounded-xl py-3 px-2 text-sm font-black bg-emerald-500 text-black',off='rounded-xl py-3 px-2 text-sm font-black border border-slate-600 text-slate-200';
      $('tabNew').className=old?off:on;$('tabOld').className=old?on:off;
    };
    $('tabNew').onclick=()=>show(false);$('tabOld').onclick=()=>show(true);
    $('oldCheck').onclick=async()=>{
      if(!ready())return;
      const phone=$('oldPhone').value.replace(/\D/g,''),email=$('oldEmail').value.trim().toLowerCase();
      if(!/^\d{10}$/.test(phone)||!email){notify('Check details','Number aur email sahi daalein.');return;}
      const btn=$('oldCheck');btn.disabled=true;
      try{
        const [race,free]=await Promise.all(['race','community'].map(event=>client().rpc('arc_my_status',{p_phone:phone,p_email:email,p_event:event})));
        if(race.error||free.error){renderCard({status:'error'});return;}
        if(race.data){renderCard({...race.data,event:'race'});if(free.data)renderCard({...free.data,event:'community'},true);}
        else renderCard(free.data?{...free.data,event:'community'}:{status:'notfound'});
      }catch(err){console.error(err);renderCard({status:'error'});}
      finally{btn.disabled=false;}
    };
    const link=$('checkBib');if(link)link.classList.add('hidden');
    show(false);
  }
  // Dono run ek saath dikhte hain; chunne ke baad hi form khulta hai
  function setupChooser(){
    const form=$('registrationForm'),sel=$('event'),wrap=sel&&sel.parentElement;if(!form||!wrap)return;
    wrap.id='eventWrap';sel.classList.add('hidden');
    const st=document.createElement('style');st.textContent='#registrationForm.arc-locked>:not(#eventWrap):not(#result){display:none!important}';document.head.appendChild(st);
    const on='border-emerald-400 bg-emerald-500/15',off='border-slate-700 bg-slate-900';
    const box=document.createElement('div');box.className='grid gap-3';
    const open=(v,title,sub,price)=>`<label class="flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 ${off}" data-opt="${v}"><input type="radio" name="eventPick" value="${v}" class="h-5 w-5 shrink-0 accent-emerald-500"><span class="flex-1"><span class="block text-base font-black text-white">${title}</span><span class="block text-xs text-slate-300">${sub}</span></span><span class="rounded-lg bg-emerald-500 px-3 py-1 text-sm font-black text-black">${price}</span></label>`;
    const closed=(title,head,why)=>`<div aria-disabled="true" style="border:3px solid #ef4444;background:#450a0a;border-radius:1rem;padding:1rem;text-align:center;color:#fff"><p style="font-weight:800;text-decoration:line-through;opacity:.7">${title}</p><p style="margin:.5rem 0;background:#dc2626;border-radius:.6rem;padding:.6rem;font-size:1.35rem;font-weight:900">${head}</p><p style="font-weight:700;color:#fde047">${why}</p></div>`;
    const draw=()=>{
      box.innerHTML=(FREE_CLOSED?closed('Sunday Community Run (Free)','⛔ REGISTRATION CLOSED','Registration बंद हो चुका है।'):open('community','Sunday Community Run','5 KM • Har Sunday • Habitat Centre','FREE'))
        +(raceOpen()?open('race','Community Run Race','27 December • 5 KM • Habitat Centre','₹100'):closed('Community Run Race (₹100)','⛔ REGISTRATION CLOSED',closedReason()));
    };
    draw();
    const warn=document.createElement('p');warn.setAttribute('role','status');warn.style.cssText='border:2px solid #f59e0b;background:#451a03;color:#fde68a;border-radius:.8rem;padding:.75rem;font-weight:800;text-align:center';
    const hint=document.createElement('p');hint.className='text-sm text-amber-300 font-bold';hint.textContent='👆 रजिस्ट्रेशन के लिए ऊपर Community Run Race चुनें।';
    wrap.appendChild(warn);wrap.appendChild(box);wrap.appendChild(hint);
    const lock=()=>{form.classList.add('arc-locked');hint.classList.remove('hidden');box.querySelectorAll('[data-opt]').forEach(l=>{l.className=l.className.replace(on,off);});box.querySelectorAll('input').forEach(i=>{i.checked=false;});};
    box.addEventListener('change',e=>{
      const v=e.target.value;sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}));
      box.querySelectorAll('[data-opt]').forEach(l=>{const me=l.dataset.opt===v;l.className=l.className.replace(me?off:on,me?on:off);});
      form.classList.remove('arc-locked');hint.classList.add('hidden');
    });
    form.addEventListener('reset',()=>setTimeout(lock));
    lock();
    let wasOpen=raceOpen();
    const tick=()=>{
      const isOpen=raceOpen(),hero=$('raceNotice');
      warn.textContent=raceMessage()+(isOpen?' Payment verify होने में 3–4 घंटे लग सकते हैं।':'');
      if(hero)hero.textContent=raceMessage();
      hint.style.display=isOpen?'':'none';
      if(wasOpen&&!isOpen){draw();lock();}
      wasOpen=isOpen;setWeek();applyEdition();
    };
    const media=document.createElement('a');media.href='media.html';media.textContent='📸 Photos / Videos upload और download करें';
    media.style.cssText='display:block;margin:12px 0;padding:14px;border-radius:12px;background:#10b981;color:#000;font-weight:900;text-align:center';
    if($('raceNotice'))$('raceNotice').after(media);else document.body.appendChild(media);
    tick();setInterval(async()=>{if(client())await loadStats().catch(console.error);tick();},15000);
    window.addEventListener('arc-full',tick);
  }
  function setupForm(){setupConsent();setupTabs();setupChooser();$('upiId').textContent=UPI_ID;const toggle=()=>$('payBox').classList.toggle('hidden',$('event').value!=='race');$('event').onchange=toggle;toggle();$('checkBib').onclick=()=>{if(!ready())return;const p=$('whatsapp').value.replace(/\D/g,''),m=$('email').value.trim().toLowerCase();if(!/^\d{10}$/.test(p)||!m){notify('Check details','Pehle apna number aur email daalein.');return;}showStatus(p,m,$('event').value);};}
  async function loadGallery(){const {data,error}=await client().from('arc_gallery').select('*').order('created_at',{ascending:false});if(error)throw error;photos=data||[];renderGallery();}
  function renderGallery(){const host=$('galleryGrid');if(!host)return;host.innerHTML=photos.map(p=>`<figure class="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"><img loading="lazy" src="${client().storage.from('arc-gallery').getPublicUrl(p.image_path).data.publicUrl}" alt="${esc(p.caption)}" class="w-full aspect-[4/3] object-cover"><figcaption class="p-3 text-sm text-slate-200">${esc(p.caption)}</figcaption></figure>`).join('')||'<p class="text-slate-400">Gallery photos will appear here.</p>';}
  window.addEventListener('DOMContentLoaded',async()=>{setupForm();if(!client()){console.warn('ARC Supabase not configured');return;}if($('registrationForm'))$('registrationForm').addEventListener('submit',handleRegistration);try{await Promise.all([loadStats(),loadEdition(),loadGallery()]);}catch(e){console.error(e);notify('Connection issue',e.message);}});
})();
