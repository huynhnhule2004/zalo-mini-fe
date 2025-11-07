"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";
import { chatsAPI, friendsAPI, Chat } from "@/lib/api";
import {
  MessageSquare,
  Users,
  MessageSquarePlus,
  UserCircle,
  Loader2,
  Zap,
  Shield,
  Globe,
  ArrowRight,
} from "lucide-react";

export default function HomePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [recentChats, setRecentChats] = useState<Chat[]>([]);
  const [friendsCount, setFriendsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [chatsResponse, friendsResponse] = await Promise.all([
        chatsAPI.getUserChats(),
        friendsAPI.getFriendsList(),
      ]);

      setRecentChats(chatsResponse.data.chats.slice(0, 5));
      setFriendsCount(friendsResponse.data.friends.length);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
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
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="container-page py-8 space-section">
        {/* Welcome Section */}
        <section className="space-card">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">
                Welcome back, {user?.displayName}! 👋
              </h1>
              <p className="text-muted-foreground text-lg">
                Stay connected with your friends and colleagues
              </p>
            </div>
            <Avatar className="size-16 hidden md:block">
              <AvatarImage src={user?.avatarUrl} alt={user?.displayName} />
              <AvatarFallback className="text-2xl">
                {getInitials(user?.displayName || "U")}
              </AvatarFallback>
            </Avatar>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => router.push("/")}
            className="card card-hover p-6 text-left hover:border-primary transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="size-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <MessageSquare className="size-6 text-primary" />
              </div>
              <ArrowRight className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Messages</h3>
            <p className="text-sm text-muted-foreground">
              {recentChats.length} active conversations
            </p>
          </button>

          <button
            onClick={() => router.push("/contacts")}
            className="card card-hover p-6 text-left hover:border-primary transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="size-12 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                <Users className="size-6 text-blue-500" />
              </div>
              <ArrowRight className="size-5 text-muted-foreground group-hover:text-blue-500 transition-colors" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Contacts</h3>
            <p className="text-sm text-muted-foreground">
              {friendsCount} friends connected
            </p>
          </button>

          <button
            onClick={() => router.push("/")}
            className="card card-hover p-6 text-left hover:border-green-500 transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="size-12 rounded-lg bg-green-500/10 flex items-center justify-center group-hover:bg-green-500/20 transition-colors">
                <MessageSquarePlus className="size-6 text-green-500" />
              </div>
              <ArrowRight className="size-5 text-muted-foreground group-hover:text-green-500 transition-colors" />
            </div>
            <h3 className="font-semibold text-lg mb-1">New Chat</h3>
            <p className="text-sm text-muted-foreground">
              Start a conversation
            </p>
          </button>

          <button
            onClick={() => router.push("/profile")}
            className="card card-hover p-6 text-left hover:border-purple-500 transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="size-12 rounded-lg bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                <UserCircle className="size-6 text-purple-500" />
              </div>
              <ArrowRight className="size-5 text-muted-foreground group-hover:text-purple-500 transition-colors" />
            </div>
            <h3 className="font-semibold text-lg mb-1">Profile</h3>
            <p className="text-sm text-muted-foreground">
              Manage your account
            </p>
          </button>
        </section>

        {/* Recent Chats */}
        {recentChats.length > 0 && (
          <section className="card p-6 space-card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-semibold">Recent Conversations</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/")}
              >
                View all
                <ArrowRight className="size-4 ml-2" />
              </Button>
            </div>

            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {recentChats.map((chat) => (
                  <button
                    key={chat._id}
                    onClick={() => router.push(`/chat/${chat._id}`)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-accent transition-colors text-left"
                  >
                    <Avatar className="size-12">
                      <AvatarImage src={chat.avatar} alt={chat.name} />
                      <AvatarFallback>{getInitials(chat.name)}</AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium truncate">{chat.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatTime(chat.updatedAt)}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {chat.lastMessage?.content || "No messages yet"}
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
                ))}
              </div>
            </ScrollArea>
          </section>
        )}

        {/* Features Section */}
        <section className="space-card">
          <h2 className="text-2xl font-semibold mb-6 text-center">
            Why Choose Zalo Mini?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center space-card">
              <div className="size-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Zap className="size-8 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Lightning Fast</h3>
              <p className="text-muted-foreground">
                Real-time messaging with instant delivery and read receipts
              </p>
            </div>

            <div className="text-center space-card">
              <div className="size-16 mx-auto rounded-full bg-green-500/10 flex items-center justify-center mb-4">
                <Shield className="size-8 text-green-500" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Secure & Private</h3>
              <p className="text-muted-foreground">
                End-to-end encryption ensures your conversations stay private
              </p>
            </div>

            <div className="text-center space-card">
              <div className="size-16 mx-auto rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
                <Globe className="size-8 text-blue-500" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Cross-Platform</h3>
              <p className="text-muted-foreground">
                Access your messages from any device, anywhere in the world
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="card p-8 text-center gradient-primary text-white">
          <h2 className="text-3xl font-bold mb-3">
            Ready to Start Chatting?
          </h2>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">
            Connect with friends, share moments, and stay in touch with the people who matter most.
          </p>
          <div className="flex gap-4 justify-center flex-wrap">
            <Button
              size="lg"
              variant="secondary"
              onClick={() => router.push("/")}
              className="shadow-lg"
            >
              <MessageSquarePlus className="mr-2 size-5" />
              Start New Chat
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => router.push("/contacts")}
              className="bg-white/10 hover:bg-white/20 border-white/20 text-white shadow-lg"
            >
              <Users className="mr-2 size-5" />
              View Contacts
            </Button>
          </div>
        </section>

        {/* Stats Section */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-6 text-center">
            <div className="text-3xl font-bold text-primary mb-1">
              {recentChats.length}
            </div>
            <div className="text-sm text-muted-foreground">Active Chats</div>
          </div>

          <div className="card p-6 text-center">
            <div className="text-3xl font-bold text-blue-500 mb-1">
              {friendsCount}
            </div>
            <div className="text-sm text-muted-foreground">Friends</div>
          </div>

          <div className="card p-6 text-center">
            <div className="text-3xl font-bold text-green-500 mb-1">
              {recentChats.reduce((sum, chat) => sum + (chat.unreadCount || 0), 0)}
            </div>
            <div className="text-sm text-muted-foreground">Unread Messages</div>
          </div>

          <div className="card p-6 text-center">
            <div className="text-3xl font-bold text-purple-500 mb-1">100%</div>
            <div className="text-sm text-muted-foreground">Uptime</div>
          </div>
        </section>
      </div>
    </div>
  );
}
