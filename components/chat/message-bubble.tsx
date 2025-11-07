"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Message } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Check, CheckCheck } from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";

interface MessageBubbleProps {
  message: Message;
  showAvatar: boolean;
  currentUserId: string;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
}

export function MessageBubble({ 
  message, 
  showAvatar, 
  currentUserId,
  isFirstInGroup = true,
  isLastInGroup = true,
}: MessageBubbleProps) {
  const senderId =
    typeof message.senderId === "object" ? message.senderId._id : (message.senderId as string);

  const isOwn = senderId === currentUserId;

  const sender =
    typeof message.senderId === "object" ? message.senderId : ({ displayName: "Unknown" } as any);
  const senderName = sender?.displayName || "Unknown";

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  return (
    <div 
      className={cn(
        "flex gap-2.5 items-end transition-all px-1",
        isOwn && "flex-row-reverse",
        !isLastInGroup && "mb-0.5"
      )}
    >
      {/* Avatar */}
      {!isOwn && (
        showAvatar ? (
          <Avatar className="size-9 ring-2 ring-background shadow-sm">
            <AvatarImage src={sender?.avatarUrl} alt={senderName} />
            <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-blue-500 to-purple-500 text-white">
              {getInitials(senderName)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="size-9" />
        )
      )}

      <div className={cn("flex flex-col gap-1 max-w-[75%] md:max-w-[65%]", isOwn && "items-end")}>
        {/* Sender Name */}
        {!isOwn && isFirstInGroup && (
          <span className="text-xs font-semibold text-muted-foreground px-3.5 mb-0.5">
            {senderName}
          </span>
        )}

        {/* Message Bubble */}
        <div
          className={cn(
            "relative px-4 py-2.5 shadow-md hover:shadow-lg transition-all group",
            isOwn 
              ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white" 
              : "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700",
            // Rounded corners based on position
            isOwn 
              ? cn(
                  "rounded-2xl",
                  isFirstInGroup && "rounded-tr-sm",
                  isLastInGroup && "rounded-br-sm"
                )
              : cn(
                  "rounded-2xl",
                  isFirstInGroup && "rounded-tl-sm",
                  isLastInGroup && "rounded-bl-sm"
                )
          )}
        >
          {/* Image Messages */}
          {message.type === "image" && message.attachments.length > 0 ? (
            <div className="space-y-2">
              <div className="grid gap-2 max-w-sm">
                {message.attachments.map((attachment, index) => (
                  <div key={index} className="relative w-full aspect-video overflow-hidden rounded-xl bg-black/5">
                    <Image
                      src={attachment.url}
                      alt={attachment.filename || "Image"}
                      fill
                      className="object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                ))}
              </div>
              {message.content && (
                <p className="text-sm whitespace-pre-wrap break-words mt-2 leading-relaxed">
                  {message.content}
                </p>
              )}
            </div>
          ) : message.type === "file" && message.attachments.length > 0 ? (
            <div className="space-y-2">
              {message.attachments.map((attachment, index) => (
                <a
                  key={index}
                  href={attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "flex items-center gap-3 p-3 rounded-xl transition-all",
                    isOwn 
                      ? "hover:bg-white/10 bg-white/5" 
                      : "hover:bg-gray-100 dark:hover:bg-gray-700 bg-gray-50 dark:bg-gray-800"
                  )}
                >
                  <div className={cn(
                    "size-10 rounded-lg flex items-center justify-center",
                    isOwn ? "bg-white/20" : "bg-blue-100 dark:bg-blue-900"
                  )}>
                    <span className="text-lg">📎</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{attachment.filename}</p>
                    <p className={cn(
                      "text-xs",
                      isOwn ? "text-white/70" : "text-gray-500 dark:text-gray-400"
                    )}>
                      {attachment.size ? `${(attachment.size / 1024).toFixed(1)} KB` : 'File'}
                    </p>
                  </div>
                </a>
              ))}
              {message.content && (
                <p className="text-sm whitespace-pre-wrap break-words mt-2 leading-relaxed">
                  {message.content}
                </p>
              )}
            </div>
          ) : (
            <p className="text-[15px] whitespace-pre-wrap break-words leading-relaxed">
              {message.content}
            </p>
          )}
        </div>

        {/* Timestamp and Status */}
        {isLastInGroup && (
          <div className="flex items-center gap-1.5 px-3.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              {format(new Date(message.createdAt), "HH:mm")}
            </span>
            {isOwn && (
              message.status === "read" ? (
                <CheckCheck className="size-3.5 text-blue-500" />
              ) : (
                <Check className="size-3.5 text-muted-foreground" />
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
