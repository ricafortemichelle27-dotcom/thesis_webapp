export function getLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isPublished(item) {
  return (
    item?.published === true ||
    item?.isPublished === true ||
    item?.status === "published" ||
    item?.status === "approved"
  );
}

export function getHomeEventImage(event) {
  return (
    event.imageUrl ||
    event.image ||
    event.poster ||
    event.posterUrl ||
    event.thumbnail ||
    ""
  );
}

export function getHomeEventTime(event) {
  if (event.time) return event.time;
  if (event.startTime && event.endTime) {
    return `${event.startTime} - ${event.endTime}`;
  }
  return event.startTime || "";
}

export function deriveHighlightsFromEvents(events) {
  return events
    .filter((event) => Boolean(event.imageUrl || event.logoUrl))
    .map((event) => ({
      id: `highlight-${event.id}`,
      published: true,
      type: "image",
      mediaUrl: event.imageUrl || event.logoUrl,
      title: event.name || event.title,
      description: [event.date, event.venue].filter(Boolean).join(" • "),
    }));
}

export function deriveUpdatesFromEvents(events) {
  return events
    .filter((event) => Boolean(event.name || event.description))
    .slice(0, 5)
    .map((event) => ({
      id: `update-${event.id}`,
      published: true,
      title: event.name || event.title || "Upcoming Event",
      message:
        event.description ||
        [
          event.date,
          event.startTime && event.endTime
            ? `${event.startTime} - ${event.endTime}`
            : event.startTime,
          event.venue,
        ]
          .filter(Boolean)
          .join(" • "),
    }));
}
