import Peer, { DataConnection } from "peerjs";
import { useCallback, useEffect, useRef, useState } from "react";

export type SyncMessage =
  | { type: "PLAY"; time: number; senderId: string }
  | { type: "PAUSE"; time: number; senderId: string }
  | { type: "SEEK"; time: number; senderId: string }
  | { type: "SYNC_REQ"; senderId: string } // Guest asks host for current state
  | { type: "SYNC_RESP"; time: number; playing: boolean; url: string; senderId: string } // Host replies
  | { type: "URL"; url: string; senderId: string }
  | { type: "CHAT"; text: string; senderId: string; senderName: string };

export type ChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: Date;
  isSystem?: boolean;
};

export function usePeerRoom() {
  const [peerId, setPeerId] = useState<string | null>(null);
  const [roomId, setRoomId] = useState<string | null>(null); // If joined as guest
  const [isHost, setIsHost] = useState<boolean>(false);
  const [status, setStatus] = useState<"disconnected" | "connecting" | "connected">("disconnected");
  
  const [videoUrl, setVideoUrl] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peers, setPeers] = useState<string[]>([]);
  
  // Callbacks for video sync
  const onPlayRef = useRef<(time: number) => void>();
  const onPauseRef = useRef<(time: number) => void>();
  const onSeekRef = useRef<(time: number) => void>();
  const onStateReqRef = useRef<() => { time: number; playing: boolean }>();

  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<Map<string, DataConnection>>(new Map());

  // Set up local peer
  useEffect(() => {
    const peer = new Peer();
    
    peer.on("open", (id) => {
      setPeerId(id);
    });

    peer.on("error", (err) => {
      console.error("PeerJS Error:", err);
      setStatus("disconnected");
      addSystemMessage(`Error: ${err.message}`);
    });

    peerRef.current = peer;

    return () => {
      peer.destroy();
    };
  }, []);

  const addSystemMessage = (text: string) => {
    setMessages((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        senderId: "system",
        senderName: "System",
        text,
        timestamp: new Date(),
        isSystem: true,
      },
    ]);
  };

  const handleData = useCallback((data: unknown, conn: DataConnection) => {
    const msg = data as SyncMessage;
    
    // If we're the host, broadcast message to other peers (except sender)
    if (isHost && msg.type !== "SYNC_REQ" && msg.type !== "SYNC_RESP") {
       broadcastMessage(msg, conn.peer);
    }

    switch (msg.type) {
      case "PLAY":
        onPlayRef.current?.(msg.time);
        break;
      case "PAUSE":
        onPauseRef.current?.(msg.time);
        break;
      case "SEEK":
        onSeekRef.current?.(msg.time);
        break;
      case "URL":
        setVideoUrl(msg.url);
        break;
      case "CHAT":
        setMessages((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).substr(2, 9),
            senderId: msg.senderId,
            senderName: msg.senderName,
            text: msg.text,
            timestamp: new Date(),
          },
        ]);
        break;
      case "SYNC_REQ":
        if (isHost && onStateReqRef.current) {
          const state = onStateReqRef.current();
          conn.send({
            type: "SYNC_RESP",
            time: state.time,
            playing: state.playing,
            url: videoUrl,
            senderId: peerId,
          } as SyncMessage);
        }
        break;
      case "SYNC_RESP":
        if (msg.url) setVideoUrl(msg.url);
        onSeekRef.current?.(msg.time);
        if (msg.playing) {
          onPlayRef.current?.(msg.time);
        } else {
          onPauseRef.current?.(msg.time);
        }
        break;
    }
  }, [isHost, videoUrl, peerId]);

  const setupConnection = useCallback((conn: DataConnection) => {
    conn.on("open", () => {
      setPeers((prev) => Array.from(new Set([...prev, conn.peer])));
      connectionsRef.current.set(conn.peer, conn);
      
      if (isHost) {
        addSystemMessage(`User ${conn.peer.slice(0, 4)} joined`);
        // Send current URL to the new peer
        conn.send({ type: "SYNC_RESP", url: videoUrl, time: 0, playing: false, senderId: peerId } as SyncMessage);
      } else {
        setStatus("connected");
        addSystemMessage(`Connected to room`);
        // Request sync from host
        conn.send({ type: "SYNC_REQ", senderId: peerId } as SyncMessage);
      }
    });

    conn.on("data", (data) => handleData(data, conn));

    conn.on("close", () => {
      connectionsRef.current.delete(conn.peer);
      setPeers((prev) => prev.filter((p) => p !== conn.peer));
      if (isHost) {
         addSystemMessage(`User ${conn.peer.slice(0, 4)} left`);
      } else {
         setStatus("disconnected");
         addSystemMessage(`Disconnected from host`);
      }
    });
    
    conn.on("error", (err) => {
      console.error("Connection error:", err);
    });
  }, [handleData, isHost, videoUrl, peerId]);

  // Host listener
  useEffect(() => {
    if (!peerRef.current) return;
    
    if (isHost) {
      const onConnection = (conn: DataConnection) => {
        setupConnection(conn);
      };
      peerRef.current.on("connection", onConnection);
      return () => {
        peerRef.current?.off("connection", onConnection);
      };
    }
  }, [isHost, setupConnection]);

  const createRoom = useCallback(() => {
    setIsHost(true);
    setRoomId(peerRef.current?.id || null);
    setStatus("connected");
    addSystemMessage("Room created. Share the Room ID to invite friends.");
  }, []);

  const joinRoom = useCallback((hostId: string) => {
    if (!peerRef.current) return;
    setIsHost(false);
    setRoomId(hostId);
    setStatus("connecting");
    const conn = peerRef.current.connect(hostId);
    setupConnection(conn);
  }, [setupConnection]);

  const broadcastMessage = useCallback((msg: SyncMessage, excludePeerId?: string) => {
    connectionsRef.current.forEach((conn, id) => {
      if (id !== excludePeerId && conn.open) {
        conn.send(msg);
      }
    });
  }, []);

  const sendSyncEvent = useCallback((msg: Omit<SyncMessage, "senderId">) => {
    const fullMsg = { ...msg, senderId: peerId! } as SyncMessage;
    // Apply locally if we are host, then broadcast
    if (isHost) {
      broadcastMessage(fullMsg);
    } else {
      // Send to host (Host is the only connection if we are guest)
      const hostConn = connectionsRef.current.get(roomId!);
      if (hostConn && hostConn.open) {
        hostConn.send(fullMsg);
      }
    }
  }, [isHost, peerId, roomId, broadcastMessage]);

  const changeVideoUrl = useCallback((url: string) => {
    setVideoUrl(url);
    sendSyncEvent({ type: "URL", url });
  }, [sendSyncEvent]);

  const sendChatMessage = useCallback((text: string, senderName: string) => {
    const msg = { type: "CHAT", text, senderName } as const;
    sendSyncEvent(msg);
    // Add locally immediately
    setMessages((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        senderId: peerId!,
        senderName,
        text,
        timestamp: new Date(),
      },
    ]);
  }, [peerId, sendSyncEvent]);

  const onPlay = (time: number) => sendSyncEvent({ type: "PLAY", time });
  const onPause = (time: number) => sendSyncEvent({ type: "PAUSE", time });
  const onSeek = (time: number) => sendSyncEvent({ type: "SEEK", time });

  return {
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
    syncActions: {
      onPlay,
      onPause,
      onSeek,
    },
    syncCallbacks: {
      onPlayRef,
      onPauseRef,
      onSeekRef,
      onStateReqRef
    }
  };
}
