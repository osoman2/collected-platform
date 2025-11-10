/**
 * API Client for FastAPI Backend
 * 
 * This file contains all the functions to interact with the FastAPI backend.
 * Make sure to set NEXT_PUBLIC_API_URL in .env.local
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// Types

// Authentication
export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  success: boolean
  user: {
    id: string
    name: string
    email: string
    company?: string
  }
  role: 'advisor' | 'client'
  token: string
}

export interface ChatRequest {
  message: string
  client_id: string
  conversation_id?: string
  document_paths?: string[]
  provider?: 'openai' | 'groq'
  model?: string
}

export interface ChatResponse {
  success: boolean
  response: string
  conversation_id: string
  tokens_used: number
  model: string
}

export interface AnalysisRequest {
  document_paths: string[]
  client_id: string
  analysis_type?: 'comprehensive' | 'financial' | 'comparative' | 'trends'
  provider?: 'openai' | 'groq'
}

export interface AnalysisResponse {
  success: boolean
  analysis_id: string
  analysis: any
  tokens_used: number
  model: string
}

export interface UploadResponse {
  success: boolean
  files: Array<{
    document_id: string
    filename: string
    file_path: string
    file_size: number
    file_type: string
  }>
  message: string
}

// API Functions

// ==================== AUTHENTICATION ====================

/**
 * Login with email and password
 */
export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Login failed')
  }

  return response.json()
}

/**
 * Register a new user
 */
export async function register(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_URL}/api/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Registration failed')
  }

  return response.json()
}

/**
 * Get current user info
 */
export async function getCurrentUser(token: string) {
  const response = await fetch(`${API_URL}/api/auth/me?token=${token}`)

  if (!response.ok) {
    throw new Error('Failed to get user info')
  }

  return response.json()
}

/**
 * Get all clients (for advisors)
 */
export async function getAllClients(limit: number = 100) {
  const response = await fetch(`${API_URL}/api/auth/clients?limit=${limit}`)

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to get clients')
  }

  return response.json()
}

// ==================== FILE UPLOAD ====================

/**
 * Upload files to the backend
 */
export async function uploadFiles(files: File[], clientId: string): Promise<UploadResponse> {
  const formData = new FormData()
  
  files.forEach(file => {
    formData.append('files', file)
  })
  formData.append('client_id', clientId)

  const response = await fetch(`${API_URL}/api/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Upload failed')
  }

  return response.json()
}

/**
 * Get documents for a client
 */
export async function getClientDocuments(clientId: string) {
  const response = await fetch(`${API_URL}/api/documents/${clientId}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch documents')
  }

  return response.json()
}

/**
 * Delete a document
 */
export async function deleteDocument(documentId: string) {
  const response = await fetch(`${API_URL}/api/documents/${documentId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error('Failed to delete document')
  }

  return response.json()
}

/**
 * Send a chat message
 */
export async function sendChatMessage(request: ChatRequest): Promise<ChatResponse> {
  const response = await fetch(`${API_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Chat request failed')
  }

  return response.json()
}

/**
 * Get chat history for a conversation
 */
export async function getChatHistory(conversationId: string) {
  const response = await fetch(`${API_URL}/api/chat/history/${conversationId}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch chat history')
  }

  return response.json()
}

/**
 * Get all conversations for a client
 */
export async function getClientConversations(clientId: string) {
  const response = await fetch(`${API_URL}/api/chat/conversations/${clientId}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch conversations')
  }

  return response.json()
}

/**
 * Stream chat response (Server-Sent Events)
 */
export async function streamChatMessage(
  request: ChatRequest,
  onChunk: (chunk: string) => void,
  onComplete: () => void,
  onError: (error: Error) => void
) {
  const params = new URLSearchParams({
    message: request.message,
    client_id: request.client_id,
    provider: request.provider || 'openai',
  })

  if (request.conversation_id) {
    params.append('conversation_id', request.conversation_id)
  }

  if (request.document_paths && request.document_paths.length > 0) {
    params.append('document_paths', request.document_paths.join(','))
  }

  try {
    const response = await fetch(`${API_URL}/api/chat/stream?${params.toString()}`)

    if (!response.ok) {
      throw new Error('Stream request failed')
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    if (!reader) {
      throw new Error('No reader available')
    }

    while (true) {
      const { done, value } = await reader.read()
      
      if (done) {
        onComplete()
        break
      }

      const chunk = decoder.decode(value)
      const lines = chunk.split('\n')

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6)
          if (data === '[DONE]') {
            onComplete()
            return
          }
          onChunk(data)
        }
      }
    }
  } catch (error) {
    onError(error as Error)
  }
}

/**
 * Perform financial analysis
 */
export async function performAnalysis(request: AnalysisRequest): Promise<AnalysisResponse> {
  const response = await fetch(`${API_URL}/api/analysis`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Analysis request failed')
  }

  return response.json()
}

/**
 * Get analysis by ID
 */
export async function getAnalysis(analysisId: string) {
  const response = await fetch(`${API_URL}/api/analysis/${analysisId}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch analysis')
  }

  return response.json()
}

/**
 * Get all analyses for a client
 */
export async function getClientAnalyses(clientId: string) {
  const response = await fetch(`${API_URL}/api/analysis/client/${clientId}`)
  
  if (!response.ok) {
    throw new Error('Failed to fetch analyses')
  }

  return response.json()
}

/**
 * Delete an analysis
 */
export async function deleteAnalysis(analysisId: string) {
  const response = await fetch(`${API_URL}/api/analysis/${analysisId}`, {
    method: 'DELETE',
  })

  if (!response.ok) {
    throw new Error('Failed to delete analysis')
  }

  return response.json()
}

/**
 * Analyze an existing document without re-uploading
 */
export async function analyzeExistingDocument(
  documentId: string,
  clientId: string,
  analysisType: string = 'advisor_report',
  period?: string
): Promise<AnalysisResponse> {
  const response = await fetch(`${API_URL}/api/analysis/from-document`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      document_id: documentId,
      client_id: clientId,
      analysis_type: analysisType,
      period: period,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to analyze document')
  }

  return response.json()
}

/**
 * Health check
 */
export async function healthCheck() {
  const response = await fetch(`${API_URL}/health`)

  if (!response.ok) {
    throw new Error('Health check failed')
  }

  return response.json()
}

