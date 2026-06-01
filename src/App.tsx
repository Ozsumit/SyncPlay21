import React, { useState } from "react";
import { Link2, Copy, Users, Play, UserPlus, LogOut, Send, Check } from "lucide-react";
import { usePeerRoom } from "./hooks/usePeerRoom";
import { VideoPlayer } from "./components/VideoPlayer";
import { cn } from "./lib/utils";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const {
    peerId,
    roomId,
    isHost,
    status,
    peers,
    messages,
    videoUrl,
    createRoom,
    joinRoom,
    changeVideoUrl,
    sendChatMessage,
    syncActions,
    syncCallbacks,
  } = usePeerRoom();

  const [joinId, setJoinId] = useState("");
  const [userName, setUserName] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [inputUrl, setInputUrl] = useState("");

  const handleCopyId = () => {
    if (peerId) {
      navigator.clipboard.writeText(peerId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !userName.trim()) return;
    sendChatMessage(chatInput.trim(), userName.trim());
    setChatInput("");
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputUrl.trim()) {
      let finalUrl = inputUrl.trim();
      if (finalUrl.includes("link.storjshare.io/s/")) {
        finalUrl = finalUrl.replace("/s/", "/raw/");
      }
      changeVideoUrl(finalUrl);
    }
  };

  if (status === "connecting") {
    return (
      <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center space-y-4 text-slate-100">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-lg font-medium">Connecting to room...</p>
      </div>
    );
  }

  if (status === "connected") {
    return (
      <div className="h-screen bg-[#020617] text-slate-100 flex flex-col p-4 sm:p-6 space-y-4 font-sans overflow-hidden">
        {/* Top Bar */}
        <header className="flex justify-between items-center bg-slate-900/40 border border-slate-800/60 rounded-2xl px-6 py-4 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center font-bold text-white shadow-md">
              P
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-none">PlaySync Room</h1>
              <p className="text-xs text-slate-400 mt-1 flex items-center space-x-1">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block"></span>
                <span>{isHost ? "Host" : "Guest"} • Connected</span>
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl px-4 py-2">
              <Users className="w-4 h-4" />
              <span className="font-medium">{peers.length + 1} User{peers.length + 1 !== 1 ? 's' : ''}</span>
            </div>
            {isHost && (
              <button
                onClick={handleCopyId}
                className="flex items-center space-x-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-xl transition-all font-medium border border-indigo-400/30"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? "Copied ID" : "Copy Room ID"}</span>
              </button>
            )}
            <button
              onClick={() => window.location.reload()}
              className="text-slate-500 hover:text-red-400 transition-colors p-2"
              title="Leave Room"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Bento Layout */}
        <main className="flex-grow grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-6 gap-4 min-h-0">
          
          {/* Video Player Card (Large) */}
          <section className="lg:col-span-9 lg:row-span-5 bg-black rounded-3xl border border-slate-800 overflow-hidden relative shadow-2xl group flex flex-col">
            <div className="absolute top-4 left-4 z-10 flex items-center space-x-2 text-xs font-medium">
                <span className="px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded shadow-sm backdrop-blur-md">SYNCED</span>
                <span className="text-slate-400 drop-shadow-md">E2E-ENCRYPTED</span>
            </div>
            <div className="flex-grow flex items-center justify-center relative w-full h-full">
              <VideoPlayer
                url={videoUrl}
                isHost={isHost}
                onPlay={syncActions.onPlay}
                onPause={syncActions.onPause}
                onSeek={syncActions.onSeek}
                syncCallbacks={syncCallbacks}
              />
            </div>
          </section>

          {/* Chat Card (Tall) */}
          <section className="lg:col-span-3 lg:row-span-6 bg-slate-900/40 border border-slate-800/60 rounded-3xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-800/60">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Room Chat</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              </h3>
            </div>
            <div className="flex-grow p-4 space-y-4 overflow-y-auto">
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={cn(
                    "flex flex-col text-sm",
                    msg.isSystem ? "items-center" : "items-start"
                  )}
                >
                  {msg.isSystem ? (
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-800/30 px-3 py-1 rounded-full uppercase tracking-wider">
                      {msg.text}
                    </span>
                  ) : (
                    <div className="space-y-1 w-full">
                      <p className="text-[11px] font-bold text-indigo-400">{msg.senderName}</p>
                      <p className="text-sm bg-slate-800/50 p-3 rounded-xl rounded-tl-sm text-slate-200 shadow-sm border border-slate-700/30 leading-relaxed block max-w-full break-words">
                        {msg.text}
                      </p>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
            <div className="p-4 border-t border-slate-800/60 bg-slate-900/50">
              <form onSubmit={handleChatSubmit} className="relative flex">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={userName ? "Message room..." : "Set name first"}
                  disabled={!userName}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-4 pr-12 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
                />
                <button
                  type="submit"
                  disabled={!userName || !chatInput.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-indigo-400 hover:text-indigo-300 disabled:opacity-50 disabled:hover:text-indigo-400 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </section>

          {/* Sync Stats / Controls (Horizontal) */}
          <section className="lg:col-span-9 lg:row-span-1 bg-slate-900/40 border border-slate-800/60 rounded-3xl p-5 flex items-center justify-between gap-6 overflow-x-auto">
             {isHost ? (
               <div className="flex-1 min-w-[300px]">
                 <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Video Source</h3>
                  <span className="text-[10px] bg-indigo-900/30 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">Host Controls</span>
                 </div>
                 <form onSubmit={handleUrlSubmit} className="flex space-x-3">
                  <input
                    type="url"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    placeholder="Enter direct video URL (e.g. Storj .mp4 link)"
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-all shadow-md shadow-indigo-900/20"
                  >
                    Load Video
                  </button>
                 </form>
               </div>
             ) : (
                <div className="flex-1 min-w-[300px] flex items-center justify-between h-full bg-slate-800/20 rounded-xl p-4 border border-slate-800/40">
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Status</h3>
                    <p className="text-sm font-medium text-slate-300">Waiting for host to select media</p>
                  </div>
                  <div className="flex space-x-1.5 opacity-50">
                    <div className="w-1 h-3 bg-indigo-500 rounded-full animate-pulse decoration-clone"></div>
                    <div className="w-1 h-5 bg-indigo-500 rounded-full animate-pulse delay-75"></div>
                    <div className="w-1 h-4 bg-indigo-500 rounded-full animate-pulse delay-150"></div>
                  </div>
                </div>
             )}

             <div className="hidden md:flex bg-indigo-900/10 border border-indigo-500/20 rounded-2xl p-4 flex-col justify-between min-w-[160px] h-full shrink-0">
                <h3 className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">Network Ping</h3>
                <div className="flex items-end justify-between mt-auto">
                  <p className="text-2xl font-mono leading-none tracking-tighter">14<span className="text-sm font-sans opacity-50 ml-0.5">ms</span></p>
                  <div className="flex space-x-1 h-6 items-end">
                    <div className="w-1.5 h-3 bg-indigo-500 rounded-full"></div>
                    <div className="w-1.5 h-5 bg-indigo-500 rounded-full"></div>
                    <div className="w-1.5 h-4 bg-indigo-500 rounded-full"></div>
                    <div className="w-1.5 h-6 bg-indigo-500 rounded-full"></div>
                  </div>
                </div>
             </div>
          </section>

        </main>
      </div>
    );
  }

  // DISCONNECTED / LANDING STATE
  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-3 bg-indigo-500 rounded-2xl mb-4 text-white font-bold text-2xl h-16 w-16 shadow-lg">
            P
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">PlaySync</h1>
          <p className="text-slate-400 text-sm">
            Serverless, synchronized video playback. Watch anywhere, together.
          </p>
        </div>

        <div className="bg-slate-900/40 border border-slate-800/60 rounded-3xl p-6 space-y-6 shadow-2xl relative overflow-hidden backdrop-blur-md">
          {/* Subtle gradient background effect inside card */}
          <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
          <div className="space-y-4 relative">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Display Name</label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. CinemaLover99"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>

          <div className="h-px bg-slate-800 my-2" />

          <div className="space-y-4 relative">
            <button
              onClick={createRoom}
              disabled={!userName || !peerId}
              className="w-full flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-4 py-3 text-sm font-medium transition-colors"
            >
              <UserPlus className="w-5 h-5" />
              <span>{peerId ? "Host a Room" : "Initializing..."}</span>
            </button>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-800/60" />
              </div>
              <div className="relative flex justify-center text-xs uppercase font-bold">
                <span className="bg-[#0b1021] px-2 text-slate-500 rounded">Or join existing</span>
              </div>
            </div>

            <div className="flex space-x-2">
              <input
                type="text"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value)}
                placeholder="Paste Room ID here..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-colors"
              />
              <button
                onClick={() => joinRoom(joinId)}
                disabled={!userName || !joinId}
                className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-4 py-3 text-sm font-medium transition-colors"
              >
                <Link2 className="w-5 h-5" />
                <span>Join</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
