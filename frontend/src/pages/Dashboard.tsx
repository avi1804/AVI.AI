import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Search, FolderOpen, Activity, Zap, ArrowUpRight, Plus, Trash, Edit, Database, Clock } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { useAuthStore } from "../store/authStore"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle 
} from "../components/ui/dialog"
import { projectsApi, type Project, type ProjectCreate, type ProjectUpdate } from "../services/projectsApi"
import api from "../services/api"
import { Skeleton } from "../components/ui/skeleton"
import { EmptyState } from "../components/ui/empty-state"

const projectSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters").max(255),
  description: z.string().optional(),
})

type ProjectFormValues = z.infer<typeof projectSchema>

export default function Dashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects", searchQuery],
    queryFn: () => projectsApi.getProjects(searchQuery),
  })

  const { data: stats } = useQuery({
    queryKey: ["userStats"],
    queryFn: async () => {
      const res = await api.get('/auth/me/stats');
      return res.data;
    },
  })

  const createMutation = useMutation({
    mutationFn: (data: ProjectCreate) => projectsApi.createProject(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      setIsCreateOpen(false)
      createForm.reset()
      toast.success("Project created successfully")
    },
    onError: () => {
      toast.error("Failed to create project")
    }
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProjectUpdate }) => projectsApi.updateProject(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      setEditingProject(null)
      toast.success("Project updated")
    },
    onError: () => {
      toast.error("Failed to update project")
    }
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectsApi.deleteProject(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      toast.success("Project deleted")
    },
  })

  const createForm = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: "", description: "" },
  })

  const editForm = useForm<ProjectFormValues>({
    resolver: zodResolver(projectSchema),
  })

  const onCreateSubmit = (data: ProjectFormValues) => {
    createMutation.mutate(data)
  }

  const onEditSubmit = (data: ProjectFormValues) => {
    if (editingProject) {
      updateMutation.mutate({ id: editingProject.id, data })
    }
  }

  const openEditModal = (project: Project) => {
    setEditingProject(project)
    editForm.reset({ name: project.name, description: project.description || "" })
  }

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  }

  const itemVariants: any = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  }

  return (
    <div className="flex flex-col gap-10 w-full max-w-[1600px] mx-auto pt-20 px-4 sm:px-8 pb-12">
      {/* Top Section: Welcome & KPI Cards (Reference Image Layout) */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-8 mt-2"
      >
        {/* Top: Welcome text */}
        <div className="flex flex-col px-2">
          <p className="text-zinc-500 dark:text-zinc-400 text-lg mb-2">Welcome back,</p>
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold text-zinc-900 dark:text-white tracking-tight leading-tight">
              {user?.full_name || user?.name || "Avi User"}
            </h1>
            <span className="px-4 py-1.5 rounded-full bg-indigo-500/20 text-indigo-400 text-sm font-semibold border border-indigo-500/30">
              Premium
            </span>
          </div>
        </div>

        {/* Below Welcome: 3 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <motion.div variants={itemVariants}>
            <Card className="bg-zinc-100 dark:bg-[#1f1f21] border-2 border-black/10 dark:border-white/10 rounded-[2rem] p-6 flex flex-col justify-between h-48 sm:h-56 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border border-zinc-300 dark:border-zinc-700 flex items-center justify-center">
                    <FolderOpen className="h-4 w-4 text-zinc-900 dark:text-white" />
                  </div>
                  <span className="text-sm font-medium text-zinc-600 dark:text-zinc-300">Total Projects</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shadow-sm">
                  <ArrowUpRight className="h-4 w-4 text-black" />
                </div>
              </div>
              <div className="mt-auto">
                <div className="text-4xl sm:text-5xl font-semibold text-zinc-900 dark:text-white mb-2 tracking-tight">{projects.length}</div>
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <span className="text-emerald-500">+12.4%</span> from previous week
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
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
                <div className="text-4xl sm:text-5xl font-semibold text-zinc-900 dark:text-white mb-2 tracking-tight">
                  {stats ? stats.total_datasets : <Skeleton className="h-10 w-16" />}
                </div>
                <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <span className="text-emerald-500">+8.2%</span> from previous week
                </div>
              </div>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="bg-[#d4ff3f] border-2 border-black/15 rounded-[2rem] p-6 flex flex-col justify-between h-48 sm:h-56 shadow-lg">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full border border-black/10 flex items-center justify-center">
                    <Activity className="h-4 w-4 text-black" />
                  </div>
                  <span className="text-sm font-medium text-black/80">Trained Models</span>
                </div>
                <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center cursor-pointer hover:scale-105 transition-transform shadow-sm">
                  <ArrowUpRight className="h-4 w-4 text-white" />
                </div>
              </div>
              <div className="mt-auto">
                <div className="text-4xl sm:text-5xl font-semibold text-black mb-2 tracking-tight">
                  {stats ? stats.total_models : <Skeleton className="h-10 w-16 bg-black/20" />}
                </div>
                <div className="text-xs font-medium text-black/60">
                  <span>-3.4%</span> from previous week
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </motion.div>

      {/* Middle Section: Title, Actions & Search */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 border-b border-zinc-200 dark:border-zinc-800 pb-6 mt-4">
        <div>
          <h2 className="text-3xl font-heading font-bold tracking-tight text-zinc-900 dark:text-zinc-100">My Projects</h2>
          <p className="text-zinc-500 mt-1">Manage your workspaces, datasets, and machine learning models.</p>
        </div>
        
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search projects..."
              className="pl-9 bg-white dark:bg-zinc-900/50 border-2 border-black/10 dark:border-white/10 rounded-full h-10 shadow-sm focus-visible:ring-primary/20"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button 
            onClick={() => setIsCreateOpen(true)} 
            className="gap-2 rounded-full px-6 h-10 transition-all bg-white text-zinc-900 hover:bg-white font-semibold border border-indigo-500/50 shadow-[0_0_15px_rgba(99,102,241,0.5)] hover:shadow-[0_0_25px_rgba(99,102,241,0.7)] hover:scale-105"
          >
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-zinc-200 dark:border-zinc-800 rounded-[2rem]">
              <CardHeader className="h-32">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </CardHeader>
              <CardContent className="h-16 flex items-end justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState 
          icon={FolderOpen}
          title={searchQuery ? "No projects found" : "Create your first project"}
          description={searchQuery 
            ? "We couldn't find any projects matching your search. Try different keywords." 
            : "Get started by creating a workspace for your machine learning models and datasets."}
          actionLabel={!searchQuery ? "Create Project" : undefined}
          onAction={!searchQuery ? () => setIsCreateOpen(true) : undefined}
        />
      ) : (
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
        >
          {projects.map((project) => (
            <motion.div key={project.id} variants={itemVariants}>
              <Card 
                className="group hover:border-primary/50 hover:shadow-md transition-all overflow-hidden flex flex-col cursor-pointer h-[200px] bg-white dark:bg-zinc-900 rounded-[2rem]"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <CardHeader className="pb-4 relative flex-1">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-2 w-2 rounded-full bg-emerald-500" />
                      <span className="text-xs font-medium text-zinc-500">Active</span>
                    </div>
                    
                    <div 
                      className="opacity-0 group-hover:opacity-100 transition-opacity flex space-x-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 rounded-full"
                        onClick={() => openEditModal(project)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-zinc-500 hover:text-destructive hover:bg-destructive/10 rounded-full"
                        onClick={() => {
                          if (confirm("Are you sure you want to delete this project?")) {
                            deleteMutation.mutate(project.id)
                          }
                        }}
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <CardTitle className="pr-8 truncate text-xl font-heading text-zinc-900 dark:text-zinc-100">{project.name}</CardTitle>
                  <CardDescription className="line-clamp-2 mt-2 text-sm text-zinc-500">
                    {project.description || "No description provided. Click to view workspace."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-0 pb-4 flex justify-between items-center text-xs text-zinc-400 font-medium">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    Updated {new Date(project.updated_at || project.created_at).toLocaleDateString()}
                  </div>
                  <div className="bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-md">
                    ID: {project.id}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Create Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-2xl font-bold tracking-tight text-white">Create Project</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Create a new workspace for your machine learning models and datasets.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-zinc-300 font-medium ml-1">Project Name</Label>
              <Input id="name" {...createForm.register("name")} placeholder="e.g. Customer Churn Prediction" />
              {createForm.formState.errors.name && (
                <p className="text-sm text-destructive">{createForm.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2 mt-4">
              <Label htmlFor="description" className="text-zinc-300 font-medium ml-1">Description (Optional)</Label>
              <Input id="description" {...createForm.register("description")} placeholder="Briefly describe this project" />
            </div>
            <DialogFooter className="pt-6 sm:justify-end gap-2">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setIsCreateOpen(false)}
                className="hover:bg-white/5 text-zinc-400 hover:text-white transition-colors rounded-xl px-6"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createMutation.isPending}
                className="bg-indigo-500 hover:bg-indigo-400 text-white border-0 shadow-[0_0_20px_-5px_rgba(99,102,241,0.4)] transition-all rounded-xl px-6"
              >
                {createMutation.isPending ? "Creating..." : "Create Project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={!!editingProject} onOpenChange={(open) => !open && setEditingProject(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader className="space-y-2">
            <DialogTitle className="text-2xl font-bold tracking-tight text-white">Edit Project</DialogTitle>
            <DialogDescription className="text-zinc-400">
              Make changes to your project details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-zinc-300 font-medium ml-1">Project Name</Label>
              <Input id="edit-name" {...editForm.register("name")} />
              {editForm.formState.errors.name && (
                <p className="text-sm text-destructive">{editForm.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2 mt-4">
              <Label htmlFor="edit-description" className="text-zinc-300 font-medium ml-1">Description</Label>
              <Input id="edit-description" {...editForm.register("description")} />
            </div>
            <DialogFooter className="pt-6 sm:justify-end gap-2">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setEditingProject(null)}
                className="hover:bg-white/5 text-zinc-400 hover:text-white transition-colors rounded-xl px-6"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={updateMutation.isPending}
                className="bg-indigo-500 hover:bg-indigo-400 text-white border-0 shadow-[0_0_20px_-5px_rgba(99,102,241,0.4)] transition-all rounded-xl px-6"
              >
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
