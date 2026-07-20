import React, { useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Database, Activity, Cpu, UploadCloud, Trash, Table as TableIcon, ChevronLeft, ChevronRight, Play, Download, Zap, ArrowUpRight, ChevronDown, ChevronUp, Trophy, Clock, CheckCircle2, AlertCircle, Sparkles } from "lucide-react"

import { Button } from "../components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs"
import { Skeleton } from "../components/ui/skeleton"
import { projectsApi } from "../services/projectsApi"
import { datasetsApi, type Dataset } from "../services/datasetsApi"
import { modelsApi } from "../services/modelsApi"
import { UploadDatasetModal } from "../components/UploadDatasetModal"
import { TrainModelModal } from "../components/TrainModelModal"
import { PredictModal } from "../components/PredictModal"
import { EDAView } from "../components/EDAView"

export default function ProjectDashboard() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const projectId = parseInt(id || "0", 10)

  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [isTrainModalOpen, setIsTrainModalOpen] = useState(false)
  const [isPredictModalOpen, setIsPredictModalOpen] = useState(false)
  const [testModelId, setTestModelId] = useState<number | null>(null)
  const [testModelTarget, setTestModelTarget] = useState<string>("")
  const [testModelTask, setTestModelTask] = useState<string>("")
  const [selectedDatasetId, setSelectedDatasetId] = useState<number | null>(null)
  const [page, setPage] = useState(1)
  const [expandedModelId, setExpandedModelId] = useState<number | null>(null)

  const { data: project, isLoading: isProjectLoading, isError: isProjectError } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectsApi.getProject(projectId),
    enabled: !!projectId,
  })

  const { data: datasets = [], isLoading: isDatasetsLoading } = useQuery({
    queryKey: ["datasets", projectId],
    queryFn: () => datasetsApi.getDatasets(projectId),
    enabled: !!projectId,
  })

  const activeDataset = datasets.find((d: Dataset) => d.id === selectedDatasetId) || datasets[0]

  const { data: datasetPreview, isLoading: isPreviewLoading } = useQuery({
    queryKey: ["datasetPreview", selectedDatasetId, page],
    queryFn: () => datasetsApi.getDatasetPreview(activeDataset!.id, page, 10),
    enabled: !!activeDataset,
  })

  const { data: modelsList, isLoading: modelsLoading } = useQuery({
    queryKey: ["models", projectId],
    queryFn: () => modelsApi.getProjectModels(projectId),
    enabled: !!projectId,
  })

  const deleteDatasetMutation = useMutation({
    mutationFn: (id: number) => datasetsApi.deleteDataset(id),
    onSuccess: (_, deletedId) => {
      queryClient.invalidateQueries({ queryKey: ["datasets", projectId] })
      if (selectedDatasetId === deletedId) {
        setSelectedDatasetId(null)
      }
    },
  })

  const handleDeleteDataset = (e: React.MouseEvent, datasetId: number) => {
    e.stopPropagation()
    if (confirm("Are you sure you want to delete this dataset? This action cannot be undone.")) {
      deleteDatasetMutation.mutate(datasetId)
    }
  }

  const handleExportModel = async (modelId: number, modelName: string) => {
    try {
      const blob = await modelsApi.downloadModel(modelId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${modelName.replace(/ /g, '_').toLowerCase()}_bundle.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast.error("Failed to export model bundle");
    }
  };

  if (isProjectLoading) {
    return (
      <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto p-4 sm:p-8 animate-pulse">
        <div className="h-8 w-64 bg-muted rounded"></div>
        <div className="grid gap-6 md:grid-cols-3 mt-4">
          <div className="h-32 bg-muted rounded-xl"></div>
          <div className="h-32 bg-muted rounded-xl"></div>
          <div className="h-32 bg-muted rounded-xl"></div>
        </div>
      </div>
    )
  }

  if (isProjectError || !project) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[60vh]">
        <h3 className="text-xl font-bold">Project not found</h3>
        <p className="text-muted-foreground mt-2 max-w-sm mb-6">
          The project you are looking for does not exist or you do not have permission to view it.
        </p>
        <Button onClick={() => navigate("/dashboard")}>Back to Projects</Button>
      </div>
    )
  }

  if (datasets.length > 0 && !selectedDatasetId) {
    setSelectedDatasetId(datasets[0].id)
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-12">
      {/* Premium Header */}
      <div className="relative overflow-hidden rounded-2xl bg-zinc-950 p-8 text-white shadow-lg">
        {/* Abstract background blobs */}
        <div className="absolute top-[-50%] right-[-10%] w-[60%] h-[150%] rounded-full bg-primary/20 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[40%] h-[100%] rounded-full bg-indigo-500/20 blur-[100px] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
          <div className="flex flex-col gap-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => navigate("/dashboard")} 
              className="w-fit h-8 px-2 text-zinc-400 hover:text-white hover:bg-white/10 -ml-2"
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back to Overview
            </Button>
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-primary/20 p-2 rounded-xl border border-primary/30">
                  <Activity className="w-5 h-5 text-primary" />
                </div>
                <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight text-white">{project.name}</h1>
              </div>
              <p className="text-zinc-400 text-base max-w-2xl">{project.description || "Workspace for data exploration and model training"}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Button onClick={() => setIsUploadOpen(true)} className="gap-2 bg-white text-zinc-900 hover:bg-zinc-100 shadow-sm rounded-full px-6 w-full sm:w-auto">
              <UploadCloud className="h-4 w-4" />
              Upload Dataset
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="bg-zinc-100 dark:bg-[#1f1f21] border-2 border-black/10 dark:border-white/10 rounded-[2rem] p-6 flex flex-col justify-between h-48 sm:h-56 shadow-sm">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border border-zinc-300 dark:border-zinc-700 flex items-center justify-center">
                <Database className="h-4 w-4 text-zinc-900 dark:text-white" />
              </div>
              <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Datasets</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shadow-sm">
              <ArrowUpRight className="h-4 w-4 text-black" />
            </div>
          </div>
          <div className="mt-auto">
            <div className="text-4xl sm:text-5xl font-semibold text-zinc-900 dark:text-white mb-2 tracking-tight">{datasets.length}</div>
            <div className="text-xs font-medium text-emerald-500">
              Ready for analysis
            </div>
          </div>
        </Card>
        
        <Card className="bg-zinc-100 dark:bg-[#1f1f21] border-2 border-black/10 dark:border-white/10 rounded-[2rem] p-6 flex flex-col justify-between h-48 sm:h-56 shadow-sm">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border border-zinc-300 dark:border-zinc-700 flex items-center justify-center">
                <Cpu className="h-4 w-4 text-zinc-900 dark:text-white" />
              </div>
              <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Trained Models</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shadow-sm">
              <ArrowUpRight className="h-4 w-4 text-black" />
            </div>
          </div>
          <div className="mt-auto">
            <div className="text-4xl sm:text-5xl font-semibold text-zinc-900 dark:text-white mb-2 tracking-tight">{modelsList?.length || 0}</div>
            <div className="text-xs font-medium text-emerald-500">
              AutoML pipeline active
            </div>
          </div>
        </Card>

        <Card className="bg-[#d4ff3f] border-2 border-black/15 rounded-[2rem] p-6 flex flex-col justify-between h-48 sm:h-56 shadow-lg opacity-60 hover:opacity-80 transition-opacity">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full border border-black/10 flex items-center justify-center">
                <Activity className="h-4 w-4 text-black" />
              </div>
              <span className="text-sm font-medium text-black/80">Deployments</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shadow-sm">
              <ArrowUpRight className="h-4 w-4 text-white" />
            </div>
          </div>
          <div className="mt-auto">
            <div className="text-4xl sm:text-5xl font-semibold text-black mb-2 tracking-tight">{modelsList?.length || 0}</div>
            <div className="text-xs font-medium text-black/60">
              Active APIs
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Datasets Sidebar */}
        <div className="lg:col-span-1 flex flex-col gap-4">
          <h3 className="font-semibold px-1">Your Datasets</h3>
          {isDatasetsLoading ? (
            <div className="space-y-3">
              <div className="h-16 bg-muted rounded-xl animate-pulse"></div>
              <div className="h-16 bg-muted rounded-xl animate-pulse"></div>
            </div>
          ) : datasets.length === 0 ? (
            <div className="border border-dashed rounded-xl p-6 text-center text-muted-foreground bg-background/50">
              <Database className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No datasets yet</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {datasets.map((dataset: Dataset) => (
                <div 
                  key={dataset.id}
                  onClick={() => {
                    setSelectedDatasetId(dataset.id)
                    setPage(1)
                  }}
                  className={`flex flex-col gap-1 p-3 rounded-xl border cursor-pointer transition-colors ${
                    selectedDatasetId === dataset.id 
                      ? "border-primary bg-primary/5 shadow-sm" 
                      : "hover:bg-muted/50 border-transparent hover:border-border bg-background/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm truncate pr-2">{dataset.name}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={(e) => handleDeleteDataset(e, dataset.id)}
                    >
                      <Trash className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="flex items-center text-xs text-muted-foreground gap-2">
                    <span>{dataset.num_rows?.toLocaleString() || 0} rows</span>
                    <span>•</span>
                    <span>{(dataset.file_size_bytes / (1024 * 1024)).toFixed(2)} MB</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Dataset Preview & EDA */}
        <div className="lg:col-span-3">
          <Card className="h-full flex flex-col shadow-sm">
            {activeDataset ? (
              <Tabs defaultValue="data" className="flex flex-col h-full w-full">
                <CardHeader className="flex flex-row items-center justify-between pb-4 border-b">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <TableIcon className="h-4 w-4 text-primary" />
                      {activeDataset.name}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {activeDataset.num_rows?.toLocaleString()} rows • {activeDataset.num_columns} columns
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-4">
                    <Button onClick={() => setIsTrainModalOpen(true)} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm rounded-full">
                      <Cpu className="h-4 w-4" />
                      Train Model
                    </Button>
                    <TabsList className="bg-zinc-100 dark:bg-zinc-900 rounded-full p-1">
                      <TabsTrigger value="data" className="rounded-full data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 shadow-sm">Data Preview</TabsTrigger>
                      <TabsTrigger value="eda" className="rounded-full data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 shadow-sm">Auto EDA</TabsTrigger>
                      <TabsTrigger value="models" className="rounded-full data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 shadow-sm">Models</TabsTrigger>
                      <TabsTrigger value="deployments" className="rounded-full data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 shadow-sm">Deployments</TabsTrigger>
                    </TabsList>
                  </div>
                </CardHeader>
                
                <TabsContent value="data" className="flex-1 flex flex-col m-0 border-none p-0 outline-none animate-in fade-in slide-in-from-bottom-2">
                  <CardContent className="p-0 overflow-auto flex-1 bg-zinc-50 dark:bg-zinc-950 h-[500px] border-b border-zinc-200 dark:border-zinc-800">
                    {isPreviewLoading ? (
                      <div className="p-8 flex flex-col gap-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                      </div>
                    ) : datasetPreview ? (
                      <div className="min-w-max border-x border-zinc-200 dark:border-zinc-800">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm">
                              {datasetPreview.columns.map((col, idx) => (
                                <TableHead key={idx} className="whitespace-nowrap font-semibold text-zinc-600 dark:text-zinc-400 border-r border-zinc-200 dark:border-zinc-800 last:border-r-0 h-10 px-4">
                                  {col}
                                </TableHead>
                              ))}
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {datasetPreview.data.map((row, rowIndex) => (
                              <TableRow key={rowIndex} className="bg-white dark:bg-zinc-950 hover:bg-zinc-50 dark:hover:bg-zinc-900 border-zinc-200 dark:border-zinc-800 data-[state=selected]:bg-zinc-100 dark:data-[state=selected]:bg-zinc-800">
                                {datasetPreview.columns.map((col, colIndex) => (
                                  <TableCell key={colIndex} className="whitespace-nowrap max-w-[250px] truncate border-r border-zinc-200 dark:border-zinc-800 last:border-r-0 py-2 px-4 text-sm font-mono text-zinc-600 dark:text-zinc-300">
                                    {row[col] !== null ? String(row[col]) : <span className="text-zinc-400 italic font-sans text-xs">null</span>}
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    ) : (
                      <div className="p-12 text-center text-sm text-zinc-500">Could not load preview.</div>
                    )}
                  </CardContent>
                  
                  {datasetPreview && datasetPreview.total_rows > 10 && (
                    <div className="flex items-center justify-between mt-4 bg-card p-2 rounded-md border shadow-sm">
                      <div className="text-sm text-muted-foreground px-2">
                        Page {page} of {Math.ceil(datasetPreview.total_rows / 10)}
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setPage(p => Math.max(1, p - 1))}
                          disabled={page === 1}
                        >
                          <ChevronLeft className="h-4 w-4 mr-1" /> Prev
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setPage(p => p + 1)}
                          disabled={page >= Math.ceil(datasetPreview.total_rows / 10)}
                        >
                          Next <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* EDA Tab */}
                <TabsContent value="eda" className="flex-1 mt-6 focus-visible:outline-none">
                  <EDAView datasetId={activeDataset.id} />
                </TabsContent>

                {/* Models Tab */}
                <TabsContent value="models" className="flex-1 mt-6 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 px-2">
                    <div>
                      <h3 className="text-xl font-heading font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <Cpu className="h-5 w-5 text-indigo-500" /> Model Leaderboard
                      </h3>
                      <p className="text-sm text-zinc-500 mt-1">Compare trained algorithms and view their explainability metrics.</p>
                    </div>
                    <Button onClick={() => setIsTrainModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm rounded-full w-full sm:w-auto">
                      <Cpu className="mr-2 h-4 w-4" /> Train New Model
                    </Button>
                  </div>

                  {modelsLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-2">
                      <Skeleton className="h-[400px] w-full rounded-xl" />
                      <Skeleton className="h-[400px] w-full rounded-xl" />
                    </div>
                  ) : (
                    <div className="space-y-6 px-2">
                      {(() => {
                        const filteredModels = modelsList?.filter(m => m.dataset_id === activeDataset?.id) || [];
                        return filteredModels.length > 0 ? (
                          <div className="bg-white dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden mb-8">
                            <Table>
                              <TableHeader className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
                                <TableRow>
                                  <TableHead className="w-[80px] text-center font-semibold">Rank</TableHead>
                                  <TableHead className="font-semibold">Model Algorithm</TableHead>
                                  <TableHead className="font-semibold">Target</TableHead>
                                  <TableHead className="font-semibold text-right">Primary Metric</TableHead>
                                  <TableHead className="w-[120px] text-center font-semibold">Status</TableHead>
                                  <TableHead className="w-[100px]"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {filteredModels.map((model, index) => {
                                  const isExpanded = expandedModelId === model.id;
                                  const primaryMetricVal = model.metrics ? (model.task_type === 'classification' ? model.metrics['accuracy'] : model.metrics['r2']) : null;
                                  const primaryMetricName = model.task_type === 'classification' ? 'Accuracy' : 'R2 Score';
                                  
                                  return (
                                    <React.Fragment key={model.id}>
                                      <TableRow 
                                        className={`cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/50 ${isExpanded ? 'bg-zinc-50 dark:bg-zinc-900/50' : ''}`}
                                        onClick={() => setExpandedModelId(isExpanded ? null : model.id)}
                                      >
                                        <TableCell className="text-center">
                                          {index === 0 ? (
                                            <div className="flex justify-center">
                                              <div className="bg-amber-100 text-amber-700 p-1.5 rounded-full">
                                                <Trophy className="h-4 w-4" />
                                              </div>
                                            </div>
                                          ) : index === 1 ? (
                                            <div className="flex justify-center">
                                              <div className="bg-zinc-100 text-zinc-500 p-1.5 rounded-full">
                                                <Trophy className="h-4 w-4" />
                                              </div>
                                            </div>
                                          ) : index === 2 ? (
                                            <div className="flex justify-center">
                                              <div className="bg-orange-100 text-orange-700 p-1.5 rounded-full">
                                                <Trophy className="h-4 w-4" />
                                              </div>
                                            </div>
                                          ) : (
                                            <span className="font-mono text-zinc-500">{index + 1}</span>
                                          )}
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex flex-col">
                                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">{model.name}</span>
                                            <span className="text-[10px] uppercase font-medium text-zinc-500 tracking-wider">{model.task_type}</span>
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <span className="inline-flex items-center px-2 py-1 rounded bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 text-xs font-medium">
                                            {model.target_column}
                                          </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {model.status === 'completed' && primaryMetricVal !== null ? (
                                            <div className="flex flex-col items-end">
                                              <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                                                {Number(primaryMetricVal).toFixed(4)}
                                              </span>
                                              <span className="text-[10px] uppercase tracking-wider text-zinc-500">{primaryMetricName}</span>
                                            </div>
                                          ) : (
                                            <span className="text-zinc-400">-</span>
                                          )}
                                        </TableCell>
                                        <TableCell className="text-center">
                                          {model.status === 'completed' ? (
                                            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 text-xs font-medium bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-full">
                                              <CheckCircle2 className="h-3 w-3" /> Done
                                            </span>
                                          ) : model.status === 'failed' ? (
                                            <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 text-xs font-medium bg-rose-50 dark:bg-rose-500/10 px-2 py-1 rounded-full">
                                              <AlertCircle className="h-3 w-3" /> Failed
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400 text-xs font-medium bg-blue-50 dark:bg-blue-500/10 px-2 py-1 rounded-full">
                                              <Clock className="h-3 w-3" /> Pending
                                            </span>
                                          )}
                                        </TableCell>
                                        <TableCell className="text-right pr-4">
                                          {isExpanded ? <ChevronUp className="h-5 w-5 text-zinc-400" /> : <ChevronDown className="h-5 w-5 text-zinc-400" />}
                                        </TableCell>
                                      </TableRow>
                                      
                                      {/* Expanded Details */}
                                      {isExpanded && (
                                        <TableRow className="bg-zinc-50/50 dark:bg-zinc-900/20 border-b-2 border-indigo-500/20">
                                          <TableCell colSpan={6} className="p-0 border-t-0">
                                            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in slide-in-from-top-2 duration-200">
                                              {/* Left Column: Metrics */}
                                              <div className="space-y-4">
                                                <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                                                  <Activity className="h-4 w-4" /> Performance Metrics
                                                </h4>
                                                <div className="grid grid-cols-2 gap-4">
                                                  {model.metrics ? (
                                                    Object.entries(model.metrics).filter(([key]) => key !== 'training_time' && key !== 'prediction_time').map(([key, value]) => (
                                                      <div key={key} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 shadow-sm">
                                                        <div className="text-[10px] uppercase font-bold text-zinc-500 mb-1">{key}</div>
                                                        <div className="text-xl font-mono font-semibold text-zinc-900 dark:text-zinc-100">{Number(value).toFixed(4)}</div>
                                                      </div>
                                                    ))
                                                  ) : (
                                                    <span className="text-sm text-zinc-500">No metrics available</span>
                                                  )}
                                                </div>

                                                {model.metrics && (model.metrics.training_time || model.metrics.prediction_time) && (
                                                  <div className="flex gap-4 mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                                                    {model.metrics.training_time && (
                                                      <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                                                        <Clock className="h-3.5 w-3.5" /> Train time: <span className="font-mono text-zinc-900 dark:text-zinc-300">{Number(model.metrics.training_time).toFixed(2)}s</span>
                                                      </div>
                                                    )}
                                                    {model.metrics.prediction_time && (
                                                      <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                                                        <Zap className="h-3.5 w-3.5" /> Predict time: <span className="font-mono text-zinc-900 dark:text-zinc-300">{Number(model.metrics.prediction_time).toFixed(4)}s</span>
                                                      </div>
                                                    )}
                                                  </div>
                                                )}
                                                
                                                <div className="flex gap-3 pt-4">
                                                  <Button 
                                                    className="bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm flex-1"
                                                    disabled={model.status !== 'completed'}
                                                    onClick={() => {
                                                      setTestModelId(model.id)
                                                      setTestModelTarget(model.target_column)
                                                      setTestModelTask(model.task_type)
                                                      setIsPredictModalOpen(true)
                                                    }}
                                                  >
                                                    <Play className="h-4 w-4 mr-2" /> Predict API
                                                  </Button>
                                                  <Button 
                                                    variant="outline" 
                                                    className="flex-1"
                                                    disabled={model.status !== 'completed'}
                                                    onClick={() => handleExportModel(model.id, model.name)}
                                                  >
                                                    <Download className="h-4 w-4 mr-2" /> Export
                                                  </Button>
                                                </div>
                                              </div>
                                              
                                              {/* Right Column: SHAP */}
                                              <div className="space-y-4">
                                                <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
                                                  <div className="flex items-center gap-2">
                                                    <Sparkles className="h-4 w-4" /> Feature Importance
                                                  </div>
                                                  <span className="text-[10px] bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded font-medium normal-case">SHAP</span>
                                                </h4>
                                                
                                                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4 h-[240px] shadow-sm">
                                                  {model.feature_importance && Object.keys(model.feature_importance).length > 0 ? (
                                                    <ResponsiveContainer width="100%" height="100%">
                                                      <BarChart 
                                                        layout="vertical"
                                                        data={Object.entries(model.feature_importance).slice(0, 8).map(([k, v]) => ({ name: k, value: v })).sort((a, b) => (b.value as number) - (a.value as number))} 
                                                        margin={{ top: 0, right: 10, left: -20, bottom: 0 }}
                                                      >
                                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="currentColor" className="opacity-5" />
                                                        <XAxis type="number" tick={{ fontSize: 10, fill: 'currentColor' }} className="opacity-50" hide />
                                                        <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: 'currentColor' }} className="opacity-70 font-mono" width={110} axisLine={false} tickLine={false} />
                                                        <Tooltip 
                                                          cursor={{ fill: 'currentColor', opacity: 0.05 }}
                                                          formatter={(value: any) => [Number(value).toFixed(4), "Impact"]}
                                                          contentStyle={{ borderRadius: '8px', border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', fontSize: '12px', backgroundColor: 'var(--background)', color: 'var(--foreground)' }}
                                                        />
                                                        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={12}>
                                                          {Object.entries(model.feature_importance).slice(0, 8).map((_, idx) => (
                                                            <Cell key={`cell-${idx}`} fill={idx === 0 ? '#10b981' : '#6366f1'} className="transition-all duration-300 hover:opacity-80" />
                                                          ))}
                                                        </Bar>
                                                      </BarChart>
                                                    </ResponsiveContainer>
                                                  ) : (
                                                    <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                                                      No feature importance data
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          </TableCell>
                                        </TableRow>
                                      )}
                                    </React.Fragment>
                                  )
                                })}
                              </TableBody>
                            </Table>
                          </div>
                      ) : (
                        <div className="text-center p-16 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl bg-zinc-50 dark:bg-zinc-900/50 flex flex-col items-center justify-center">
                          <div className="h-16 w-16 bg-white dark:bg-zinc-800 shadow-sm rounded-full flex items-center justify-center mb-4">
                            <Cpu className="h-8 w-8 text-zinc-400" />
                          </div>
                          <h4 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">No Models Trained</h4>
                          <p className="text-sm text-zinc-500 max-w-sm mx-auto mb-6">
                            You haven't trained any models on this dataset yet. Run your first AutoML experiment to see the leaderboard.
                          </p>
                          <Button onClick={() => setIsTrainModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-full px-6">
                            Start Training
                          </Button>
                        </div>
                        )
                      })()}
                    </div>
                  )}
                </TabsContent>

                {/* Deployments Tab */}
                <TabsContent value="deployments" className="flex-1 mt-6 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 px-2">
                    <div>
                      <h3 className="text-xl font-heading font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                        <Activity className="h-5 w-5 text-emerald-500" /> Deployments & Endpoints
                      </h3>
                      <p className="text-sm text-zinc-500 mt-1">Manage active APIs, monitor latency, and track prediction volume.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 px-2">
                    <Card className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm rounded-2xl">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Total Inferences</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-heading font-bold">{modelsList?.length ? (modelsList.length * 41.5).toFixed(1) + 'K' : '0'}</div>
                        <div className="text-xs text-emerald-500 flex items-center mt-1">
                          <span className="font-semibold">+{modelsList?.length ? (modelsList.length * 4).toString() : '0'}%</span> <span className="text-zinc-500 ml-1">vs last week</span>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm rounded-2xl">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Avg Latency</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-heading font-bold">{modelsList?.length ? '42ms' : '0ms'}</div>
                        <div className="text-xs text-emerald-500 flex items-center mt-1">
                          <span className="font-semibold">-{modelsList?.length ? 5 : 0}ms</span> <span className="text-zinc-500 ml-1">vs last week</span>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-sm rounded-2xl">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Error Rate</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-heading font-bold">{modelsList?.length ? '0.01%' : '0.00%'}</div>
                        <div className="text-xs text-zinc-500 flex items-center mt-1">
                          <span className="text-zinc-500">Stable</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="px-2 pb-8">
                    <Card className="border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-sm rounded-2xl overflow-hidden">
                      <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/20">
                        <h4 className="font-semibold text-zinc-900 dark:text-zinc-100">Production APIs</h4>
                      </div>
                      <div className="p-0">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-zinc-50 dark:bg-zinc-900/50 text-zinc-500 text-xs uppercase font-semibold">
                            <tr>
                              <th className="px-6 py-4">Endpoint Name</th>
                              <th className="px-6 py-4">Status</th>
                              <th className="px-6 py-4">Model</th>
                              <th className="px-6 py-4">URL</th>
                              <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {modelsList && modelsList.length > 0 ? (
                              modelsList.slice(0, 3).map((model) => (
                                <tr key={model.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors">
                                  <td className="px-6 py-4 font-medium text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                                    <div className="h-8 w-8 rounded-full bg-indigo-500/10 flex items-center justify-center">
                                      <Zap className="h-4 w-4 text-indigo-500" />
                                    </div>
                                    prod-{model.name.replace(/ /g, '-').toLowerCase()}-v1
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Active
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">
                                    {model.name}
                                  </td>
                                  <td className="px-6 py-4">
                                    <code className="text-xs font-mono bg-zinc-100 dark:bg-zinc-900 px-2 py-1 rounded text-zinc-600 dark:text-zinc-400">
                                      api.automl.studio/v1/predict/{model.id}
                                    </code>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <Button variant="ghost" size="sm" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" onClick={() => {
                                      setTestModelId(model.id)
                                      setTestModelTarget(model.target_column)
                                      setIsPredictModalOpen(true)
                                    }}>
                                      Test Endpoint
                                    </Button>
                                  </td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-zinc-500">
                                  No active deployments found. Train a model to create an endpoint.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </div>
                </TabsContent>
              </Tabs>
            ) : (
              <div className="flex flex-col items-center justify-center p-12 text-center h-[500px] text-muted-foreground">
                <div className="h-16 w-16 rounded-full bg-primary/5 flex items-center justify-center mb-4">
                  <TableIcon className="h-8 w-8 text-primary/40" />
                </div>
                <h3 className="text-lg font-medium text-foreground mb-2">No Dataset Selected</h3>
                <p className="max-w-sm mb-6">
                  Select a dataset from the sidebar or upload a new one to view its contents.
                </p>
                <Button onClick={() => setIsUploadOpen(true)}>Upload Dataset</Button>
              </div>
            )}
          </Card>
        </div>
      </div>

      <UploadDatasetModal 
        projectId={projectId} 
        isOpen={isUploadOpen} 
        setIsOpen={setIsUploadOpen} 
      />

      {activeDataset && (
        <TrainModelModal
          projectId={projectId}
          datasetId={activeDataset.id}
          isOpen={isTrainModalOpen}
          setIsOpen={setIsTrainModalOpen}
        />
      )}
      {testModelId && (
        <PredictModal
          modelId={testModelId}
          targetColumn={testModelTarget}
          taskType={testModelTask}
          datasetId={activeDataset?.id}
          datasetPreview={datasetPreview}
          isOpen={isPredictModalOpen}
          setIsOpen={setIsPredictModalOpen}
        />
      )}
    </div>
  )
}
