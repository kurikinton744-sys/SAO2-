const icons={
  chart:'<path d="M4 20v-5m5 5V9m6 11V4m5 16V7"/>',
  count:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 8h10M8 12h.1m4 0h.1m4 0h.1M8 16h.1m4 0h.1m4 0h.1"/>',
  folder:'<path d="M3 19V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 10h18"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1.2-1 2M12 17h.01"/>',
  notebook:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 8h4m-4 4h4m-4 4h4m4-8h5m-5 4h4"/>',
  undo:'<path d="M4 9h10a6 6 0 0 1 0 12h-3M9 4 4 9l5 5"/>',
  compare:'<path d="M4 4v16h16M8 16v-5m5 5V5m5 11V8"/>',
  next:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  save:'<path d="M5 3h11l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 3v6h8V3M7 21v-7h10v7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  check:'<path d="m4 13 5 5L20 6"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.01"/>',
  target:'<circle cx="12" cy="12" r="8"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>'
};
function icon(id){return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>';}
document.querySelectorAll('[data-ico]').forEach(e=>e.outerHTML=icon(e.dataset.ico));
