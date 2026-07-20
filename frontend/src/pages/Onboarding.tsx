import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAuthStore } from "../store/authStore"
import Stepper, { Step } from "../components/ui/Stepper"
import { Input } from "../components/ui/input"
import { Label } from "../components/ui/label"
import { toast } from "sonner"
import api from "../services/api"
import { motion } from "framer-motion"
import { Sparkles, ChevronDown, Check } from "lucide-react"

export default function Onboarding() {
  const { user, setUser } = useAuthStore()
  const navigate = useNavigate()
  
  const [formData, setFormData] = useState({
    full_name: user?.name || user?.full_name || "",
    mobile_number: "",
    interest: "",
    is_student: false
  })
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect if not logged in or already onboarded
  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true })
    } else if (user?.onboarding_completed) {
      navigate("/dashboard", { replace: true })
    }
  }, [user, navigate])

  const handleComplete = async () => {
    setIsSubmitting(true)
    try {
      const response = await api.patch("/auth/me/onboarding", {
        full_name: formData.full_name,
        mobile_number: formData.mobile_number,
        interest: formData.interest,
        is_student: formData.is_student,
        onboarding_completed: true
      })
      const updatedUser = {
        ...user,
        ...response.data,
        name: response.data.full_name // keep name in sync just in case
      }
      
      setUser(updatedUser)
      
      toast.success("Profile completed successfully!")
      navigate("/dashboard")
    } catch (error: any) {
      const errorDetail = error.response?.data?.detail;
      const errorMessage = Array.isArray(errorDetail) 
        ? errorDetail.map(e => e.msg).join(', ') 
        : errorDetail;
      toast.error(errorMessage || "Failed to update profile")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="w-full max-w-2xl relative">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 mb-4 ring-1 ring-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.2)]">
             <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Complete your profile</h1>
          <p className="text-zinc-400">Let's get to know you better so we can tailor your experience.</p>
        </motion.div>

        <Stepper
          initialStep={1}
          onFinalStepCompleted={handleComplete}
          backButtonText="Previous"
          nextButtonText={isSubmitting ? "Saving..." : "Continue"}
        >
          {/* Step 1: Basic Info */}
          <Step>
            <div className="space-y-6 mt-4">
              <h2 className="text-xl font-semibold text-white">Basic Information</h2>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-zinc-400">Email Address (from login)</Label>
                  <Input 
                    id="email" 
                    value={user?.email || ""} 
                    disabled 
                    className="bg-zinc-900/50 border-zinc-800 text-zinc-500 cursor-not-allowed"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-zinc-300">Full Name</Label>
                  <Input 
                    id="name" 
                    placeholder="Enter your full name" 
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    className="bg-zinc-900/50 border-zinc-700 text-white focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          </Step>
          
          {/* Step 2: Contact Info */}
          <Step>
            <div className="space-y-6 mt-4">
              <h2 className="text-xl font-semibold text-white">Contact Details</h2>
              <p className="text-sm text-zinc-400">We'll use this for important account notifications.</p>
              
              <div className="space-y-2">
                <Label htmlFor="mobile" className="text-zinc-300">Mobile Number</Label>
                <Input 
                  id="mobile" 
                  placeholder="+1 (555) 000-0000" 
                  value={formData.mobile_number}
                  onChange={(e) => setFormData({...formData, mobile_number: e.target.value})}
                  className="bg-zinc-900/50 border-zinc-700 text-white focus:border-indigo-500"
                />
              </div>
            </div>
          </Step>
          
          {/* Step 3: Background */}
          <Step>
            <div className="space-y-8 mt-4">
              <h2 className="text-xl font-semibold text-white">Your Background</h2>
              
              <div className="space-y-2">
                <Label htmlFor="interest" className="text-zinc-300">Primary Interest</Label>
                <div className="relative">
                  <button 
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="flex w-full items-center justify-between bg-zinc-900/50 border border-zinc-700 text-zinc-300 rounded-md h-10 px-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 hover:bg-zinc-900/80 transition-colors text-sm"
                  >
                    <span className={formData.interest ? "text-white" : "text-zinc-500"}>
                      {formData.interest 
                        ? (
                            formData.interest === 'machine-learning' ? 'Machine Learning' :
                            formData.interest === 'data-science' ? 'Data Science' :
                            formData.interest === 'software-dev' ? 'Software Development' :
                            formData.interest === 'research' ? 'Academic Research' :
                            'Just Exploring'
                          )
                        : "Select your primary interest..."}
                    </span>
                    <ChevronDown className={`h-4 w-4 text-zinc-500 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
                  </button>
                  
                  {isDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-y-auto rounded-md border border-zinc-800 bg-zinc-900 p-1 shadow-lg shadow-black/50 ring-1 ring-zinc-800">
                      {[
                        { id: 'machine-learning', label: 'Machine Learning' },
                        { id: 'data-science', label: 'Data Science' },
                        { id: 'software-dev', label: 'Software Development' },
                        { id: 'research', label: 'Academic Research' },
                        { id: 'exploring', label: 'Just Exploring' },
                      ].map((option) => (
                        <div
                          key={option.id}
                          onClick={() => {
                            setFormData({...formData, interest: option.id})
                            setIsDropdownOpen(false)
                          }}
                          className={`flex items-center justify-between cursor-pointer rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-zinc-800 hover:text-white ${
                            formData.interest === option.id ? 'bg-indigo-500/10 text-indigo-400' : 'text-zinc-300'
                          }`}
                        >
                          {option.label}
                          {formData.interest === option.id && <Check className="h-4 w-4 text-indigo-400" />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-zinc-800 bg-zinc-900/30">
                <div className="space-y-0.5">
                  <Label htmlFor="is_student" className="text-base text-zinc-200">Are you a student?</Label>
                  <p className="text-xs text-zinc-500">Students get access to special educational resources.</p>
                </div>
                <div className="relative flex items-center">
                  <input
                    type="checkbox"
                    id="is_student"
                    checked={formData.is_student}
                    onChange={(e) => setFormData({...formData, is_student: e.target.checked})}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
                </div>
              </div>
            </div>
          </Step>
          
          {/* Step 4: Final */}
          <Step>
            <div className="space-y-6 mt-8 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-2">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">All set!</h2>
                <p className="text-zinc-400 max-w-xs mx-auto">Your profile is complete. Click below to enter your new dashboard.</p>
              </div>
            </div>
          </Step>
        </Stepper>
      </div>
    </div>
  )
}
