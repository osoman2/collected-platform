# 🚀 Guía de Integración Frontend-Backend

## ✅ Cambios Implementados

### 1. **Sistema de Autenticación** ✅

#### Backend
- ✅ Nuevo endpoint `/api/auth/login` - Login con email/password
- ✅ Nuevo endpoint `/api/auth/register` - Registro automático
- ✅ Nuevo endpoint `/api/auth/me` - Obtener usuario actual
- ✅ Script `backend/scripts/init_users.py` para crear usuarios demo

#### Frontend
- ✅ Login integrado con backend (sin tabs manuales)
- ✅ Rol determinado automáticamente por el backend
- ✅ Persistencia en localStorage
- ✅ Manejo de errores de autenticación

**Usuarios Demo:**
- **Asesora**: `asesora@collected.capital` / `demo1234` → rol: `advisor`
- **Cliente**: `cliente@trace.com` / `demo1234` → rol: `client`

---

### 2. **Portal de Cliente** ✅

#### Integración con Backend
- ✅ Carga análisis financieros desde `/api/analysis/client/{client_id}`
- ✅ Carga documentos desde `/api/documents/{client_id}`
- ✅ Upload de archivos a `/api/upload`
- ✅ Muestra KPIs extraídos por IA del análisis
- ✅ Muestra resumen ejecutivo, insights, recomendaciones, riesgos y oportunidades
- ✅ Histórico de análisis

#### Características
- **Dashboard**: Muestra KPIs del último análisis
- **Documentos**: Lista de archivos subidos + histórico de análisis
- **Chat IA**: Integrado con backend (ver abajo)

---

### 3. **Chat IA** ✅

#### Integración con Backend
- ✅ Envía mensajes a `/api/chat`
- ✅ Mantiene conversación con `conversation_id`
- ✅ Usa OpenAI GPT-4 Omni con soporte multimodal
- ✅ Manejo de errores

#### Características
- Respuestas reales de IA basadas en documentos subidos
- Contexto de conversación mantenido
- Preguntas sugeridas actualizadas

---

### 4. **API Client** ✅

Nuevas funciones agregadas en `lib/api-client.ts`:
- ✅ `login(email, password)` - Autenticación
- ✅ `register(email, password)` - Registro
- ✅ `getCurrentUser(token)` - Info del usuario

---

## 🧪 Cómo Probar

### 1. Iniciar Backend

