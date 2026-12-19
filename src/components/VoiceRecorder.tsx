import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Square, Trash2 } from 'lucide-react';
import { formatDurationSeconds } from '../utils/dateFormat';

interface VoiceRecorderProps {
  audioUrl: string | null;
  audioDuration: number;
  isSimulated?: boolean;
  onSaveAudio: (url: string | null, duration: number, isSimulated: boolean) => void;
}

const MAX_RECORD_SECONDS = 15;

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  audioUrl,
  audioDuration,
  isSimulated = false,
  onSaveAudio,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playProgress, setPlayProgress] = useState(0);
  const [hintText, setHintText] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const activeModeRef = useRef<'real' | 'simulated' | null>(null);
  const isHoldingRef = useRef(false);
  const touchHandledRef = useRef(false);

  const audioElementRef = useRef<HTMLAudioElement | null>(null);
  const simPlayTimerRef = useRef<number | null>(null);

  const clearRecordingTimers = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStreamTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const clearPlayback = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      audioElementRef.current.currentTime = 0;
    }
    if (simPlayTimerRef.current !== null) {
      window.clearInterval(simPlayTimerRef.current);
      simPlayTimerRef.current = null;
    }
    setIsPlaying(false);
    setPlayProgress(0);
  };

  useEffect(() => {
    return () => {
      clearRecordingTimers();
      stopStreamTracks();
      clearPlayback();
    };
  }, []);

  const finalizeRecording = (finalSeconds: number, blobUrl?: string, simulated = false) => {
    clearRecordingTimers();
    stopStreamTracks();
    setIsRecording(false);
    isHoldingRef.current = false;
    activeModeRef.current = null;

    const safeDuration = Math.max(1, Math.min(MAX_RECORD_SECONDS, finalSeconds));
    if (blobUrl) {
      onSaveAudio(blobUrl, safeDuration, false);
    } else if (simulated) {
      onSaveAudio(`simulated://voice-${Date.now()}`, safeDuration, true);
    }
  };

  const stopRecording = () => {
    if (!isHoldingRef.current && !isRecording) return;
    isHoldingRef.current = false;

    const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

    if (activeModeRef.current === 'real' && mediaRecorderRef.current) {
      const recorder = mediaRecorderRef.current;
      if (recorder.state !== 'inactive') {
        recorder.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          finalizeRecording(durationSec, url, false);
        };
        recorder.stop();
        return;
      }
    }

    if (activeModeRef.current === 'simulated') {
      finalizeRecording(durationSec, undefined, true);
      return;
    }

    clearRecordingTimers();
    stopStreamTracks();
    setIsRecording(false);
  };

  const startTimer = () => {
    startTimeRef.current = Date.now();
    setElapsed(0);
    timerRef.current = window.setInterval(() => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsed(Math.min(MAX_RECORD_SECONDS, secs));
      if (secs >= MAX_RECORD_SECONDS) {
        stopRecording();
      }
    }, 200);
  };

  const beginHoldRecording = async () => {
    if (isHoldingRef.current || isRecording) return;
    clearPlayback();
    setHintText(null);
    isHoldingRef.current = true;
    setIsRecording(true);

    const canUseMediaRecorder =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== 'undefined';

    if (canUseMediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!isHoldingRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          setIsRecording(false);
          return;
        }
        mediaStreamRef.current = stream;
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };
        activeModeRef.current = 'real';
        recorder.start();
        startTimer();
        return;
      } catch {
        // Fallback smoothly to simulated recording when microphone permission is unavailable
      }
    }

    if (!isHoldingRef.current) {
      setIsRecording(false);
      return;
    }

    activeModeRef.current = 'simulated';
    startTimer();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchHandledRef.current = true;
    e.preventDefault();
    void beginHoldRecording();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    if (Date.now() - startTimeRef.current < 300 && elapsed === 0) {
      setHintText('Tahan tombol lebih lama sambil berbicara');
    }
    stopRecording();
  };

  const handleMouseDown = () => {
    if (touchHandledRef.current) {
      touchHandledRef.current = false;
      return;
    }
    void beginHoldRecording();
  };

  const handleMouseUp = () => {
    if (isRecording || isHoldingRef.current) {
      if (Date.now() - startTimeRef.current < 300 && elapsed === 0) {
        setHintText('Tahan tombol sambil berbicara, lepaskan saat selesai');
      }
      stopRecording();
    }
  };

  const togglePlayback = () => {
    if (!audioUrl) return;

    if (isPlaying) {
      clearPlayback();
      return;
    }

    if (isSimulated || audioUrl.startsWith('simulated://')) {
      setIsPlaying(true);
      setPlayProgress(0);
      const totalMs = Math.max(1, audioDuration) * 1000;
      const startedAt = Date.now();
      simPlayTimerRef.current = window.setInterval(() => {
        const diff = Date.now() - startedAt;
        const pct = Math.min(100, (diff / totalMs) * 100);
        setPlayProgress(pct);
        if (diff >= totalMs) {
          clearPlayback();
        }
      }, 80);
      return;
    }

    if (!audioElementRef.current) {
      audioElementRef.current = new Audio(audioUrl);
    } else if (audioElementRef.current.src !== audioUrl) {
      audioElementRef.current.src = audioUrl;
    }

    const audio = audioElementRef.current;
    audio.onended = () => {
      setIsPlaying(false);
      setPlayProgress(0);
    };
    audio.ontimeupdate = () => {
      if (audio.duration && Number.isFinite(audio.duration)) {
        setPlayProgress(Math.min(100, (audio.currentTime / audio.duration) * 100));
      }
    };
    void audio.play().then(() => setIsPlaying(true)).catch(() => {
      setIsPlaying(false);
    });
  };

  const handleDeleteAudio = () => {
    clearPlayback();
    if (audioUrl && audioUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioUrl);
    }
    audioElementRef.current = null;
    onSaveAudio(null, 0, false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          Catatan Suara (Opsional · Maks 15 dtk)
        </span>
        {isRecording && (
          <span className="text-xs font-bold text-rose-600 tabular-nums dark:text-rose-400">
            {formatDurationSeconds(elapsed)} / 00:15
          </span>
        )}
      </div>

      {!audioUrl ? (
        <div className="space-y-1.5">
          <button
            type="button"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={() => {
              if (isRecording) stopRecording();
            }}
            onKeyDown={(e) => {
              if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !isRecording) {
                e.preventDefault();
                void beginHoldRecording();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                stopRecording();
              }
            }}
            className={`flex min-h-[54px] w-full select-none items-center justify-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold transition-all touch-none ${
              isRecording
                ? 'animate-pulse border-rose-400 bg-rose-500/15 text-rose-700 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                : 'border-amber-300/80 bg-[#e6ae7f] text-white hover:bg-[#dfa26e] active:scale-[0.99] dark:border-amber-700/60 dark:bg-amber-700/85 dark:hover:bg-amber-700'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-4 w-4 fill-rose-600 text-rose-600 shrink-0 dark:fill-rose-400 dark:text-rose-400" aria-hidden="true" />
                <span className="tabular-nums">
                  Merekam... {formatDurationSeconds(elapsed)} / 00:15
                </span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5 text-white shrink-0" aria-hidden="true" />
                <span className="text-[#fffefe]">Tahan Untuk Rekam Suara</span>
              </>
            )}
          </button>

          {hintText && (
            <p className="text-center text-xs font-medium text-slate-500 dark:text-slate-400">{hintText}</p>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/75 p-2.5 dark:border-sky-800/70 dark:bg-sky-950/55">
          <button
            type="button"
            onClick={togglePlayback}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white transition-colors hover:bg-sky-700 active:scale-[0.97] dark:bg-teal-600 dark:hover:bg-teal-500"
            aria-label={isPlaying ? 'Jeda pesan suara' : 'Putar pesan suara'}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4 fill-white" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-white ml-0.5" aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
              <span>{isPlaying ? 'Memutar pesan suara...' : 'Pesan suara tersimpan'}</span>
              <span className="tabular-nums text-slate-600 dark:text-slate-400">
                {formatDurationSeconds(audioDuration)}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sky-200/80 dark:bg-sky-900">
              <div
                className="h-full rounded-full bg-sky-600 transition-all duration-100 dark:bg-teal-400"
                style={{ width: `${isPlaying ? playProgress : 100}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleDeleteAudio}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-rose-600 transition-colors hover:bg-rose-100/70 dark:text-rose-400 dark:hover:bg-rose-950/60"
            aria-label="Hapus pesan suara"
            title="Hapus rekaman"
          >
            <Trash2 className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
