/**
 * Registers <integ-family-bar product name logo home-href locale appearance="none" default-theme variant="floating" sign-in-href sign-in-label>.
 * Properties (re-render on set): `account` {name,email,avatarUrl,items:[{label,href|onSelect,icon}],onSignOut,signOutLabel,notifications},
 *   (0.8.3: "Notification settings" → notify.integ.life is appended after items; `notifications:false` leaves it out),
 * `language` {value, options:[{value,label,href?}], onChange?}, `signIn` {href|onClick,label}, `actions` [{id,label,icon,href|onSelect,badge,pressed}].
 * Host DOM actions: a child with data-il-actions; each element child is one action (the first two stay on phones).
 * Events: `il-home` (cancelable; preventDefault to route in-page), `il-language` {value, option} (cancelable; otherwise option.href navigates),
 * `il-signout` (cancelable; otherwise account.onSignOut runs).
 * Deprecated in 0.8.x (still rendered): `data-il-compact="language|account"`.
 */
export const uiVersion: string;