```bash
cd backend

# Activar entorno virtual
conda activate financial_bot  # o tu entorno

# Inicializar usuarios demo (solo primera vez)
python scripts/init_users.py

# Iniciar servidor
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Verificar:**
- Backend corriendo en http://localhost:8000
- Swagger docs en http://localhost:8000/docs
- Health check: http://localhost:8000/health

---

### 2. Iniciar Frontend

```bash
# En la raíz del proyecto
npm run dev
```

**Verificar:**
- Frontend corriendo en http://localhost:3000

---

### 3. Probar Flujo Completo

#### A. Login
1. Ve a http://localhost:3000
2. Ingresa: `cliente@trace.com` / `demo1234`
3. ✅ Deberías ver el **Portal de Cliente**

#### B. Subir Documentos
1. En el portal, ve a la tab **"Informes"**
2. Click en **"Subir Nuevo"**
3. Selecciona archivos financieros (Excel, PDF, imágenes)
4. ✅ Los archivos se suben al backend

#### C. Generar Análisis
**Opción 1: Desde Swagger UI**
1. Ve a http://localhost:8000/docs
2. Busca `POST /api/analysis`
3. Click en "Try it out"
4. Ingresa:
   ```json
   {
     "document_paths": ["/path/to/uploaded/file.xlsx"],
     "client_id": "client-001",
     "analysis_type": "comprehensive",
     "provider": "openai"
   }
   ```
5. Click "Execute"
6. ✅ El análisis se genera y guarda en MongoDB

**Opción 2: Crear endpoint en frontend** (pendiente)
- Agregar botón "Analizar Documentos" en el portal
- Llamar a `performAnalysis()` desde `api-client.ts`

#### D. Ver Dashboard con KPIs
1. Refresca el portal de cliente
2. Ve a la tab **"Dashboard"**
3. ✅ Deberías ver:
   - Resumen ejecutivo
   - KPIs extraídos por IA
   - Insights clave
   - Recomendaciones
   - Riesgos
   - Oportunidades

#### E. Usar Chat IA
1. Ve a la tab **"Chat IA"**
2. Escribe: "¿Cuáles son los principales riesgos identificados?"
3. ✅ La IA responde basándose en los documentos analizados

#### F. Probar como Asesora
1. Logout
2. Login con: `asesora@collected.capital` / `demo1234`
3. ✅ Deberías ver el **Dashboard de Asesora**

---

## 📋 Pendientes

### Frontend
- [ ] Integrar dashboard de asesora con backend
- [ ] Agregar botón "Analizar Documentos" en portal de cliente
- [ ] Mejorar UI de carga/loading states
- [ ] Agregar paginación para documentos/análisis
- [ ] Implementar búsqueda/filtros

### Backend
- [ ] Agregar autenticación JWT real (actualmente usa client_id como token)
- [ ] Implementar password hashing (bcrypt/passlib)
- [ ] Agregar rate limiting
- [ ] Mejorar extracción de KPIs de documentos Excel
- [ ] Agregar endpoint para trigger análisis desde frontend

### Data Mockeada
- [ ] Remover `lib/financial-data.ts` cuando todo esté integrado
- [ ] Remover gráficos mockeados (RentabilityChart, etc.) o integrarlos con datos reales

---

## 🔧 Troubleshooting

### Error: "No hay análisis disponibles"
**Causa**: No se han generado análisis para el cliente.
**Solución**: 
1. Sube documentos financieros
2. Genera análisis usando Swagger UI o crea el endpoint en frontend

### Error: "Failed to fetch"
**Causa**: Backend no está corriendo o CORS mal configurado.
**Solución**:
1. Verifica que el backend esté en http://localhost:8000
2. Verifica CORS en `backend/app/main.py`

### Error: "Invalid email or password"
**Causa**: Usuario no existe en MongoDB.
**Solución**:
1. Ejecuta `python backend/scripts/init_users.py`
2. O usa el endpoint `/api/auth/register` para crear usuario

---

## 📊 Estructura de Datos

### Análisis (Analysis)
```json
{
  "analysis_id": "uuid",
  "client_id": "client-001",
  "document_paths": ["/uploads/file.xlsx"],
  "analysis_type": "comprehensive",
  "result": {
    "summary": "Resumen ejecutivo...",
    "key_metrics": {
      "revenue": "S/26.6M",
      "profitability": "ROE 64.1%",
      "liquidity": "Ratio Corriente 1.11x"
    },
    "insights": ["insight 1", "insight 2"],
    "recommendations": ["rec 1", "rec 2"],
    "risks": ["risk 1", "risk 2"],
    "opportunities": ["opp 1", "opp 2"]
  },
  "tokens_used": 1500,
  "model": "gpt-4o",
  "provider": "openai",
  "created_at": "2025-11-03T..."
}
```

### Documento (Document)
```json
{
  "document_id": "uuid",
  "client_id": "client-001",
  "filename": "estados_financieros.xlsx",
  "file_path": "/uploads/client-001/estados_financieros.xlsx",
  "file_size": 524288,
  "file_type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "uploaded_at": "2025-11-03T..."
}
```

---

## 🎯 Próximos Pasos

1. **Probar el flujo completo** siguiendo la guía de arriba
2. **Subir documentos financieros reales** (Excel con estados financieros)
3. **Generar análisis** y verificar que la IA extrae KPIs correctamente
4. **Iterar en el prompt** de análisis si los KPIs no son los esperados
5. **Integrar dashboard de asesora** para ver todos los clientes
6. **Remover data mockeada** cuando todo funcione

---

## 💡 Notas Importantes

- **La IA extrae KPIs automáticamente** de los documentos subidos
- **No hay estructura fija** de KPIs - depende de lo que la IA encuentre
- **Para KPIs consistentes**, considera agregar un prompt más específico o validación
- **El chat IA tiene contexto** de los documentos analizados
- **Los análisis se guardan** en MongoDB para histórico

---

¿Preguntas? ¡Prueba el sistema y avísame si encuentras algún problema! 🚀

