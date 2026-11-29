/**
 * If the page arrived but its stylesheet didn't (a dropped or slow
 * connection, e.g. the installed app opening at startup before the
 * internet is up), the visitor would see raw unstyled text. This plain
 * script (it must not depend on React or the CSS, which may be missing)
 * checks a marker the stylesheet sets (--pr-css-ok in globals.css) and,
 * when it's absent, covers the page with a branded "can't connect" screen
 * that reloads by itself once the site is reachable again.
 */
const SCRIPT = `(function(){
  function ok(){try{return getComputedStyle(document.documentElement).getPropertyValue('--pr-css-ok').trim()==='1'}catch(e){return true}}
  function reload(){location.reload()}
  // Automatic reloads are capped (a stylesheet missing for another reason
  // must not reload forever); the button always works.
  function autoReload(){var n=0;try{n=+sessionStorage.getItem('pr-guard-reloads')||0;sessionStorage.setItem('pr-guard-reloads',String(n+1))}catch(e){}if(n<6)reload()}
  function show(){
    if(document.getElementById('pr-style-guard'))return;
    var d=document.createElement('div');
    d.id='pr-style-guard';
    d.setAttribute('role','alert');
    d.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#fff;color:#0D0F12;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;text-align:center';
    d.innerHTML='<div style="max-width:420px">'
      +'<svg width="72" height="72" viewBox="0 0 88 88" aria-hidden="true" style="display:block;margin:0 auto 24px"><rect width="88" height="88" rx="22" fill="#0D0F12"/><g transform="translate(20.2 22.1) scale(0.2514)" fill="#FFFFFF"><path d="M81.86 159.82A51.25 51.25 0 1 1 94.83 77.92L121.17 104.26A12.75 12.75 0 0 1 103.14 122.29L85.36 104.51A12.75 12.75 0 0 0 67.33 122.54L93.67 148.88A51.25 51.25 0 1 0 106.64 66.98" fill="none" stroke="#FFFFFF" stroke-width="13"/><circle cx="50.25" cy="23" r="23.5"/><circle cx="138.25" cy="23" r="23.5"/></g></svg>'
      +'<h1 style="margin:0 0 10px;font-size:26px;line-height:1.2;font-weight:700">Waiting for a connection</h1>'
      +'<p style="margin:0 0 24px;color:#5C616A;font-size:16px;line-height:1.55">Pivotroom couldn\\'t load properly. Check your internet connection. We\\'ll reload as soon as you\\'re back online.</p>'
      +'<button type="button" style="height:48px;padding:0 28px;border:0;border-radius:999px;background:#0D0F12;color:#fff;font:inherit;font-size:15px;font-weight:600;cursor:pointer">Try again</button>'
      +'</div>';
    d.querySelector('button').onclick=reload;
    document.body.appendChild(d);
    window.addEventListener('online',autoReload);
    // Also check every 10 seconds: "online" doesn't fire when the network
    // was up but the site wasn't reachable.
    setInterval(function(){
      fetch(location.href,{method:'HEAD',cache:'no-store'}).then(function(r){if(r.ok)autoReload()}).catch(function(){});
    },10000);
  }
  function check(){
    if(ok()){try{sessionStorage.removeItem('pr-guard-reloads')}catch(e){}return}
    show();
  }
  if(document.readyState==='complete')setTimeout(check,300);
  else window.addEventListener('load',function(){setTimeout(check,300)});
})();`;

export function StyleGuard() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
