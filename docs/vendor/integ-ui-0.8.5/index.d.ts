import type { ReactNode, MouseEvent } from 'react';
export const uiVersion: string;
/** One host action: a 40px icon button in the bar (the first two stay on phones; the rest move into the menu there). `icon` is an SVG string or a node. */
export interface FamilyAction { id?: string; label: string; icon?: ReactNode | string; href?: string; onSelect?: (event: MouseEvent) => void; badge?: string | number | null; pressed?: boolean }
/** An entry of the account menu (profile, settings, …). */
export interface FamilyMenuItem { id?: string; label: string; icon?: ReactNode | string; href?: string; onSelect?: (event: MouseEvent) => void; badge?: string | number | null }
export interface FamilyLanguage { value: string; options: { value: string; label: string; href?: string }[]; onChange?: (value: string, option?: { value: string; label: string; href?: string }) => void }
export interface FamilyAppearance { value: string; options: { value: string; label: string }[]; onChange: (value: string) => void }
/** Signed in when present. `items` default to a "Manage account" link for pre-0.8 callers. */
export interface FamilyAccount {
  name?: string; email?: string; avatarUrl?: string; items?: FamilyMenuItem[]; onSignOut?: () => void; signOutLabel?: string;
  /** 0.8.3: the menu appends "Notification settings" → https://notify.integ.life/ after `items`; `false` leaves it out. */
  notifications?: boolean;
}
/**
 * Family header (0.8.0): [logo ▾ | wordmark] … [actions][signed out: language, appearance, Sign in | signed in: avatar menu].
 * The logo (with chevron) opens the product switcher; the wordmark links to `homeHref` (`onHome` for SPA routing).
 * `variant="floating"` is for full-screen canvases: two small pills (switcher; menu with language/appearance/sign-in).
 * Deprecated (still rendered in 0.8.x, dev warning): `languageControl`, `accountControl`, `appearanceControl`.
 */
export function FamilyBar(props: {
  product: string; name: string; logo?: string; homeHref?: string; onHome?: () => void; locale?: string; status?: string;
  actions?: FamilyAction[] | ReactNode; language?: FamilyLanguage; appearance?: boolean | FamilyAppearance;
  account?: FamilyAccount | null; signIn?: { href?: string; onClick?: (event: MouseEvent) => void; label?: string } | null;
  variant?: 'bar' | 'floating';
  /** @deprecated pass `language` */ languageControl?: ReactNode;
  /** @deprecated pass `account` / `signIn` */ accountControl?: ReactNode;
  /** @deprecated pass `appearance` */ appearanceControl?: ReactNode;
}): ReactNode;
/** Logo button (with chevron) plus product-switcher dialog, for hosts that keep their own header. */
export function ProductSwitcher(props: {product:string;name:string;logo?:string;homeHref?:string;onHome?:()=>void;locale?:string;status?:string;className?:string}): ReactNode;
export function ProductNav(props: {items:{id:string;label:string;icon?:string;count?:string|number}[];selected:string;onSelect:(id:string)=>void;locale?:string;label?:string}): ReactNode;
/** @deprecated host-owned icon wrapper for pre-0.8 controls. */
export function CompactControl(props:{kind:"language"|"appearance"|"account";children:ReactNode;title?:string}): ReactNode;
