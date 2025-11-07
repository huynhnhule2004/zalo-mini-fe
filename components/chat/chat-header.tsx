"use client";

import { useState, useEffect } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Phone, Video, MoreVertical } from "lucide-react";
import { chatsAPI } from "@/lib/api";

interface ChatHeaderProps {
  chatId: string;
}

export function ChatHeader({ chatId }: ChatHeaderProps) {
  const [chat, setChat] = useState<any>(null);

  useEffect(() => {
    fetchChatInfo();
  }, [chatId]);

  const fetchChatInfo = async () => {
    try {
      const { data } = await chatsAPI.getUserChats();
      const currentChat = data.chats.find((c: any) => c._id === chatId);
      setChat(currentChat);
    } catch (error) {
      console.error("Failed to fetch chat info:", error);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (!chat) return null;

  return (
    <header className="border-b bg-background/95 backdrop-blur-sm px-4 py-3 shadow-sm">
      <div className="flex items-center justify-between max-w-5xl mx-auto">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Avatar className="size-11 ring-2 ring-primary/10">
            <AvatarImage src={chat.avatar} alt={chat.name} />
            <AvatarFallback>{getInitials(chat.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-base truncate">{chat.name}</h2>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="size-2 rounded-full bg-green-500 animate-pulse"></span>
              Online
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon" className="hover:bg-primary/10">
            <Phone className="size-5" />
          </Button>
          <Button variant="ghost" size="icon" className="hover:bg-primary/10">
            <Video className="size-5" />
          </Button>
          <Button variant="ghost" size="icon" className="hover:bg-primary/10">
            <MoreVertical className="size-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}
