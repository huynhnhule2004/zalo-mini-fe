"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { friendsAPI, chatsAPI, User, usersAPI } from "@/lib/api";
import { useSocketEvent } from "@/hooks/use-socket-events";
import { Loader2, MessageSquare, UserPlus, UserMinus, Check, X } from "lucide-react";
import toast from "react-hot-toast";

export default function ContactsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("friends");
  const [friends, setFriends] = useState<any[]>([]);
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [allLoading, setAllLoading] = useState<boolean>(false);
  const [allPage, setAllPage] = useState(1);
  const [allHasMore, setAllHasMore] = useState(true);
  const [sendingReq, setSendingReq] = useState<string | null>(null);

  useEffect(() => {
    fetchContacts();
    // Prefetch first page of all users
    loadAllUsers(1, true);
  }, []);

  // Listen to socket events for real-time updates
  useSocketEvent("friend_request_received", (data) => {
    console.log("New friend request:", data);
    fetchPendingRequests();
  });

  useSocketEvent("friend_request_accepted", (data) => {
    console.log("Friend request accepted:", data);
    fetchFriends();
    fetchPendingRequests();
  });

  const fetchContacts = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchFriends(),
        fetchPendingRequests(),
        fetchBlockedUsers(),
      ]);
    } catch (error) {
      console.error("Failed to fetch contacts:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFriends = async () => {
    try {
      const { data } = await friendsAPI.getFriendsList();
      setFriends(data.friends);
    } catch (error) {
      console.error("Failed to fetch friends:", error);
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const { data } = await friendsAPI.getPendingRequests();
      setPendingRequests(data.requests);
    } catch (error) {
      console.error("Failed to fetch pending requests:", error);
    }
  };

  const fetchBlockedUsers = async () => {
    try {
      const { data } = await friendsAPI.getBlockedUsers();
      setBlockedUsers(data.blocked);
    } catch (error) {
      console.error("Failed to fetch blocked users:", error);
    }
  };

  const loadAllUsers = async (pageNum: number, reset = false) => {
    if (allLoading || (!reset && !allHasMore)) return;
    setAllLoading(true);
    try {
      const { data } = await usersAPI.getAllUsers(pageNum, 20);
      const newUsers: User[] = data.users || [];
      setAllUsers((prev) => (reset ? newUsers : [...prev, ...newUsers]));
      setAllHasMore(data.pagination?.page < data.pagination?.totalPages);
      setAllPage(pageNum);
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setAllLoading(false);
    }
  };

  const handleLoadMoreUsers = () => {
    if (allLoading || !allHasMore) return;
    loadAllUsers(allPage + 1);
  };

  const handleSendFriendRequest = async (toUserId: string) => {
    setSendingReq(toUserId);
    try {
      await friendsAPI.sendRequest(toUserId);
      toast.success("Friend request sent!", { duration: 2500 });
    } catch (error) {
      console.error("Failed to send friend request:", error);
      toast.error("Failed to send request.", { duration: 2500 });
    } finally {
      setSendingReq(null);
    }
  };

  const handleStartChat = async (userId: string) => {
    setActionLoading(userId);
    try {
      const { data } = await chatsAPI.createChat(userId);
      router.push(`/chat/${data.chat._id}`);
    } catch (error) {
      console.error("Failed to create chat:", error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    setActionLoading(requestId);
    try {
      await friendsAPI.acceptRequest(requestId);
      await fetchPendingRequests();
      await fetchFriends();
      
      toast.success("Friend request accepted!", {
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to accept request:", error);
      toast.error("Failed to accept request. Please try again.", {
        duration: 3000,
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    setActionLoading(requestId);
    try {
      await friendsAPI.rejectRequest(requestId);
      await fetchPendingRequests();
      
      toast.success("Friend request rejected", {
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to reject request:", error);
      toast.error("Failed to reject request. Please try again.", {
        duration: 3000,
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnblock = async (userId: string) => {
    setActionLoading(userId);
    try {
      await friendsAPI.unblockUser(userId);
      await fetchBlockedUsers();
      
      toast.success("User unblocked successfully", {
        duration: 3000,
      });
    } catch (error) {
      console.error("Failed to unblock user:", error);
      toast.error("Failed to unblock user. Please try again.", {
        duration: 3000,
      });
    } finally {
      setActionLoading(null);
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

  const getFriendUser = (friendship: any): User => {
    return typeof friendship.friend === "object"
      ? friendship.friend
      : friendship.friendId;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-muted/30">
      <div className="p-6 border-b bg-background">
        <h1 className="text-3xl font-bold">Contacts</h1>
        <p className="text-muted-foreground mt-1">
          Manage your friends and connections
        </p>
      </div>

      <div className="flex-1 overflow-hidden">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="h-full flex flex-col"
        >
          <div className="px-6 pt-4">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="friends">
                Friends ({friends.length})
              </TabsTrigger>
              <TabsTrigger value="requests">
                Requests ({pendingRequests.length})
              </TabsTrigger>
              <TabsTrigger value="blocked">
                Blocked ({blockedUsers.length})
              </TabsTrigger>
              <TabsTrigger value="all">
                All Users
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Friends Tab */}
          <TabsContent value="friends" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full px-6 py-4">
              {friends.length === 0 ? (
                <div className="text-center py-12">
                  <UserPlus className="size-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No friends yet</h3>
                  <p className="text-muted-foreground">
                    Start connecting with people to see them here
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {friends.map((friendship) => {
                    const friend = getFriendUser(friendship);
                    return (
                      <div
                        key={friendship._id}
                        className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center gap-4">
                          <Avatar className="size-12">
                            <AvatarImage
                              src={friend.avatarUrl}
                              alt={friend.displayName}
                            />
                            <AvatarFallback>
                              {getInitials(friend.displayName)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate">
                              {friend.displayName}
                            </h3>
                            <p className="text-sm text-muted-foreground truncate">
                              {friend.email}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Friends since{" "}
                              {new Date(friendship.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          <Button
                            onClick={() => handleStartChat(friend._id)}
                            disabled={actionLoading === friend._id}
                            size="sm"
                          >
                            {actionLoading === friend._id ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <>
                                <MessageSquare className="size-4 mr-2" />
                                Chat
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Requests Tab */}
          <TabsContent value="requests" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full px-6 py-4">
              {pendingRequests.length === 0 ? (
                <div className="text-center py-12">
                  <UserPlus className="size-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    No pending requests
                  </h3>
                  <p className="text-muted-foreground">
                    Friend requests will appear here
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {pendingRequests.map((request) => {
                    const requester =
                      typeof request.userId === "object"
                        ? request.userId
                        : null;
                    if (!requester) return null;

                    return (
                      <div
                        key={request._id}
                        className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center gap-4">
                          <Avatar className="size-12">
                            <AvatarImage
                              src={requester.avatarUrl}
                              alt={requester.displayName}
                            />
                            <AvatarFallback>
                              {getInitials(requester.displayName)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate">
                              {requester.displayName}
                            </h3>
                            <p className="text-sm text-muted-foreground truncate">
                              {requester.email}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Requested{" "}
                              {new Date(request.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleAcceptRequest(request._id)}
                              disabled={actionLoading === request._id}
                              size="sm"
                              variant="default"
                            >
                              {actionLoading === request._id ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <>
                                  <Check className="size-4 mr-2" />
                                  Accept
                                </>
                              )}
                            </Button>
                            <Button
                              onClick={() => handleRejectRequest(request._id)}
                              disabled={actionLoading === request._id}
                              size="sm"
                              variant="outline"
                            >
                              <X className="size-4 mr-2" />
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Blocked Tab */}
          <TabsContent value="blocked" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full px-6 py-4">
              {blockedUsers.length === 0 ? (
                <div className="text-center py-12">
                  <UserMinus className="size-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No blocked users</h3>
                  <p className="text-muted-foreground">
                    Users you block will appear here
                  </p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {blockedUsers.map((blocked) => {
                    const blockedUser =
                      typeof blocked.friendId === "object"
                        ? blocked.friendId
                        : null;
                    if (!blockedUser) return null;

                    return (
                      <div
                        key={blocked._id}
                        className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center gap-4">
                          <Avatar className="size-12">
                            <AvatarImage
                              src={blockedUser.avatarUrl}
                              alt={blockedUser.displayName}
                            />
                            <AvatarFallback>
                              {getInitials(blockedUser.displayName)}
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate">
                              {blockedUser.displayName}
                            </h3>
                            <p className="text-sm text-muted-foreground truncate">
                              {blockedUser.email}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Blocked on{" "}
                              {new Date(blocked.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          <Button
                            onClick={() => handleUnblock(blockedUser._id)}
                            disabled={actionLoading === blockedUser._id}
                            size="sm"
                            variant="outline"
                          >
                            {actionLoading === blockedUser._id ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              "Unblock"
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* All Users Tab */}
          <TabsContent value="all" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full px-6 py-4">
              <div className="grid gap-4">
                {allUsers.map((u) => (
                  <div key={u._id} className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-4">
                      <Avatar className="size-12">
                        <AvatarImage src={u.avatarUrl} alt={u.displayName} />
                        <AvatarFallback>
                          {u.displayName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold truncate">{u.displayName}</h3>
                        <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSendFriendRequest(u._id)}
                          disabled={sendingReq === u._id}
                        >
                          {sendingReq === u._id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            "Add Friend"
                          )}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleStartChat(u._id)}
                          disabled={actionLoading === u._id}
                        >
                          {actionLoading === u._id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <>
                              <MessageSquare className="size-4 mr-2" />
                              Chat
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-center py-6">
                {allLoading ? (
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                ) : allHasMore ? (
                  <Button variant="outline" onClick={handleLoadMoreUsers}>
                    Load more
                  </Button>
                ) : allUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No users found.</p>
                ) : (
                  <p className="text-sm text-muted-foreground">No more users.</p>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
