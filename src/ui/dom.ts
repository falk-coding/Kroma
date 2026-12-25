type Child = Node | string | false | null | undefined;
type Props = Record<string, unknown>;

/** Tiny hyperscript. `html` sets trusted markup (our own icons only), `on*` adds listeners, the rest are attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'disabled') (el as unknown as HTMLButtonElement).disabled = true;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) el.append(c);
  return el;
}

const stroke = (d: string, extra = '') =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/>${extra}</svg>`;

export const icon = {
  back: stroke('M14.5 5.5L8 12l6.5 6.5'),
  close: stroke('M6 6l12 12M18 6L6 18'),
  pause: stroke('M9 6v12M15 6v12'),
  undo: stroke('M8.5 5L4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3'),
  clear: stroke('M8.6 19.5L4 14.9a1.8 1.8 0 0 1 0-2.6L12.3 4a1.8 1.8 0 0 1 2.6 0L20 9.1a1.8 1.8 0 0 1 0 2.6l-7.8 7.8zM8.3 8.1l7.6 7.6M8.6 19.5H20'),
  hint: stroke('M9.5 21.500h5', '<path fill="currentColor" stroke="none" d="M12 1.800a7 7 0 0 0-4.200 12.600c.700.600 1.100 1.300 1.100 2.100v.700c0 .500.400.900.900.900h4.400c.500 0 .900-.400.900-.900v-.700c0-.800.400-1.500 1.100-2.100A7 7 0 0 0 12 1.800z"/>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="3.500" stroke-linejoin="round" d="M7.500 5.200v13.600L19 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M4.500 6v12l8-6zM12.500 6v12l8-6z"/></svg>',
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2.500" stroke-linejoin="round" d="M12 4L3.500 11.500H6V19.500h4V14.500h4v5h4v-8h2.500z"/></svg>',
  restart: stroke('M5 12a7.200 7.200 0 1 0 2.400-5.400M7.800 2.800v4.400h4.400'),
  check: stroke('M4.500 12.800l5 5L19.500 7'),
  tap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 2.500a2 2 0 0 1 2 2V10h6.500a3.500 3.500 0 0 1 3.500 3.500V17a5 5 0 0 1-5 5h-3.500a5 5 0 0 1-3.800-1.700L4 15.200a1.800 1.800 0 0 1 2.500-2.500L7 13V4.500a2 2 0 0 1 2-2z"/></svg>',
  chili: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M15.200 7.200c2.300-1.200 5.300.200 5.300 3.300 0 6.300-7.200 11.300-17.300 10.900-.900 0-1-1.200-.200-1.500 5.200-1.700 7.300-4.300 8.300-8.400.500-2.200 1.800-3.600 3.900-4.300z"/><path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" d="M17.200 5.600c0-1.600.700-2.700 2-3.300"/></svg>',
  help: stroke('M8.300 8.600a3.800 3.800 0 1 1 5.600 3.300c-1.200.700-1.900 1.400-1.900 2.800M12 19.600v.100'),
  ad: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M5 4h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zm4.500 4.200v7.600L16 12z"/></svg>',
  sound: stroke('M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6a8.500 8.500 0 0 1 0 12', '<path fill="currentColor" d="M3.500 9.500h3.500L11.500 5.500v13L7 14.500H3.500z"/>'),
  mute: stroke('M16 9.500l5 5M21 9.500l-5 5', '<path fill="currentColor" d="M3.500 9.500h3.500L11.500 5.500v13L7 14.500H3.500z"/>'),
  crown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round" d="M4 18.500h16L21 7.500l-5 4L12 5l-4 6.500-5-4z"/></svg>',
  zen: stroke('M12 20c-5.500 0-8.500-3-8.500-7.500C7 12.500 10 14 12 17c2-3 5-4.500 8.500-4.500C20.500 17 17.500 20 12 20zM12 16.500c-3-3.500-3-8 0-12 3 4 3 8.500 0 12z'),
  cross: stroke('M7 7l10 10M17 7L7 17'),
  stone: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="6" width="15" height="15" rx="4" fill="currentColor" opacity=".45"/><rect x="4.5" y="3.5" width="15" height="15" rx="4" fill="currentColor"/></svg>',
  map: stroke('M4.5 4.5h5v5h-5zM14.5 4.5h5v5h-5zM4.5 14.5h5v5h-5zM14.5 14.5h5v5h-5z'),
  settings: stroke('M4 7h9M17 7h3M4 17h3M11 17h9', '<circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  stats: stroke('M5 20v-7M12 20V4M19 20v-10'),
  themes: stroke('M12 3.5c3 4 6 6.6 6 10.3a6 6 0 0 1-12 0C6 10.100 9 7.500 12 3.500z'),
  lock: stroke('M6.500 10.500h11v9h-11zM8.700 10.500V8a3.300 3.300 0 0 1 6.600 0v2.500'),
  share: stroke('M12 15V4M8 7.500L12 3.500l4 4M5 13v6.500h14V13'),
  heart: '<svg viewBox="-54 -54 108 108" aria-hidden="true"><path fill="currentColor" d="M0,42C-10,36 -46,10 -46,-13C-46,-30 -34,-40 -22,-40C-12,-40 -4,-34 0,-26C4,-34 12,-40 22,-40C34,-40 46,-30 46,-13C46,10 10,36 0,42Z"/></svg>',
  star: '<svg viewBox="-54 -54 108 108" aria-hidden="true"><path fill="currentColor" stroke="currentColor" stroke-width="10" stroke-linejoin="round" d="M0,-42L12,-15L41,-13L19,6L26,34L0,19L-26,34L-19,6L-41,-13L-12,-15Z"/></svg>',
};

export function button(cls: string, label: string, on: () => void, o: { icon?: string; aria?: string; sub?: string; disabled?: boolean } = {}): HTMLButtonElement {
  return h(
    'button',
    { type: 'button', class: `btn ${cls}`, 'aria-label': o.aria, disabled: o.disabled, onclick: on },
    o.icon && h('span', { class: 'ico', html: o.icon }),
    label && h('span', { class: 'lbl' }, label, o.sub && h('small', {}, o.sub)),
  );
}

export function stars(n: number): HTMLElement {
  return h('span', { class: 'stars', html: [1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${icon.star}</i>`).join('') });
}

/** Modal with focus trap and Esc from the platform. Clicking the backdrop closes it when `dismiss` is set. */
export function dialog(cls: string, title: string, body: Child[], o: { dismiss?: boolean; onclose?: () => void; closeLabel?: string } = {}): { el: HTMLDialogElement; close: () => void } {
  const dismiss = o.dismiss ?? true;
  const close = () => el.open && el.close();
  const el = h(
    'dialog',
    { class: `sheet ${cls}`, 'aria-label': title },
    h('header', {}, h('h2', {}, title), dismiss && button('round small', '', () => close(), { icon: icon.close, aria: o.closeLabel })),
    ...body,
  );
  el.addEventListener('cancel', (e) => !dismiss && e.preventDefault());
  el.addEventListener('close', () => {
    el.remove();
    o.onclose?.();
  });
  el.addEventListener('pointerdown', (e) => {
    if (!dismiss || e.target !== el) return;
    const r = el.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
  });
  document.body.append(el);
  el.showModal();
  return { el, close };
}

/** Radio group drawn as one segmented control. */
export function segmented<T extends string | number>(label: string, options: { value: T; label: string; icon?: string }[], value: T, on: (v: T) => void, cls = ''): HTMLElement {
  const btns = options.map((o) =>
    h('button', { type: 'button', role: 'radio', class: 'seg', 'aria-checked': String(o.value === value), onclick: () => pick(o.value) },
      o.icon && h('span', { class: 'ico', html: o.icon }), h('span', {}, o.label)),
  );
  const pick = (v: T) => {
    btns.forEach((b, i) => b.setAttribute('aria-checked', String(options[i].value === v)));
    on(v);
  };
  return h('div', { class: `segmented ${cls}`, role: 'radiogroup', 'aria-label': label }, ...btns);
}

export function say(text: string): void {
  document.getElementById('live')!.textContent = text;
}

export function toast(text: string, ms = 3800): void {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast', role: 'status' }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), ms);
}
