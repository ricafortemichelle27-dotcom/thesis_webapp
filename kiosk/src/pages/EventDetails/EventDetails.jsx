import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import backgroundImage from "../../assets/images/background_all.jpg";
import wisLogo from "../../assets/images/wis_logo.png";
import { fetchKioskEventById, normalizeKioskEvent } from "../../utils/api.js";
import "./EventDetails.css";

const firstAvailable = (...items) => items.find((x) => typeof x === "string" && x.trim()) || "";
const asArray = (x) => Array.isArray(x) ? x : [];
const mediaSource = (x) => typeof x === "string" ? x : firstAvailable(x?.url, x?.src, x?.imageUrl, x?.videoUrl);
const mediaKind = (x) => x?.type === "video" || x?.mediaType === "video" || /\.(mp4|webm|ogg)(\?|#|$)/i.test(mediaSource(x)) ? "video" : "image";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function toDateTime(date, time) {
  if (typeof date !== "string" || typeof time !== "string") return null;
  const d = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const t = time.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!d || !t) return null;
  let hour = Number(t[1]);
  const minute = Number(t[2]);
  const suffix = t[3]?.toUpperCase();
  if (minute > 59 || (suffix ? hour < 1 || hour > 12 : hour > 23)) return null;
  if (suffix) hour = (hour % 12) + (suffix === "PM" ? 12 : 0);
  const result = new Date(+d[1], +d[2] - 1, +d[3], hour, minute);
  if (result.getFullYear() !== +d[1] || result.getMonth() !== +d[2] - 1 || result.getDate() !== +d[3]) return null;
  return result.getTime();
}

