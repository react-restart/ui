/**
 * Overlays that are open and close on `esc`. A Modal uses this to leave the
 * key to an overlay that was opened after it.
 */
const openOverlays = new Set<object>();

export default openOverlays;
