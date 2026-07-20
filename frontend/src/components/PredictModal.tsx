import { useState } from "react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { Play, Loader2, AlertCircle, Zap, Activity } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog"
import { Button } from "./ui/button"
import { modelsApi } from "../services/modelsApi"
import { datasetsApi, type DatasetPreview } from "../services/datasetsApi"

interface PredictModalProps {
  modelId: number
  targetColumn: string
  taskType?: string
  datasetId?: number
  datasetPreview: DatasetPreview | undefined
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
}

export function PredictModal({ modelId, targetColumn, taskType, datasetId, datasetPreview, isOpen, setIsOpen }: PredictModalProps) {
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [predictionResult, setPredictionResult] = useState<any>(null)

  const { data: edaData } = useQuery({
    queryKey: ["datasetEda", datasetId],
    queryFn: () => datasetsApi.getDatasetEDA(datasetId!),
    enabled: !!datasetId && isOpen,
  })

  const predictMutation = useMutation({
    mutationFn: (data: Record<string, any>) => modelsApi.predict(modelId, data),
    onSuccess: (data) => {
      setPredictionResult(data)
    },
  })

  // Get input features (filter out target, IDs, and highly unique categoricals)
  const inputFeatures = (datasetPreview?.columns || []).filter(col => {
    if (col === targetColumn) return false
    
    const lowerCol = col.toLowerCase()
    // 1. Exclude basic ID columns by name
    if (lowerCol === "id" || lowerCol.includes("id") || lowerCol === "name" || lowerCol === "ticket" || lowerCol === "cabin") {
      return false
    }
    
    // 2. Also if edaData is available, exclude categoricals that have unique values equal to total_rows (like names/IDs)
    if (edaData) {
      const dist = edaData.distributions.find(d => d.column === col)
      if (dist && dist.type === "categorical" && dist.labels.length === edaData.total_rows && edaData.total_rows > 0) {
         return false
      }
    }
    
    return true
  })

  const handleInputChange = (feature: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [feature]: value
    }))
    setPredictionResult(null) // Reset prediction on input change
  }

  const handlePredict = () => {
    // Attempt to convert numeric strings to numbers, otherwise keep as string (for categoricals)
    const processedData: Record<string, any> = {}
    for (const [key, val] of Object.entries(formData)) {
      if (val === "") continue
      
      const num = Number(val)
      if (!isNaN(num) && val.trim() !== "") {
        processedData[key] = num
      } else {
        processedData[key] = val
      }
    }
    
    predictMutation.mutate(processedData)
  }

  const handleClose = (open: boolean) => {
    if (!open) {
      setIsOpen(false)
      setFormData({})
      setPredictionResult(null)
      predictMutation.reset()
    }
  }

  // Format prediction result (e.g. Yes/No for binary classification)
  const renderPredictionResult = () => {
    if (predictionResult === null) return null;
    
    const isClassification = taskType?.toLowerCase().includes("classification");
    const isBinary = predictionResult === 1 || predictionResult === 0 || predictionResult === '1' || predictionResult === '0';
    
    if (isClassification && isBinary) {
      return String(predictionResult) === '1' ? 'Yes' : 'No';
    }
    
    return typeof predictionResult === 'number' 
      ? Number.isInteger(predictionResult) ? predictionResult : predictionResult.toFixed(4)
      : String(predictionResult);
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col p-0 border-0 shadow-2xl bg-white dark:bg-zinc-950 overflow-hidden">
        <div className="bg-gradient-to-b from-emerald-500/10 to-transparent p-6 border-b border-zinc-200 dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-heading">
              <div className="bg-emerald-500/20 p-2 rounded-lg border border-emerald-500/30">
                <Zap className="h-5 w-5 text-emerald-500" />
              </div>
              Prediction Playground
            </DialogTitle>
            <DialogDescription className="text-zinc-500 mt-2">
              Enter feature values below to get a real-time prediction for <span className="font-semibold text-zinc-900 dark:text-zinc-100 px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">{targetColumn}</span>.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 bg-zinc-50/50 dark:bg-zinc-950/50 relative">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {inputFeatures.map((feature, index) => {
              const dist = edaData?.distributions.find(d => d.column === feature)
              
              let min: number | undefined = undefined;
              let max: number | undefined = undefined;
              if (dist && dist.type === "numeric" && dist.labels.length > 0) {
                const firstLabelParts = dist.labels[0].split(" - ");
                const lastLabelParts = dist.labels[dist.labels.length - 1].split(" - ");
                min = parseFloat(firstLabelParts[0])
                max = parseFloat(lastLabelParts[lastLabelParts.length - 1])
              }

              return (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  key={feature} 
                  className="flex flex-col gap-2"
                >
                  <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 truncate uppercase tracking-wider" title={feature}>
                    {feature}
                  </label>
                  
                  {dist && dist.type === "categorical" ? (
                    <select
                      className="flex h-11 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/50 hover:border-zinc-300 dark:hover:border-zinc-700"
                      value={formData[feature] || ""}
                      onChange={(e) => handleInputChange(feature, e.target.value)}
                    >
                      <option value="" disabled>Select {feature}</option>
                      {Array.from(new Map(dist.labels.map(l => [String(l).trim().toLowerCase(), String(l).trim()])).values()).map(label => (
                        <option key={label} value={label}>{label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={dist && dist.type === "numeric" ? "number" : "text"}
                      min={min}
                      max={max}
                      step={dist && dist.type === "numeric" ? "any" : undefined}
                      className="flex h-11 w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/50 hover:border-zinc-300 dark:hover:border-zinc-700"
                      placeholder={dist && dist.type === "numeric" && min !== undefined && max !== undefined ? `Value (${min} to ${max})` : `Value...`}
                      value={formData[feature] || ""}
                      onChange={(e) => handleInputChange(feature, e.target.value)}
                      onBlur={(e) => {
                        if (dist && dist.type === "numeric" && e.target.value !== "") {
                           const numVal = parseFloat(e.target.value)
                           if (max !== undefined && numVal > max) handleInputChange(feature, String(max))
                           if (min !== undefined && numVal < min) handleInputChange(feature, String(min))
                        }
                      }}
                    />
                  )}
                </motion.div>
              )
            })}
          </div>

          <AnimatePresence>
            {predictMutation.isError && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-rose-500/10 text-rose-600 dark:text-rose-400 text-sm p-4 rounded-xl flex items-start gap-3 border border-rose-500/20"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="flex flex-col">
                  <span className="font-semibold">Inference Error</span>
                  <span className="opacity-90">Failed to get prediction. Check your input values.</span>
                </div>
              </motion.div>
            )}

            {predictionResult !== null && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-6 mt-4 flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden"
              >
                <div className="absolute top-[-20%] right-[-10%] w-[50%] h-[150%] rounded-full bg-white/10 blur-[50px] pointer-events-none" />
                <div className="absolute bottom-[-20%] left-[-10%] w-[40%] h-[100%] rounded-full bg-black/10 blur-[50px] pointer-events-none" />
                
                <div className="relative z-10 flex flex-col items-center">
                  <div className="flex items-center gap-2 mb-2 bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                    <Activity className="h-4 w-4 text-white" />
                    <p className="text-xs font-semibold text-white uppercase tracking-wider">Prediction Result</p>
                  </div>
                  <h3 className="text-4xl font-heading font-bold text-white drop-shadow-md">
                    {renderPredictionResult()}
                  </h3>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
        
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex justify-end gap-3">
          <Button 
            variant="ghost"
            onClick={() => handleClose(false)}
            className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Close
          </Button>
          <Button 
            onClick={handlePredict}
            disabled={predictMutation.isPending || Object.keys(formData).length === 0}
            className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md px-8 rounded-full"
          >
            {predictMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Running Inference...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Run Prediction
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
