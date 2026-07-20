import { useState, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from "recharts"
import { motion } from "framer-motion"
import { BarChart3, AlertCircle, Sparkles } from "lucide-react"

import { datasetsApi } from "../services/datasetsApi"
import { Skeleton } from "./ui/skeleton"
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card"

interface EDAViewProps {
  datasetId: number
}

export function EDAView({ datasetId }: EDAViewProps) {
  const [selectedFeature, setSelectedFeature] = useState<string>("")

  const { data: eda, isLoading, isError } = useQuery({
    queryKey: ["eda", datasetId],
    queryFn: () => datasetsApi.getDatasetEDA(datasetId),
    enabled: !!datasetId,
  })

  useMemo(() => {
    if (eda && eda.distributions.length > 0 && !selectedFeature) {
      setSelectedFeature(eda.distributions[0].column)
    }
  }, [eda, selectedFeature])

  if (isLoading) {
    return (
      <div className="p-4 flex flex-col gap-6 w-full">
        <Skeleton className="h-48 w-full rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[400px] w-full rounded-xl" />
          <Skeleton className="h-[400px] w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (isError || !eda) {
    return (
      <div className="p-12 text-center text-muted-foreground h-[400px] flex flex-col items-center justify-center">
        <AlertCircle className="h-10 w-10 text-muted-foreground/50 mb-4" />
        <p>Failed to generate EDA. Ensure your dataset has valid data.</p>
      </div>
    )
  }

  const activeDistribution = eda.distributions.find(d => d.column === selectedFeature)

  const distributionData = activeDistribution ? activeDistribution.labels.map((label, idx) => ({
    name: label,
    count: activeDistribution.counts[idx]
  })) : []

  const numericFeatures = Array.from(new Set(eda.correlations.map(c => c.feature_x)))

  const getCorrelationColor = (val: number) => {
    if (val > 0) {
      return `rgba(99, 102, 241, ${Math.abs(val)})` // Indigo
    } else if (val < 0) {
      return `rgba(239, 68, 68, ${Math.abs(val)})` // Red
    }
    return "transparent"
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6 p-4 w-full"
    >
      {/* AI Summary Banner */}
      <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-xl p-4 flex items-start gap-4">
        <div className="bg-white dark:bg-zinc-950 p-2 rounded-lg shadow-sm">
          <Sparkles className="h-5 w-5 text-indigo-500" />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">AI Data Insights</h4>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {eda.missing_values.some(mv => mv.missing_percentage > 0)
              ? `There are missing values in your dataset. Consider imputing them before training.`
              : `Your dataset is clean and has no missing values. It's ready for model training.`}
          </p>
        </div>
      </div>

      {/* Missing Values Section */}
      <Card className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
        <CardHeader className="bg-zinc-50/50 dark:bg-zinc-900/50 border-b pb-4">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-500" />
            Missing Values Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="h-[250px] w-full">
            {eda.missing_values.some(mv => mv.missing_percentage > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eda.missing_values} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                  <XAxis dataKey="column" tick={{ fontSize: 12, fill: 'currentColor' }} className="opacity-50" angle={-45} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 12, fill: 'currentColor' }} className="opacity-50" domain={[0, 100]} />
                  <Tooltip 
                    formatter={(value: any) => [`${Number(value).toFixed(2)}%`, "Missing"]}
                    contentStyle={{ borderRadius: '8px', border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'var(--background)' }}
                  />
                  <Bar dataKey="missing_percentage" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-emerald-500 bg-emerald-500/5 rounded-lg border border-emerald-500/10">
                <div className="text-center">
                  <div className="text-2xl mb-2">🎉</div>
                  <div className="font-medium text-sm">Perfectly clean data! No missing values found.</div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Feature Distributions Section */}
        <Card className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-zinc-50/50 dark:bg-zinc-900/50 border-b pb-4 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-500" />
              Feature Distributions
            </CardTitle>
            <select 
              className="px-3 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-md text-sm outline-none focus:ring-2 focus:ring-indigo-500/50 shadow-sm"
              value={selectedFeature}
              onChange={(e) => setSelectedFeature(e.target.value)}
            >
              {eda.distributions.map(d => (
                <option key={d.column} value={d.column}>{d.column}</option>
              ))}
            </select>
          </CardHeader>
          <CardContent className="p-6 flex-1">
            <div className="h-[300px] w-full">
              {distributionData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={distributionData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'currentColor' }} className="opacity-50" angle={activeDistribution?.type === 'categorical' ? -45 : 0} textAnchor={activeDistribution?.type === 'categorical' ? "end" : "middle"} height={50} />
                    <YAxis tick={{ fontSize: 12, fill: 'currentColor' }} className="opacity-50" />
                    <Tooltip 
                      cursor={{ fill: 'currentColor', opacity: 0.05 }}
                      contentStyle={{ borderRadius: '8px', border: '1px solid rgba(0,0,0,0.1)', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', backgroundColor: 'var(--background)' }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {distributionData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill="#6366f1" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground border border-dashed rounded-lg bg-zinc-50 dark:bg-zinc-900/50">
                  <span className="text-sm">Select a feature to view its distribution</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Correlation Matrix Section */}
        <Card className="bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden flex flex-col">
          <CardHeader className="bg-zinc-50/50 dark:bg-zinc-900/50 border-b pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="grid grid-cols-2 gap-0.5">
                <div className="w-1.5 h-1.5 bg-indigo-500 rounded-sm" />
                <div className="w-1.5 h-1.5 bg-purple-500 rounded-sm" />
                <div className="w-1.5 h-1.5 bg-rose-500 rounded-sm" />
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-sm" />
              </div>
              Correlation Matrix
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-auto bg-zinc-50 dark:bg-zinc-950">
            {numericFeatures.length > 1 ? (
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr>
                    <th className="p-2 border-b border-r bg-white dark:bg-zinc-900 sticky top-0 left-0 z-20"></th>
                    {numericFeatures.map(f => (
                      <th key={f} className="p-2 border-b text-center font-medium sticky top-0 bg-white dark:bg-zinc-900 z-10 w-20 overflow-hidden text-ellipsis whitespace-nowrap text-zinc-500" title={f}>
                        {f.length > 8 ? f.substring(0, 8) + '...' : f}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {numericFeatures.map(fx => (
                    <tr key={fx}>
                      <td className="p-2 border-b border-r font-medium sticky left-0 bg-white dark:bg-zinc-900 z-10 w-20 overflow-hidden text-ellipsis whitespace-nowrap text-zinc-500" title={fx}>
                        {fx.length > 8 ? fx.substring(0, 8) + '...' : fx}
                      </td>
                      {numericFeatures.map(fy => {
                        const corr = eda.correlations.find(c => c.feature_x === fx && c.feature_y === fy)
                        const val = corr ? corr.value : (fx === fy ? 1 : 0)
                        return (
                          <td 
                            key={`${fx}-${fy}`} 
                            className="p-2 border-b text-center border-r/50 border-l/50 transition-colors hover:opacity-80 cursor-default"
                            style={{ backgroundColor: getCorrelationColor(val) }}
                            title={`${fx} vs ${fy}: ${val.toFixed(2)}`}
                          >
                            <span className={Math.abs(val) > 0.4 ? 'text-white font-medium' : 'text-zinc-600 dark:text-zinc-400'}>
                              {val.toFixed(2)}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
                <AlertCircle className="h-8 w-8 mb-2 opacity-20" />
                <p className="text-sm">Not enough numerical features to generate a correlation matrix.</p>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </motion.div>
  )
}
