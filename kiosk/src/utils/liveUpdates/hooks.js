import { useCallback, useEffect, useRef } from "react";
import { subscribeLiveUpdates } from "./sseClient.js";

export function useLiveUpdates(topics, onUpdate) {
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  const normalizedTopics = Array.isArray(topics) ? topics.filter(Boolean) : [];
  const topicsKey = normalizedTopics.join(",");

  useEffect(() => {
    const topicList = topicsKey ? topicsKey.split(",") : [];
    return subscribeLiveUpdates(topicList, (payload) => {
      onUpdateRef.current?.(payload);
    });
  }, [topicsKey]);
}

export function useCoalescedTask(task) {
  const taskRef = useRef(task);
  const stateRef = useRef({
    inFlightPromise: null,
    hasPendingRun: false,
    abortController: null,
    unmounted: false,
  });

  useEffect(() => {
    taskRef.current = task;
  }, [task]);

  useEffect(() => {
    const state = stateRef.current;
    state.unmounted = false;
    return () => {
      state.unmounted = true;
      state.abortController?.abort();
    };
  }, []);

  return useCallback(() => {
    const state = stateRef.current;
    if (state.unmounted) {
      return Promise.resolve();
    }
    if (state.inFlightPromise) {
      state.hasPendingRun = true;
      return state.inFlightPromise;
    }

    state.inFlightPromise = (async () => {
      try {
        do {
          state.hasPendingRun = false;
          if (state.unmounted) break;
          const controller = new AbortController();
          state.abortController = controller;
          await taskRef.current?.(controller.signal);
        } while (state.hasPendingRun && !state.unmounted);
      } finally {
        state.abortController = null;
        state.inFlightPromise = null;
      }
    })();

    return state.inFlightPromise;
  }, []);
}
