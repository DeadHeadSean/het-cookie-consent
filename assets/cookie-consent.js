document.addEventListener('DOMContentLoaded', function(){
  console.log('[CC] loaded');

  // ===== CONFIG =====
  const STORAGE_KEY = 'cookieConsentV1';
  const COOKIE_NAME = 'cookie_consent_v1';
  const CONSENT_DAYS = 180;
  const AUTO_OPEN_MS = 3000;
  const PATH = location.pathname || '/';
  const IS_HET = PATH.startsWith('/het');
  const IS_SEAN = PATH.startsWith('/sean');

  // TODO: IDs when ready
  const GA4_IDS = { het: '', sean: '' };
  const META_PIXEL_ID = '';

  // ===== UTILS =====
  function setCookie(n,v,d){ const t=new Date(); t.setTime(t.getTime()+d*864e5); document.cookie=n+'='+encodeURIComponent(v)+';expires='+t.toUTCString()+';path=/;SameSite=Lax'; }
  function getCookie(n){ const m=document.cookie.match(new RegExp('(?:^|; )'+n.replace(/([.$?*|{}()[\]\\/+^])/g,'\\$1')+'=([^;]*)')); return m?decodeURIComponent(m[1]):null; }
  function saveConsent(o){ const j=JSON.stringify(o); localStorage.setItem(STORAGE_KEY,j); setCookie(COOKIE_NAME,j,CONSENT_DAYS); }
  function readConsent(){ try{const ls=localStorage.getItem(STORAGE_KEY); if(ls) return JSON.parse(ls); const ck=getCookie(COOKIE_NAME); if(ck) return JSON.parse(ck);}catch(e){} return null; }

  // ===== FBQ CONTROL =====
  function installFbqBlocker(){ if(window.fbq && window.fbq.__hetGuarded) return; function noop(){} noop.__hetGuarded=true; window.fbq=noop; window._fbq=noop; }
  function removeFbCookies(){ ['_fbp','_fbc'].forEach(n=>{ try{ document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; const root=location.hostname.replace(/^www\./,''); document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain='+root; }catch(e){} }); }
  function loadMetaPixel(id){
    if(!id) return;
    if(window.fbq && !window.fbq.__hetGuarded) return;
    !function(f,b,e,v,n,t,s){ if(f.fbq && !f.fbq.__hetGuarded) return;
      n=f.fbq=function(){ n.callMethod ? n.callMethod.apply(n,arguments) : n.queue.push(arguments) };
      if(!f._fbq) f._fbq=n; n.push=n; n.loaded=!0; n.version='2.0'; n.queue=[];
      t=b.createElement(e); t.async=!0; t.src=v; s=b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t,s);
    }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', id);
    fbq('consent','grant');
    fbq('track','PageView',{site: IS_HET?'het':IS_SEAN?'sean':'root'});
  }

  // ===== GA4 =====
  let gaLoaded=false;
  function loadGA4(id){
    if(!id || gaLoaded) return; gaLoaded=true;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ dataLayer.push(arguments); } window.gtag = gtag;
    gtag('js', new Date());
    gtag('set', { site: IS_HET?'het':IS_SEAN?'sean':'root', path_prefix: IS_HET?'/het':IS_SEAN?'/sean':'/' });
    gtag('config', id, { send_page_view: true });
    const s=document.createElement('script'); s.async=true; s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function loadGA4ForSite(){ if(IS_HET && GA4_IDS.het) loadGA4(GA4_IDS.het); else if(IS_SEAN && GA4_IDS.sean) loadGA4(GA4_IDS.sean); }

  // ===== CONSENT APPLY =====
  function applyConsent(c){
    if(c.analytics){ document.dispatchEvent(new CustomEvent('consent:analytics:granted')); loadGA4ForSite(); }
    else { document.dispatchEvent(new CustomEvent('consent:analytics:denied')); }
    if(c.marketing){ loadMetaPixel(META_PIXEL_ID); }
    else { installFbqBlocker(); removeFbCookies(); }
  }

  // ===== HELPERS =====
  function getBanner(){ return document.getElementById('cookie-banner'); }
  function waitForBanner(maxMs=12000){
    return new Promise(resolve=>{
      const first=getBanner(); if(first) return resolve(first);
      const obs=new MutationObserver(()=>{ const el=getBanner(); if(el){ obs.disconnect(); resolve(el);} });
      obs.observe(document.documentElement,{childList:true,subtree:true});
      setTimeout(()=>{ obs.disconnect(); resolve(getBanner()); }, maxMs);
    });
  }

  // ===== BANNER + ANIMATION =====
  function openBanner(){
    waitForBanner().then(banner=>{
      if(!banner) return console.warn('[CC] banner not found');
      banner.removeAttribute('hidden'); banner.style.display='block'; banner.style.visibility='visible';
      banner.setAttribute('data-state','opening');
      requestAnimationFrame(()=>banner.setAttribute('data-state','open'));

      // sanity: CSS applied?
      const pos=getComputedStyle(banner).position;
      if(pos!=='fixed') console.warn('[CC] CSS not applied — position=',pos);
    });
  }
  function closeBanner(){
    const banner=getBanner(); if(!banner) return;
    banner.setAttribute('data-state','closing');
    const onEnd=(ev)=>{ if(ev.target!==banner) return;
      banner.setAttribute('hidden',''); banner.setAttribute('data-state','closed');
      banner.removeEventListener('transitionend', onEnd);
    };
    banner.addEventListener('transitionend', onEnd);
  }

  // --- AUTO OPEN ---
  function scheduleAutoOpen(){
    setTimeout(openBanner, AUTO_OPEN_MS);
    let fired=false;
    function fire(){ if(!fired){ fired=true; openBanner(); } }
    window.addEventListener('scroll', fire, {once:true, passive:true});
    window.addEventListener('mousemove', fire, {once:true});
    document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') fire(); }, {once:true});
    setTimeout(()=>{ if(!readConsent()) openBanner(); }, 10000);
  }

  // ===== INIT =====
  installFbqBlocker();
  const usp=new URLSearchParams(location.search);
  const force=usp.get('consent')==='force';
  const isReset=usp.get('consent')==='reset';
  if(isReset){ try{ localStorage.removeItem(STORAGE_KEY); document.cookie=COOKIE_NAME+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; }catch(e){} }
  const existing=readConsent(); console.log('[CC] existing=',existing,'force=',force);

  if(force || !existing){ scheduleAutoOpen(); } else { applyConsent(existing); }

  // ===== EVENTS =====
  // Delegation — works even if HTML came late
  document.addEventListener('click', function(ev){
    const banner=getBanner(); if(!banner) return;
    const t=ev.target; if(!banner.contains(t)) return;

    if(t.closest('#cb-reject')){
      const c={necessary:true, analytics:false, marketing:false, ts:Date.now()};
      saveConsent(c); applyConsent(c); closeBanner(); return;
    }
    if(t.closest('#cb-accept-all')){
      const c={necessary:true, analytics:true, marketing:true, ts:Date.now()};
      saveConsent(c); applyConsent(c); closeBanner(); return;
    }
    if(t.closest('#cb-acc-toggle')){
      const toggle=banner.querySelector('#cb-acc-toggle');
      const panel=banner.querySelector('#cb-acc-panel');
      if(!toggle||!panel) return;
      const expanded=toggle.getAttribute('aria-expanded')==='true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      panel.hidden=expanded; return;
    }
    if(t.closest('#cb-accept-sel')){
      const elAn=banner.querySelector('#consent-analytics');
      const elMk=banner.querySelector('#consent-marketing');
      const c={necessary:true, analytics:!!(elAn&&elAn.checked), marketing:!!(elMk&&elMk.checked), ts:Date.now()};
      saveConsent(c); applyConsent(c); closeBanner(); return;
    }
  });

  // Open via footer/menu link: <a href="#cookie-settings">הגדרת עוגיות</a>
  document.addEventListener('click', function(e){
    const link = e.target.closest && e.target.closest('a[href$="#cookie-settings"], a.cookie-settings-link, a[data-cookie-settings]');
    if(!link) return; e.preventDefault(); openBanner();
  });

  // Debug mini API
  window.CookieConsent = {
    get: readConsent, open: openBanner, close: closeBanner,
    reset(){ try{ localStorage.removeItem(STORAGE_KEY); document.cookie=COOKIE_NAME+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; }catch(e){} openBanner(); },
    set(opts){ const c=Object.assign({necessary:true, analytics:false, marketing:false, ts:Date.now()}, opts||{}); saveConsent(c); applyConsent(c); }
  };
});
