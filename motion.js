/* Smart Tools motion layer — only task-relevant interactions */
(()=>{
  "use strict";
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine=window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));

  // 1. Magnetic action buttons: tiny pointer-follow response, desktop only.
  if(!reduce&&fine){
    $$(".btn").forEach(button=>{
      button.classList.add("motion-magnetic");
      button.addEventListener("pointermove",event=>{
        if(button.disabled)return;
        const rect=button.getBoundingClientRect();
        const dx=(event.clientX-rect.left-rect.width/2)/rect.width;
        const dy=(event.clientY-rect.top-rect.height/2)/rect.height;
        button.style.setProperty("--motion-mx",(dx*3.5).toFixed(2)+"px");
        button.style.setProperty("--motion-my",(dy*2.5).toFixed(2)+"px");
      });
      button.addEventListener("pointerleave",()=>{
        button.style.setProperty("--motion-mx","0px");
        button.style.setProperty("--motion-my","0px");
      });
    });
  }

  // 2. Theme switch squash: animate from the actual previous state.
  const themeSwitch=$(".theme-switch");
  const thumb=$(".switch-thumb",themeSwitch||document);
  if(themeSwitch&&thumb&&!reduce){
    themeSwitch.addEventListener("click",()=>{
      const nowDark=document.body.classList.contains("dark");
      const start=nowDark?"translateX(0px) scaleX(1)":"translateX(36px) scaleX(1)";
      const squash=nowDark?"translateX(13px) scaleX(1.28) scaleY(.82)":"translateX(23px) scaleX(1.28) scaleY(.82)";
      const end=nowDark?"translateX(36px) scaleX(1)":"translateX(0px) scaleX(1)";
      thumb.animate([{transform:start},{transform:squash,offset:.42},{transform:end}],{duration:360,easing:"cubic-bezier(.2,.85,.25,1)"});
    });
  }

  // 3. Sliding pill only on the real Color Harmony tabs.
  const tabGroup=$("#colorHarmonyTabs");
  if(tabGroup){
    tabGroup.classList.add("motion-tabs");
    const pill=document.createElement("span");
    pill.className="motion-tab-indicator";
    pill.setAttribute("aria-hidden","true");
    tabGroup.prepend(pill);
    const syncTabs=()=>{
      const active=$("button.active",tabGroup);
      if(!active)return;
      const groupRect=tabGroup.getBoundingClientRect();
      const buttonRect=active.getBoundingClientRect();
      tabGroup.style.setProperty("--motion-tab-x",(buttonRect.left-groupRect.left+tabGroup.scrollLeft)+"px");
      tabGroup.style.setProperty("--motion-tab-w",buttonRect.width+"px");
    };
    tabGroup.addEventListener("click",()=>requestAnimationFrame(syncTabs));
    new ResizeObserver(syncTabs).observe(tabGroup);
    new MutationObserver(syncTabs).observe(tabGroup,{subtree:true,attributes:true,attributeFilter:["class"]});
    requestAnimationFrame(syncTabs);
  }

  // 4. Real indeterminate progress while existing processing functions run.
  const busyPattern=/processing|compressing|merging|extracting|converting|preparing|resizing|generating|scanning/i;
  const watchedButtons=new WeakSet();
  const watchButton=button=>{
    if(watchedButtons.has(button))return;
    watchedButtons.add(button);
    const observer=new MutationObserver(()=>{
      const busy=button.disabled||busyPattern.test(button.textContent||"");
      button.classList.toggle("motion-processing",busy);
      if(!busy)button.dataset.motionRun="";
    });
    observer.observe(button,{attributes:true,attributeFilter:["disabled"],childList:true,characterData:true,subtree:true});
  };
  $$(".btn").forEach(watchButton);
  new MutationObserver(records=>{
    records.forEach(record=>record.addedNodes.forEach(node=>{
      if(node.nodeType!==1)return;
      if(node.matches?.(".btn"))watchButton(node);
      node.querySelectorAll?.(".btn").forEach(watchButton);
    }));
  }).observe(document.body,{childList:true,subtree:true});

  // 5. Skeleton handoff for real image previews (not fake loading delays).
  const finishPreview=img=>{
    const card=img.closest(".preview-item");
    if(!card)return;
    const done=()=>card.classList.remove("motion-image-loading");
    if(img.complete){done();return;}
    card.classList.add("motion-image-loading");
    img.addEventListener("load",done,{once:true});
    img.addEventListener("error",done,{once:true});
  };
  $$(".preview-item img").forEach(finishPreview);
  new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{
    if(node.nodeType!==1)return;
    if(node.matches?.(".preview-item img"))finishPreview(node);
    node.querySelectorAll?.(".preview-item img").forEach(finishPreview);
  }))).observe(document.body,{childList:true,subtree:true});

  // 6. Origin-aware Coming Soon dialog: expands from the tool the user selected.
  let lastOrigin=null;
  document.addEventListener("click",event=>{
    const card=event.target.closest(".tool");
    if(!card)return;
    const rect=card.getBoundingClientRect();
    lastOrigin={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  },true);
  if(typeof window.comingSoon==="function"){
    const originalComingSoon=window.comingSoon;
    window.comingSoon=function(){
      const result=originalComingSoon.apply(this,arguments);
      const overlay=$("#comingSoonOverlay");
      const dialog=$(".coming-soon-dialog",overlay||document);
      if(dialog&&lastOrigin){
        requestAnimationFrame(()=>{
          const rect=dialog.getBoundingClientRect();
          dialog.style.setProperty("--motion-origin-x",(lastOrigin.x-rect.left)+"px");
          dialog.style.setProperty("--motion-origin-y",(lastOrigin.y-rect.top)+"px");
        });
      }
      return result;
    };
  }

  // 7. Very restrained desktop card tilt; disabled on touch and reduced-motion devices.
  if(!reduce&&fine){
    $$(".tool").forEach(card=>{
      card.addEventListener("pointermove",event=>{
        const rect=card.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width-.5;
        const y=(event.clientY-rect.top)/rect.height-.5;
        card.style.setProperty("--motion-rx",(-y*1.4).toFixed(2)+"deg");
        card.style.setProperty("--motion-ry",(x*1.8).toFixed(2)+"deg");
        card.classList.add("motion-tilt");
      });
      card.addEventListener("pointerleave",()=>{
        card.classList.remove("motion-tilt");
        card.style.setProperty("--motion-rx","0deg");
        card.style.setProperty("--motion-ry","0deg");
      });
    });
  }

  document.documentElement.classList.add("smart-tools-motion-ready");
})();