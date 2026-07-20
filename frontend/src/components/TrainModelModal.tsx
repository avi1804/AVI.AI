import { useState, useEffect } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, Loader2, Sparkles, Database, ArrowRight, CheckCircle2 } from "lucide-react"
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
import { modelsApi } from "../services/modelsApi"

interface TrainModelModalProps {
  projectId: number
  datasetId: number
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
}

const trainingSteps = [
  "Analyzing dataset schemas...",
  "Preprocessing & cleaning data...",
  "Engineering advanced features...",
  "Running hyperparameter search...",
  "Training multiple algorithms...",
  "Selecting the best model...",
  "Calculating SHAP values..."
]

export function TrainModelModal({ projectId, datasetId, isOpen, setIsOpen }: TrainModelModalProps) {
  const [targetColumn, setTargetColumn] = useState<string>("")
  const [trainingStepIndex, setTrainingStepIndex] = useState(0)
  const [wsProgress, setWsProgress] = useState<string[]>([])
  const [currentStep, setCurrentStep] = useState<string>("")
  const queryClient = useQueryClient()

  const trainMutation = useMutation({
    mutationFn: (target: string) => modelsApi.trainModel(datasetId, target),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] })
      setIsOpen(false)
      setTargetColumn("")
      setTrainingStepIndex(0)
      toast.success("Model trained successfully!")
    },
    onError: () => {
      toast.error("Failed to train model")
    }
  })

  useEffect(() => {
    if (isOpen) {
      setWsProgress([])
      setCurrentStep("")
    }
  }, [isOpen])

  useEffect(() => {
    let ws: WebSocket | null = null
    
    if (isOpen && datasetId && targetColumn && trainMutation.isPending) {
      ws = new WebSocket(`ws://localhost:8000/api/v1/ws/${datasetId}`)
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.status) {
            setCurrentStep(data.status)
            setWsProgress(prev => {
              if (prev.includes(data.status)) return prev
              return [...prev, data.status]
            })
          }
        } catch (e) {
          console.error("WS parse error", e)
        }
      }
    }
    
    return () => {
      if (ws) ws.close()
    }
  }, [isOpen, datasetId, targetColumn, trainMutation.isPending])

  const { data: preview, isLoading: isPreviewLoading } = useQuery({
    queryKey: ["datasetPreview", datasetId, 1],
    queryFn: () => datasetsApi.getDatasetPreview(datasetId, 1, 1),
    enabled: isOpen && !!datasetId,
  })

  const handleTrain = () => {
    if (targetColumn) {
      setTrainingStepIndex(0)
      trainMutation.mutate(targetColumn)
    }
  }

  const handleClose = (open: boolean) => {
    if (!open && !trainMutation.isPending) {
      setIsOpen(false)
      setTargetColumn("")
      trainMutation.reset()
      setTrainingStepIndex(0)
    }
  }

  const columns = preview?.columns || []

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] overflow-hidden p-0 border-0 shadow-2xl bg-white dark:bg-zinc-950">
        {!trainMutation.isPending ? (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col"
          >
            <div className="bg-gradient-to-b from-indigo-500/10 to-transparent p-6 border-b border-zinc-200 dark:border-zinc-800">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-xl font-heading">
                  <div className="bg-indigo-500/20 p-2 rounded-lg border border-indigo-500/30">
                    <Sparkles className="h-5 w-5 text-indigo-500" />
                  </div>
                  AutoML Training
                </DialogTitle>
                <DialogDescription className="text-zinc-500 mt-2">
                  Select the column you want to predict. Our engine will test multiple algorithms, tune hyperparameters, and select the best performing model.
                </DialogDescription>
              </DialogHeader>
            </div>

            <div className="flex flex-col gap-6 p-6">
              <div className="flex flex-col gap-2 relative z-10">
                <label className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Target Column</label>
                {isPreviewLoading ? (
                  <div className="h-12 bg-zinc-100 dark:bg-zinc-900 animate-pulse rounded-lg border border-zinc-200 dark:border-zinc-800"></div>
                ) : (
                  <div className="relative group">
                    <Database className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 group-focus-within:text-indigo-500 transition-colors" />
                    <select
                      className="flex h-12 w-full appearance-none rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-10 pr-10 py-2 text-sm text-zinc-900 dark:text-zinc-100 ring-offset-background placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 disabled:cursor-not-allowed disabled:opacity-50 transition-shadow"
                      value={targetColumn}
                      onChange={(e) => setTargetColumn(e.target.value)}
                      disabled={trainMutation.isPending}
                    >
                      <option value="" disabled>Select the target to predict...</option>
                      {columns.map(col => (
                        <option key={col} value={col}>{col}</option>
                      ))}
                    </select>
                    <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                      <svg className="h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                )}
              </div>

              {trainMutation.isError && (
                <div className="bg-rose-500/10 text-rose-600 dark:text-rose-400 text-sm p-4 rounded-lg flex items-start gap-3 border border-rose-500/20">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="flex flex-col">
                    <span className="font-semibold">Training Failed</span>
                    <span className="opacity-90">Ensure the target column is valid and the dataset is clean. Avoid training on IDs or text data without processing.</span>
                  </div>
                </div>
              )}
              
              <div className="flex justify-end gap-3 mt-4">
                <Button 
                  variant="ghost" 
                  onClick={() => handleClose(false)}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleTrain}
                  disabled={!targetColumn || trainMutation.isPending}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md group pl-6 pr-4 rounded-full"
                >
                  Start Training
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center p-12 text-center"
          >
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-indigo-500/20 rounded-full blur-xl animate-pulse" />
              <div className="relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-full shadow-lg">
                <Loader2 className="h-10 w-10 text-indigo-500 animate-spin" />
              </div>
            </div>
            
            <h3 className="text-xl font-heading font-bold mb-2">Training in Progress</h3>
            <p className="text-zinc-500 text-sm max-w-[280px] mb-8">
              Please don't close this window. This can take several minutes depending on dataset size.
            </p>

            <div className="w-full max-w-[280px] space-y-3 text-left max-h-[200px] overflow-y-auto pr-2">
              <AnimatePresence mode="popLayout">
                {wsProgress.length === 0 ? (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3"
                  >
                    <Loader2 className="h-4 w-4 text-indigo-500 animate-spin shrink-0" />
                    <span className="text-sm text-zinc-900 dark:text-zinc-100 font-medium">
                      Initializing AutoML Engine...
                    </span>
                  </motion.div>
                ) : wsProgress.map((step, idx) => (
                  <motion.div 
                    key={step + idx}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3"
                  >
                    {idx < wsProgress.length - 1 ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Loader2 className="h-4 w-4 text-indigo-500 animate-spin shrink-0" />
                    )}
                    <span className={`text-sm ${idx < wsProgress.length - 1 ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-900 dark:text-zinc-100 font-medium'}`}>
                      {step}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  )
}
