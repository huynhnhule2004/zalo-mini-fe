"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { usersAPI } from "@/lib/api";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Edit3, Save, X } from "lucide-react";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { user, updateUser, loading } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ displayName: "", avatarUrl: "" });
  const [errors, setErrors] = useState<{ displayName?: string }>(() => ({}));

  useEffect(() => {
    if (user) {
      setFormData({
        displayName: user.displayName || "",
        avatarUrl: user.avatarUrl || "",
      });
    }
  }, [user]);

  const handleChange = (field: "displayName" | "avatarUrl", value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    const errs: typeof errors = {};
    if (!formData.displayName.trim()) errs.displayName = "Display name is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleEdit = () => {
    if (!user) return;
    setEditing(true);
  };

  const handleCancel = () => {
    if (!user) {
      setEditing(false);
      return;
    }
    setFormData({
      displayName: user.displayName || "",
      avatarUrl: user.avatarUrl || "",
    });
    setErrors({});
    setEditing(false);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!validate()) return;
    setSaving(true);
    try {
      const { data } = await usersAPI.updateProfile(user._id, {
        displayName: formData.displayName.trim(),
        avatarUrl: formData.avatarUrl.trim() || undefined,
      });
      updateUser(data.user);
      toast.success("Profile updated");
      setEditing(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6">
        <p className="text-muted-foreground">No user loaded. Please log in.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-3xl mx-auto p-6 space-y-8">
        <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold">Profile</h1>
            {!editing ? (
              <Button size="sm" variant="outline" onClick={handleEdit}>
                <Edit3 className="size-4 mr-2" />
                Edit
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={saving}
                  className="min-w-[88px]"
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <Save className="size-4 mr-2" />
                      Save
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCancel}
                  disabled={saving}
                >
                  <X className="size-4 mr-2" />
                  Cancel
                </Button>
              </div>
            )}
        </div>

        <div className="bg-card border rounded-xl p-6 space-y-6">
          <div className="flex items-start gap-6">
            <Avatar className="size-24 ring-2 ring-primary/10">
              <AvatarImage src={formData.avatarUrl || user.avatarUrl} alt={user.displayName} />
              <AvatarFallback className="text-lg">
                {getInitials(user.displayName)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-4">
              <div>
                <label className="text-sm font-medium mb-1 block">
                  Display Name
                </label>
                {editing ? (
                  <>
                    <Input
                      value={formData.displayName}
                      onChange={(e) => handleChange("displayName", e.target.value)}
                      aria-invalid={!!errors.displayName}
                    />
                    {errors.displayName && (
                      <p className="text-xs text-destructive mt-1">
                        {errors.displayName}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-medium">{user.displayName}</p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  Avatar URL
                </label>
                {editing ? (
                  <Input
                    placeholder="https://example.com/avatar.jpg"
                    value={formData.avatarUrl}
                    onChange={(e) => handleChange("avatarUrl", e.target.value)}
                  />
                ) : (
                  <p className="text-muted-foreground break-all">
                    {user.avatarUrl || "Not set"}
                  </p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  Email
                </label>
                <p className="text-muted-foreground">{user.email}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-lg border bg-muted/30">
                  <p className="text-xs text-muted-foreground">Account Created</p>
                  <p className="text-sm font-medium">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="p-4 rounded-lg border bg-muted/30">
                  <p className="text-xs text-muted-foreground">Last Updated</p>
                  <p className="text-sm font-medium">
                    {new Date(user.updatedAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card border rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-semibold">Security</h2>
          <p className="text-sm text-muted-foreground">
            Email is used for authentication. Password update flow not implemented in this demo.
          </p>
          <Button variant="outline" size="sm" disabled>
            Change Password (Coming Soon)
          </Button>
        </div>
      </div>
    </div>
  );
}
