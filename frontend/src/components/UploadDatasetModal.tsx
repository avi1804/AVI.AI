import { useState, useRef } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { UploadCloud, File, X, AlertCircle, Loader2 } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import { Button } from "./ui/button"
import { datasetsApi } from "../services/datasetsApi"

interface UploadDatasetModalProps {
  projectId: number
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
}

export function UploadDatasetModal({ projectId, isOpen, setIsOpen }: UploadDatasetModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()

  const uploadMutation = useMutation({
    mutationFn: (file: File) => datasetsApi.uploadDataset(projectId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["datasets", projectId] })
      queryClient.invalidateQueries({ queryKey: ["project", projectId] })
      setIsOpen(false)
      setFile(null)
      toast.success("Dataset uploaded successfully!")
    },
    onError: () => {
      toast.error("Failed to upload dataset. Check format.")
    }
  })

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const onDragLeave = () => {
    setIsDragging(false)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelection(e.dataTransfer.files[0])
    }
  }

  const handleFileSelection = (selectedFile: File) => {
    if (selectedFile.type !== "text/csv" && !selectedFile.name.endsWith(".csv")) {
      toast.error("Only CSV files are supported.")
      return
    }
    setFile(selectedFile)
  }

  const handleUpload = () => {
    if (file) {
      uploadMutation.mutate(file)
    }
  }

  const handleClose = (open: boolean) => {
    if (!open && !uploadMutation.isPending) {
      setIsOpen(false)
      setFile(null)
      uploadMutation.reset()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] overflow-hidden p-0 border-0 shadow-2xl bg-white dark:bg-zinc-950">
        <div className="bg-gradient-to-b from-indigo-500/10 to-transparent p-6 border-b border-zinc-200 dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-xl font-heading flex items-center gap-2">
              <div className="bg-indigo-500/20 p-2 rounded-lg border border-indigo-500/30">
                <UploadCloud className="h-5 w-5 text-indigo-500" />
              </div>
              Upload Dataset
            </DialogTitle>
            <DialogDescription className="text-zinc-500 mt-2">
              Upload a CSV file to begin. We'll automatically analyze schemas and prepare it for AutoML.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6">
          <AnimatePresence mode="wait">
            {!file ? (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`border-2 border-dashed rounded-xl p-10 flex flex-col items-center justify-center text-center transition-all duration-200 cursor-pointer ${
                  isDragging 
                    ? "border-indigo-500 bg-indigo-500/5 scale-[1.02]" 
                    : "border-zinc-300 dark:border-zinc-700 hover:border-indigo-500/50 hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
                }`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  ref={fileInputRef}
                  onChange={(e) => e.target.files && handleFileSelection(e.target.files[0])}
                />
                <div className={`h-14 w-14 rounded-full flex items-center justify-center mb-4 transition-colors ${isDragging ? "bg-indigo-500/20 text-indigo-500" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"}`}>
                  <UploadCloud className="h-7 w-7" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {isDragging ? "Drop your CSV here" : "Click or drag file here"}
                </h3>
                <p className="text-sm text-zinc-500 mt-2 max-w-[250px]">
                  Supports standard CSV formats up to 100MB.
                </p>
              </motion.div>
            ) : (
              <motion.div 
                key="file-selected"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col gap-4"
              >
                <div className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-4 flex flex-col gap-4 bg-zinc-50 dark:bg-zinc-900/50 relative overflow-hidden">
                  {uploadMutation.isPending && (
                    <div className="absolute inset-0 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-[1px] flex items-center justify-center z-10">
                      <div className="bg-white dark:bg-zinc-900 shadow-lg rounded-full px-4 py-2 flex items-center gap-2 border border-zinc-200 dark:border-zinc-800">
                        <Loader2 className="h-4 w-4 text-indigo-500 animate-spin" />
                        <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Uploading & Analyzing...</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                        <File className="h-6 w-6 text-emerald-500" />
                      </div>
                      <div className="overflow-hidden">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100 truncate w-full" title={file.name}>{file.name}</p>
                        <p className="text-sm text-zinc-500">
                          {(file.size / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                    {!uploadMutation.isPending && (
                      <Button variant="ghost" size="icon" onClick={() => setFile(null)} className="h-8 w-8 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 shrink-0">
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {uploadMutation.isError && (
                    <div className="bg-rose-500/10 text-rose-600 dark:text-rose-400 text-sm p-3 rounded-lg flex items-start gap-2 mt-2 border border-rose-500/20">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>Failed to upload. Please check your CSV format and try again.</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 mt-2">
                  <Button 
                    variant="ghost" 
                    onClick={() => handleClose(false)}
                    disabled={uploadMutation.isPending}
                    className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleUpload} 
                    disabled={uploadMutation.isPending}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md rounded-full px-6"
                  >
                    Upload & Process
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  )
}
