"use client"

import { useState, useEffect } from "react"
import { getClientAnalyses, deleteAnalysis } from "@/lib/api-client"

interface ReportHistoryProps {
  clientId: string
}

export function ReportHistory({ clientId }: ReportHistoryProps) {
  const [analyses, setAnalyses] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null)

  useEffect(() => {
    if (clientId) {
      loadAnalyses()
    }
  }, [clientId])

  const loadAnalyses = async () => {
    try {
      setIsLoading(true)
      const response = await getClientAnalyses(clientId)
      if (response.success) {
        setAnalyses(response.analyses)
      }
    } catch (error) {
      console.error("Error loading analyses:", error)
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

  const handleDelete = async (analysisId: string, period: string) => {
    const confirmed = window.confirm(
      `¿Estás seguro de que deseas eliminar el análisis de ${formatPeriod(period)}?\n\nEsta acción no se puede deshacer.`
    )

    if (!confirmed) return

    try {
      setDeletingId(analysisId)
      await deleteAnalysis(analysisId)

      setNotification({
        type: 'success',
        message: 'Análisis eliminado exitosamente'
      })

      // Reload analyses
      await loadAnalyses()

      // Clear notification after 3 seconds
      setTimeout(() => setNotification(null), 3000)
    } catch (error: any) {
      setNotification({
        type: 'error',
        message: error.message || 'Error al eliminar el análisis'
      })
      setTimeout(() => setNotification(null), 5000)
    } finally {
      setDeletingId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-12 bg-white text-center">
        <p className="text-neutral-600">Cargando informes...</p>
      </div>
    )
  }

  if (!clientId) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-12 bg-white text-center">
        <p className="text-neutral-600">Selecciona un cliente para ver su histórico</p>
      </div>
    )
  }

  if (analyses.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-12 bg-white text-center">
        <p className="text-neutral-600">No hay informes disponibles para este cliente</p>
      </div>
    )
  }

  return (
    <div>
      {/* Notification */}
      {notification && (
        <div className={`mb-4 p-4 rounded-xl ${
          notification.type === 'success'
            ? 'bg-green-50 text-green-800 border border-green-200'
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {notification.message}
        </div>
      )}

      <div className="rounded-2xl border border-neutral-200 overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full">
          <thead className="bg-neutral-50 border-b border-neutral-200">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">Periodo</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">Ingresos</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">Margen Neto</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">ROE</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">Ratio Corriente</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">Deuda/EBITDA</th>
              <th className="px-6 py-4 text-left text-sm font-semibold text-black">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {analyses.map((analysis) => {
              const kpis = analysis.result?.kpis || {}
              return (
                <tr key={analysis.analysis_id} className="hover:bg-neutral-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-black font-medium">
                    {formatPeriod(analysis.period)}
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-700">
                    {kpis.ingresos ? `S/${(kpis.ingresos / 1000000).toFixed(1)}M` : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-700">
                    {kpis.margen_neto ? `${kpis.margen_neto.toFixed(2)}%` : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-700">
                    {kpis.roe ? `${kpis.roe.toFixed(1)}%` : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-700">
                    {kpis.ratio_corriente ? `${kpis.ratio_corriente.toFixed(2)}x` : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm text-neutral-700">
                    {kpis.deuda_ebitda ? `${kpis.deuda_ebitda.toFixed(2)}x` : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    <div className="flex gap-2">
                      <button
                        className="px-3 py-1.5 text-sm rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
                        title="Descargar informe"
                      >
                        Descargar
                      </button>
                      <button
                        onClick={() => handleDelete(analysis.analysis_id, analysis.period)}
                        disabled={deletingId === analysis.analysis_id}
                        className="px-3 py-1.5 text-sm rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Eliminar análisis"
                      >
                        {deletingId === analysis.analysis_id ? 'Eliminando...' : 'Eliminar'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
    </div>
  )
}
