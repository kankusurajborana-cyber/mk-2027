import { useCallback, useEffect, useRef, useState } from 'react';

export function useMediaCapture(mode: 'audio' | 'video') {
  const [isRecording, setIsRecording] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);

  const stopTracks = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsPreviewing(false);
  }, []);

  useEffect(() => {
    return () => {
      stopTracks();
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [stopTracks, recordedUrl]);

  const startPreview = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera/microphone capture is not supported in this browser.');
      return null;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia(
        mode === 'video' ? { video: { facingMode: 'user' }, audio: true } : { audio: true }
      );
      streamRef.current = stream;
      setIsPreviewing(true);
      if (mode === 'video' && videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
        videoPreviewRef.current.play().catch(() => {});
      }
      return stream;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Permission denied or no recording device available.'
      );
      return null;
    }
  }, [mode]);

  const startRecording = useCallback(async () => {
    setError(null);
    setRecordedBlob(null);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }

    const stream = streamRef.current || (await startPreview());
    if (!stream) return;

    chunksRef.current = [];
    try {
      const mimeType =
        mode === 'video'
          ? MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
            ? 'video/webm;codecs=vp8,opus'
            : 'video/webm'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mimeType || (mode === 'video' ? 'video/webm' : 'audio/webm'),
        });
        setRecordedBlob(blob);
        const url = URL.createObjectURL(blob);
        setRecordedUrl(url);
        setIsRecording(false);
        stopTracks();
      };

      recorderRef.current = recorder;
      recorder.start(250);
      setDurationSec(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setDurationSec((s) => s + 1);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start recorder.');
    }
  }, [mode, recordedUrl, startPreview, stopTracks]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      setIsRecording(false);
      stopTracks();
    }
  }, [stopTracks]);

  const resetRecording = useCallback(() => {
    if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    setRecordedBlob(null);
    setRecordedUrl(null);
    setDurationSec(0);
  }, [recordedUrl]);

  return {
    isRecording,
    isPreviewing,
    durationSec,
    recordedBlob,
    recordedUrl,
    error,
    videoPreviewRef,
    startPreview,
    startRecording,
    stopRecording,
    stopTracks,
    resetRecording,
  };
}
