"use client"

import { useState, useEffect } from "react"
import { getClientAnalyses } from "@/lib/api-client"

interface AnalysisViewProps {
  clientId: string
}

export function AnalysisView({ clientId }: AnalysisViewProps) {
  const [analyses, setAnalyses] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [latestAnalysis, setLatestAnalysis] = useState<any>(null)

  useEffect(() => {
    if (clientId) {
      loadAnalyses()
    }
  }, [clientId])

  const loadAnalyses = async () => {
    try {
      setIsLoading(true)
      const response = await getClientAnalyses(clientId)
      if (response.success && response.analyses.length > 0) {
        setAnalyses(response.analyses)
        setLatestAnalysis(response.analyses[0])
      } else {
        setAnalyses([])
        setLatestAnalysis(null)
      }
    } catch (error) {
      console.error("Error loading analyses:", error)
      setAnalyses([])
      setLatestAnalysis(null)
    } finally {
      setIsLoading(false)
    }
  }

  const formatPeriod = (period: string) => {
    if (!period) return "N/A"
    const [year, month] = period.split("-")
    const months = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
                    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
    return `${months[parseInt(month) - 1]} ${year}`
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-12 bg-white text-center">
        <p className="text-neutral-600">Cargando análisis...</p>
      </div>
    )
  }

  if (!clientId) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-12 bg-white text-center">
        <p className="text-neutral-600">Selecciona un cliente para ver su análisis</p>
      </div>
    )
  }

  if (!latestAnalysis) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-12 bg-white text-center">
        <p className="text-neutral-600">No hay análisis disponibles para este cliente</p>
      </div>
    )
  }

  const recentAnalyses = analyses.slice(0, 3)
  const kpis = latestAnalysis.result?.kpis || {}

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl p-6 border border-neutral-200 bg-white">
          <h3 className="font-semibold text-black mb-4">Rentabilidad vs Liquidez</h3>
          <div className="space-y-4">
            {recentAnalyses.map((analysis) => {
              const analysisKpis = analysis.result?.kpis || {}
              return (
                <div key={analysis.analysis_id} className="flex items-center justify-between">
                  <span className="text-sm text-neutral-600">{formatPeriod(analysis.period)}</span>
                  <div className="flex gap-4">
                    <span className="text-sm font-medium text-black">
                      ROE: {analysisKpis.roe ? `${analysisKpis.roe.toFixed(1)}%` : "N/A"}
                    </span>
                    <span className="text-sm font-medium text-black">
                      Liquidez: {analysisKpis.liquidez ? `${analysisKpis.liquidez.toFixed(2)}x` : "N/A"}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-2xl p-6 border border-neutral-200 bg-white">
          <h3 className="font-semibold text-black mb-4">Margen Neto Histórico</h3>
          <div className="space-y-4">
            {recentAnalyses.map((analysis) => {
              const analysisKpis = analysis.result?.kpis || {}
              const margenNeto = analysisKpis.margen_neto || 0
              return (
                <div key={analysis.analysis_id} className="flex items-center justify-between">
                  <span className="text-sm text-neutral-600">{formatPeriod(analysis.period)}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-neutral-200 rounded-full overflow-hidden">
                      <div className="h-full bg-black" style={{ width: `${Math.min(margenNeto * 10, 100)}%` }} />
                    </div>
                    <span className="text-sm font-medium text-black">
                      {margenNeto ? `${margenNeto.toFixed(2)}%` : "N/A"}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* AI Summary */}
      {latestAnalysis.result?.summary && (
        <div className="rounded-2xl p-6 border border-neutral-200 bg-neutral-50">
          <h3 className="font-semibold text-black mb-3">Análisis Automático - IA</h3>
          <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-wrap">
            {latestAnalysis.result.summary}
          </p>
        </div>
      )}
    </div>
  )
}
