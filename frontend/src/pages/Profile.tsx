import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { User, Mail, Phone, BookOpen, GraduationCap, Save, Loader2, ArrowLeft } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { useMutation, useQueryClient } from "@tanstack/react-query"

import { useAuthStore } from "../store/authStore"
import api from "../services/api"
import { Button } from "../components/ui/button"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card"

const profileSchema = z.object({
  full_name: z.string().min(2, "Name is too short").max(255),
  mobile_number: z.string().optional(),
  interest: z.string().optional(),
  is_student: z.boolean().default(false),
})

type ProfileFormValues = z.infer<typeof profileSchema>

export default function Profile() {
  const { user, setUser } = useAuthStore()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Initialize form with existing user data
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      full_name: user?.full_name || user?.name || "",
      mobile_number: (user as any)?.mobile_number || "",
      interest: (user as any)?.interest || "",
      is_student: (user as any)?.is_student || false,
    },
  })

  // We need to fetch the latest user data because authStore might just have basic token data
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await api.get('/auth/me')
        setUser(res.data)
        form.reset({
          full_name: res.data.full_name || res.data.name || "",
          mobile_number: res.data.mobile_number || "",
          interest: res.data.interest || "",
          is_student: res.data.is_student || false,
        })
      } catch (err) {
        console.error("Failed to fetch latest user data", err)
      }
    }
    fetchUser()
  }, [setUser, form])

  const updateMutation = useMutation({
    mutationFn: async (data: ProfileFormValues) => {
      const response = await api.patch('/auth/me/onboarding', data)
      return response.data
    },
    onSuccess: (updatedUser) => {
      setUser(updatedUser)
      queryClient.invalidateQueries({ queryKey: ["userStats"] })
      toast.success("Profile updated successfully")
    },
    onError: () => {
      toast.error("Failed to update profile")
    }
  })

  const onSubmit = (data: ProfileFormValues) => {
    updateMutation.mutate(data)
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto pt-20 px-4 sm:px-8 pb-12">
      {/* Premium Header */}
      <div className="relative overflow-hidden rounded-2xl bg-zinc-950 p-8 text-white shadow-lg">
        <div className="absolute top-[-50%] right-[-10%] w-[60%] h-[150%] rounded-full bg-primary/20 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[40%] h-[100%] rounded-full bg-indigo-500/20 blur-[100px] pointer-events-none" />
        
        <div className="relative z-10 flex flex-col gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => navigate("/dashboard")} 
            className="w-fit h-8 px-2 text-zinc-400 hover:text-white hover:bg-white/10 -ml-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Dashboard
          </Button>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-primary/20 p-2 rounded-xl border border-primary/30">
                <User className="w-6 h-6 text-primary" />
              </div>
              <h1 className="text-3xl sm:text-4xl font-heading font-bold tracking-tight text-white">Your Profile</h1>
            </div>
            <p className="text-zinc-400 text-base max-w-2xl">Manage your personal information and preferences.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-8">
        <Card className="bg-zinc-100 dark:bg-[#1f1f21] border-2 border-black/10 dark:border-white/10 rounded-[2rem] shadow-sm">
          <CardHeader className="px-8 pt-8">
            <CardTitle className="text-2xl">Personal Information</CardTitle>
            <CardDescription>Update your contact details and roles.</CardDescription>
          </CardHeader>
          <CardContent className="px-8 pb-8">
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="email" className="text-zinc-600 dark:text-zinc-400">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-400" />
                    <Input 
                      id="email" 
                      value={user?.email || ""} 
                      disabled 
                      className="pl-9 bg-zinc-200/50 dark:bg-zinc-900/50 cursor-not-allowed text-zinc-500 border-zinc-200 dark:border-zinc-800"
                    />
                  </div>
                  <p className="text-xs text-zinc-500">Email cannot be changed.</p>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="full_name" className="text-zinc-900 dark:text-zinc-100 font-medium">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                    <Input 
                      id="full_name" 
                      placeholder="John Doe"
                      className={`pl-9 ${form.formState.errors.full_name ? 'border-red-500' : ''}`}
                      {...form.register("full_name")}
                    />
                  </div>
                  {form.formState.errors.full_name && (
                    <p className="text-xs text-red-500">{form.formState.errors.full_name.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="mobile_number" className="text-zinc-900 dark:text-zinc-100 font-medium">Phone Number</Label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                    <Input 
                      id="mobile_number" 
                      placeholder="+1 (555) 000-0000"
                      className="pl-9"
                      {...form.register("mobile_number")}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="interest" className="text-zinc-900 dark:text-zinc-100 font-medium">Primary Interest</Label>
                  <div className="relative">
                    <BookOpen className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                    <Input 
                      id="interest" 
                      placeholder="e.g. Machine Learning, Data Science"
                      className="pl-9"
                      {...form.register("interest")}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="is_student" className="text-zinc-900 dark:text-zinc-100 font-medium">Current Role</Label>
                <div className="relative">
                  <GraduationCap className="absolute left-3 top-3 h-4 w-4 text-zinc-500 z-10" />
                  <select
                    className="flex h-10 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary/50"
                    value={form.watch("is_student") ? "true" : "false"}
                    onChange={(e) => form.setValue("is_student", e.target.value === "true")}
                  >
                    <option value="false">Professional / Enterprise User</option>
                    <option value="true">Student / Academic User</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-4 mt-2 border-t border-zinc-200 dark:border-zinc-800">
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending || !form.formState.isDirty}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm px-8 rounded-full h-11"
                >
                  {updateMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving changes...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Profile
                    </>
                  )}
                </Button>
              </div>

            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
