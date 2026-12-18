import {useEffect,useRef,type RefObject} from 'react';
export function useDialogFocus(ref:RefObject<HTMLElement|null>,open:boolean,onClose:()=>void){
 const closeRef=useRef(onClose);closeRef.current=onClose;
 useEffect(()=>{
  if(!open||!ref.current)return;
  const previous=document.activeElement instanceof HTMLElement?document.activeElement:null;
  const root=ref.current;
  const focusable=()=>Array.from(root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]')).filter(e=>!e.matches(':disabled')&&e.tabIndex>=0&&!e.closest('[inert]')&&e.getClientRects().length>0&&getComputedStyle(e).visibility==='visible');
  (focusable()[0]??root).focus();
  const key=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();closeRef.current()}
   if(e.key==='Tab'){const nodes=focusable(),first=nodes[0],last=nodes.at(-1);if(!first){e.preventDefault();root.focus()}else if(e.shiftKey&&(document.activeElement===first||!root.contains(document.activeElement))){e.preventDefault();last?.focus()}else if(!e.shiftKey&&(document.activeElement===last||!root.contains(document.activeElement))){e.preventDefault();first.focus()}}
  };
  document.addEventListener('keydown',key);
  const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
  return()=>{document.removeEventListener('keydown',key);document.body.style.overflow=overflow;previous?.focus()};
 },[ref,open]);
}
