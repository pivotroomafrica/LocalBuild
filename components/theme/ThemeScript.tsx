/** Applies the saved theme before the page paints (no white flash). */
const SCRIPT = `(function(){try{
  var t=localStorage.getItem('pr-theme')||'light';
  var dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme',dark?'dark':'light');
}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
