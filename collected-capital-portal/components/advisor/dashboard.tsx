"use client"

import { useState, useEffect, useRef } from "react"
import { useAuth } from "@/context/auth-context"
import { ReportHistory } from "./report-history"
import { AnalysisView } from "./analysis-view"
import { Footer } from "@/components/layout/footer"
import { getAllClients, uploadFiles, performAnalysis, getClientAnalyses, getClientDocuments, analyzeExistingDocument } from "@/lib/api-client"

interface Client {
  id: string
  name: string
  email: string
  company?: string
  created_at?: string
  hasMetrics?: boolean
}

interface Document {
  document_id: string
  original_name: string
  file_path: string
  file_size: number
  file_type: string
  uploaded_at: string
}

interface Notification {
  type: 'success' | 'error'
  message: string
}

export default function AdvisorDashboard() {
  const { logout, user } = useAuth()
  const [activeTab, setActiveTab] = useState("clientes")
  const [clients, setClients] = useState<Client[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [notification, setNotification] = useState<Notification | null>(null)

  // Form state
  const [selectedClientId, setSelectedClientId] = useState("")
  const [selectedMonth, setSelectedMonth] = useState("")  // Empty = auto-extract
  const [selectedYear, setSelectedYear] = useState("")    // Empty = auto-extract
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [notes, setNotes] = useState("")
  const [isDragging, setIsDragging] = useState(false)

  // For history and analysis views
  const [selectedClientForView, setSelectedClientForView] = useState<string>("")

  // For existing documents
  const [clientDocuments, setClientDocuments] = useState<Document[]>([])
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false)
  const [isAnalyzingDocument, setIsAnalyzingDocument] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Load clients on mount
  useEffect(() => {
    loadClients()
  }, [])

  // Set first client as default for views
  useEffect(() => {
    if (clients.length > 0 && !selectedClientForView) {
      setSelectedClientForView(clients[0].id)
    }
  }, [clients])

  const loadClients = async () => {
    try {
      const response = await getAllClients()
      if (response.success) {
        // Check which clients have metrics
        const clientsWithMetrics = await Promise.all(
          response.clients.map(async (client: Client) => {
            try {
              const analyses = await getClientAnalyses(client.id)
              const hasAdvisorReport = analyses.success &&
                analyses.analyses.some((a: any) => a.analysis_type === 'advisor_report')
              return { ...client, hasMetrics: hasAdvisorReport }
            } catch {
              return { ...client, hasMetrics: false }
            }
          })
        )
        setClients(clientsWithMetrics)
      }
    } catch (error: any) {
      console.error("Error loading clients:", error)
    }
  }

  const loadClientDocuments = async (clientId: string) => {
    try {
      setIsLoadingDocuments(true)
      const response = await getClientDocuments(clientId)
      if (response.success) {
        setClientDocuments(response.documents)
      }
    } catch (error: any) {
      console.error("Error loading documents:", error)
      setClientDocuments([])
    } finally {
      setIsLoadingDocuments(false)
    }
  }

  // Load documents when client is selected
  useEffect(() => {
    if (selectedClientId) {
      loadClientDocuments(selectedClientId)
    } else {
      setClientDocuments([])
    }
  }, [selectedClientId])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      setSelectedFile(files[0])
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      setSelectedFile(files[0])
    }
  }

  const handleAnalyzeExistingDocument = async (document: Document) => {
    if (!selectedClientId) {
      setNotification({
        type: 'error',
        message: 'Por favor selecciona un cliente'
      })
      setTimeout(() => setNotification(null), 5000)
      return
    }

    try {
      setIsAnalyzingDocument(true)
      setNotification(null)

      // Period is optional - if not selected, LLM will extract it from document
      let period: string | undefined = undefined
      if (selectedMonth && selectedYear) {
        const monthMap: { [key: string]: string } = {
          'Enero': '01', 'Febrero': '02', 'Marzo': '03', 'Abril': '04',
          'Mayo': '05', 'Junio': '06', 'Julio': '07', 'Agosto': '08',
          'Septiembre': '09', 'Octubre': '10', 'Noviembre': '11', 'Diciembre': '12'
        }
        period = `${selectedYear}-${monthMap[selectedMonth]}`
      }

      // Analyze existing document (period is optional)
      const analysisResponse = await analyzeExistingDocument(
        document.document_id,
        selectedClientId,
        'advisor_report',
        period
      )

      if (analysisResponse.success) {
        setNotification({
          type: 'success',
          message: 'Documento analizado exitosamente'
        })

        // Reload clients to update metrics status
        await loadClients()

        // Switch to analysis tab after 2 seconds
        setTimeout(() => {
          setActiveTab("analisis")
          setNotification(null)
        }, 2000)
      }
    } catch (error: any) {
      setNotification({
        type: 'error',
        message: error.message || 'Error al analizar el documento'
      })
    } finally {
      setIsAnalyzingDocument(false)
      setTimeout(() => setNotification(null), 5000)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedClientId) {
      setNotification({
        type: 'error',
        message: 'Por favor selecciona un cliente'
      })
      setTimeout(() => setNotification(null), 5000)
      return
    }

    if (!selectedFile) {
      setNotification({
        type: 'error',
        message: 'Por favor selecciona un archivo'
      })
      setTimeout(() => setNotification(null), 5000)
      return
    }

    try {
      setIsLoading(true)
      setNotification(null)

      // Upload file
      const uploadResponse = await uploadFiles([selectedFile], selectedClientId)

      if (!uploadResponse.success || uploadResponse.files.length === 0) {
        throw new Error('Error al subir el archivo')
      }

      const uploadedFile = uploadResponse.files[0]

      // Period is optional - if not selected, LLM will extract it from document
      let period: string | undefined = undefined
      if (selectedMonth && selectedYear) {
        const monthMap: { [key: string]: string } = {
          'Enero': '01', 'Febrero': '02', 'Marzo': '03', 'Abril': '04',
          'Mayo': '05', 'Junio': '06', 'Julio': '07', 'Agosto': '08',
          'Septiembre': '09', 'Octubre': '10', 'Noviembre': '11', 'Diciembre': '12'
        }
        period = `${selectedYear}-${monthMap[selectedMonth]}`
      }

      // Perform analysis with advisor_report type (period is optional)
      const analysisResponse = await performAnalysis({
        document_paths: [uploadedFile.file_path],
        client_id: selectedClientId,
        analysis_type: 'advisor_report',
        provider: 'openai',
        period: period
      })

      if (analysisResponse.success) {
        setNotification({
          type: 'success',
          message: 'Informe procesado exitosamente'
        })

        // Reload clients to update metrics status
        await loadClients()

        // Reset form
        setSelectedClientId("")
        setSelectedMonth("")  // Reset to auto-extract
        setSelectedYear("")   // Reset to auto-extract
        setSelectedFile(null)
        setNotes("")
        if (fileInputRef.current) {
          fileInputRef.current.value = ""
        }

        // Switch to analysis tab after 2 seconds
        setTimeout(() => {
          setActiveTab("analisis")
          setNotification(null)
        }, 2000)
      }
    } catch (error: any) {
      setNotification({
        type: 'error',
        message: error.message || 'Error al procesar el informe'
      })
    } finally {
      setIsLoading(false)
      setTimeout(() => setNotification(null), 5000)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-neutral-200 sticky top-0 z-50 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/isotipo.svg" alt="Collected Capital" className="w-6 h-6" />
            <h1 className="text-lg font-semibold text-black">Panel Collected Capital</h1>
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
        {/* Notification */}
        {notification && (
          <div className={`mb-6 p-4 rounded-xl ${
            notification.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}>
            <p className="text-sm font-medium">{notification.message}</p>
          </div>
        )}

        {/* Navigation tabs */}
        <div className="flex gap-6 mb-8 border-b border-neutral-200">
          <button
            onClick={() => setActiveTab("clientes")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "clientes" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Mis Clientes
          </button>
          <button
            onClick={() => setActiveTab("cargar")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "cargar" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Cargar Informe
          </button>
          <button
            onClick={() => setActiveTab("historico")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "historico" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Histórico
          </button>
          <button
            onClick={() => setActiveTab("analisis")}
            className={`pb-3 text-sm font-medium transition-colors ${
              activeTab === "analisis" ? "text-black border-b-2 border-black" : "text-neutral-600 hover:text-black"
            }`}
          >
            Análisis
          </button>
        </div>

        {/* Clientes tab */}
        {activeTab === "clientes" && (
          <div>
            <h2 className="text-3xl font-semibold text-black mb-6">Gestión de Clientes</h2>
            {clients.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-neutral-600">No hay clientes registrados</p>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-6">
                {clients.map((client) => (
                  <div
                    key={client.id}
                    className="rounded-2xl border border-neutral-200 p-6 hover:bg-neutral-50 transition-colors"
                  >
                    <h3 className="font-semibold text-black mb-2">{client.name}</h3>
                    <p className="text-sm text-neutral-600 mb-4">{client.email}</p>
                    {client.company && (
                      <p className="text-sm text-neutral-600 mb-4">Empresa: {client.company}</p>
                    )}
                    <div className="mb-4">
                      <p className="text-xs text-neutral-600 mb-1">Estado:</p>
                      <div className="flex gap-2">
                        <span className="inline-block px-3 py-1 rounded-lg text-xs font-medium bg-neutral-200 text-black">
                          Activo
                        </span>
                        {client.hasMetrics ? (
                          <span className="inline-block px-3 py-1 rounded-lg text-xs font-medium bg-green-100 text-green-800">
                            ✓ Métricas
                          </span>
                        ) : (
                          <span className="inline-block px-3 py-1 rounded-lg text-xs font-medium bg-yellow-100 text-yellow-800">
                            ⚠ Sin métricas
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedClientId(client.id)
                        setSelectedClientForView(client.id)
                        // If has metrics, go to analysis tab, otherwise go to upload tab
                        setActiveTab(client.hasMetrics ? "analisis" : "cargar")
                      }}
                      className="w-full px-4 py-2 text-sm rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
                    >
                      {client.hasMetrics ? "Ver métricas" : "Generar métricas"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Cargar informe tab */}
        {activeTab === "cargar" && (
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold text-black mb-6">Cargar nuevo informe financiero</h2>
            <div className="rounded-2xl border border-neutral-200 p-8 bg-white">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-black mb-2">Cliente</label>
                  <select
                    value={selectedClientId}
                    onChange={(e) => setSelectedClientId(e.target.value)}
                    className="w-full px-4 py-2.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                    disabled={isLoading}
                  >
                    <option value="">Selecciona un cliente</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black mb-2">
                    Período (Opcional)
                    <span className="text-xs text-neutral-600 ml-2 font-normal">
                      Si no se especifica, se extraerá automáticamente del documento
                    </span>
                  </label>
                  <div className="grid md:grid-cols-2 gap-4">
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="w-full px-4 py-2.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      disabled={isLoading}
                    >
                      <option value="">Mes (auto)</option>
                      <option>Enero</option>
                      <option>Febrero</option>
                      <option>Marzo</option>
                      <option>Abril</option>
                      <option>Mayo</option>
                      <option>Junio</option>
                      <option>Julio</option>
                      <option>Agosto</option>
                      <option>Septiembre</option>
                      <option>Octubre</option>
                      <option>Noviembre</option>
                      <option>Diciembre</option>
                    </select>
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="w-full px-4 py-2.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                      disabled={isLoading}
                    >
                      <option value="">Año (auto)</option>
                      <option>2025</option>
                      <option>2024</option>
                      <option>2023</option>
                    </select>
                  </div>
                </div>

                {/* Existing documents section */}
                {selectedClientId && clientDocuments.length > 0 && (
                  <div className="rounded-xl border border-neutral-200 p-4 bg-neutral-50">
                    <p className="text-sm font-medium text-black mb-3">
                      📄 Documentos disponibles del cliente:
                    </p>
                    {isLoadingDocuments ? (
                      <p className="text-sm text-neutral-600">Cargando documentos...</p>
                    ) : (
                      <div className="space-y-2">
                        {clientDocuments.map((doc) => (
                          <div
                            key={doc.document_id}
                            className="flex items-center justify-between p-3 bg-white rounded-lg border border-neutral-200"
                          >
                            <div className="flex-1">
                              <p className="text-sm font-medium text-black">{doc.original_name}</p>
                              <p className="text-xs text-neutral-600">
                                {(doc.file_size / 1024 / 1024).toFixed(2)} MB • {new Date(doc.uploaded_at).toLocaleDateString('es-ES')}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAnalyzeExistingDocument(doc)}
                              disabled={isAnalyzingDocument || isLoading}
                              className="px-3 py-1.5 text-sm rounded-lg bg-black text-white hover:bg-neutral-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {isAnalyzingDocument ? 'Analizando...' : 'Analizar'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-neutral-200"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-neutral-600">o sube un nuevo archivo</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-black mb-2">Archivo (PDF o Excel)</label>
                  <div
                    className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
                      isDragging
                        ? 'border-black bg-neutral-100'
                        : 'border-neutral-300 hover:bg-neutral-50'
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {selectedFile ? (
                      <div>
                        <p className="text-sm font-medium text-black mb-1">{selectedFile.name}</p>
                        <p className="text-xs text-neutral-600">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-neutral-600">
                        Arrastra tu archivo aquí o haz clic para seleccionar
                      </p>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.xlsx,.xls"
                    onChange={handleFileSelect}
                    className="hidden"
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black mb-2">Notas (opcional)</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full px-4 py-2.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                    rows={4}
                    placeholder="Añade notas sobre este informe..."
                    disabled={isLoading}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-black text-white py-2.5 rounded-xl font-medium text-sm hover:bg-neutral-900 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? 'Procesando...' : 'Procesar informe'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Histórico tab */}
        {activeTab === "historico" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-semibold text-black">Histórico de Informes</h2>
              {clients.length > 0 && (
                <select
                  value={selectedClientForView}
                  onChange={(e) => setSelectedClientForView(e.target.value)}
                  className="px-4 py-2 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <ReportHistory clientId={selectedClientForView} />
          </div>
        )}

        {/* Análisis tab */}
        {activeTab === "analisis" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-semibold text-black">Análisis Financiero</h2>
              {clients.length > 0 && (
                <select
                  value={selectedClientForView}
                  onChange={(e) => setSelectedClientForView(e.target.value)}
                  className="px-4 py-2 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                >
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <AnalysisView clientId={selectedClientForView} />
          </div>
        )}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}
