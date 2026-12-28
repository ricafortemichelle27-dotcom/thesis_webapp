const AUTH_USER_EVENT = "wis-auth-updated";

/** Broadcast an auth user cookie/session update across active tabs and components. */
export function notifyAuthUserUpdated(user) {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new CustomEvent(AUTH_USER_EVENT, { detail: user ?? null }));
}

/** Subscribe to auth user changes emitted locally or via browser storage events. */
export function subscribeAuthUserUpdated(callback) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleCustomEvent = (event) => {
    callback(event.detail ?? null);
  };

  const handleStorageEvent = (event) => {
    if (event.key === "user" || event.key === null) {
      let nextUser = null;
      if (event.newValue) {
        try {
          nextUser = JSON.parse(event.newValue);
        } catch {
          nextUser = null;
        }
      }
      callback(nextUser);
    }
  };

  window.addEventListener(AUTH_USER_EVENT, handleCustomEvent);
  window.addEventListener("storage", handleStorageEvent);

  return () => {
    window.removeEventListener(AUTH_USER_EVENT, handleCustomEvent);
    window.removeEventListener("storage", handleStorageEvent);
  };
}