export default function EventDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const { eventId } = useParams();
  const [event, setEvent] = useState(() =>
    location.state?.event ? normalizeKioskEvent(location.state.event) : null
  );

  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();

    fetchKioskEventById(eventId, controller.signal)
      .then((fetchedEvent) => {
        if (fetchedEvent) setEvent(fetchedEvent);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [eventId]);
  const title = firstAvailable(event?.name, event?.title) || "Event";
  const poster = firstAvailable(event?.imageUrl, event?.image, event?.posterUrl, event?.poster, event?.thumbnail, event?.thumbnailUrl);
  const speakers = asArray(event?.speakers);
  const program = asArray(event?.programFlow || event?.program || event?.schedule);
  const gallery = useMemo(() => asArray(event?.gallery || event?.media || event?.highlights)
    .filter((item) => item && typeof item === "object" && item.status === "approved" && String(item.eventId) === String(eventId))
    .map((item) => ({ src: mediaSource(item), type: mediaKind(item), label: firstAvailable(item.caption, item.title) }))
    .filter((item) => item.src), [event?.gallery, event?.media, event?.highlights, eventId]);

  const [panelOpen, setPanelOpen] = useState(false);
  const [confirmHome, setConfirmHome] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const date = event?.date || event?.eventDate;
  const attendanceStart = toDateTime(date, event?.attendanceStartTime);
  const attendanceEnd = toDateTime(date, event?.attendanceEndTime);
  const eventStart = toDateTime(date, event?.startTime);
  const eventEnd = toDateTime(date, event?.endTime);
  const lateCutoff = toDateTime(date, event?.lateCutoffTime);
  const validSchedule = [attendanceStart, attendanceEnd, eventStart, eventEnd, lateCutoff].every((x) => x !== null)
    && attendanceStart < attendanceEnd && attendanceEnd <= eventStart && eventStart < eventEnd
    && eventStart < lateCutoff && lateCutoff <= eventEnd;
  const lateAttendanceOpen = validSchedule && now >= eventStart && now < lateCutoff;
  const attendanceOutOpen = validSchedule && now >= eventEnd;
  const handleSideAttendance = (mode) => {
    if (!event || !eventId) return;
    if (mode === "late-in" && !lateAttendanceOpen) return;
    if (mode === "out" && !attendanceOutOpen) return;
    navigate(`/events/${eventId}/scan`, { state: { event, attendanceMode: mode, source: "event-details" } });
  };

  const [slideState, setSlideState] = useState(() => ({ eventId, index: 0, playing: true }));
  const activeIndex = slideState.eventId === eventId ? slideState.index : 0;
  const rawPlaying = slideState.eventId === eventId ? slideState.playing : true;
  const current = gallery.length ? gallery[activeIndex % gallery.length] : null;
  const playing = rawPlaying && current?.type !== "video";
  useEffect(() => {
    if (!playing || gallery.length < 2 || !current) return;
    const id = setTimeout(() => {
      setSlideState((prev) => ({
        eventId,
        index: ((prev.eventId === eventId ? prev.index : 0) + 1) % gallery.length,
        playing: prev.eventId === eventId ? prev.playing : true,
      }));
    }, 4500);
    return () => clearTimeout(id);
  }, [playing, gallery.length, activeIndex, current, eventId]);
  const goToSlide = (step) => {
    if (gallery.length) {
      setSlideState({ eventId, index: (activeIndex + step + gallery.length) % gallery.length, playing: false });
    }
  };

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);
  const [preview, setPreview] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [busy, setBusy] = useState(false);
  const [boomerangProgress, setBoomerangProgress] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);
  const streamRef = useRef(null);
  const cameraVideoRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const previewUrlRef = useRef(null);
  const framesRef = useRef([]);
  const animationRef = useRef(null);
  const requestRef = useRef(0);
  const captureRef = useRef(0);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);

  const releaseFrames = () => {
    framesRef.current.forEach((frame) => frame.close?.());
    framesRef.current = [];
  };
  const clearPreview = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    releaseFrames();
    setVideoFailed(false);
    setPreview(null);
  };
  const stopCamera = () => {
    requestRef.current++;
    captureRef.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null;
    busyRef.current = false;
    setBusy(false);
    setCountdown(null);
    setBoomerangProgress(0);
    setCameraReady(false);
  };
  const closeCamera = () => { stopCamera(); clearPreview(); setCameraOpen(false); };
  useEffect(() => () => {
    mountedRef.current = false;
    requestRef.current++;
    captureRef.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    framesRef.current.forEach((frame) => frame.close?.());
  }, []);
  useEffect(() => {
    if (cameraOpen && cameraReady && !preview && cameraVideoRef.current && streamRef.current) {
      cameraVideoRef.current.srcObject = streamRef.current;
      cameraVideoRef.current.play().catch(() => {});
    }
  }, [cameraOpen, cameraReady, preview]);

  const openCamera = async () => {
    setPanelOpen(false);
    setCameraError("");
    clearPreview();
    setCameraOpen(true);
    setCameraReady(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera requires localhost or HTTPS and permission.");
      return;
    }
    const request = ++requestRef.current;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (request !== requestRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      setCameraReady(true);
    } catch { if (request === requestRef.current) setCameraError("Cannot access webcam. Check permissions and other camera applications."); }
  };
  const showPreview = (blob, type) => {
    if (!blob?.size) throw new Error("No media was recorded. Please retake.");
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(blob);
    previewUrlRef.current = url;
    setVideoFailed(false);
    setPreview({ url, type });
  };
  const runCountdown = async (token) => {
    for (const n of [3, 2, 1]) {
      if (captureRef.current !== token) return false;
      setCountdown(n);
      await wait(1000);
    }
    setCountdown(null);
    return captureRef.current === token;
  };
  const takePhoto = async () => {
    if (!cameraReady || busyRef.current) return;
    busyRef.current = true; setBusy(true); setCameraError("");
    const token = ++captureRef.current;
    try {
      if (!(await runCountdown(token))) return;
      const video = cameraVideoRef.current;
      if (!video?.videoWidth) throw new Error("Camera is not ready.");
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth; canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (captureRef.current === token) showPreview(blob, "image");
    } catch (err) { if (captureRef.current === token) setCameraError(err.message); }
    finally { if (captureRef.current === token) { busyRef.current = false; setBusy(false); setCountdown(null); } }
  };

  // Capture frames first, then encode a paced forward/reverse loop.
  // Canvas preview remains available even if the browser cannot decode WebM.
  const takeBoomerang = async () => {
    if (!cameraReady || busyRef.current) return;
    busyRef.current = true; setBusy(true); setCameraError(""); setBoomerangProgress(0);
    const token = ++captureRef.current;
    let outputStream = null;
    let recorder = null;
    const frames = [];
    try {
      if (typeof createImageBitmap !== "function") throw new Error("This browser cannot capture Boomerang frames.");
      if (!(await runCountdown(token))) return;
      const video = cameraVideoRef.current;
      if (!video?.videoWidth || !video?.videoHeight) throw new Error("Camera is not ready.");
      const width = Math.min(480, video.videoWidth);
      const height = Math.round(width * video.videoHeight / video.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext("2d");
      const fps = 12;
      for (let i = 0; i < 18; i++) {
        if (captureRef.current !== token) return;
        ctx.drawImage(video, 0, 0, width, height);
        frames.push(await createImageBitmap(canvas));
        setBoomerangProgress(Math.round(((i + 1) / 18) * 50));
        await wait(1000 / fps);
      }
      if (captureRef.current !== token) return;
      // Keep frames for guaranteed in-app animated preview.
      framesRef.current = frames.slice();
      const sequence = [...frames, ...frames.slice(1, -1).reverse()];
      const canEncode = typeof MediaRecorder !== "undefined" && typeof canvas.captureStream === "function";
      if (!canEncode) {
        setPreview({ type: "animation", url: null });
        return;
      }
      const mime = ["video/webm;codecs=vp8", "video/webm"].find((x) => MediaRecorder.isTypeSupported(x));
      if (!mime) { setPreview({ type: "animation", url: null }); return; }
      outputStream = canvas.captureStream(25);
      recorder = new MediaRecorder(outputStream, { mimeType: mime, videoBitsPerSecond: 1500000 });
      const chunks = [];
      const recorded = new Promise((resolve, reject) => {
        recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        recorder.onerror = () => reject(new Error("Boomerang encoding failed."));
        recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || "video/webm" }));
      });
      ctx.drawImage(sequence[0], 0, 0, width, height);
      recorder.start(250);
      // Give the encoder time to initialize and receive its first frame.
      await wait(200);
      for (let i = 0; i < sequence.length * 2; i++) {
        if (captureRef.current !== token) break;
        ctx.drawImage(sequence[i % sequence.length], 0, 0, width, height);
        setBoomerangProgress(50 + Math.round((i + 1) / (sequence.length * 2) * 50));
        await wait(1000 / fps);
      }
      await wait(250);
      if (recorder.state !== "inactive") recorder.stop();
      const blob = await recorded;
      if (captureRef.current !== token) return;
      if (blob.size < 1000) {
        setPreview({ type: "animation", url: null });
      } else {
        showPreview(blob, "video");
      }
    } catch (err) {
      if (captureRef.current === token) {
        if (framesRef.current.length) {
          setPreview({ type: "animation", url: null });
          setCameraError("Video encoding unavailable. Showing animated Boomerang preview instead.");
        } else setCameraError(err.message || "Boomerang capture failed.");
      }
    } finally {
      if (recorder?.state === "recording") recorder.stop();
      outputStream?.getTracks().forEach((track) => track.stop());
      if (captureRef.current !== token) frames.forEach((frame) => frame.close?.());
      if (captureRef.current === token) {
        busyRef.current = false; setBusy(false); setCountdown(null); setBoomerangProgress(0);
      }
    }
  };

  // Frame-by-frame playback fallback for browsers that show a black 0:00 WebM.
  useEffect(() => {
    if (!cameraOpen || !preview || (preview.type !== "animation" && !videoFailed)) return;
    const canvas = previewCanvasRef.current;
    const frames = framesRef.current;
    if (!canvas || !frames.length) return;
    canvas.width = frames[0].width; canvas.height = frames[0].height;
    const ctx = canvas.getContext("2d");
    const order = [...frames, ...frames.slice(1, -1).reverse()];
    let last = 0, index = 0;
    const draw = (time) => {
      if (time - last >= 1000 / 12) {
        ctx.drawImage(order[index], 0, 0, canvas.width, canvas.height);
        index = (index + 1) % order.length;
        last = time;
      }
      animationRef.current = requestAnimationFrame(draw);
    };
    animationRef.current = requestAnimationFrame(draw);
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); animationRef.current = null; };
  }, [cameraOpen, preview, videoFailed]);

  return (
    <div className="event-details-app">
      <div className="event-details-background" style={{ backgroundImage: `url(${backgroundImage})` }} />
      <div className="event-details-background-overlay" />
      <div className="event-details-page">
        <main className="event-details-content">
          <header className="event-details-top">
            <button type="button" className="event-details-back-button" aria-label="Back to event access" onClick={() => navigate(eventId ? `/events/${eventId}/access` : "/events", { state: { event } })}>
              <i className="fa-solid fa-arrow-left" />
            </button>
            <div className="event-details-school-brand">
              <img src={wisLogo} alt="Westmead International School" className="event-details-school-logo" />
              <div className="event-details-school-text">
                <span className="event-details-westmead">WESTMEAD</span>
                <span className="event-details-international">INTERNATIONAL SCHOOL</span>
              </div>
            </div>
          </header>
          {!event ? (
            <section className="event-details-card event-details-empty">
              <i className="fa-regular fa-calendar-xmark" />
              <h1>Event information unavailable</h1>
              <p>Please select an event from the Events page.</p>
              <button type="button" className="event-details-primary-button" onClick={() => navigate("/events")}>Browse Events</button>
            </section>
          ) : (
            <article className="event-details-card">
              <section className="event-details-hero" style={poster ? { backgroundImage: `linear-gradient(180deg, rgba(35,20,20,.05), rgba(43,11,15,.88)), url("${poster.replace(/"/g, "%22")}")` } : {}}>
                <span className="event-details-hero-label">EVENT HIGHLIGHTS & INFORMATION</span>
                <div><h1>{title}</h1><p>{[event.date, firstAvailable(event.time, event.startTime && event.endTime ? `${event.startTime} – ${event.endTime}` : ""), event.venue].filter(Boolean).join(" • ")}</p></div>
              </section>
              <section className="event-details-block">
                <h2><i className="fa-solid fa-circle-info" /> About the Event</h2>
                <p>{firstAvailable(event.description, event.about, event.overview) || "Event description will appear once provided by the Event Admin."}</p>
                {event.eligibility && <p className="event-details-secondary-copy"><strong>Eligibility:</strong> {event.eligibility}</p>}
              </section>
              {speakers.length > 0 && (
                <section className="event-details-block">
                  <h2><i className="fa-solid fa-microphone" /> Guest Speakers</h2>
                  <div className="event-details-speaker-list">{speakers.map((speaker, index) => {
                    const name = typeof speaker === "string" ? speaker : firstAvailable(speaker?.name, speaker?.fullName) || "Speaker";
                    const photo = typeof speaker === "object" ? firstAvailable(speaker?.photo, speaker?.imageUrl, speaker?.image) : "";
                    return <div className="event-details-speaker" key={`${name}-${index}`}>
                      {photo ? <img src={photo} alt="" /> : <span className="event-details-speaker-placeholder"><i className="fa-solid fa-user" /></span>}
                      <div><strong>{name}</strong>{typeof speaker === "object" && <><small>{firstAvailable(speaker?.position, speaker?.role, speaker?.organization)}</small>{speaker?.topic && <p>{speaker.topic}</p>}</>}</div>
                    </div>;
                  })}</div>
                </section>
              )}
              <section className="event-details-block">
                <h2><i className="fa-solid fa-list-ol" /> Program Flow</h2>
                {program.length ? <ol className="event-details-program">{program.map((entry, index) => {
                  const label = typeof entry === "string" ? entry : firstAvailable(entry?.activity, entry?.title, entry?.name, entry?.description) || "Program activity";
                  const time = typeof entry === "object" ? firstAvailable(entry?.time, entry?.startTime) : "";
                  return <li key={`${index}-${label}`}><span className="event-details-program-marker" /><div>{time && <small>{time}</small>}<strong>{label}</strong>{typeof entry === "object" && entry?.speaker && <p>{entry.speaker}</p>}</div></li>;
                })}</ol> : <p className="event-details-muted">The program flow will appear once the Event Admin adds the activities.</p>}
              </section>
              <section className="event-details-block event-details-gallery-block">
                <div className="event-details-gallery-heading"><h2><i className="fa-solid fa-images" /> Event Highlights</h2><span>{gallery.length} approved</span></div>
                {current ? <div className="event-details-slide" key={`${activeIndex}-${current.src}`}>
                  {current.type === "video" ? <video src={current.src} controls playsInline onEnded={() => { setSlideState({ eventId, index: (activeIndex + 1) % gallery.length, playing: true }); }} /> : <img src={current.src} alt={current.label || `Event highlight ${activeIndex + 1}`} />}
                  {current.label && <div className="event-details-slide-caption">{current.label}</div>}
                </div> : <div className="event-details-gallery-empty"><i className="fa-regular fa-images" /><strong>No approved event media yet</strong><p>Photos and videos approved by the Event Admin will appear here.</p></div>}
                <div className="event-details-gallery-controls">
                  <button type="button" aria-label="Previous highlight" disabled={gallery.length < 2} onClick={() => goToSlide(-1)}><i className="fa-solid fa-chevron-left" /></button>
                  <button type="button" aria-label={playing ? "Pause slideshow" : "Play slideshow"} disabled={gallery.length < 2 || current?.type === "video"} onClick={() => setSlideState({ eventId, index: activeIndex, playing: !playing })}><i className={`fa-solid fa-${playing ? "pause" : "play"}`} /></button>
                  <span>{gallery.length ? `${activeIndex + 1} / ${gallery.length}` : "0 / 0"}</span>
                  <button type="button" aria-label="Next highlight" disabled={gallery.length < 2} onClick={() => goToSlide(1)}><i className="fa-solid fa-chevron-right" /></button>
                </div>
                {gallery.length > 1 && <div className="event-details-thumbnails">{gallery.map((item, index) => <button type="button" key={`${item.src}-${index}`} className={index === activeIndex ? "selected" : ""} onClick={() => { setSlideState({ eventId, index, playing: false }); }} aria-label={`View media ${index + 1}`}>{item.type === "video" ? <span><i className="fa-solid fa-film" /></span> : <img src={item.src} alt="" />}</button>)}</div>}
                <p className="event-details-gallery-note"><i className="fa-solid fa-shield-halved" /> Only Event Admin-approved media is displayed.</p>
              </section>
            </article>
          )}
        </main>
        <aside className={`event-details-side-panel ${panelOpen ? "expanded" : ""}`} aria-label="Quick actions">
          <button type="button" className="event-details-panel-toggle" aria-label={panelOpen ? "Collapse quick actions" : "Expand quick actions"} onClick={() => setPanelOpen((x) => !x)}><i className={`fa-solid fa-${panelOpen ? "angles-right" : "angles-left"}`} />{panelOpen && <span>Close</span>}</button>
          <button type="button" className="event-details-side-camera" aria-label="Open WIS Photobooth" title="Camera" onClick={openCamera}><i className="fa-solid fa-camera" />{panelOpen && <span>Camera</span>}</button>
          <button type="button" className="event-details-side-attendance late" disabled={!lateAttendanceOpen} aria-label="Late Attendance IN" title={lateAttendanceOpen ? "Scan fingerprint for Late Attendance IN" : "Late attendance is currently unavailable"} onClick={() => handleSideAttendance("late-in")}><i className="fa-solid fa-fingerprint" />{panelOpen && <span>Late IN</span>}</button>
          <button type="button" className="event-details-side-attendance out" disabled={!attendanceOutOpen} aria-label="Attendance OUT" title={attendanceOutOpen ? "Scan fingerprint for Attendance OUT" : "Available when the event ends"} onClick={() => handleSideAttendance("out")}><i className="fa-solid fa-right-from-bracket" />{panelOpen && <span>Attendance OUT</span>}</button>
          <button type="button" className="event-details-side-home" aria-label="Go to home page" title="Home" onClick={() => { setPanelOpen(false); setConfirmHome(true); }}><i className="fa-solid fa-house" />{panelOpen && <span>Home</span>}</button>
        </aside>
        {cameraOpen && <div className="event-details-modal-backdrop"><section className="event-details-modal wis-photobooth" role="dialog" aria-modal="true" aria-label="WIS Photobooth">
          <div className="wis-booth-header"><div className="wis-booth-brand"><span className="wis-booth-logo"><i className="fa-solid fa-camera-retro" /></span><div><h2>WIS Photobooth</h2><small>CAPTURE YOUR EVENT MOMENTS</small></div></div><button className="wis-booth-close" type="button" aria-label="Close photobooth" onClick={closeCamera}><i className="fa-solid fa-xmark" /></button></div>
          <div className="wis-booth-frame"><div className="wis-booth-screen">
            {!preview && <video ref={cameraVideoRef} className="wis-booth-live" autoPlay muted playsInline />}
            {preview?.type === "image" && <img className="wis-booth-live" src={preview.url} alt="Captured photobooth photo" />}
            {preview?.type === "video" && !videoFailed && <video key={preview.url} className="wis-booth-live" src={preview.url} autoPlay loop muted playsInline controls onError={() => setVideoFailed(true)} onLoadedMetadata={(e) => { if (!e.currentTarget.videoWidth) setVideoFailed(true); }} />}
            {(preview?.type === "animation" || (preview?.type === "video" && videoFailed)) && <canvas ref={previewCanvasRef} className="wis-booth-live" aria-label="Animated Boomerang preview" style={{ width: "100%", height: "100%", objectFit: "contain" }} />}
            <span className="wis-booth-live-tag"><i className="fa-solid fa-circle" /> {preview ? "PREVIEW" : "LIVE CAMERA"}</span>
            {countdown !== null && <div className="wis-booth-countdown">{countdown}</div>}
            {busy && countdown === null && boomerangProgress > 0 && <div className="wis-booth-progress">Creating Boomerang... {boomerangProgress}%</div>}
          </div><div className="wis-booth-frame-footer">Make every moment memorable</div></div>
          {cameraError && <p className="event-details-error" role="alert">{cameraError}</p>}
          {preview ? <div className="wis-booth-actions"><button type="button" className="wis-booth-action primary" onClick={() => { clearPreview(); setCameraError(""); }}><i className="fa-solid fa-rotate-right" /> Retake</button><button type="button" className="wis-booth-action secondary" onClick={() => { clearPreview(); setCameraError(""); }}><i className="fa-solid fa-check" /> Done</button></div> : <div className="wis-booth-actions"><button type="button" className="wis-booth-action primary" disabled={!cameraReady || busy} onClick={takePhoto}><i className="fa-solid fa-camera" /> Take Photo <small>3-second countdown</small></button><button type="button" className="wis-booth-action secondary" disabled={!cameraReady || busy} onClick={takeBoomerang}><i className="fa-solid fa-rotate" /> Boomerang <small>Forward + reverse</small></button></div>}
          <p className="wis-booth-privacy"><i className="fa-solid fa-shield-halved" /> Preview only. Nothing is uploaded or published until backend submission and admin approval are connected.</p>
        </section></div>}
        {confirmHome && <div className="event-details-modal-backdrop"><section className="event-details-modal event-details-confirm" role="dialog" aria-modal="true" aria-label="Return home"><h2>Return to Home?</h2><p>You'll leave the event details page.</p><div className="event-details-confirm-actions"><button type="button" onClick={() => setConfirmHome(false)}>Stay Here</button><button type="button" className="event-details-primary-button" onClick={() => { closeCamera(); navigate("/"); }}>Go Home</button></div></section></div>}
      </div>
    </div>
  );
}
