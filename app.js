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
  const UPI_ID='suryavanshi.nikhil3@ybl';
  async function showStatus(/** @type {string} */ phone,/** @type {string} */ event){const {data,error}=await client().rpc('arc_my_status',{p_phone:phone,p_event:event});if(error){$('result').textContent='Status nahi mil paya, dobara koshish karein.';return;}$('result').textContent=!data?'Is number se registration nahi mila.':data.bib?`Race registration successful! Aapka bib number: ${data.bib}`:data.status==='free'?'Community Run registration successful!':'Payment verify hona baaki hai. Verify hone par bib milega.';}
  async function handleRegistration(/** @type {any} */ e){e.preventDefault();if(!ready())return;const v=(/** @type {string} */ id)=>$(id).value.trim();const event=v('event'),name=v('fullName'),phone=v('whatsapp').replace(/\D/g,''),email=v('email'),age=Number(v('age')),gender=v('gender'),utr=event==='race'?v('utr'):null;
    if(name.length<2||!/^\d{10}$/.test(phone)||!email||!(age>=5&&age<=100)||!gender){notify('Check details','Saari details sahi bharein.');return;}
    if(event==='race'&&(!UPI_ID||!/^\d{12}$/.test(utr))){notify('Payment',UPI_ID?'12 digit ka UTR bharein.':'Race registration jald khulega.');return;}
    const btn=e.submitter;if(btn)btn.disabled=true;
    const {error}=await client().from('arc_registrations').insert({name,phone,email,age,gender,event,utr,category:event==='race'?'Run Race':'5K Run',area:v('locationArea')||'Aligarh'});
    if(btn)btn.disabled=false;
    if(error){notify('Registration failed',error.code==='23505'?'Ye number ya UTR pehle se registered hai.':error.message);return;}
    await showStatus(phone,event);e.target.reset();$('payBox').classList.add('hidden');await loadStats();}
  function setupForm(){if(UPI_ID)$('upiId').textContent=UPI_ID;$('event').onchange=()=>$('payBox').classList.toggle('hidden',$('event').value!=='race');$('checkBib').onclick=()=>{if(ready())showStatus($('whatsapp').value.replace(/\D/g,''),$('event').value);};}
  async function loadGallery(){const {data,error}=await client().from('arc_gallery').select('*').order('created_at',{ascending:false});if(error)throw error;photos=data||[];renderGallery();}
  function renderGallery(){const host=$('galleryGrid');if(!host)return;host.innerHTML=photos.map(p=>`<figure class="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"><img loading="lazy" src="${client().storage.from('arc-gallery').getPublicUrl(p.image_path).data.publicUrl}" alt="${esc(p.caption)}" class="w-full aspect-[4/3] object-cover"><figcaption class="p-3 text-sm text-slate-200">${esc(p.caption)}</figcaption></figure>`).join('')||'<p class="text-slate-400">Gallery photos will appear here.</p>';}
  window.handleRegistration=handleRegistration;
  window.addEventListener('DOMContentLoaded',async()=>{setupForm();if(!client()){console.warn('ARC Supabase not configured');return;}if($('registrationForm'))$('registrationForm').addEventListener('submit',handleRegistration);try{await Promise.all([loadStats(),loadEdition(),loadGallery()]);}catch(e){console.error(e);notify('Connection issue',e.message);}});
})();
