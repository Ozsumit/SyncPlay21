import React, { useEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";

interface VideoPlayerProps {
  url: string;
  isHost: boolean;
  onPlay: (time: number) => void;
  onPause: (time: number) => void;
  onSeek: (time: number) => void;
  syncCallbacks: {
    onPlayRef: React.MutableRefObject<((time: number) => void) | undefined>;
    onPauseRef: React.MutableRefObject<((time: number) => void) | undefined>;
    onSeekRef: React.MutableRefObject<((time: number) => void) | undefined>;
    onStateReqRef: React.MutableRefObject<(() => { time: number; playing: boolean }) | undefined>;
  };
}

export function VideoPlayer({ url, isHost, onPlay, onPause, onSeek, syncCallbacks }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isSyncingRef = useRef(false);

  // Bind the callbacks provided by the hook so we can receive remote events
  useEffect(() => {
    syncCallbacks.onPlayRef.current = (time: number) => {
      const video = videoRef.current;
      if (!video) return;
      isSyncingRef.current = true;
      if (Math.abs(video.currentTime - time) > 1) {
          video.currentTime = time;
      }
      video.play().catch(console.error).finally(() => {
        isSyncingRef.current = false;
      });
    };

    syncCallbacks.onPauseRef.current = (time: number) => {
      const video = videoRef.current;
      if (!video) return;
      isSyncingRef.current = true;
      if (Math.abs(video.currentTime - time) > 1) {
          video.currentTime = time;
      }
      video.pause();
      isSyncingRef.current = false;
    };

    syncCallbacks.onSeekRef.current = (time: number) => {
      const video = videoRef.current;
      if (!video) return;
      isSyncingRef.current = true;
      video.currentTime = time;
      // We don't change playback state on seek directly, it just moves the head
      isSyncingRef.current = false;
    };

    syncCallbacks.onStateReqRef.current = () => {
      const video = videoRef.current;
      return {
        time: video?.currentTime || 0,
        playing: video ? !video.paused : false,
      };
    };
  }, [syncCallbacks]);

  // Local event listeners passing upward
  const handlePlay = () => {
    if (isSyncingRef.current) return;
    onPlay(videoRef.current?.currentTime || 0);
  };

  const handlePause = () => {
    if (isSyncingRef.current) return;
    onPause(videoRef.current?.currentTime || 0);
  };

  const handleSeeked = () => {
    if (isSyncingRef.current) return;
    onSeek(videoRef.current?.currentTime || 0);
  };

  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center">
      {url ? (
        <video
          ref={videoRef}
          src={url}
          controls
          className="w-full h-full object-contain"
          onPlay={handlePlay}
          onPause={handlePause}
          onSeeked={handleSeeked}
        />
      ) : (
        <div className="text-slate-500 flex flex-col items-center select-none bg-slate-900/20 w-full h-full justify-center">
          <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center backdrop-blur-md border border-slate-700/50 mb-6">
            <div className="w-0 h-0 border-t-[10px] border-t-transparent border-l-[16px] border-l-slate-400 border-b-[10px] border-b-transparent ml-2"></div>
          </div>
          <p className="font-medium text-sm">{isHost ? "Load a video URL to begin" : "Waiting for host to select a video..."}</p>
        </div>
      )}
    </div>
  );
}
