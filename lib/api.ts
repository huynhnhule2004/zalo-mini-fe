import api from "./api-client";

export { api, setTokens, clearTokens, getAccessToken, getRefreshToken } from "./api-client";

// Auth API
export const authAPI = {
  register: (data: { email: string; password: string; displayName: string; avatarUrl?: string }) =>
    api.post("/auth/register", data),
  login: (data: { email: string; password: string }) =>
    api.post("/auth/login", data),
  getProfile: () =>
    api.get("/auth/profile"),
  logout: () =>
    api.post("/auth/logout"),
  refresh: (refreshToken: string) =>
    api.post("/auth/refresh", { refresh_token: refreshToken }),
};

// Friends API
export const friendsAPI = {
  sendRequest: (toUserId: string) =>
    api.post("/friends/request", { toUserId }),
  acceptRequest: (requestId: string) =>
    api.post("/friends/accept", { requestId }),
  rejectRequest: (requestId: string) =>
    api.post("/friends/reject", { requestId }),
  blockUser: (userId: string) =>
    api.post("/friends/block", { userId }),
  unblockUser: (userId: string) =>
    api.post(`/friends/unblock/${userId}`),
  getFriendsList: () =>
    api.get("/friends/list"),
  getPendingRequests: () =>
    api.get("/friends/requests/pending"),
  getSentRequests: () =>
    api.get("/friends/requests/sent"),
  getBlockedUsers: () =>
    api.get("/friends/blocked"),
};

// Messages API
export const messagesAPI = {
  sendMessage: (data: {
    chatId: string;
    content: string;
    type?: string;
    attachments?: Array<{
      url: string;
      type: string;
      filename?: string;
      size?: number;
    }>;
  }) => api.post("/messages", data),
  getMessages: (chatId: string, page = 1, limit = 50) =>
    api.get(`/messages/${chatId}`, { params: { page, limit } }),
  markAsRead: (messageId: string) =>
    api.post(`/messages/${messageId}/read`),
};

// Media API
export const mediaAPI = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/media/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  getSignedUrl: (filename: string, expiresIn?: number) =>
    api.get("/media/signed-url", { params: { filename, expiresIn } }),
};

// Chat API (no fallback; rely on proper baseURL)
export const chatsAPI = {
  getUserChats: () => api.get("/chats"),
  createChat: (userId: string) => api.post("/chats/create", { userId }),
  markChatAsRead: (chatId: string) => api.post(`/chats/${chatId}/read`),
};

// User API
export const usersAPI = {
  search: (query: string) =>
    api.get("/users/search", { params: { q: query } }),
  getAllUsers: (page = 1, limit = 20) =>
    api.get("/users/all", { params: { page, limit } }),
  updateProfile: (userId: string, data: { displayName?: string; avatarUrl?: string }) =>
    api.patch(`/users/${userId}`, data),
};

// Type definitions
export interface User {
  _id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  _id: string;
  chatId: string;
  senderId: User | string;
  content: string;
  type: "text" | "image" | "file" | "audio";
  attachments: Array<{
    url: string;
    type: string;
    filename?: string;
    size?: number;
  }>;
  status: "sent" | "delivered" | "read";
  readBy: string[];
  deleted: boolean;
  createdAt: string;
  updatedAt: string;
  // allow correlating optimistic message replacement
  clientTempId?: string;
}

export interface Friendship {
  _id: string;
  userId: User | string;
  friendId: User | string;
  status: "pending" | "accepted" | "blocked" | "rejected";
  initiatedBy: string;
  blockedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Chat {
  _id: string;
  name: string;
  avatar?: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  updatedAt: string;
}

export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
}
