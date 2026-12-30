/* Tool icons: consistent inline SVG set (24×24, stroke=currentColor).
   Kept separate from UI so the toolbar stays a thin view layer. */

const svg = (body) => `<svg class="ed-tool-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const TOOL_ICONS = {
  brush: svg('<path d="M11 13L18 6l2 2-7 7z"/><path d="M12.2 11.8l2 2"/><path d="M11 13l-5.8 6.8c-.6.8.2 1.6 1 1.2L13 15z"/>'),
  pencil: svg('<path d="M15.8 3.8l4.4 4.4L9 19.4l-4.3 1.1L5.8 16 15.8 3.8z"/><path d="M13.8 5.8l4.4 4.4"/><path d="M4.4 20.6l-1 1"/>'),
  eraser: svg('<path d="M6.2 11.2L16.8 4.4l3.4 4.6-10.6 6.8z"/><path d="M3 20.5h18"/>'),
  marker: svg('<rect x="9" y="2.5" width="6" height="8" rx="1.2"/><path d="M9 7h6"/><rect x="9" y="10.5" width="6" height="5"/><path d="M9.6 15.5h4.8l-1.2 5.5h-2.4z" fill="currentColor" stroke="none" opacity=".9"/>'),
  spray: svg('<rect x="9" y="9" width="6" height="11" rx="1.4"/><path d="M11 9V6.6h2V9"/><path d="M12 6.6V4.9"/><path d="M17.6 3.4h.01M20 6h.01M18.9 9.1h.01M21.1 11.3h.01" stroke-width="2.4"/><circle cx="12" cy="14.5" r="1" fill="currentColor" stroke="none"/>'),
  softBrush: svg('<path d="M11 13L18 6l2 2-7 7z"/><circle cx="9" cy="16" r="4.8" fill="currentColor" stroke="none" opacity=".18"/><circle cx="9" cy="16" r="3.3" fill="currentColor" stroke="none" opacity=".45"/><circle cx="9" cy="16" r="1.9" fill="currentColor" stroke="none" opacity=".85"/>'),
  hardBrush: svg('<path d="M11 13L18 6l2 2-7 7z"/><circle cx="9" cy="16" r="3.9" fill="currentColor" stroke="none"/>'),
  pixelBrush: svg('<path d="M11 13L18 6l2 2-7 7z"/><rect x="9" y="12" width="3" height="3" fill="currentColor" stroke="none" opacity=".5"/><rect x="6" y="15" width="3" height="3" fill="currentColor" stroke="none" opacity=".8"/><rect x="9" y="15" width="3" height="3" fill="currentColor" stroke="none"/><rect x="6" y="18" width="3" height="3" fill="currentColor" stroke="none"/><rect x="9" y="18" width="3" height="3" fill="currentColor" stroke="none" opacity=".65"/>'),
  line: svg('<path d="M6 18L18 6"/><circle cx="5" cy="19" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="5" r="1.7" fill="currentColor" stroke="none"/>'),
  rectangle: svg('<rect x="4" y="6" width="16" height="12" rx="1"/>'),
  roundedRect: svg('<rect x="4" y="6" width="16" height="12" rx="4"/>'),
  ellipse: svg('<ellipse cx="12" cy="12" rx="8" ry="6"/>'),
  polygon: svg('<path d="M12 3.8l7.2 5.2-2.7 8.5H7.5L4.8 9 12 3.8z"/><circle cx="12" cy="3.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="19.2" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="16.5" cy="17.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="7.5" cy="17.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.8" cy="9" r="1.1" fill="currentColor" stroke="none"/>'),
  bucket: svg('<path d="M8 9a4 4 0 018 0"/><path d="M5.5 9h13l-1.7 11.5H7.2z"/><path d="M6.4 13h11.2"/><circle cx="12" cy="16.8" r="1.6" fill="currentColor" stroke="none" opacity=".9"/>'),
  eyedropper: svg('<path d="M2.2 21.8l1-4 9.4-9.4 3 3-9.4 9.4-4 1z"/><path d="M14.6 5.4l4-4 3 3-4 4"/><path d="M17.6 6.4l3.9 3.9"/><path d="M11.1 11.1l3.9 3.9"/>'),
  text: svg('<path d="M4.5 5h15"/><path d="M12 5v14"/><path d="M8.5 19h7"/>'),
  blur: svg('<path d="M2.8 12.5h2.6M18.6 12.5h2.6" opacity=".55"/><path d="M12 3.4c2.7 3.4 4.9 6.1 4.9 8.9a4.9 4.9 0 11-9.8 0c0-2.8 2.2-5.5 4.9-8.9z"/><path d="M9.4 13.4c.8-.7 1.7-.7 2.6 0 .8.7 1.7.7 2.6 0"/>'),
  sharpen: svg('<path d="M11 4l1.7 5.3L18 11l-5.3 1.7L11 18l-1.7-5.3L4 11l5.3-1.7L11 4z"/><path d="M18.5 3v3M17 4.5h3"/>'),
  lighten: svg('<circle cx="12" cy="12" r="3.4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/>'),
  darken: svg('<path d="M20 14.6A8.4 8.4 0 1110 4.2a6.7 6.7 0 0010 10.4z"/>'),
  selectRect: svg('<rect x="4" y="5" width="16" height="14" rx="1" stroke-dasharray="4 3"/>'),
  selectEllipse: svg('<ellipse cx="12" cy="12" rx="8" ry="6.5" stroke-dasharray="4 3"/>'),
  selectLasso: svg('<path d="M15.8 6.3A7.5 7.5 0 1 0 16.7 16.8"/><path d="M16.7 16.8c1.1 1.6 2.3 2.8 3.6 3.7"/><circle cx="20.4" cy="20.6" r="1.3" fill="currentColor" stroke="none"/>'),
  move: svg('<path d="M12 3v18M3 12h18"/><path d="M8.6 6.4L12 3l3.4 3.4M8.6 17.6L12 21l3.4-3.4M6.4 8.6L3 12l3.4 3.4M17.6 8.6L21 12l-3.4 3.4"/>'),
  crop: svg('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>'),
};
