import { useCallback, useEffect, useRef, useState } from "react";
import type { Story } from "../types";

type PlaybackMode = "server" | "browser";
type PlaybackStatus = "idle" | "loading" | "playing" | "paused" | "stopped" | "ended";

interface CachedAudio {
  url: string;
  objectUrl: string;
}

const getSegmentRate = (segmentIndex: number, totalSegments: number) => {
  const progress = totalSegments <= 1 ? 0 : segmentIndex / (totalSegments - 1);
  return Math.max(0.68, 0.88 - progress * 0.14);
};

const getSegmentPitch = (segmentIndex: number, totalSegments: number) => {
  const progress = totalSegments <= 1 ? 0 : segmentIndex / (totalSegments - 1);
  return Math.max(0.78, 0.96 - progress * 0.12);
};

export function useSegmentedTts(story: Story | null) {
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [status, setStatus] = useState<PlaybackStatus>("idle");
  const [mode, setMode] = useState<PlaybackMode>("server");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef(new Map<string, CachedAudio>());
  const requestRef = useRef(0);
  const speechPausedRef = useRef(false);

  const segments = story?.segments ?? [];

  const revokeCache = useCallback(() => {
    cacheRef.current.forEach((item) => URL.revokeObjectURL(item.objectUrl));
    cacheRef.current.clear();
  }, []);

  const fetchAudio = useCallback(
    async (index: number) => {
      const segment = segments[index];
      if (!story || !segment) return null;
      const cached = cacheRef.current.get(segment.id);
      if (cached) return cached;

      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: story.id,
          segmentId: segment.id,
          segmentIndex: index,
          totalSegments: segments.length,
          text: segment.text,
        }),
      });

      if (!response.ok) throw new Error("Server TTS unavailable");

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const audio = { url: objectUrl, objectUrl };
      cacheRef.current.set(segment.id, audio);
      return audio;
    },
    [segments, story],
  );

  const preload = useCallback(
    (index: number) => {
      if (!segments[index]) return;
      fetchAudio(index).catch(() => undefined);
    },
    [fetchAudio, segments],
  );

  const stopBrowserSpeech = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    speechPausedRef.current = false;
  }, []);

  const playBrowserSpeech = useCallback(
    (index: number) => {
      const segment = segments[index];
      if (!segment || !("speechSynthesis" in window)) {
        setIsPlaying(false);
        setStatus("stopped");
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(segment.text);
      utterance.lang = "zh-CN";
      utterance.rate = getSegmentRate(index, segments.length);
      utterance.pitch = getSegmentPitch(index, segments.length);
      utterance.volume = Math.max(0.48, segment.narrationVolume);
      utterance.onend = () => {
        if (index + 1 < segments.length) {
          setSegmentIndex(index + 1);
          playBrowserSpeech(index + 1);
        } else {
          setProgress(1);
          setIsPlaying(false);
          setStatus("ended");
        }
      };
      utterance.onerror = () => {
        setIsPlaying(false);
        setStatus("stopped");
      };
      setMode("browser");
      setIsPlaying(true);
      setStatus("playing");
      window.speechSynthesis.speak(utterance);
    },
    [segments],
  );

  const playSegment = useCallback(
    async (index: number) => {
      const segment = segments[index];
      if (!segment) return;

      requestRef.current += 1;
      const requestId = requestRef.current;
      setStatus("loading");
      setSegmentIndex(index);
      preload(index + 1);

      try {
        const audioSource = await fetchAudio(index);
        if (!audioSource || requestId !== requestRef.current) return;

        stopBrowserSpeech();
        if (!audioRef.current) audioRef.current = new Audio();
        const audio = audioRef.current;
        audio.src = audioSource.url;
        audio.preload = "auto";
        audio.playbackRate = getSegmentRate(index, segments.length);
        audio.onloadedmetadata = () => {
          preload(index + 1);
        };
        audio.ontimeupdate = () => {
          const segmentProgress = audio.duration ? audio.currentTime / audio.duration : 0;
          setProgress((index + segmentProgress) / segments.length);
        };
        audio.onended = () => {
          if (index + 1 < segments.length) {
            void playSegment(index + 1);
          } else {
            setProgress(1);
            setIsPlaying(false);
            setStatus("ended");
          }
        };
        audio.onerror = () => playBrowserSpeech(index);
        await audio.play();
        setMode("server");
        setIsPlaying(true);
        setStatus("playing");
      } catch {
        playBrowserSpeech(index);
      }
    },
    [fetchAudio, playBrowserSpeech, preload, segments, stopBrowserSpeech],
  );

  const togglePlayback = useCallback(() => {
    if (!story || segments.length === 0) return;

    if (isPlaying) {
      audioRef.current?.pause();
      if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        speechPausedRef.current = true;
      }
      setIsPlaying(false);
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      if (audioRef.current?.src && mode === "server") {
        void audioRef.current.play();
        setIsPlaying(true);
        setStatus("playing");
        return;
      }
      if (speechPausedRef.current && "speechSynthesis" in window) {
        window.speechSynthesis.resume();
        speechPausedRef.current = false;
        setIsPlaying(true);
        setStatus("playing");
        return;
      }
    }

    void playSegment(segmentIndex);
  }, [isPlaying, mode, playSegment, segmentIndex, segments.length, status, story]);

  const stopPlayback = useCallback(() => {
    requestRef.current += 1;
    audioRef.current?.pause();
    if (audioRef.current) audioRef.current.currentTime = 0;
    stopBrowserSpeech();
    setIsPlaying(false);
    setStatus("stopped");
    setProgress(0);
    setSegmentIndex(0);
  }, [stopBrowserSpeech]);

  useEffect(() => {
    stopPlayback();
    revokeCache();
    setStatus("idle");
  }, [revokeCache, story?.id, stopPlayback]);

  useEffect(() => {
    return () => {
      stopBrowserSpeech();
      audioRef.current?.pause();
      revokeCache();
    };
  }, [revokeCache, stopBrowserSpeech]);

  return {
    currentSegment: segments[segmentIndex],
    segmentIndex,
    progress,
    isPlaying,
    status,
    mode,
    togglePlayback,
    stopPlayback,
    playFromStart: () => void playSegment(0),
  };
}
