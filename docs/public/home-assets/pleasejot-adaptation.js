/* Restore the navigation state toggle absent from the static source snapshot. */
(function () {
 'use strict';
 const nav=document.querySelector('.nav-header');
 const toggle=document.getElementById('pj-menu-toggle');
 const menu=document.getElementById('pj-mobile-nav');
 const update=()=>{const moved=window.scrollY>0;nav.classList.toggle('nav-header-scrolled',moved);nav.classList.toggle('nav-header-default',!moved);};
 function close(){menu.hidden=true;toggle.setAttribute('aria-expanded','false');}
 toggle.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;toggle.setAttribute('aria-expanded',String(open));});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){close();toggle.focus();}});
 document.addEventListener('click',e=>{if(!nav.contains(e.target))close();});
 window.addEventListener('scroll',update,{passive:true});
 window.addEventListener('resize',()=>{if(innerWidth>=1280)close();},{passive:true});
 const scheme=matchMedia('(prefers-color-scheme: dark)');
 const theme=()=>{document.documentElement.classList.toggle('dark',scheme.matches);window.dispatchEvent(new Event('resize'));};
 scheme.addEventListener('change',theme);theme();
 update();
})();
