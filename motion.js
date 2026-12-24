/* SMART TOOLS — High-craft motion layer */
(()=> {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];

  // Header search + origin-aware quick menu
  const header = $("header");
  if (header && !$("#motionSearchButton")) {
    const actions=document.createElement("div");
    actions.className="motion-header-actions";
    actions.innerHTML='<button id="motionSearchButton" class="motion-icon-button" type="button" aria-label="Search tools" title="Search tools"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg></button><button id="motionMenuButton" class="motion-icon-button" type="button" aria-label="Quick menu" title="Quick menu"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="19" cy="12" r="1"></circle></svg></button>';
    const theme=$(".theme-switch");
    header.insertBefore(actions,theme||null);
    const search=document.createElement("div");
    search.className="motion-search"; search.id="motionSearch";
    search.innerHTML='<span class="motion-search-icon">⌕</span><input type="search" id="motionSearchInput" placeholder="Search tools…" autocomplete="off" aria-label="Search tools"><button type="button" id="motionSearchClose" aria-label="Close search">×</button>';
    header.insertAdjacentElement("afterend",search);
    const menu=document.createElement("div");
    menu.className="motion-quick-menu"; menu.id="motionQuickMenu";
    menu.innerHTML='<button type="button" data-menu-action="top">↑ <span>Back to top</span></button><button type="button" data-menu-action="theme">◐ <span>Switch appearance</span></button><button type="button" data-menu-action="favorites">♡ <span>Show favorites</span></button>';
    document.body.append(menu);

    const searchBtn=$("#motionSearchButton"), menuBtn=$("#motionMenuButton"), input=$("#motionSearchInput");
    const closeSearch=()=>{search.classList.remove("is-open");input.value="";filterTools("");searchBtn.classList.remove("is-active");};
    searchBtn.addEventListener("click",()=>{menu.classList.remove("is-open");search.classList.toggle("is-open");searchBtn.classList.toggle("is-active");if(search.classList.contains("is-open"))setTimeout(()=>input.focus(),180);else closeSearch();});
    $("#motionSearchClose").addEventListener("click",closeSearch);
    input.addEventListener("input",()=>filterTools(input.value));
    menuBtn.addEventListener("click",e=>{
      const r=menuBtn.getBoundingClientRect();
      menu.style.setProperty("--menu-origin-x",Math.max(12,r.right- r.left/2)+"px");
      menu.style.top=(r.bottom+10)+"px";
      menu.style.right=Math.max(12,innerWidth-r.right)+"px";
      menu.classList.toggle("is-open"); menu.style.transformOrigin="top right";
      menuBtn.classList.toggle("is-active",menu.classList.contains("is-open"));
    });
    menu.addEventListener("click",e=>{
      const action=e.target.closest("[data-menu-action]")?.dataset.menuAction;
      if(!action)return;
      menu.classList.remove("is-open");menuBtn.classList.remove("is-active");
      if(action==="top")window.scrollTo({top:0,behavior:reduceMotion?"auto":"smooth"});
      if(action==="theme")window.toggleTheme?.();
      if(action==="favorites"){filterTools(" ");const fav=loadFavs();$$(".tool").forEach(card=>card.hidden=!fav.includes(card.dataset.motionToolId));}
    });
    document.addEventListener("click",e=>{if(!menu.contains(e.target)&&!menuBtn.contains(e.target)){menu.classList.remove("is-open");menuBtn.classList.remove("is-active");}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeSearch();menu.classList.remove("is-open");}});
  }

  function filterTools(query){
    const q=query.trim().toLowerCase();
    $$(".tool").forEach(card=>{card.hidden=!!q&&!card.innerText.toLowerCase().includes(q);});
    $$(".section-title").forEach(title=>{const grid=title.nextElementSibling;if(grid?.classList.contains("grid"))title.hidden=!$$(".tool:not([hidden])",grid).length;});
  }

  // Persistent favourites + liquid heart interaction
  const FAV_KEY="smartTools_motionFavorites_v1";
  function loadFavs(){try{return JSON.parse(localStorage.getItem(FAV_KEY)||"[]")}catch(_){return[]}}
  function saveFavs(v){try{localStorage.setItem(FAV_KEY,JSON.stringify(v))}catch(_){}}
  $$(".tool").forEach((card,index)=>{
    const title=$("h3",card)?.textContent?.trim()||"tool";
    const id=title.toLowerCase().replace(/[^a-z0-9]+/g,"-")||String(index);
    card.dataset.motionToolId=id;
    if(!$(".motion-favorite",card)){
      const fav=document.createElement("button");fav.type="button";fav.className="motion-favorite";fav.setAttribute("aria-label","Add "+title+" to favorites");fav.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.8a5.4 5.4 0 0 0-7.6 0L12 6l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6l1.2 1.2L12 21l7.6-7.4 1.2-1.2a5.4 5.4 0 0 0 0-7.6Z"></path></svg>';
      card.append(fav);
      const sync=()=>{const on=loadFavs().includes(id);fav.classList.toggle("is-favorite",on);fav.setAttribute("aria-pressed",String(on));fav.setAttribute("aria-label",(on?"Remove ":"Add ")+title+" "+(on?"from":"to")+" favorites");};
      sync();
      fav.addEventListener("click",e=>{e.stopPropagation();const list=loadFavs(),at=list.indexOf(id);if(at>=0)list.splice(at,1);else list.push(id);saveFavs(list);sync();fav.classList.remove("heart-pop");void fav.offsetWidth;fav.classList.add("heart-pop");});
    }
  });

  // Magnetic buttons (desktop pointer devices) + button-to-progress micro-feedback
  if(!reduceMotion && matchMedia("(pointer:fine)").matches){
    $$(".btn,.theme-switch,.motion-icon-button").forEach(el=>{
      el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;el.style.setProperty("--mag-x",(x*7)+"px");el.style.setProperty("--mag-y",(y*5)+"px");});
      el.addEventListener("pointerleave",()=>{el.style.setProperty("--mag-x","0px");el.style.setProperty("--mag-y","0px");});
    });
  }
  document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn");if(!b||b.disabled)return;b.classList.add("motion-press-progress");});
  ["pointerup","pointercancel","click"].forEach(type=>document.addEventListener(type,e=>{const b=e.target.closest?.(".btn");if(b)setTimeout(()=>b.classList.remove("motion-press-progress"),type==="click"?720:120);}));

  // Toggle squash pulse while preserving the existing theme handler
  const theme=$(".theme-switch");
  theme?.addEventListener("click",()=>{theme.classList.remove("toggle-squash");void theme.offsetWidth;theme.classList.add("toggle-squash");setTimeout(()=>theme.classList.remove("toggle-squash"),420);});

  // Tab pill glide for existing segmented tab groups
  function setupTabGlide(group){
    if(group.dataset.motionTabsReady)return;group.dataset.motionTabsReady="1";group.classList.add("motion-tabs");
    const indicator=document.createElement("span");indicator.className="motion-tab-indicator";group.prepend(indicator);
    const move=()=>{const active=$("button.active,[aria-selected=true]",group);if(!active)return;const a=active.getBoundingClientRect(),g=group.getBoundingClientRect();indicator.style.width=a.width+"px";indicator.style.transform="translateX("+(a.left-g.left)+"px)";};
    group.addEventListener("click",()=>requestAnimationFrame(move));new ResizeObserver(move).observe(group);requestAnimationFrame(move);
  }
  ["#colorHarmonyTabs",'[role="tablist"]'].forEach(sel=>$$(sel).forEach(setupTabGlide));

  // Velocity tilt on tool cards
  if(!reduceMotion && matchMedia("(pointer:fine)").matches){
    $$(".tool").forEach(card=>{
      card.addEventListener("pointermove",e=>{const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;card.style.setProperty("--tilt-x",((.5-y)*5)+"deg");card.style.setProperty("--tilt-y",((x-.5)*6)+"deg");});
      card.addEventListener("pointerleave",()=>{card.style.setProperty("--tilt-x","0deg");card.style.setProperty("--tilt-y","0deg");});
    });
  }

  // Hold-to-confirm on destructive favourite removal
  let holdTimer=null,holdReady=false,holdTarget=null;
  document.addEventListener("pointerdown",e=>{
    const target=e.target.closest(".color-remove-favorite");if(!target)return;
    holdTarget=target;holdReady=false;target.classList.add("hold-pending");
    holdTimer=setTimeout(()=>{holdReady=true;target.classList.remove("hold-pending");target.classList.add("hold-confirmed");},720);
  },true);
  const cancelHold=()=>{clearTimeout(holdTimer);if(holdTarget){holdTarget.classList.remove("hold-pending");if(!holdReady)holdTarget.classList.remove("hold-confirmed");}holdTarget=null;};
  document.addEventListener("pointerup",cancelHold,true);document.addEventListener("pointercancel",cancelHold,true);
  document.addEventListener("click",e=>{const target=e.target.closest(".color-remove-favorite");if(!target)return;if(!holdReady){e.preventDefault();e.stopImmediatePropagation();target.classList.add("hold-hint");setTimeout(()=>target.classList.remove("hold-hint"),700);}holdReady=false;},true);

  // Skeleton-to-content handoff on tool panel opening
  if(typeof window.openTool==="function"&&!window.openTool.__motionWrapped){
    const original=window.openTool;
    const wrapped=function(id){
      const result=original.apply(this,arguments),panel=document.getElementById(id);
      if(panel&&!reduceMotion){
        const content=$(".tool-content",panel);
        if(content){content.classList.remove("motion-content-ready");content.classList.add("motion-content-loading");requestAnimationFrame(()=>requestAnimationFrame(()=>{content.classList.remove("motion-content-loading");content.classList.add("motion-content-ready");}));}
      }
      return result;
    };
    wrapped.__motionWrapped=true;window.openTool=wrapped;
  }

  // Hold confirmation affordance is visually explicit
  document.addEventListener("pointerdown",e=>{const b=e.target.closest("[data-hold-confirm]");if(!b)return;b.classList.add("hold-pending");b._holdTimer=setTimeout(()=>{b.dataset.holdReady="1";b.classList.remove("hold-pending");b.classList.add("hold-confirmed");},700);});
  document.addEventListener("pointerup",e=>{const b=e.target.closest("[data-hold-confirm]");if(!b)return;clearTimeout(b._holdTimer);if(!b.dataset.holdReady)b.classList.remove("hold-pending");});
})();