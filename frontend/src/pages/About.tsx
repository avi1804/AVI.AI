import { motion } from "framer-motion"
import { Sparkles, Shield, Cpu, Activity, Lightbulb, Zap, Combine } from "lucide-react"

export default function About() {
  const principles = [
    {
      num: "01",
      title: "Automate the tedious",
      description: "Data scientists spend 80% of their time cleaning data. We automate preprocessing and feature engineering so you can focus on the architecture and insights.",
      icon: <Cpu className="w-5 h-5 text-zinc-400" />
    },
    {
      num: "02",
      title: "Protect the signal",
      description: "Noise destroys models. We cut through the noise with robust validation strategies, ensuring that the patterns your model learns will actually generalize to production.",
      icon: <Shield className="w-5 h-5 text-zinc-400" />
    },
    {
      num: "03",
      title: "Make work visible",
      description: "Machine learning shouldn't be a black box. We surface the machinery through SHAP values and interactive EDA tools, making the tradeoffs obvious.",
      icon: <Activity className="w-5 h-5 text-zinc-400" />
    },
    {
      num: "04",
      title: "Leave useful artifacts",
      description: "Every training run ends with deployable tools, complete metric logs, and reproducible pipelines. We never ship a model you can't immediately use.",
      icon: <Sparkles className="w-5 h-5 text-zinc-400" />
    }
  ]

  return (
    <div className="w-full max-w-[1400px] mx-auto min-h-screen pt-12 pb-24 px-4 sm:px-8">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <span className="text-xs font-bold tracking-[0.2em] text-zinc-500 dark:text-zinc-400 uppercase">
          How we operate
        </span>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 lg:gap-24">
        
        {/* Left Column (Quote & Intro) */}
        <div className="lg:col-span-5 flex flex-col gap-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-white dark:bg-white text-zinc-900 p-8 sm:p-12 rounded-[2rem] shadow-xl"
          >
            <h2 className="text-3xl sm:text-4xl font-semibold leading-tight tracking-tight mb-12">
              "A system feels calm when someone has already met its worst day."
            </h2>
            
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center shadow-inner">
                <Combine className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-bold text-zinc-900">Avi AI</div>
                <div className="text-sm text-zinc-500 font-medium">ModelForge Engine</div>
              </div>
            </div>
          </motion.div>

          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-md"
          >
            Our architecture is built on constraints we accept on purpose. They decide how we process your datasets, what algorithms we refuse to blindly tune, and the shape of the production-ready models we hand back to you.
          </motion.p>
        </div>

        {/* Right Column (Principles List) */}
        <div className="lg:col-span-7 flex flex-col">
          {principles.map((item, index) => (
            <motion.div 
              key={item.num}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.3 + (index * 0.1) }}
              className={`flex gap-6 sm:gap-12 py-10 ${
                index !== 0 ? 'border-t border-zinc-200 dark:border-zinc-800' : ''
              }`}
            >
              <div className="text-sm text-zinc-400 font-mono pt-1">
                {item.num}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
                    {item.title}
                  </h3>
                  <div className="hidden sm:block">
                    {item.icon}
                  </div>
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-xl">
                  {item.description}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </div>
  )
}
