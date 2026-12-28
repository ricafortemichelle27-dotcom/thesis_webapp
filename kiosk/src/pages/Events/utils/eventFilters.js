export function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const getEventName = (event) =>
  event?.name || event?.title || "Event";

export const getEventImage = (event) =>
  event?.imageUrl ||
  event?.image ||
  event?.poster ||
  event?.posterUrl ||
  event?.thumbnail ||
  event?.thumbnailUrl ||
  "";

export const getEventVenue = (event) =>
  event?.venue ||
  event?.location ||
  event?.place ||
  "";

export function getEventTime(event) {
  if (event?.time) return event.time;
  if (event?.startTime && event?.endTime) {
    return `${event.startTime} - ${event.endTime}`;
  }
  return event?.startTime || "";
}

export function matchesEventSearch(event, normalizedSearch) {
  if (!normalizedSearch) return true;

  return [
    event?.name,
    event?.title,
    event?.date,
    event?.time,
    event?.startTime,
    event?.endTime,
    event?.venue,
    event?.location,
    event?.description,
  ].some((value) =>
    String(value ?? "")
      .toLowerCase()
      .includes(normalizedSearch)
  );
}

export function partitionKioskEvents(events, todayDate) {
  const todaysEvents = [];
  const upcomingEvents = [];

  for (const event of events) {
    const date = event?.date || event?.eventDate;
    if (!event?.id || event?.published === false || event?.status === "draft") {
      continue;
    }

    if (date === todayDate) {
      todaysEvents.push(event);
    } else if (typeof date === "string" && date > todayDate) {
      upcomingEvents.push(event);
    }
  }

  return { todaysEvents, upcomingEvents };
}
