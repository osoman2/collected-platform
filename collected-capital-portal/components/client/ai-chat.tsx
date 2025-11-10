"use client"

import { useState, useRef, useEffect } from "react"
import { useAuth } from "@/context/auth-context"
import { sendChatMessage, getChatHistory, getClientConversations, getClientDocuments } from "@/lib/api-client"

interface Message {
  id: string
  type: "user" | "assistant"
  content: string
}

interface Document {
  document_id: string
  original_name: string
  file_name: string
  file_path: string
  file_size: number
  file_type: string
  uploaded_at: string
}

const suggestedQuestions = [
  "¿Cuál fue mi rentabilidad neta en el último análisis?",
  "¿Cuáles son los principales riesgos identificados?",
  "¿Qué recomendaciones tienes para mejorar mi liquidez?",
  "Resume los insights clave de mi análisis financiero",
]

export function AIChat() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      type: "assistant",
      content: "Hola, soy tu asistente financiero con IA. Puedo ayudarte a analizar tus documentos financieros. ¿Qué deseas saber?",
    },
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [error, setError] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Document selection
  const [documents, setDocuments] = useState<Document[]>([])
  const [selectedDocuments, setSelectedDocuments] = useState<Set<string>>(new Set())
  const [showDocumentSelector, setShowDocumentSelector] = useState(false)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load documents on mount
  useEffect(() => {
    const loadDocuments = async () => {
      if (!user?.id) return

      try {
        const response = await getClientDocuments(user.id)
        const docs = response.documents || []
        setDocuments(docs)

        // Select all documents by default
        const allDocIds = new Set(docs.map((doc: Document) => doc.document_id))
        setSelectedDocuments(allDocIds)
      } catch (err) {
        console.error("Error loading documents:", err)
      }
    }

    loadDocuments()
  }, [user?.id])

  const toggleDocumentSelection = (docId: string) => {
    setSelectedDocuments(prev => {
      const newSet = new Set(prev)
      if (newSet.has(docId)) {
        newSet.delete(docId)
      } else {
        newSet.add(docId)
      }
      return newSet
    })
  }

  const selectAllDocuments = () => {
    const allDocIds = new Set(documents.map(doc => doc.document_id))
    setSelectedDocuments(allDocIds)
  }

  const deselectAllDocuments = () => {
    setSelectedDocuments(new Set())
  }

  const resetConversation = () => {
    setMessages([
      {
        id: "1",
        type: "assistant",
        content: "Hola, soy tu asistente financiero con IA. Puedo ayudarte a analizar tus documentos financieros. ¿Qué deseas saber?",
      },
    ])
    setConversationId(null)
    setInput("")
    setError("")
  }

  const handleSuggestedQuestion = (question: string) => {
    handleSendMessage(question)
  }

  const handleSendMessage = async (messageText?: string) => {
    const text = messageText || input
    if (!text.trim() || !user?.id) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: text,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setError("")

    try {
      // Get selected document paths
      const selectedDocPaths = documents
        .filter(doc => selectedDocuments.has(doc.document_id))
        .map(doc => doc.file_path)

      // Call backend API
      const response = await sendChatMessage({
        message: text,
        client_id: user.id,
        conversation_id: conversationId || undefined,
        document_paths: selectedDocPaths.length > 0 ? selectedDocPaths : undefined,
        provider: "openai", // Use OpenAI for multimodal support
      })

      console.log("Chat response:", response)

      // Update conversation ID
      if (!conversationId) {
        setConversationId(response.conversation_id)
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: response.response || "Sin respuesta",
      }

      console.log("Assistant message:", assistantMessage)

      setMessages((prev) => [...prev, assistantMessage])
    } catch (err: any) {
      setError(err.message || "Error al enviar mensaje")

      // Show error message in chat
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: "Lo siento, hubo un error al procesar tu mensaje. Por favor, intenta de nuevo.",
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Document Selector */}
      {documents.length > 0 && (
        <div className="border-b border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center justify-between mb-2">
            <button
              onClick={() => setShowDocumentSelector(!showDocumentSelector)}
              className="flex items-center gap-2 text-sm font-medium text-neutral-700 hover:text-black transition-colors"
            >
              <span>📄 Documentos ({selectedDocuments.size}/{documents.length})</span>
              <span className="text-xs">{showDocumentSelector ? "▼" : "▶"}</span>
            </button>
            {conversationId && (
              <button
                onClick={resetConversation}
                className="text-xs px-3 py-1 rounded-lg border border-neutral-300 hover:bg-white transition-colors text-neutral-600"
              >
                Nueva conversación
              </button>
            )}
          </div>

          {showDocumentSelector && (
            <div className="mt-3 space-y-2">
              <div className="flex gap-2 mb-3">
                <button
                  onClick={selectAllDocuments}
                  className="text-xs px-3 py-1 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 transition-colors"
                >
                  Seleccionar todos
                </button>
                <button
                  onClick={deselectAllDocuments}
                  className="text-xs px-3 py-1 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 transition-colors"
                >
                  Deseleccionar todos
                </button>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1">
                {documents.map((doc) => (
                  <label
                    key={doc.document_id}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-white transition-colors cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDocuments.has(doc.document_id)}
                      onChange={() => toggleDocumentSelection(doc.document_id)}
                      className="w-4 h-4 rounded border-neutral-300 text-black focus:ring-black"
                    />
                    <span className="text-sm text-neutral-700 flex-1 truncate">
                      {doc.original_name || doc.file_name}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {(doc.file_size / 1024).toFixed(0)} KB
                    </span>
                  </label>
                ))}
              </div>

              {selectedDocuments.size === 0 && (
                <p className="text-xs text-amber-600 mt-2">
                  ⚠️ No hay documentos seleccionados. El chat responderá sin contexto de documentos.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className={`flex ${message.type === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-xs lg:max-w-2xl px-4 py-3 rounded-lg ${
                message.type === "user"
                  ? "bg-black text-white rounded-br-none"
                  : "bg-neutral-100 text-black rounded-bl-none border border-neutral-200"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-neutral-100 text-black rounded-lg rounded-bl-none border border-neutral-200 px-4 py-3">
              <div className="flex gap-2">
                <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce delay-100" />
                <div className="w-2 h-2 bg-neutral-400 rounded-full animate-bounce delay-200" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested questions */}
      {messages.length === 1 && (
        <div className="px-6 pb-4">
          <p className="text-xs text-neutral-600 mb-3 font-medium">Preguntas sugeridas:</p>
          <div className="grid grid-cols-1 gap-2">
            {suggestedQuestions.map((question, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestedQuestion(question)}
                className="text-left text-sm px-3 py-2 bg-neutral-50 border border-neutral-200 rounded-lg hover:bg-neutral-100 transition-colors text-neutral-700"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input area */}
      <div className="border-t border-neutral-200 p-4 bg-white">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            placeholder="Haz una pregunta sobre tus finanzas…"
            className="flex-1 px-4 py-2.5 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent text-sm"
          />
          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || isLoading}
            className="bg-black hover:bg-neutral-900 text-white px-3 py-2.5 rounded-lg transition-colors disabled:opacity-50"
          >
            Enviar
          </button>
        </div>
      </div>
    </div>
  )
}
