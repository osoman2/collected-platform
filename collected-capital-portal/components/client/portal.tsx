"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/context/auth-context"
import { RentabilityChart, LiquidityChart, IncomeChart } from "./kpi-charts"
import { AIChat } from "./ai-chat"
import { Footer } from "@/components/layout/footer"
import { getClientAnalyses, getClientDocuments, uploadFiles, performAnalysis, deleteDocument, deleteAnalysis } from "@/lib/api-client"

export default function ClientPortal() {
  const { logout, user, token } = useAuth()
  const [activeTab, setActiveTab] = useState("dashboard")
  const [analyses, setAnalyses] = useState<any[]>([])
  const [documents, setDocuments] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [selectedPeriod, setSelectedPeriod] = useState<string>("")
  const [selectedMonth, setSelectedMonth] = useState<string>("")
  const [selectedYear, setSelectedYear] = useState<string>("")
  const [notification, setNotification] = useState<{type: 'success' | 'error', message: string} | null>(null)

  // Get latest analysis data
  const latestAnalysis = analyses.length > 0 ? analyses[0] : null
  const latestData = latestAnalysis?.result?.key_metrics || {}

  // Load data on mount
  useEffect(() => {
    if (user?.id) {
      loadData()
    }
  }, [user?.id])

  const loadData = async () => {
    if (!user?.id) return

    setIsLoading(true)
    setError("")

    try {
      // Load analyses and documents in parallel
      const [analysesRes, documentsRes] = await Promise.all([
        getClientAnalyses(user.id),
        getClientDocuments(user.id)
      ])

      setAnalyses(analysesRes.analyses || [])
      setDocuments(documentsRes.documents || [])
    } catch (err: any) {
      setError(err.message || "Error al cargar datos")
      console.error("Error loading data:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileUpload = async (files: FileList) => {
    if (!user?.id) return

    const filesArray = Array.from(files)
    const fileNames = filesArray.map(f => f.name).join(", ")

    try {
      setIsLoading(true)
      setNotification(null)

      const response = await uploadFiles(filesArray, user.id)

      // Reload data after upload
      await loadData()

      // Show success notification
      setNotification({
        type: 'success',
        message: `${filesArray.length} archivo(s) subido(s) exitosamente`
      })

      // Clear notification after 5 seconds
      setTimeout(() => setNotification(null), 5000)
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || "Error al subir archivos"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerateAnalysis = async (period?: string) => {
    if (!user?.id || documents.length === 0) return

    try {
      setIsLoading(true)
      setNotification(null)

      // Get all document paths
      const documentPaths = documents.map(doc => doc.file_path)

      // Call analysis API
      const response = await performAnalysis({
        document_paths: documentPaths,
        client_id: user.id,
        analysis_type: "comprehensive",
        provider: "openai",
        period: period // Add period parameter
      })

      // Reload analyses
      await loadData()

      // Show success notification
      setNotification({
        type: 'success',
        message: `Análisis ${period ? `de ${period}` : ''} generado exitosamente`
      })

      // Switch to dashboard tab
      setActiveTab("dashboard")

      // Clear notification after 5 seconds
      setTimeout(() => setNotification(null), 5000)
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || "Error al generar análisis"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteDocument = async (documentId: string, fileName: string) => {
    if (!confirm(`¿Estás seguro de eliminar "${fileName}"?`)) return

    try {
      setIsLoading(true)
      setNotification(null)

      await deleteDocument(documentId)

      // Reload data
      await loadData()

      // Show success notification
      setNotification({
        type: 'success',
        message: 'Documento eliminado exitosamente'
      })

      setTimeout(() => setNotification(null), 5000)
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || "Error al eliminar documento"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteAnalysis = async (analysisId: string, period?: string) => {
    const periodText = period ? ` de ${new Date(period + "-01").toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}` : ''
    if (!confirm(`¿Estás seguro de eliminar el análisis${periodText}?`)) return

    try {
      setIsLoading(true)
      setNotification(null)

      await deleteAnalysis(analysisId)

      // Reload data
      await loadData()

      // Show success notification
      setNotification({
        type: 'success',
        message: 'Análisis eliminado exitosamente'
      })

      setTimeout(() => setNotification(null), 5000)
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: err.message || "Error al eliminar análisis"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleViewDocument = (documentId: string) => {
    // Open document in new tab
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    window.open(`${API_URL}/api/documents/view/${documentId}`, '_blank')
  }

  // Update period when month or year changes
  const handleMonthYearChange = (month: string, year: string) => {
    if (month && year) {
      const period = `${year}-${month.padStart(2, '0')}`
      setSelectedPeriod(period)
    } else {
      setSelectedPeriod("")
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Notification */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-top-2">
          <div className={`rounded-xl px-6 py-4 shadow-lg border ${
            notification.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}>
            <div className="flex items-center gap-3">
              <span className="text-xl">
                {notification.type === 'success' ? '✅' : '❌'}
              </span>
              <p className="font-medium">{notification.message}</p>
              <button
                onClick={() => setNotification(null)}
                className="ml-4 text-neutral-500 hover:text-neutral-700"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="border-b border-neutral-200 sticky top-0 z-50 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/isotipo.svg" alt="TRACE" className="w-6 h-6" />
            <h1 className="text-lg font-semibold text-black">Portal Financiero TRACE – powered by Collected Capital</h1>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-neutral-600">{user?.name}</span>
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8">
        {/* Navigation tabs */}
        <div className="flex gap-6 mb-8 border-b border-neutral-200">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "dashboard" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab("informes")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "informes" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Informes
          </button>
          <button
            onClick={() => setActiveTab("chat")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "chat" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Chat IA
          </button>
        </div>

        {/* Dashboard tab */}
        {activeTab === "dashboard" && (
          <div>
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-neutral-600">Cargando datos financieros...</p>
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-600">{error}</p>
                <button
                  onClick={loadData}
                  className="mt-4 px-4 py-2 bg-black text-white rounded-lg hover:bg-neutral-800"
                >
                  Reintentar
                </button>
              </div>
            ) : !latestAnalysis ? (
              <div className="text-center py-12">
                <p className="text-neutral-600 mb-4">No hay análisis disponibles</p>
                <p className="text-sm text-neutral-500 mb-6">Sube tus estados financieros para ver tus KPIs</p>
                <label className="inline-block px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 cursor-pointer">
                  Subir Documentos
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.xlsx,.xls,.png,.jpg,.jpeg"
                    onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-3xl font-semibold text-black">
                    KPIs Financieros
                  </h2>
                  <span className="text-sm text-neutral-600">
                    Análisis del {new Date(latestAnalysis.created_at).toLocaleDateString()}
                  </span>
                </div>

                {/* Summary */}
                {latestAnalysis.result?.summary && (
                  <div className="mb-8 p-6 rounded-2xl border border-neutral-200 bg-neutral-50">
                    <h3 className="font-semibold text-black mb-2">Resumen Ejecutivo</h3>
                    <p className="text-sm text-neutral-700">{latestAnalysis.result.summary}</p>
                  </div>
                )}

                {/* Key Metrics */}
                <div className="grid md:grid-cols-3 gap-4 mb-8">
                  {Object.entries(latestData).map(([key, value]: [string, any]) => {
                    // Format the value for display
                    let displayValue = value

                    if (typeof value === 'object' && value !== null) {
                      // If it's an object, format it nicely
                      displayValue = Object.entries(value)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(', ')
                    } else if (typeof value !== 'string') {
                      displayValue = String(value)
                    }

                    return (
                      <div key={key} className="rounded-2xl border border-neutral-200 p-6 hover:bg-neutral-50 transition-colors">
                        <p className="text-sm text-neutral-600 mb-1 capitalize">
                          {key.replace(/_/g, ' ')}
                        </p>
                        <p className="text-base font-semibold text-black whitespace-pre-wrap">
                          {displayValue}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {/* Insights & Recommendations */}
            {latestAnalysis && (
              <div className="space-y-6 mt-8">
                {/* Insights */}
                {latestAnalysis.result?.insights && latestAnalysis.result.insights.length > 0 && (
                  <div className="rounded-2xl border border-neutral-200 p-6">
                    <h3 className="font-semibold text-black mb-4">Insights Clave</h3>
                    <ul className="space-y-2">
                      {latestAnalysis.result.insights.map((insight: string, idx: number) => (
                        <li key={idx} className="text-sm text-neutral-700 flex items-start gap-2">
                          <span className="text-black">💡</span>
                          {insight}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recommendations */}
                {latestAnalysis.result?.recommendations && latestAnalysis.result.recommendations.length > 0 && (
                  <div className="rounded-2xl border border-neutral-200 p-6">
                    <h3 className="font-semibold text-black mb-4">Recomendaciones</h3>
                    <ul className="space-y-2">
                      {latestAnalysis.result.recommendations.map((rec: string, idx: number) => (
                        <li key={idx} className="text-sm text-neutral-700 flex items-start gap-2">
                          <span className="text-black">✓</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Risks */}
                {latestAnalysis.result?.risks && latestAnalysis.result.risks.length > 0 && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                    <h3 className="font-semibold text-red-900 mb-4">Riesgos Identificados</h3>
                    <ul className="space-y-2">
                      {latestAnalysis.result.risks.map((risk: string, idx: number) => (
                        <li key={idx} className="text-sm text-red-800 flex items-start gap-2">
                          <span className="text-red-900">⚠</span>
                          {risk}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Opportunities */}
                {latestAnalysis.result?.opportunities && latestAnalysis.result.opportunities.length > 0 && (
                  <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
                    <h3 className="font-semibold text-green-900 mb-4">Oportunidades</h3>
                    <ul className="space-y-2">
                      {latestAnalysis.result.opportunities.map((opp: string, idx: number) => (
                        <li key={idx} className="text-sm text-green-800 flex items-start gap-2">
                          <span className="text-green-900">🚀</span>
                          {opp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Informes tab */}
        {activeTab === "informes" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-semibold text-black">Documentos Subidos</h2>
              <label className="px-4 py-2 bg-black text-white rounded-lg hover:bg-neutral-800 cursor-pointer text-sm">
                Subir Nuevo
                <input
                  type="file"
                  multiple
                  accept=".pdf,.xlsx,.xls,.png,.jpg,.jpeg"
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                  className="hidden"
                />
              </label>
            </div>

            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-neutral-600">Cargando documentos...</p>
              </div>
            ) : documents.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-neutral-600">No hay documentos subidos</p>
              </div>
            ) : (
              <>
                {/* Generate Analysis Button */}
                <div className="mb-6 p-4 rounded-xl bg-neutral-50 border border-neutral-200">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <h3 className="font-semibold text-black mb-1">Generar Análisis Financiero</h3>
                      <p className="text-sm text-neutral-600 mb-3">
                        Analiza {documents.length} documento(s) con IA para obtener KPIs e insights
                      </p>

                      <div className="flex items-center gap-3">
                        <label className="text-sm font-medium text-neutral-700">Período:</label>

                        {/* Month Selector */}
                        <select
                          value={selectedMonth}
                          onChange={(e) => {
                            setSelectedMonth(e.target.value)
                            handleMonthYearChange(e.target.value, selectedYear)
                          }}
                          className="px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                        >
                          <option value="">Mes</option>
                          <option value="01">Enero</option>
                          <option value="02">Febrero</option>
                          <option value="03">Marzo</option>
                          <option value="04">Abril</option>
                          <option value="05">Mayo</option>
                          <option value="06">Junio</option>
                          <option value="07">Julio</option>
                          <option value="08">Agosto</option>
                          <option value="09">Septiembre</option>
                          <option value="10">Octubre</option>
                          <option value="11">Noviembre</option>
                          <option value="12">Diciembre</option>
                        </select>

                        {/* Year Selector */}
                        <select
                          value={selectedYear}
                          onChange={(e) => {
                            setSelectedYear(e.target.value)
                            handleMonthYearChange(selectedMonth, e.target.value)
                          }}
                          className="px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-black bg-white"
                        >
                          <option value="">Año</option>
                          <option value="2025">2025</option>
                          <option value="2024">2024</option>
                          <option value="2023">2023</option>
                          <option value="2022">2022</option>
                          <option value="2021">2021</option>
                        </select>

                        {selectedPeriod && (
                          <span className="text-sm text-neutral-600">
                            📅 {new Date(selectedPeriod + "-01").toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleGenerateAnalysis(selectedPeriod)}
                      disabled={isLoading || !selectedPeriod}
                      className="px-6 py-3 bg-black text-white rounded-lg hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium whitespace-nowrap"
                    >
                      {isLoading ? "Generando..." : "Generar Análisis"}
                    </button>
                  </div>
                </div>
                <div className="space-y-4">
                  {documents.map((doc: any) => (
                  <div
                    key={doc.document_id}
                    className="rounded-2xl border border-neutral-200 p-6 flex items-center justify-between hover:bg-neutral-50 transition-colors"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-black mb-1">{doc.original_name || doc.file_name}</h3>
                      <p className="text-sm text-neutral-600">
                        Subido el {new Date(doc.uploaded_at).toLocaleDateString()} • {(doc.file_size / 1024).toFixed(0)} KB
                      </p>
                      <p className="text-xs text-neutral-500 mt-1">ID: {doc.document_id}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleViewDocument(doc.document_id)}
                        className="px-4 py-2 text-sm rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
                      >
                        Ver
                      </button>
                      <button
                        onClick={() => handleDeleteDocument(doc.document_id, doc.original_name || doc.file_name)}
                        disabled={isLoading}
                        className="px-4 py-2 text-sm rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                  ))}
                </div>
              </>
            )}

            {/* Analyses History */}
            {analyses.length > 0 && (
              <div className="mt-12">
                <h3 className="text-2xl font-semibold text-black mb-6">Histórico de Análisis</h3>
                <div className="space-y-4">
                  {analyses.map((analysis: any) => (
                    <div
                      key={analysis.analysis_id}
                      className="rounded-2xl border border-neutral-200 p-6 hover:bg-neutral-50 transition-colors"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h4 className="font-semibold text-black mb-1">
                            Análisis {analysis.analysis_type}
                            {analysis.period && (
                              <span className="ml-2 text-sm font-normal text-neutral-600">
                                • {new Date(analysis.period + "-01").toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                              </span>
                            )}
                          </h4>
                          <p className="text-sm text-neutral-600">
                            Generado el {new Date(analysis.created_at).toLocaleDateString()} • {analysis.tokens_used} tokens
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs px-2 py-1 rounded bg-neutral-100 text-neutral-700">
                            {analysis.model}
                          </span>
                          <button
                            onClick={() => handleDeleteAnalysis(analysis.analysis_id, analysis.period)}
                            disabled={isLoading}
                            className="px-3 py-1 text-xs rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            title="Eliminar análisis"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                      {analysis.result?.summary && (
                        <p className="text-sm text-neutral-700 line-clamp-2">{analysis.result.summary}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chat tab */}
        {activeTab === "chat" && (
          <div className="max-w-4xl">
            <h2 className="text-3xl font-semibold text-black mb-6">Asistente Financiero TRACE</h2>
            <div className="rounded-2xl border border-neutral-200 overflow-hidden flex flex-col h-96 bg-white">
              <AIChat />
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}
