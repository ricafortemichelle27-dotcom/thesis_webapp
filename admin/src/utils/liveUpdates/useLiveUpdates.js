import { useEffect, useRef } from "react";
import { subscribeLiveUpdates } from "./sseClient.js";

/** React hook that invokes `onUpdate` whenever any subscribed backend live topic fires. */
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
