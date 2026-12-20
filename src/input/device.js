/** Is this a computer (a mouse as the main pointer) or a phone / tablet (a finger)? Decided by the browser's own answer, so a phone never gets keyboard help and a PC never gets touch buttons. */
export const isPC = () => { try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) { return !('ontouchstart' in window); } };
