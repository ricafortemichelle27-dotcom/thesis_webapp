const AUTH_USER_EVENT = "wis-auth-updated";

/** Broadcast an auth user session update to active components within the same tab. */
export function notifyAuthUserUpdated(user) {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new CustomEvent(AUTH_USER_EVENT, { detail: user ?? null }));
}

/** Subscribe to auth user changes emitted within the current browser tab only. */
export function subscribeAuthUserUpdated(callback) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleCustomEvent = (event) => {
    callback(event.detail ?? null);
  };

  window.addEventListener(AUTH_USER_EVENT, handleCustomEvent);

  return () => {
    window.removeEventListener(AUTH_USER_EVENT, handleCustomEvent);
  };
}
