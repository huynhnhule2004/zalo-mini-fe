"use client";

import { useState, useEffect, useCallback } from "react";
import { Moon, Sun, LogOut, Search, MessageSquarePlus, Menu, Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/theme-provider";
import { clearTokens, authAPI, usersAPI, chatsAPI } from "@/lib/api";
import { useRouter } from "next/navigation";

interface HeaderProps {
  user?: {
    displayName: string;
    email: string;
    avatarUrl?: string;
  };
  onMenuClick?: () => void;
}

export function Header({ user, onMenuClick }: HeaderProps) {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3); // Mock data
  const [searching, setSearching] = useState(false);

  // Debounce search
  const debounceSearch = useCallback((query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const timeoutId = setTimeout(async () => {
      try {
        setSearching(true);
        const { data } = await usersAPI.search(query);
        setSearchResults(data.users || []);
        setShowSearchResults(true);
      } catch (error: any) {
        // Fallback: if /users/search not available -> use /users/all and filter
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
            setShowSearchResults(true);
          } catch (err) {
            console.error("Fallback search error:", err);
            setSearchResults([]);
            setShowSearchResults(false);
          }
        } else {
          console.error("Search error:", error);
          setSearchResults([]);
          setShowSearchResults(false);
        }
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    const cleanup = debounceSearch(searchQuery);
    return cleanup;
  }, [searchQuery, debounceSearch]);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      clearTokens();
      router.push("/login");
    }
  };

  const handleProfile = () => {
    router.push("/profile");
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  // Select a user from results -> create/get chat -> navigate
  const handleSelectUser = useCallback(
    async (targetUserId: string) => {
      try {
        const { data } = await chatsAPI.createChat(targetUserId);
        // Reset search UI then navigate
        setSearchQuery("");
        setSearchResults([]);
        setShowSearchResults(false);
        router.push(`/chat/${data.chat._id}`);
      } catch (err) {
        console.error("Failed to create or open chat:", err);
      }
    },
    [router]
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center px-4 gap-4">
        {/* Mobile Menu Button */}
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onMenuClick}>
          <Menu className="size-5" />
        </Button>

        {/* Logo */}
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-sm">Z</span>
          </div>
          <span className="font-semibold text-lg hidden sm:inline-block">Zalo Mini</span>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-md mx-4 relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search users..."
              className="pl-9 h-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowSearchResults(true)}
              onBlur={() => setTimeout(() => setShowSearchResults(false), 200)}
            />
          </div>

          {/* Search Results Dropdown */}
          {showSearchResults && (
            <div className="absolute top-full mt-2 w-full bg-popover border rounded-md shadow-lg max-h-80 overflow-y-auto z-50">
              {searching && (
                <div className="p-3 text-sm text-muted-foreground">Searching...</div>
              )}
              {!searching && searchResults.length === 0 && (
                <div className="p-3 text-sm text-muted-foreground">No users found</div>
              )}
              {!searching &&
                searchResults.map((result) => (
                  <button
                    key={result._id}
                    className="w-full flex items-center gap-3 p-3 hover:bg-accent transition-colors text-left"
                    onClick={() => handleSelectUser(result._id)}
                  >
                    <Avatar className="size-8">
                      <AvatarImage src={result.avatarUrl} alt={result.displayName} />
                      <AvatarFallback>
                        {result.displayName
                          ?.split(" ")
                          .map((n: string) => n[0])
                          .join("")
                          .toUpperCase()
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{result.displayName}</p>
                      <p className="text-xs text-muted-foreground truncate">{result.email}</p>
                    </div>
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* New Chat Button */}
          <Button variant="ghost" size="icon" title="New chat">
            <MessageSquarePlus className="size-5" />
          </Button>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative" title="Notifications">
                <Bell className="size-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 size-4 rounded-full bg-destructive text-white text-[10px] font-medium flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                {/* Mock notifications */}
                <DropdownMenuItem className="flex flex-col items-start gap-1 py-3">
                  <p className="font-medium text-sm">New friend request</p>
                  <p className="text-xs text-muted-foreground">
                    John Doe sent you a friend request
                  </p>
                  <span className="text-xs text-muted-foreground">2 minutes ago</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex flex-col items-start gap-1 py-3">
                  <p className="font-medium text-sm">New message</p>
                  <p className="text-xs text-muted-foreground">
                    Jane Smith: Hey, how are you?
                  </p>
                  <span className="text-xs text-muted-foreground">1 hour ago</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex flex-col items-start gap-1 py-3">
                  <p className="font-medium text-sm">Friend request accepted</p>
                  <p className="text-xs text-muted-foreground">
                    Alice Johnson accepted your friend request
                  </p>
                  <span className="text-xs text-muted-foreground">3 hours ago</span>
                </DropdownMenuItem>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            title="Toggle theme"
          >
            <Sun className="size-5 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute size-5 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
          </Button>

          {/* User Dropdown */}
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <Avatar className="size-8 cursor-pointer">
                    <AvatarImage src={user.avatarUrl} alt={user.displayName} />
                    <AvatarFallback>{getInitials(user.displayName)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleProfile}>
                  <User className="mr-2 size-4" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                  <LogOut className="mr-2 size-4" />
                  <span>Logout</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
