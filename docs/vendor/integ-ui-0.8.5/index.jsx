import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { shellLabels, productGroups, withNotifyItem } from './labels.js';
import { logos } from './logos.js';
import { iconMarkup, controlTitle, initialOf } from './icons.js';
export const uiVersion = '0.8.5';
const themeKey = 'integ-ui.appearance';
function readTheme() { try { const value=localStorage.getItem(themeKey); return ['light','dark','system'].includes(value) ? value : 'system'; } catch { return 'system'; } }
function useAppearance(enabled = true) {
  const [theme,setTheme]=useState(readTheme);
  useEffect(()=>{
    if (!enabled) return;
    const media=window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply=()=>{document.documentElement.dataset.integTheme=theme==='system' ? (media?.matches?'dark':'light') : theme;};
    apply(); media?.addEventListener('change',apply);
    return()=>media?.removeEventListener('change',apply);
  },[theme,enabled]);
  useEffect(()=>{const update=event=>{if(event.key===themeKey)setTheme(readTheme());};window.addEventListener('storage',update);return()=>window.removeEventListener('storage',update);},[]);
  return [theme,value=>{setTheme(value);try{localStorage.setItem(themeKey,value);}catch{/* Origin storage may be disabled. */}}];
}
// Deprecated props still render for one version (0.8.x) but say so once in development builds.
const warned=new Set();
function devWarn(key,message) {
  let dev=false;
  try { dev = process.env.NODE_ENV !== 'production'; } catch { dev = false; }
  if (!dev || warned.has(key)) return;
  warned.add(key);
  console.warn(`@integ-life/ui ${uiVersion}: ${message}`);
}
function Modal({open,onClose,title,closeLabel,children}) {
  const ref=useRef(null), titleId=useId();
  useEffect(()=>{
    if(!open)return;
    const previous=document.activeElement;
    ref.current?.showModal();
    return()=>{ref.current?.close();if(previous instanceof HTMLElement && previous.isConnected)previous.focus();};
  },[open]);
  return <dialog ref={ref} className="il-dialog" aria-labelledby={titleId} onCancel={onClose} onClose={onClose} onClick={event=>{if(event.target===ref.current){const box=ref.current.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)onClose();}}}>
    <div className="il-dialog-head"><h2 id={titleId}>{title}</h2><button type="button" className="il-control" onClick={onClose} aria-label={closeLabel}>×</button></div>{children}
  </dialog>;
}
function Icon({kind}) { return <span className="il-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:iconMarkup(kind)}}/>; }
export function CompactControl({kind,children,title}) {
  return <div className={`il-icon-slot il-icon-slot--${kind}`} title={title} onPointerEnter={event=>{if(!title)event.currentTarget.title=controlTitle(event.currentTarget);}} onFocusCapture={event=>{if(!title)event.currentTarget.title=controlTitle(event.currentTarget);}}><Icon kind={kind}/>{children}</div>;
}
// A plain left click on the wordmark calls onHome (SPA navigation); modified clicks keep the browser's link behavior.
function plainClick(event) { return event.button===0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey; }
function ProductsDialog({open,onClose,product,name,logo,homeHref,onHome,locale,status}) {
  const labels=shellLabels(locale);
  return <Modal open={open} onClose={onClose} title={labels.products} closeLabel={labels.close}><a className="il-current-product" href={homeHref} onClick={event=>{onClose();if(onHome&&plainClick(event)){event.preventDefault();onHome();}}}><img src={logo} alt="" width="28" height="28"/><strong>{name}</strong><span aria-hidden="true">↗</span></a>{status&&<p className="il-status">{status}</p>}<nav className="il-product-groups" aria-label={labels.products}>{productGroups(locale).map(group=><section className="il-product-group" key={group.id} aria-label={group.label}><h3>{group.label}</h3><div className="il-product-list">{group.products.map(item=><a key={item.id} href={item.href} aria-current={item.id===product?'page':undefined}><img src={item.logo} alt="" width="40" height="40"/><span className="il-product-copy"><strong>{item.name}</strong><small>{item.description}</small></span></a>)}</div></section>)}</nav><a className="il-home-link" href="https://integ.life/">{labels.home} ↗</a></Modal>;
}
// The switcher trigger: the product logo plus a small chevron (0.8.0), so it reads as a menu.
function SwitchButton({name,logo,labels,open,onOpen,className='il-control il-switch'}) {
  return <button type="button" className={`${className} il-switch--chevron`} aria-haspopup="dialog" aria-expanded={open} aria-label={labels.products} title={`${name} · ${labels.products}`} onClick={onOpen}><img src={logo} alt="" width="28" height="28"/><Icon kind="chevron"/></button>;
}
/** The logo button and its product-switcher dialog, for hosts that keep their own header. */
export function ProductSwitcher({product,name,logo=logos[product]||logos.home,homeHref='/',onHome,locale='en',status,className='il-control il-switch'}) {
  const labels=shellLabels(locale), [open,setOpen]=useState(false);
  return <><SwitchButton name={name} logo={logo} labels={labels} open={open} onOpen={()=>setOpen(true)} className={className}/><ProductsDialog open={open} onClose={()=>setOpen(false)} product={product} name={name} logo={logo} homeHref={homeHref} onHome={onHome} locale={locale} status={status}/></>;
}
// Anchored dropdown in the top layer (popover) so host z-index and overflow cannot clip it.
function Menu({open,onClose,anchor,label,children}) {
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const menu=ref.current; if(!menu)return;
    const native=typeof menu.showPopover==='function';
    const isOpen=()=>native ? menu.matches(':popover-open') : menu.hasAttribute('data-open');
    if(open){
      const box=anchor.current?.getBoundingClientRect();
      if(box){ menu.style.top=`${Math.round(box.bottom+6)}px`; menu.style.right=`${Math.max(8,Math.round(document.documentElement.clientWidth-box.right))}px`; }
      if(!isOpen()){ if(native){ try{menu.showPopover();}catch{/* Already open or detached. */} } else menu.setAttribute('data-open',''); }
      menu.querySelector('select,a[href],button')?.focus({preventScroll:true});
    } else if(isOpen()){ if(native){ try{menu.hidePopover();}catch{/* Already closed. */} } else menu.removeAttribute('data-open'); }
  },[open,anchor]);
  useEffect(()=>{
    const menu=ref.current; if(!menu)return;
    const toggled=event=>{if(event.newState==='closed')onClose();};
    menu.addEventListener('toggle',toggled);
    // Fallback light dismiss where the Popover API is missing.
    const outside=event=>{if(open&&typeof menu.showPopover!=='function'&&!menu.contains(event.target)&&!anchor.current?.contains(event.target))onClose();};
    const escape=event=>{if(open&&event.key==='Escape')onClose();};
    document.addEventListener('pointerdown',outside); document.addEventListener('keydown',escape);
    return()=>{menu.removeEventListener('toggle',toggled);document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[open,onClose,anchor]);
  return <div ref={ref} className="il-menu" popover="auto" role="dialog" aria-label={label}>{children}</div>;
}
// Opening a light-dismiss popover from its own trigger: the pointerdown already closed it, so remember and do not reopen.
function useMenuTrigger() {
  const [open,setOpen]=useState(false), anchor=useRef(null), closedByPointer=useRef(false);
  const triggerProps={ref:anchor,'aria-expanded':open,onPointerDown:()=>{closedByPointer.current=open;},onClick:()=>{if(closedByPointer.current){closedByPointer.current=false;setOpen(false);return;}setOpen(value=>!value);}};
  return {open,setOpen,anchor,triggerProps,close:()=>setOpen(false)};
}
const iconNode = icon => typeof icon==='string' ? <span className="il-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:icon.trim().startsWith('<')?icon:iconMarkup(icon)}}/> : <span className="il-icon" aria-hidden="true">{icon}</span>;
function ActionButton({action,className,onDone,withLabel}) {
  const content=<>{iconNode(action.icon)}{withLabel&&<span className="il-menu-label">{action.label}</span>}{action.badge!==undefined&&action.badge!==null&&action.badge!==''&&<span className="il-badge">{action.badge}</span>}</>;
  const common={className,title:withLabel?undefined:action.label,'aria-label':withLabel?undefined:(action.badge?`${action.label} (${action.badge})`:action.label)};
  if(action.href) return <a {...common} href={action.href} onClick={event=>{onDone?.();if(action.onSelect&&plainClick(event)){event.preventDefault();action.onSelect(event);}}}>{content}</a>;
  return <button type="button" {...common} aria-pressed={action.pressed===undefined?undefined:!!action.pressed} onClick={event=>{onDone?.();action.onSelect?.(event);}}>{content}</button>;
}
function LanguageSelect({language,labels,className}) {
  return <select className={className} aria-label={labels.language} value={language.value} onChange={event=>{const option=language.options.find(item=>item.value===event.target.value);if(option?.href&&!language.onChange){window.location.assign(option.href);return;}language.onChange?.(event.target.value,option);}}>{language.options.map(option=><option key={option.value} value={option.value} lang={option.value}>{option.label}</option>)}</select>;
}
function AppearanceSelect({appearance,labels,className}) {
  return <select className={className} aria-label={labels.appearance} value={appearance.value} onChange={event=>appearance.onChange(event.target.value)}>{appearance.options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>;
}
const PHONE_ACTIONS=2;
/**
 * Family header, 0.8.0 layout: [logo ▾ | wordmark] … [host actions][signed out: language, appearance, Sign in | signed in: avatar menu].
 * The avatar menu holds name/email, host account items, phone overflow actions, language, appearance and sign out.
 */
export function FamilyBar({product,name,logo=logos[product]||logos.home,homeHref='/',onHome,locale='en',status,actions,language,appearance=true,account,signIn,variant='bar',languageControl,accountControl,appearanceControl}) {
  const labels=shellLabels(locale);
  if(languageControl!==undefined) devWarn('languageControl','FamilyBar `languageControl` is deprecated; pass `language={{value, options, onChange}}` so the shell can move it into the account menu.');
  if(accountControl!==undefined) devWarn('accountControl','FamilyBar `accountControl` is deprecated; pass `account={{name, email, avatarUrl, items, onSignOut}}` or `signIn={{href}}`.');
  if(appearanceControl!==undefined) devWarn('appearanceControl','FamilyBar `appearanceControl` is deprecated; pass `appearance={false}` or `appearance={{value, options, onChange}}`.');
  const shellTheme=appearance===true&&appearanceControl===undefined;
  const [theme,setTheme]=useAppearance(shellTheme);
  const appearanceModel=shellTheme ? {value:theme,onChange:setTheme,options:[{value:'system',label:labels.system},{value:'light',label:labels.light},{value:'dark',label:labels.dark}]} : (appearance&&typeof appearance==='object'?appearance:null);
  const [productsOpen,setProductsOpen]=useState(false);
  const menu=useMenuTrigger();
  const list=Array.isArray(actions)?actions.filter(Boolean):null;
  const overflow=list?list.slice(PHONE_ACTIONS):[];
  const floating=variant==='floating';
  const signedIn=!!account;
  const menuTrigger=signedIn||floating||overflow.length>0;
  const languageModel=language&&language.options?.length?language:null;
  // Pre-0.8 `account` objects had no items: keep their "Manage account" link.
  // 0.8.3: every signed-in menu ends its account items with "Notification settings" → notify.integ.life.
  const accountItems=signedIn ? withNotifyItem(account.items ?? [{id:'manage',label:labels.manageAccount,href:'https://auth.integ.life/'}], account, product, labels) : [];
  // Signed out on a normal bar, language and appearance sit in the bar; otherwise they move into the menu.
  const inMenu=signedIn||floating;
  const menuId=useId();
  return <>
    <header className={`il-family-bar${floating?' il-family-bar--floating':''}`} data-ui-version={uiVersion} data-il-signed-in={signedIn?'':undefined}>
      <div className="il-identity"><SwitchButton name={name} logo={logo} labels={labels} open={productsOpen} onOpen={()=>setProductsOpen(true)}/><a className="il-wordmark" href={homeHref} onClick={event=>{if(onHome&&plainClick(event)){event.preventDefault();onHome();}}}>{name}</a></div>
      <div className="il-bar-actions">
        {list ? (list.length>0&&<div className="il-actions" data-il-actions="">{list.map((action,index)=><ActionButton key={action.id||index} action={action} className={`il-control il-action${index>=PHONE_ACTIONS?' il-action--overflow':''}`}/>)}</div>) : actions}
        {languageControl&&<CompactControl kind="language">{languageControl}</CompactControl>}
        {!inMenu&&languageModel&&<div className="il-icon-slot il-icon-slot--language" title={`${labels.language}: ${languageModel.options.find(item=>item.value===languageModel.value)?.label||''}`}><Icon kind="language"/><LanguageSelect language={languageModel} labels={labels}/></div>}
        {appearanceControl!==undefined ? (appearanceControl&&<CompactControl kind="appearance" title={labels.appearance}>{appearanceControl}</CompactControl>) : (!inMenu&&appearanceModel&&<div className="il-icon-slot il-icon-slot--appearance" title={`${labels.appearance}: ${appearanceModel.options.find(item=>item.value===appearanceModel.value)?.label||''}`}><Icon kind="appearance"/><AppearanceSelect appearance={appearanceModel} labels={labels}/></div>)}
        {accountControl&&<CompactControl kind="account">{accountControl}</CompactControl>}
        {!signedIn&&signIn&&!floating&&(signIn.href ? <a className="il-control il-signin" href={signIn.href} onClick={event=>{if(signIn.onClick&&plainClick(event)){event.preventDefault();signIn.onClick(event);}}}>{signIn.label||labels.signIn}</a> : <button type="button" className="il-control il-signin" onClick={signIn.onClick}>{signIn.label||labels.signIn}</button>)}
        {menuTrigger&&<button type="button" {...menu.triggerProps} className={`il-control il-menu-trigger${signedIn?' il-account':' il-more'}${!signedIn&&!floating?' il-more--phone':''}`} aria-haspopup="dialog" aria-controls={menuId} aria-label={signedIn?`${labels.accountMenu} · ${account.name||account.email||''}`:labels.more} title={signedIn?[account.name,account.email].filter(Boolean).join(' · '):labels.more}>{signedIn ? (account.avatarUrl ? <img className="il-avatar" src={account.avatarUrl} alt="" width="28" height="28" referrerPolicy="no-referrer"/> : <span className="il-avatar" aria-hidden="true">{initialOf(account.name||account.email)}</span>) : <Icon kind={floating?'language':'more'}/>}</button>}
      </div>
    </header>
    {menuTrigger&&<Menu open={menu.open} onClose={menu.close} anchor={menu.anchor} label={signedIn?labels.accountMenu:labels.more}>
      <div id={menuId} className="il-menu-body">
        {signedIn&&<div className="il-menu-head">{account.avatarUrl ? <img className="il-avatar il-avatar--large" src={account.avatarUrl} alt="" width="36" height="36" referrerPolicy="no-referrer"/> : <span className="il-avatar il-avatar--large" aria-hidden="true">{initialOf(account.name||account.email)}</span>}<span className="il-menu-who">{account.name&&<strong>{account.name}</strong>}{account.email&&<small>{account.email}</small>}</span></div>}
        {accountItems.length>0&&<div className="il-menu-group">{accountItems.map((item,index)=><ActionButton key={item.id||index} action={{...item,icon:item.icon||'account'}} className="il-menu-item" withLabel onDone={menu.close}/>)}</div>}
        {list&&(floating?list:overflow).length>0&&<div className={`il-menu-group${floating?'':' il-menu-overflow'}`}>{(floating?list:overflow).map((action,index)=><ActionButton key={action.id||index} action={action} className="il-menu-item" withLabel onDone={menu.close}/>)}</div>}
        {inMenu&&(languageModel||appearanceModel)&&<div className="il-menu-group">
          {languageModel&&<label className="il-menu-row"><Icon kind="language"/><span className="il-menu-label">{labels.language}</span><LanguageSelect language={languageModel} labels={labels} className="il-menu-select"/></label>}
          {appearanceControl===undefined&&appearanceModel&&<label className="il-menu-row"><Icon kind="appearance"/><span className="il-menu-label">{labels.appearance}</span><AppearanceSelect appearance={appearanceModel} labels={labels} className="il-menu-select"/></label>}
        </div>}
        {!signedIn&&floating&&signIn&&<div className="il-menu-group">{signIn.href ? <a className="il-menu-item il-menu-signin" href={signIn.href} onClick={event=>{menu.close();if(signIn.onClick&&plainClick(event)){event.preventDefault();signIn.onClick(event);}}}><Icon kind="account"/><span className="il-menu-label">{signIn.label||labels.signIn}</span></a> : <button type="button" className="il-menu-item il-menu-signin" onClick={event=>{menu.close();signIn.onClick?.(event);}}><Icon kind="account"/><span className="il-menu-label">{signIn.label||labels.signIn}</span></button>}</div>}
        {signedIn&&account.onSignOut&&<div className="il-menu-group"><button type="button" className="il-menu-item il-signout" onClick={()=>{menu.close();account.onSignOut();}}><Icon kind="signOut"/><span className="il-menu-label">{account.signOutLabel||labels.signOut}</span></button></div>}
      </div>
    </Menu>}
    <ProductsDialog open={productsOpen} onClose={()=>setProductsOpen(false)} product={product} name={name} logo={logo} homeHref={homeHref} onHome={onHome} locale={locale} status={status}/>
  </>;
}
export function ProductNav({items,selected,onSelect,locale='en',label}) {
  const labels=shellLabels(locale), [open,setOpen]=useState(false);
  const list=<nav className="il-nav" aria-label={label||labels.navigation}>{items.map(item=><button key={item.id} type="button" aria-current={item.id===selected?'page':undefined} onClick={()=>{setOpen(false);onSelect(item.id);}}>{item.icon&&<span className="il-nav-icon" aria-hidden="true">{item.icon}</span>}<span>{item.label}</span>{item.count!==undefined&&<small>{item.count}</small>}</button>)}</nav>;
  return <><aside className="il-sidebar"><p className="il-nav-label">{label||labels.navigation}</p>{list}<a className="il-home-link" href="https://integ.life/">Integ.Life ↗</a></aside><div className="il-mobile-nav"><button type="button" className="il-control" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><span aria-hidden="true">☰</span> {items.find(item=>item.id===selected)?.label || labels.navigation}</button></div><Modal open={open} onClose={()=>setOpen(false)} title={label||labels.navigation} closeLabel={labels.close}>{list}</Modal></>;
}
