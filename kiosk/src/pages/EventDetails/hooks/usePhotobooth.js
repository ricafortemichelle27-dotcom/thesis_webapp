import { useCallback, useEffect, useRef, useState } from "react";
import { wait } from "../utils/eventMediaHelpers.js";
import { blobToDataUrl } from "../utils/highlightMediaStore.js";

/**
 * Manages the WIS Photobooth webcam stream, photo capture, and Boomerang recording/fallback.
 */
export function usePhotobooth({ onOpen }) {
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

  const releaseFrames = () => {
    framesRef.current.forEach((frame) => frame.close?.());
    framesRef.current = [];
  };

  const clearPreview = useCallback(() => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    releaseFrames();
    setVideoFailed(false);
    setPreview(null);
  }, []);

  const stopCamera = useCallback(() => {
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
  }, []);

  const closeCamera = useCallback(() => {
    stopCamera();
    clearPreview();
    setCameraOpen(false);
  }, [clearPreview, stopCamera]);

  useEffect(() => () => {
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
    onOpen?.();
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
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      if (request !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      setCameraReady(true);
    } catch {
      if (request === requestRef.current) {
        setCameraError("Cannot access webcam. Check permissions and other camera applications.");
      }
    }
  };

  const showPreview = (blob, type) => {
    if (!blob?.size) throw new Error("No media was recorded. Please retake.");
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(blob);
    previewUrlRef.current = url;
    setVideoFailed(false);
    setPreview({ url, type, blob });
  };

  const capturePreviewMedia = useCallback(async () => {
    if (!preview) return null;
    if (preview.blob) {
      if (preview.type === "image") {
        const dataUrl = await blobToDataUrl(preview.blob);
        return { src: dataUrl, type: "image" };
      }
      // Keep large videos as persistent object URLs for in-session playback.
      return { src: URL.createObjectURL(preview.blob), type: "video" };
    }
    if (preview.type === "animation" && previewCanvasRef.current) {
      return {
        src: previewCanvasRef.current.toDataURL("image/jpeg", 0.9),
        type: "image",
      };
    }
    return null;
  }, [preview]);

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
    busyRef.current = true;
    setBusy(true);
    setCameraError("");
    const token = ++captureRef.current;

    try {
      if (!(await runCountdown(token))) return;
      const video = cameraVideoRef.current;
      if (!video?.videoWidth) throw new Error("Camera is not ready.");
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d").drawImage(video, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (captureRef.current === token) showPreview(blob, "image");
    } catch (err) {
      if (captureRef.current === token) setCameraError(err.message);
    } finally {
      if (captureRef.current === token) {
        busyRef.current = false;
        setBusy(false);
        setCountdown(null);
      }
    }
  };

  // Capture frames first, then encode a paced forward/reverse loop.
  // Canvas preview remains available even if the browser cannot decode WebM.
  const takeBoomerang = async () => {
    if (!cameraReady || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setCameraError("");
    setBoomerangProgress(0);
    const token = ++captureRef.current;
    let outputStream = null;
    let recorder = null;
    const frames = [];

    try {
      if (typeof createImageBitmap !== "function") {
        throw new Error("This browser cannot capture Boomerang frames.");
      }
      if (!(await runCountdown(token))) return;
      const video = cameraVideoRef.current;
      if (!video?.videoWidth || !video?.videoHeight) throw new Error("Camera is not ready.");

      const width = Math.min(480, video.videoWidth);
      const height = Math.round((width * video.videoHeight) / video.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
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
      const canEncode =
        typeof MediaRecorder !== "undefined" && typeof canvas.captureStream === "function";
      if (!canEncode) {
        setPreview({ type: "animation", url: null });
        return;
      }

      const mime = ["video/webm;codecs=vp8", "video/webm"].find((x) =>
        MediaRecorder.isTypeSupported(x)
      );
      if (!mime) {
        setPreview({ type: "animation", url: null });
        return;
      }

      outputStream = canvas.captureStream(25);
      recorder = new MediaRecorder(outputStream, { mimeType: mime, videoBitsPerSecond: 1500000 });
      const chunks = [];
      const recorded = new Promise((resolve, reject) => {
        recorder.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        recorder.onerror = () => reject(new Error("Boomerang encoding failed."));
        recorder.onstop = () =>
          resolve(new Blob(chunks, { type: recorder.mimeType || "video/webm" }));
      });

      ctx.drawImage(sequence[0], 0, 0, width, height);
      recorder.start(250);
      await wait(200);

      for (let i = 0; i < sequence.length * 2; i++) {
        if (captureRef.current !== token) break;
        ctx.drawImage(sequence[i % sequence.length], 0, 0, width, height);
        setBoomerangProgress(50 + Math.round(((i + 1) / (sequence.length * 2)) * 50));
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
        } else {
          setCameraError(err.message || "Boomerang capture failed.");
        }
      }
    } finally {
      if (recorder?.state === "recording") recorder.stop();
      outputStream?.getTracks().forEach((track) => track.stop());
      if (captureRef.current !== token) frames.forEach((frame) => frame.close?.());
      if (captureRef.current === token) {
        busyRef.current = false;
        setBusy(false);
        setCountdown(null);
        setBoomerangProgress(0);
      }
    }
  };

  // Frame-by-frame playback fallback for browsers that show a black 0:00 WebM.
  useEffect(() => {
    if (!cameraOpen || !preview || (preview.type !== "animation" && !videoFailed)) return;
    const canvas = previewCanvasRef.current;
    const frames = framesRef.current;
    if (!canvas || !frames.length) return;
    canvas.width = frames[0].width;
    canvas.height = frames[0].height;
    const ctx = canvas.getContext("2d");
    const order = [...frames, ...frames.slice(1, -1).reverse()];
    let last = 0;
    let index = 0;

    const draw = (time) => {
      if (time - last >= 1000 / 12) {
        ctx.drawImage(order[index], 0, 0, canvas.width, canvas.height);
        index = (index + 1) % order.length;
        last = time;
      }
      animationRef.current = requestAnimationFrame(draw);
    };

    animationRef.current = requestAnimationFrame(draw);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    };
  }, [cameraOpen, preview, videoFailed]);

  return {
    cameraOpen,
    cameraError,
    setCameraError,
    cameraReady,
    preview,
    countdown,
    busy,
    boomerangProgress,
    videoFailed,
    setVideoFailed,
    cameraVideoRef,
    previewCanvasRef,
    openCamera,
    closeCamera,
    clearPreview,
    capturePreviewMedia,
    takePhoto,
    takeBoomerang,
  };
}
