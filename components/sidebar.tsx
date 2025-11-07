"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { chatsAPI, usersAPI, Chat, User } from "@/lib/api";
import { MessageSquarePlus, Search, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface SidebarProps {
  activeChat?: string;
  className?: string;
}

export function Sidebar({ activeChat, className }: SidebarProps) {
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);

  // New Chat dialog states
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [searching, setSearching] = useState(false);

  // All users listing for when there is no search
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersHasMore, setUsersHasMore] = useState(true);
  const [loadingAllUsers, setLoadingAllUsers] = useState(false);

  useEffect(() => {
    fetchChats();
  }, []);

  // Prefetch users when dialog opens
  useEffect(() => {
    if (dialogOpen && allUsers.length === 0) {
      fetchAllUsers(1, true);
    }
    if (!dialogOpen) {
      // reset state when dialog closes
      setSearchQuery("");
      setSearchResults([]);
      setSearching(false);
    }
  }, [dialogOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchChats = async () => {
    try {
      const { data } = await chatsAPI.getUserChats();
      setChats(data.chats);
    } catch (error: any) {
      console.error("Failed to fetch chats:", error);
      const status = error?.response?.status;
      if (status === 404) {
        toast.error(
          "Chats API not found (404). Check NEXT_PUBLIC_API_BASE points to your backend.",
          { duration: 5000 }
        );
      } else if (status === 401) {
        toast.error("Unauthorized. Please sign in again.");
      } else {
        toast.error("Failed to load chats. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAllUsers = async (page = 1, reset = false) => {
    if (loadingAllUsers || (!reset && !usersHasMore)) return;
    setLoadingAllUsers(true);
    try {
      const { data } = await usersAPI.getAllUsers(page, 20);
      const list = data.users || [];
      setAllUsers((prev) => (reset ? list : [...prev, ...list]));
      setUsersPage(page);
      setUsersHasMore(data.pagination?.page < data.pagination?.totalPages);
    } catch (err) {
      console.error("Failed to load users:", err);
      toast.error("Failed to load users.");
    } finally {
      setLoadingAllUsers(false);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const { data } = await usersAPI.search(query);
      setSearchResults(data.users || []);
    } catch (error: any) {
      // Fallback: if search endpoint 404 -> fetch all users and filter client-side
      if (error?.response?.status === 404) {
        try {
          const { data } = await usersAPI.getAllUsers(1, 50);
          const q = query.toLowerCase();
          const filtered = (data.users || []).filter(
            (u: any) =>
              u.displayName?.toLowerCase().includes(q) ||
              u.email?.toLowerCase().includes(q)
          );
          setSearchResults(filtered);
        } catch (err) {
          console.error("Fallback search error:", err);
          setSearchResults([]);
        }
      } else {
        console.error("Search error:", error);
        setSearchResults([]);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleCreateChat = async (userId: string) => {
    try {
      const { data } = await chatsAPI.createChat(userId);
      setDialogOpen(false);
      setSearchQuery("");
      setSearchResults([]);
      router.push(`/chat/${data.chat._id}`);
      await fetchChats();
    } catch (error) {
      console.error("Failed to create chat:", error);
      toast.error("Failed to create chat.");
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

  const formatTime = (date: string) => {
    const messageDate = new Date(date);
    const now = new Date();
    const diff = now.getTime() - messageDate.getTime();

    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h`;
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d`;

    return messageDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const getLastMessageText = (chat: Chat) => {
    if (!chat.lastMessage) return "No messages yet";

    const message = chat.lastMessage;
    const sender =
      typeof message.senderId === "object"
        ? message.senderId.displayName
        : "Someone";

    if (message.type === "image") return `${sender}: 📷 Photo`;
    if (message.type === "file") return `${sender}: 📎 File`;
    if (message.type === "audio") return `${sender}: 🎵 Audio`;

    return `${sender}: ${message.content}`;
  };

  return (
    <aside className={cn("w-full md:w-80 border-r bg-background flex flex-col", className)}>
      {/* Header */}
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-semibold text-lg">Messages</h2>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="icon-sm" variant="ghost" title="New Chat">
              <MessageSquarePlus className="size-5" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Chat</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <ScrollArea className="h-[360px]">
                {/* When searching => show results */}
                {searchQuery.trim() ? (
                  searching ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="size-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : searchResults.length > 0 ? (
                    <div className="space-y-1">
                      {searchResults.map((user) => (
                        <button
                          key={user._id}
                          onClick={() => handleCreateChat(user._id)}
                          className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors text-left"
                        >
                          <Avatar className="size-10">
                            <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                            <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{user.displayName}</p>
                            <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">No users found</p>
                  )
                ) : (
                  // No search => show all users with pagination
                  <div className="space-y-2">
                    {allUsers.length === 0 && loadingAllUsers && (
                      <div className="flex justify-center py-8">
                        <Loader2 className="size-6 animate-spin text-muted-foreground" />
                      </div>
                    )}
                    {allUsers.length === 0 && !loadingAllUsers && (
                      <p className="text-center text-muted-foreground py-8">
                        No users available.
                      </p>
                    )}
                    {allUsers.map((user) => (
                      <button
                        key={user._id}
                        onClick={() => handleCreateChat(user._id)}
                        className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors text-left"
                      >
                        <Avatar className="size-10">
                          <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                          <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">{user.displayName}</p>
                          <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </button>
                    ))}
                    {usersHasMore && (
                      <div className="flex justify-center pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={loadingAllUsers}
                          onClick={() => fetchAllUsers(usersPage + 1)}
                        >
                          {loadingAllUsers ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            "Load more"
                          )}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Chat List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : chats.length === 0 ? (
            <div className="text-center py-8 px-4 text-muted-foreground">
              <p>No conversations yet</p>
              <p className="text-sm mt-1">Click the + button to start chatting!</p>
            </div>
          ) : (
            chats.map((chat) => (
              <button
                key={chat._id}
                onClick={() => router.push(`/chat/${chat._id}`)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors text-left",
                  activeChat === chat._id && "bg-accent"
                )}
              >
                <div className="relative">
                  <Avatar className="size-12">
                    <AvatarImage src={chat.avatar} alt={chat.name} />
                    <AvatarFallback>{getInitials(chat.name)}</AvatarFallback>
                  </Avatar>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm truncate">{chat.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatTime(chat.updatedAt)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {getLastMessageText(chat)}
                  </p>
                </div>

                {chat.unreadCount > 0 && (
                  <div className="size-5 rounded-full bg-primary flex items-center justify-center shrink-0">
                    <span className="text-xs text-primary-foreground font-medium">
                      {chat.unreadCount > 9 ? "9+" : chat.unreadCount}
                    </span>
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
