"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MediaUpload } from "@/components/media/media-upload";
import { Paperclip, Send, Smile, Loader2 } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string, attachments?: any[]) => void;
  onFileUpload: (file: File) => Promise<any>;
}

export function ChatInput({ onSend, onFileUpload }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    if (!message.trim()) return;
    onSend(message);
    setMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleUploadComplete = (fileData: any) => {
    onSend(message || "Sent a file", [fileData]);
    setMessage("");
    setUploadDialogOpen(false);
  };

  const handleUploadError = (error: string) => {
    console.error("Upload error:", error);
  };

  return (
    <>
      <div className="border-t bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm p-4 shadow-2xl">
        <div className="flex items-end gap-2 max-w-5xl mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setUploadDialogOpen(true)}
            disabled={uploading}
            className="shrink-0 hover:bg-blue-500/10 text-blue-600 dark:text-blue-400"
          >
            <Paperclip className="size-5" />
          </Button>

          <Button 
            variant="ghost" 
            size="icon"
            className="shrink-0 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400"
          >
            <Smile className="size-5" />
          </Button>

          <div className="flex-1 relative">
            <Input
              placeholder="Type a message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={uploading}
              className="w-full pr-12 min-h-[48px] text-[15px] resize-none bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400 rounded-full px-5"
            />
          </div>

          <Button
            onClick={handleSend}
            disabled={!message.trim() || uploading}
            size="icon"
            className="shrink-0 size-12 rounded-full shadow-lg hover:shadow-xl transition-all bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700"
          >
            <Send className="size-5" />
          </Button>
        </div>
      </div>

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Upload File</DialogTitle>
          </DialogHeader>
          <MediaUpload
            onUploadComplete={handleUploadComplete}
            onError={handleUploadError}
            accept="image/*,video/*,audio/*,application/pdf"
            maxSize={10 * 1024 * 1024}
            showPreview={true}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
