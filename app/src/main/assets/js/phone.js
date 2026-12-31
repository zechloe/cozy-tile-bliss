// The phone's side of the game: saving in Android's own storage, which Google backs up, and vibration. Opened in a browser, it uses the browser's
const Store=window.Phone?{getItem:k=>Phone.get(k),setItem:(k,v)=>Phone.set(k,v)}:localStorage;
if(window.Phone)document.documentElement.style.setProperty('--top',Phone.top()+'px');
if(window.Phone)Object.defineProperty(navigator,'vibrate',{configurable:true,value:n=>{Phone.buzz([].concat(n).map(x=>Math.round(+x)||1).join());return true}});
