/* ARC application logic: database + gallery. */
(() => {
  'use strict';
  const $ = (/** @type {string} */ id) => document.getElementById(id);
  const client = () => window.arcSupabase;
  const DEFAULT_EDITION = {editionNum:'9',editionTag:'#Week9',reportingTime:'5:30 AM',startTime:'6:00 AM',venueName:'Habitat Centre',venueSub:'Near University Circle / Lal Diggi, Aligarh',routeDesc:'5 KM Circle Loop (Spot par announce hoga)'};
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
    Object.entries(map).forEach(([id,k])=>set(id,data?.[k]));
    set('hero-roster-count',`${data?.total??0} Runners Registered`);
  }
  const UPI_ID='doubaid@fam';
  /* ---------- Event dates & success / already-registered card ---------- */
  const RACE_DATE_LABEL='27 December 2026, Sunday'; // Community Run Race
  const FEE_NOTE='Race fee ₹100 — aapka UTR verify kiya jayega.';
  const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const fmtDate=(/** @type {Date} */ d)=>`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${DAYS[d.getDay()]}`;
  // Community Run har Sunday hota hai: agle Sunday ki date nikalta hai (Sunday ko 9 AM ke baad agla Sunday).
  function nextCommunityRun(){const now=new Date();const d=new Date(now.getFullYear(),now.getMonth(),now.getDate());let add=(7-d.getDay())%7;if(add===0&&now.getHours()>=9)add=7;d.setDate(d.getDate()+add);return d;}
  const randomBib=()=>String(Math.floor(1000+Math.random()*9000)); // 4 digit: 1000-9999
  const row=(/** @type {string} */ icon,/** @type {string} */ label,/** @type {string} */ value)=>`<div class="flex items-start gap-3"><span class="text-lg leading-6" aria-hidden="true">${icon}</span><div class="min-w-0"><p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">${esc(label)}</p><p class="text-sm font-bold text-white break-words">${esc(value)}</p></div></div>`;
  function renderCard(/** @type {any} */ o){
    const box=$('result');if(!box)return;
    const isRace=o.event==='race',title=isRace?'Community Run Race':'Community Run';
    const dateLabel=isRace?RACE_DATE_LABEL:fmtDate(nextCommunityRun());
    if(o.kind==='error'||o.kind==='notfound'){
      box.innerHTML=`<div class="rounded-2xl border border-rose-500/50 bg-rose-500/10 p-4 text-center text-sm font-bold text-white">${o.kind==='error'?'Status nahi mil paya, dobara koshish karein.':`Is number se ${esc(title)} ka registration nahi mila.`}</div>`;
    }else{
      const ok=o.kind==='success';
      const head=ok?`🎉 Congratulations${o.name?', '+esc(o.name):''}!`:'ℹ️ Aap pehle se registered hain';
      const sub=ok?`Aapka ${esc(title)} registration successful ho gaya hai.`:`Aapka ${esc(title)} registration pehle hi ho chuka hai. Details neeche hain.`;
      const bibBox=isRace?(o.bib?`<div class="rounded-2xl bg-slate-950/80 border border-orange-500/60 p-4 text-center"><p class="text-[11px] uppercase tracking-widest text-orange-300 font-bold">Your Bib Number</p><p class="font-display text-5xl font-black tracking-[0.25em] text-white mt-1">${esc(o.bib)}</p><p class="text-xs text-slate-400 mt-1">Race ke din ye bib number zaroori hai — screenshot le lein.</p></div>`:`<div class="rounded-2xl bg-slate-950/80 border border-slate-700 p-3 text-center text-sm text-slate-300">Bib number abhi available nahi hai. Organizers se sampark karein.</div>`):'';
      const c=ok?'border-emerald-500/60 bg-emerald-500/10':'border-amber-400/60 bg-amber-500/10';
      box.innerHTML=`<div class="rounded-2xl border ${c} p-5 space-y-4"><div class="text-center"><p class="text-xl font-black text-white">${head}</p><p class="text-sm text-slate-200 mt-1">${sub}</p></div>${bibBox}<div class="grid sm:grid-cols-2 gap-3">${row('🏃','Event',title)}${row('📅','Date',dateLabel)}${row('⏰','Reporting Time',edition.reportingTime)}${row('🤸','Warm-Up','5:50 AM')}${row('🏁','Run Start',edition.startTime)}${row('📍','Venue',edition.venueName+(edition.venueSub?' — '+edition.venueSub:''))}${row('🛣️','Distance / Route',edition.routeDesc||'5 KM')}${isRace?row('🎟️','Fee','₹100 (UPI)'):row('🎟️','Fee','Free')}</div>${isRace&&ok?`<p class="text-xs text-slate-400 text-center">${esc(FEE_NOTE)}</p>`:''}</div>`;
    }
    box.scrollIntoView({behavior:'smooth',block:'center'});
  }
  async function showStatus(/** @type {string} */ phone,/** @type {string} */ event,/** @type {string} */ name){const {data,error}=await client().rpc('arc_my_status',{p_phone:phone,p_event:event});if(error){renderCard({kind:'error',event});return;}if(!data){renderCard({kind:'notfound',event});return;}renderCard({kind:'already',event,name,bib:data.bib});}
  async function handleRegistration(/** @type {any} */ e){e.preventDefault();if(!ready())return;const v=(/** @type {string} */ id)=>$(id).value.trim();const event=v('event'),name=v('fullName'),phone=v('whatsapp').replace(/\D/g,''),email=v('email'),age=Number(v('age')),gender=v('gender'),utr=event==='race'?v('utr'):null;
    if(name.length<2||!/^\d{10}$/.test(phone)||!email||!(age>=5&&age<=100)||!gender){notify('Check details','Saari details sahi bharein.');return;}
    if(event==='race'&&(!UPI_ID||!/^\d{12}$/.test(utr))){notify('Payment',UPI_ID?'12 digit ka UTR bharein.':'Race registration jald khulega.');return;}
    const btn=e.submitter;if(btn)btn.disabled=true;
    const row0={name,phone,email,age,gender,event,utr,category:event==='race'?'Run Race':'5K Run',area:v('locationArea')||'Aligarh'};
    let bib=null,error=null;
    // Race: har registration ko alag 4-digit bib. Agar bib pehle se kisi ka ho to naya bib try hota hai.
    for(let i=0;i<10;i++){
      bib=event==='race'?randomBib():null;
      ({error}=await client().from('arc_registrations').insert(event==='race'?{...row0,bib}:row0));
      if(!error)break;
      const txt=`${error.message||''} ${error.details||''}`;
      if(!(error.code==='23505'&&/bib/i.test(txt)))break;
    }
    if(btn)btn.disabled=false;
    if(error){
      const txt=`${error.message||''} ${error.details||''}`;
      if(error.code==='23505'&&/utr/i.test(txt)){notify('Payment','Ye UTR number pehle se use ho chuka hai.');return;}
      if(error.code==='23505'){await showStatus(phone,event,name);return;} // already registered
      notify('Registration failed',error.message);return;
    }
    renderCard({kind:'success',event,name,bib});
    e.target.reset();$('payBox').classList.add('hidden');await loadStats();}
  function setupForm(){if(UPI_ID)$('upiId').textContent=UPI_ID;$('event').onchange=()=>$('payBox').classList.toggle('hidden',$('event').value!=='race');$('checkBib').onclick=()=>{if(!ready())return;const p=$('whatsapp').value.replace(/\D/g,'');if(!/^\d{10}$/.test(p)){notify('Check details','Pehle 10 digit ka number daalein.');return;}showStatus(p,$('event').value,$('fullName').value.trim());};}
  async function loadGallery(){const {data,error}=await client().from('arc_gallery').select('*').order('created_at',{ascending:false});if(error)throw error;photos=data||[];renderGallery();}
  function renderGallery(){const host=$('galleryGrid');if(!host)return;host.innerHTML=photos.map(p=>`<figure class="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"><img loading="lazy" src="${client().storage.from('arc-gallery').getPublicUrl(p.image_path).data.publicUrl}" alt="${esc(p.caption)}" class="w-full aspect-[4/3] object-cover"><figcaption class="p-3 text-sm text-slate-200">${esc(p.caption)}</figcaption></figure>`).join('')||'<p class="text-slate-400">Gallery photos will appear here.</p>';}
  window.handleRegistration=handleRegistration;
  window.addEventListener('DOMContentLoaded',async()=>{setupForm();if(!client()){console.warn('ARC Supabase not configured');return;}if($('registrationForm'))$('registrationForm').addEventListener('submit',handleRegistration);try{await Promise.all([loadStats(),loadEdition(),loadGallery()]);}catch(e){console.error(e);notify('Connection issue',e.message);}});
})();
