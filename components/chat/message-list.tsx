"use client";

import { useRef, useEffect, useState, useImperativeHandle, forwardRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageBubble } from "./message-bubble";
import { Button } from "@/components/ui/button";
import { Message } from "@/lib/api";
import { Loader2, ChevronDown, ArrowDown } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

interface MessageListProps {
  messages: Message[];
  onLoadMore: () => void;
  hasMore: boolean;
  loading: boolean;
  newMessagesCount?: number;
  lastReadMessageIndex?: number;
  onJumpToNewMessages?: () => void;
}

export const MessageList = forwardRef<
  { scrollToBottom: (instant?: boolean) => void },
  MessageListProps
>(function MessageList(
  { 
    messages, 
    onLoadMore, 
    hasMore, 
    loading,
    newMessagesCount = 0,
    lastReadMessageIndex = -1,
    onJumpToNewMessages,
  },
  ref
) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const { user } = useAuth();
  const currentUserId = user?._id || "";

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const element = e.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = element;
    
    if (scrollTop === 0 && hasMore && !loading) {
      onLoadMore();
    }

    const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShowScrollButton(!isAtBottom);
  };

  const scrollToBottom = (instant = false) => {
    if (scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTo({
          top: scrollElement.scrollHeight,
          behavior: instant ? 'auto' : 'smooth'
        });
      }
    }
  };

  // New: wrapper for button click to satisfy MouseEventHandler
  const handleScrollToBottomClick = () => {
    scrollToBottom();
  };

  // Expose scrollToBottom to parent
  useImperativeHandle(ref, () => ({
    scrollToBottom
  }));

  // Auto scroll when new own message arrives
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      const lastSender = typeof lastMessage.senderId === 'object' 
        ? lastMessage.senderId._id 
        : lastMessage.senderId;
      
      // Auto scroll if last message is from current user
      if (lastSender === currentUserId) {
        setTimeout(() => scrollToBottom(true), 50);
      }
    }
  }, [messages, currentUserId]);

  const formatDateHeader = (date: Date) => {
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMMM dd, yyyy");
  };

  const groupedMessages: Record<string, Message[]> = {};
  messages.forEach((message) => {
    const date = new Date(message.createdAt);
    const dateKey = format(date, "yyyy-MM-dd");
    if (!groupedMessages[dateKey]) {
      groupedMessages[dateKey] = [];
    }
    groupedMessages[dateKey].push(message);
  });

  return (
    <div className="relative h-full">
      <ScrollArea 
        ref={scrollRef}
        className="h-full px-4 scrollbar-thin" 
        onScroll={handleScroll}
      >
        <div className="py-4 space-y-6">
          {loading && hasMore && (
            <div className="flex justify-center py-2">
              <div className="bg-background/90 backdrop-blur-sm border rounded-full px-4 py-2 flex items-center gap-2 shadow-md">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span className="text-xs font-medium text-muted-foreground">Loading messages...</span>
              </div>
            </div>
          )}

          {Object.entries(groupedMessages).map(([dateKey, msgs], groupIndex) => (
            <div key={dateKey} className="space-y-4">
              {/* Date Separator */}
              <div className="flex justify-center sticky top-2 z-10">
                <div className="bg-background/95 backdrop-blur-sm border text-xs font-semibold text-muted-foreground px-4 py-2 rounded-full shadow-sm">
                  {formatDateHeader(new Date(dateKey))}
                </div>
              </div>

              {/* Messages */}
              <div className="space-y-1">
                {msgs.map((message, index) => {
                  const prevMessage = msgs[index - 1];
                  const nextMessage = msgs[index + 1];
                  
                  const prevSender = typeof prevMessage?.senderId === "object" 
                    ? prevMessage.senderId._id 
                    : prevMessage?.senderId;
                  const currentSender = typeof message.senderId === "object"
                    ? message.senderId._id
                    : message.senderId;
                  const nextSender = typeof nextMessage?.senderId === "object"
                    ? nextMessage.senderId._id
                    : nextMessage?.senderId;

                  const showAvatar = currentSender !== nextSender;
                  const isFirstInGroup = currentSender !== prevSender;
                  const isLastInGroup = currentSender !== nextSender;

                  // Calculate global index
                  let globalIndex = 0;
                  const entries = Object.entries(groupedMessages);
                  for (let i = 0; i < groupIndex; i++) {
                    globalIndex += entries[i][1].length;
                  }
                  globalIndex += index;

                  // Show "New Messages" divider
                  const showNewMessageDivider = 
                    lastReadMessageIndex >= 0 && 
                    globalIndex === lastReadMessageIndex + 1 &&
                    currentSender !== currentUserId;

                  return (
                    <div key={message._id}>
                      {showNewMessageDivider && (
                        <div className="flex items-center gap-3 my-4">
                          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent" />
                          <span className="text-xs font-bold text-red-500 px-3 py-1 bg-red-500/10 rounded-full border border-red-500/20">
                            {newMessagesCount} new message{newMessagesCount > 1 ? 's' : ''}
                          </span>
                          <div className="flex-1 h-px bg-gradient-to-r from-red-500 via-transparent to-transparent" />
                        </div>
                      )}
                      
                      <MessageBubble
                        message={message}
                        showAvatar={showAvatar}
                        currentUserId={currentUserId}
                        isFirstInGroup={isFirstInGroup}
                        isLastInGroup={isLastInGroup}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      {/* Jump to New Messages Button */}
      {newMessagesCount > 0 && onJumpToNewMessages && (
        <Button
          size="sm"
          className="absolute bottom-20 right-4 shadow-2xl rounded-full pl-4 pr-5 h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold animate-bounce"
          onClick={onJumpToNewMessages}
        >
          <ArrowDown className="size-4 mr-2" />
          {newMessagesCount} new message{newMessagesCount > 1 ? 's' : ''}
        </Button>
      )}

      {/* Scroll to Bottom Button */}
      {showScrollButton && newMessagesCount === 0 && (
        <Button
          size="icon"
          variant="secondary"
          className="absolute bottom-4 right-4 size-11 rounded-full shadow-xl hover:shadow-2xl transition-all"
          onClick={handleScrollToBottomClick}
        >
          <ChevronDown className="size-5" />
        </Button>
      )}
    </div>
  );
});
