import type { ReactNode } from 'react';
export const uiVersion: string;
/** Family header. The logo opens the product switcher; the wordmark is a link to `homeHref` (default '/'). When `onHome` is given, a plain left click on the wordmark (or the switcher's current-product row) calls it instead of navigating. */
export function FamilyBar(props: {product:string;name:string;logo?:string;homeHref?:string;onHome?:()=>void;locale?:string;languageControl?:ReactNode;accountControl?:ReactNode;account?:{name:string;signOutLabel:string;onSignOut:()=>void};status?:string;actions?:ReactNode;appearanceControl?:ReactNode}): ReactNode;
/** Logo button plus product-switcher dialog, for hosts that keep their own header (0.6.5). */
export function ProductSwitcher(props: {product:string;name:string;logo?:string;homeHref?:string;onHome?:()=>void;locale?:string;status?:string;className?:string}): ReactNode;
export function ProductNav(props: {items:{id:string;label:string;icon?:string;count?:string|number}[];selected:string;onSelect:(id:string)=>void;locale?:string;label?:string}): ReactNode;

export function CompactControl(props:{kind:"language"|"appearance"|"account";children:ReactNode;title?:string}): ReactNode;
