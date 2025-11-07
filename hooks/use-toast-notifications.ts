"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useSocket } from "./use-socket";
import type { Message, User } from "@/lib/api";

export function useToastNotifications() {
  const router = useRouter();
  const { socket, on, off } = useSocket();

  const handleNewMessage = useCallback((message: Message) => {
    const senderName =
      typeof message.senderId === "object" ? message.senderId.displayName : "Someone";
    const preview =
      message.type === "text"
        ? message.content
        : message.type === "image"
        ? "[Image]"
        : message.type === "audio"
        ? "[Audio]"
        : "[File]";

    toast(`${senderName}: ${preview}`, {
      id: `message-${message._id}`,
      duration: 5000,
      icon: "💬",
      // Navigate on toast click
      // No JSX used to keep this .ts file valid
      //@ts-expect-error react-hot-toast supports onClick in options
      onClick: () => router.push(`/chat/${message.chatId}`),
    });
  }, [router]);

  const handleFriendRequest = useCallback((data: { requestId: string; from: User }) => {
    const fromName = data.from?.displayName || "Someone";
    toast(`${fromName} sent you a friend request`, {
      id: `friend-request-${data.requestId}`,
      duration: 6000,
      icon: "👥",
      //@ts-expect-error onClick supported by react-hot-toast
      onClick: () => router.push("/contacts?tab=requests"),
    });
  }, [router]);

  const handleFriendAccepted = useCallback((data: { friendId: string }) => {
    toast.success("Friend request accepted. You can now chat!", {
      id: `friend-accepted-${data.friendId}`,
      duration: 5000,
      //@ts-expect-error onClick supported by react-hot-toast
      onClick: () => router.push("/contacts"),
    });
  }, [router]);

  const handleUserBlocked = useCallback((data: { blockedBy: string }) => {
    toast.error("You have been blocked by a user", {
      id: `blocked-${data.blockedBy}`,
      duration: 4000,
    });
  }, []);

  useEffect(() => {
    if (!socket) return;

    on("new_message", handleNewMessage);
    on("friend_request_received", handleFriendRequest);
    on("friend_request_accepted", handleFriendAccepted);
    on("user_blocked", handleUserBlocked);

    return () => {
      off("new_message", handleNewMessage);
      off("friend_request_received", handleFriendRequest);
      off("friend_request_accepted", handleFriendAccepted);
      off("user_blocked", handleUserBlocked);
    };
  }, [socket, on, off, handleNewMessage, handleFriendRequest, handleFriendAccepted, handleUserBlocked]);
}
