"use client";

import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { mediaAPI } from "@/lib/api";
import { X, Upload, File, Image as ImageIcon, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import { Input } from "../ui/input";

interface MediaUploadProps {
  onUploadComplete: (fileData: {
    url: string;
    filename: string;
    type: string;
    size: number;
  }) => void;
  onError?: (error: string) => void;
  accept?: string;
  maxSize?: number; // in bytes
  showPreview?: boolean;
  className?: string;
}

export function MediaUpload({
  onUploadComplete,
  onError,
  accept = "image/*,video/*,audio/*,application/pdf",
  maxSize = 10 * 1024 * 1024, // 10MB
  showPreview = true,
  className,
}: MediaUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    // Check file size
    if (file.size > maxSize) {
      return `File size exceeds ${(maxSize / (1024 * 1024)).toFixed(0)}MB limit`;
    }

    // Check file type
    const acceptedTypes = accept.split(",").map((t) => t.trim());
    const isAccepted = acceptedTypes.some((type) => {
      if (type.endsWith("/*")) {
        const category = type.split("/")[0];
        return file.type.startsWith(category + "/");
      }
      return file.type === type;
    });

    if (!isAccepted) {
      return "File type not supported";
    }

    return null;
  };

  const generatePreview = (file: File) => {
    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }
  };

  const handleFileSelect = useCallback((selectedFile: File) => {
    setError(null);

    const validationError = validateFile(selectedFile);
    if (validationError) {
      setError(validationError);
      if (onError) onError(validationError);
      return;
    }

    setFile(selectedFile);
    if (showPreview) {
      generatePreview(selectedFile);
    }
  }, [maxSize, accept, showPreview, onError]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelect(selectedFile);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  }, [handleFileSelect]);

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const { data } = await mediaAPI.upload(file);
      setUploadProgress(100);

      toast.success("File uploaded successfully!", {
        duration: 3000,
      });

      onUploadComplete({
        url: data.data.url,
        filename: data.data.filename,
        type: data.data.mimetype,
        size: data.data.size,
      });

      setFile(null);
      setPreview(null);
      setUploadProgress(0);
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || "Upload failed";
      setError(errorMessage);
      
      toast.error(errorMessage, {
        duration: 4000,
      });
      
      if (onError) onError(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setPreview(null);
    setError(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return <ImageIcon className="size-8" />;
    return <File className="size-8" />;
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Drag & Drop Area */}
      {!file && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
            dragActive
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-primary/50"
          )}
          onClick={() => fileInputRef.current?.click()}
        >
          <Input
            ref={fileInputRef}
            type="file"
            onChange={handleInputChange}
            accept={accept}
            className="hidden"
          />

          <Upload className="size-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">
            {dragActive ? "Drop file here" : "Upload File"}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Drag and drop or click to select
          </p>
          <p className="text-xs text-muted-foreground">
            Max size: {(maxSize / (1024 * 1024)).toFixed(0)}MB
          </p>
        </div>
      )}

      {/* File Preview */}
      {file && (
        <div className="border rounded-lg p-4 space-y-4">
          <div className="flex items-start gap-4">
            {/* Preview/Icon */}
            <div className="flex-shrink-0">
              {preview ? (
                <img
                  src={preview}
                  alt="Preview"
                  className="size-20 object-cover rounded"
                />
              ) : (
                <div className="size-20 rounded bg-muted flex items-center justify-center">
                  {getFileIcon(file.type)}
                </div>
              )}
            </div>

            {/* File Info */}
            <div className="flex-1 min-w-0">
              <h4 className="font-medium truncate">{file.name}</h4>
              <p className="text-sm text-muted-foreground">
                {formatFileSize(file.size)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{file.type}</p>
            </div>

            {/* Cancel Button */}
            {!uploading && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCancel}
                className="flex-shrink-0"
              >
                <X className="size-4" />
              </Button>
            )}
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center">
                Uploading... {uploadProgress}%
              </p>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Upload Button */}
          {!uploading && (
            <Button onClick={handleUpload} className="w-full" disabled={!!error}>
              <Upload className="mr-2 size-4" />
              Upload
            </Button>
          )}

          {/* Uploading State */}
          {uploading && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              <span>Uploading...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
