/** Coalesce overlapping async refresh triggers into one active call plus at most one catch-up run. */
export function createCoalescedTask(task) {
  let inFlightPromise = null;
  let hasPendingRun = false;
  let pendingSilent = true;

  const execute = async (options = {}) => {
    if (inFlightPromise) {
      hasPendingRun = true;
      if (options.silent === false) {
        pendingSilent = false;
      }
      return inFlightPromise;
    }

    let nextOptions = options;
    inFlightPromise = (async () => {
      try {
        // Coalesce bursts into one active execution plus at most one trailing catch-up pass.
        do {
          hasPendingRun = false;
          pendingSilent = true;
          await task(nextOptions);
          if (hasPendingRun) {
            nextOptions = { silent: pendingSilent };
          }
        } while (hasPendingRun);
      } finally {
        inFlightPromise = null;
      }
    })();

    return inFlightPromise;
  };

  return execute;
}
