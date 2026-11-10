/** Open the settings sheet from any page (the header with the gear only exists on the forecast page). */
export const openSettings = () => window.dispatchEvent(new Event('aufish-settings'));
export const onOpenSettings = (f: () => void) => { window.addEventListener('aufish-settings', f); return () => window.removeEventListener('aufish-settings', f); };
