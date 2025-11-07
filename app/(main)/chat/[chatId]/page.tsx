"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { messagesAPI, chatsAPI, mediaAPI, Message } from "@/lib/api";
import { MessageList } from "@/components/chat/message-list";
import { ChatInput } from "@/components/chat/chat-input";
import { ChatHeader } from "@/components/chat/chat-header";
import { useSocket } from "@/hooks/use-socket";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export default function ChatPage() {
  const params = useParams();
  const chatId = params.chatId as string;
  const { user } = useAuth();
  const currentUserId = user?._id || "";

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [newMessagesCount, setNewMessagesCount] = useState(0);
  const [lastReadMessageIndex, setLastReadMessageIndex] = useState(-1);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageListRef = useRef<{ scrollToBottom: (instant?: boolean) => void }>(null);
  const { socket, isConnected, on, off, joinRoom, leaveRoom, emit } = useSocket();

  useEffect(() => {
    if (!chatId) return;
    fetchMessages(1);
    markChatAsRead();
  }, [chatId]);

  useEffect(() => {
    if (!isConnected || !chatId) return;
    joinRoom(chatId);
    return () => {
      leaveRoom(chatId);
    };
  }, [isConnected, chatId, joinRoom, leaveRoom]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (incoming: Message & { clientTempId?: string }) => {
      if (incoming.chatId !== chatId) return;
      
      setMessages((prev) => {
        if (incoming.clientTempId) {
          const idx = prev.findIndex((m) => m._id === incoming.clientTempId);
          if (idx !== -1) {
            const next = prev.slice();
            next[idx] = { ...incoming };
            return next;
          }
        }
        if (prev.some((m) => m._id === incoming._id)) return prev;
        
        const newMessages = [...prev, incoming];
        
        const senderId = typeof incoming.senderId === "object" 
          ? incoming.senderId._id 
          : incoming.senderId;
        
        if (senderId !== currentUserId && !isScrolledToBottom()) {
          setNewMessagesCount((count) => count + 1);
          setLastReadMessageIndex(prev.length - 1);
        }
        
        return newMessages;
      });

      if (isScrolledToBottom()) {
        setTimeout(() => scrollToBottom(), 100);
      }
    };

    const handleMessageRead = (data: { messageId: string; userId: string; chatId: string }) => {
      if (data.chatId === chatId) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg._id === data.messageId ? { ...msg, status: "read" as const } : msg
          )
        );
      }
    };

    on("new_message", handleNewMessage);
    on("message_read", handleMessageRead);
    return () => {
      off("new_message", handleNewMessage);
      off("message_read", handleMessageRead);
    };
  }, [socket, chatId, on, off, currentUserId]);

  const fetchMessages = async (pageNum: number) => {
    try {
      const { data } = await messagesAPI.getMessages(chatId, pageNum, 50);
      if (pageNum === 1) {
        setMessages(data.data.reverse());
        setLoading(false);
        setLastReadMessageIndex(data.data.length - 1);
        setTimeout(() => scrollToBottom(true), 100);
      } else {
        setMessages((prev) => [...data.data.reverse(), ...prev]);
        setLoadingMore(false);
      }
      setHasMore(data.pagination.page < data.pagination.totalPages);
    } catch {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const markChatAsRead = async () => {
    try {
      await chatsAPI.markChatAsRead(chatId);
    } catch {}
  };

  const loadMore = () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMessages(nextPage);
  };

  const isScrolledToBottom = () => {
    const container = document.querySelector('[data-radix-scroll-area-viewport]');
    if (!container) return true;
    const threshold = 100;
    return container.scrollHeight - container.scrollTop - container.clientHeight < threshold;
  };

  const scrollToBottom = (instant = false) => {
    if (messageListRef.current) {
      messageListRef.current.scrollToBottom(instant);
    } else {
      messagesEndRef.current?.scrollIntoView({ behavior: instant ? "auto" : "smooth" });
    }
  };

  const handleJumpToNewMessages = () => {
    setNewMessagesCount(0);
    scrollToBottom();
  };

  const handleSendMessage = (content: string, attachments?: any[]) => {
    if (!content.trim() && !attachments?.length) return;
    if (!isConnected) {
      toast.error("Not connected. Please wait and try again.");
      return;
    }
    
    const clientTempId = `temp-${Date.now()}`;
    const optimistic: Message = {
      _id: clientTempId,
      chatId,
      senderId: currentUserId,
      content,
      type: attachments?.length ? "image" : "text",
      attachments: attachments || [],
      status: "sent",
      readBy: [currentUserId],
      deleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      clientTempId,
    };
    
    setMessages((prev) => [...prev, optimistic]);
    
    // Immediately scroll to show user's message
    requestAnimationFrame(() => {
      scrollToBottom(true);
    });
    
    emit("send_message", {
      chatId,
      content,
      type: attachments?.length ? "image" : "text",
      attachments,
      clientTempId,
    });
  };

  const handleFileUpload = async (file: File) => {
    const { data } = await mediaAPI.upload(file);
    return data.data;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-b from-muted/30 to-muted/10">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-b from-muted/30 to-muted/10 relative">
      {!isConnected && (
        <div className="bg-yellow-500/10 border-b border-yellow-500/20 px-4 py-2 text-center">
          <p className="text-sm text-yellow-600 dark:text-yellow-400 flex items-center justify-center gap-2">
            <Loader2 className="size-4 animate-spin" />
            Reconnecting to server...
          </p>
        </div>
      )}
      
      <ChatHeader chatId={chatId} />
      
      <div className="flex-1 overflow-hidden relative">
        <MessageList
          ref={messageListRef}
          messages={messages}
          onLoadMore={loadMore}
          hasMore={hasMore}
          loading={loadingMore}
          newMessagesCount={newMessagesCount}
          lastReadMessageIndex={lastReadMessageIndex}
          onJumpToNewMessages={handleJumpToNewMessages}
        />
        <div ref={messagesEndRef} />
      </div>
      
      <ChatInput onSend={handleSendMessage} onFileUpload={handleFileUpload} />
    </div>
  );
}
