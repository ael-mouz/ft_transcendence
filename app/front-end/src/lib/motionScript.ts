/** Where this device keeps the player's preferences, in localStorage. */
export const preferencesKey = 'preferences';

/** Runs before the first paint, so that a page never starts with motion the player turned off. */
export const motionScript = `(function () {
  var motion;
  try {
    motion = JSON.parse(localStorage.getItem('${preferencesKey}') || '{}').motion;
  } catch (error) {}
  var still = motion === 'reduced' || (motion !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.dataset.motion = still ? 'reduced' : 'full';
})()`;
