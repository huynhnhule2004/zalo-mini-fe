import { Message, User } from "./api";

export interface SocketEvents {
  // Server to Client Events
  new_message: (message: Message & { clientTempId?: string }) => void;
  user_typing: (data: { userId: string; chatId: string; isTyping: boolean }) => void;
  message_read: (data: { messageId: string; userId: string; chatId: string }) => void;
  friend_request_received: (data: { requestId: string; from: User }) => void;
  friend_request_accepted: (data: { friendId: string }) => void;
  user_blocked: (data: { blockedBy: string }) => void;
  connect: () => void;
  disconnect: () => void;
  connect_error: (error: Error) => void;
}

export interface SocketEmitEvents {
  // Client to Server Events
  join_chat: (data: { chatId: string }) => void;
  leave_chat: (data: { chatId: string }) => void;
  send_message: (data: {
    chatId: string;
    content: string;
    type?: string;
    attachments?: any[];
    clientTempId?: string;
  }) => void;
  typing: (data: { chatId: string; isTyping: boolean }) => void;
  read_receipt: (data: { chatId: string; messageId: string }) => void;
}

export type SocketEventName = keyof SocketEvents;
export type SocketEmitEventName = keyof SocketEmitEvents;
