"""
Financial analysis service with multimodal support
"""
import json
from typing import List, Dict, Optional
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage

from app.config import settings
from app.utils.token_counter import TokenCounter
from app.utils.file_handler import FileHandler


class AnalysisService:
    """Financial analysis service"""
    
    def __init__(self, provider: str = "openai"):
        """Initialize analysis service"""
        self.provider = provider
        self.token_counter = TokenCounter()
        
        if provider == "openai":
            self.model = settings.openai_model

            # Initialize LLM - gpt-5 models ONLY support temperature=1 (default)
            if "gpt-5" in self.model.lower():
                # For gpt-5: MUST use temperature=1 (the only supported value)
                self.llm = ChatOpenAI(
                    model=self.model,
                    api_key=settings.openai_api_key,
                    temperature=1,  # GPT-5 only accepts temperature=1
                )
            else:
                # For other models: use custom temperature
                self.llm = ChatOpenAI(
                    model=self.model,
                    api_key=settings.openai_api_key,
                    temperature=0.3,
                )

            # Test initialization
            print(f"✅ AnalysisService initialized with model: {self.model} (temperature: {self.llm.temperature})")
        else:
            raise ValueError("Multimodal analysis only supported with OpenAI")
    
    async def analyze_documents(
        self,
        document_paths: List[str],
        client_id: str,
        analysis_type: str = "comprehensive",
        period: Optional[str] = None,
    ) -> Dict:
        """Analyze financial documents with multimodal support"""

        # Build analysis prompt
        system_prompt = self._build_analysis_prompt(analysis_type, period)
        
        # Build multimodal content
        content = [{"type": "text", "text": system_prompt}]

        # Add all images and PDFs
        for doc_path in document_paths:
            # Handle images
            if FileHandler.is_image(doc_path):
                try:
                    data_url = FileHandler.read_image_as_base64(doc_path)
                    content.append({
                        "type": "image_url",
                        "image_url": {"url": data_url}
                    })
                except Exception as e:
                    print(f"Error reading image {doc_path}: {e}")

            # Handle PDFs - convert each page to image
            elif FileHandler.is_pdf(doc_path):
                try:
                    print(f"Converting PDF to images: {doc_path}")
                    pdf_images = FileHandler.convert_pdf_to_images(doc_path, max_pages=10)

                    for idx, data_url in enumerate(pdf_images):
                        content.append({
                            "type": "image_url",
                            "image_url": {"url": data_url}
                        })

                    print(f"Added {len(pdf_images)} pages from PDF")
                except Exception as e:
                    print(f"Error converting PDF {doc_path}: {e}")
        
        # Generate analysis
        messages = [HumanMessage(content=content)]
        response = await self.llm.ainvoke(messages)
        analysis_text = response.content
        
        # Parse structured response
        result = self._parse_analysis_response(analysis_text)
        
        # Estimate tokens
        tokens_used = self.token_counter.estimate_tokens(analysis_text)
        
        return {
            "result": result,
            "tokens_used": tokens_used,
            "model": self.model,
            "provider": self.provider,
        }
    
    def _build_analysis_prompt(self, analysis_type: str, period: Optional[str] = None) -> str:
        """Build analysis prompt based on type"""

        period_text = ""
        if period:
            # Convert YYYY-MM to readable format in Spanish
            try:
                from datetime import datetime
                # Spanish month names
                months_es = {
                    1: "enero", 2: "febrero", 3: "marzo", 4: "abril",
                    5: "mayo", 6: "junio", 7: "julio", 8: "agosto",
                    9: "septiembre", 10: "octubre", 11: "noviembre", 12: "diciembre"
                }
                date_obj = datetime.strptime(period + "-01", "%Y-%m-%d")
                month_name = f"{months_es[date_obj.month]} de {date_obj.year}"
                period_text = f"\n\n**IMPORTANTE: Este análisis es específicamente para el período de {month_name}. Enfócate SOLO en datos de este mes/período específico. No proporciones cifras consolidadas o acumuladas del año a menos que estén explícitamente presentes en los documentos para este período.**"
            except:
                period_text = f"\n\n**IMPORTANTE: Este análisis es para el período: {period}. Enfócate solo en este período específico.**"

        base_prompt = f"""Eres un analista financiero experto especializado en análisis integral de documentos financieros.
Tu tarea es proporcionar información detallada y accionable basada en los documentos financieros proporcionados.{period_text}"""
        
        type_prompts = {
            "comprehensive": """
Proporciona un análisis financiero integral que incluya:
1. Resumen Ejecutivo
2. Métricas Financieras Clave (ingresos, rentabilidad, liquidez, solvencia)
3. Insights y Tendencias
4. Recomendaciones Estratégicas
5. Evaluación de Riesgos
6. Oportunidades de Crecimiento

**IMPORTANTE: Extrae automáticamente el período/fecha del documento financiero (mes y año). Busca en el encabezado, título o cualquier referencia temporal en el documento.**

Formatea tu respuesta como JSON con la siguiente estructura:
{
  "summary": "Resumen ejecutivo...",
  "period": "2025-07",
  "key_metrics": {
    "ingresos": "S/ 26.64M (Jul-25)",
    "rentabilidad": "Margen bruto: 9.6%, EBITDA: -5.8%, Margen neto: -14.1%",
    "liquidez": "Ratio corriente: 1.1x, Ratio rápido: 0.94x, Capital de trabajo: S/ 2.2M",
    "solvencia": "Deuda/patrimonio: 8.04x, Cobertura de intereses: 2.04x"
  },
  "insights": ["insight 1", "insight 2", ...],
  "recommendations": ["recomendación 1", "recomendación 2", ...],
  "risks": ["riesgo 1", "riesgo 2", ...],
  "opportunities": ["oportunidad 1", "oportunidad 2", ...]
}

IMPORTANTE:
- El campo "period" debe extraerse automáticamente del documento (formato: "YYYY-MM", ejemplo: "2025-07")
- Busca la fecha en el título, encabezado o cualquier referencia temporal del documento
- Si encuentras "Julio 2025", "Jul-25", "07/2025", etc., conviértelo a "2025-07"
- Si no encuentras una fecha clara, usa null
- Los valores de key_metrics deben ser STRINGS, no objetos JSON anidados
- Formatea los números con símbolos de moneda y unidades (ej: "S/ 26.64M", "9.6%", "1.1x")
- Mantén cada valor de métrica conciso y legible
- NO uses objetos JSON anidados en los valores de key_metrics
- Responde TODO en español""",
            
            "financial": """
Focus on financial metrics and ratios:
1. Revenue Analysis
2. Profitability Ratios (ROE, ROA, Profit Margins)
3. Liquidity Ratios (Current Ratio, Quick Ratio)
4. Solvency Ratios (Debt-to-Equity, Interest Coverage)
5. Efficiency Ratios (Asset Turnover, Inventory Turnover)

Provide specific numbers and calculations where possible.
Format as JSON with the same structure.""",
            
            "comparative": """
Compare financial performance across different periods or entities:
1. Period-over-period changes
2. Trend analysis
3. Performance benchmarks
4. Variance analysis
5. Growth rates

Format as JSON with the same structure.""",
            
            "trends": """
Analyze trends and patterns:
1. Historical trends
2. Seasonal patterns
3. Growth trajectories
4. Market positioning
5. Future projections

Format as JSON with the same structure.""",

            "advisor_report": """
Eres un analista financiero experto que extrae KPIs estructurados de estados financieros para asesoras financieras.

Tu tarea es extraer los siguientes KPIs de los documentos financieros proporcionados y devolver un JSON estructurado:

**KPIs a extraer:**
1. **ingresos**: Ingresos totales o ventas (en número, ej: 26640000 para S/ 26.64M)
2. **margen_neto**: Margen neto en porcentaje (en número, ej: -14.1 para -14.1%)
3. **roe**: Return on Equity en porcentaje (en número, ej: 64.1 para 64.1%)
4. **ratio_corriente**: Ratio corriente o liquidez corriente (en número, ej: 1.1 para 1.1x)
5. **deuda_ebitda**: Deuda/EBITDA (en número, ej: 8.04 para 8.04x)
6. **liquidez**: Ratio de liquidez o quick ratio (en número, ej: 0.94 para 0.94x)
7. **margen_bruto**: Margen bruto en porcentaje (opcional)
8. **ebitda**: EBITDA en número (opcional)
9. **deuda_patrimonio**: Deuda/Patrimonio (opcional)
10. **activo_corriente**: Activo corriente (opcional)
11. **pasivo_corriente**: Pasivo corriente (opcional)

**IMPORTANTE: Extrae automáticamente el período/fecha del documento financiero (mes y año). Busca en el encabezado, título o cualquier referencia temporal en el documento.**

**Formato de respuesta (JSON):**
{
  "summary": "Resumen ejecutivo de 2-3 párrafos sobre la situación financiera de la empresa, destacando los principales hallazgos, fortalezas y áreas de atención.",
  "period": "2025-07",
  "kpis": {
    "ingresos": 26640000,
    "margen_neto": -14.1,
    "roe": 64.1,
    "ratio_corriente": 1.1,
    "deuda_ebitda": 8.04,
    "liquidez": 0.94,
    "margen_bruto": 9.6,
    "ebitda": -1540000,
    "deuda_patrimonio": 8.04,
    "activo_corriente": 45200000,
    "pasivo_corriente": 43000000
  },
  "insights": [
    "Insight 1: Descripción del hallazgo clave",
    "Insight 2: Otro hallazgo importante",
    "Insight 3: Tendencia o patrón identificado"
  ],
  "recommendations": [
    "Recomendación 1: Acción específica sugerida",
    "Recomendación 2: Otra acción recomendada",
    "Recomendación 3: Estrategia a considerar"
  ],
  "risks": [
    "Riesgo 1: Descripción del riesgo identificado",
    "Riesgo 2: Otro riesgo potencial",
    "Riesgo 3: Área de preocupación"
  ]
}

**INSTRUCCIONES CRÍTICAS:**
1. **EXTRAE EL PERÍODO AUTOMÁTICAMENTE** del documento (formato: "YYYY-MM", ejemplo: "2025-07" para julio 2025)
   - Busca en el título, encabezado, o cualquier referencia temporal
   - Si encuentras "Julio 2025", "Jul-25", "07/2025", etc., conviértelo a "2025-07"
   - Si no encuentras una fecha clara, usa null
2. Los valores en "kpis" DEBEN ser números (int o float), NO strings
3. Si un KPI no está disponible en los documentos, omítelo del JSON (no uses null o "N/A")
4. Para porcentajes, usa el número sin el símbolo % (ej: -14.1, no "-14.1%")
5. Para ratios, usa el número sin la "x" (ej: 1.1, no "1.1x")
6. Para montos, usa el número completo sin símbolos (ej: 26640000, no "S/ 26.64M")
7. El "summary" debe ser un texto narrativo de 2-3 párrafos
8. Los arrays (insights, recommendations, risks) deben tener al menos 3 elementos cada uno
9. Responde TODO en español
10. Confía en tu capacidad de extracción: si ves un número en el documento, extráelo con confianza
11. Si hay múltiples períodos, enfócate en el período más reciente o el especificado

**Ejemplo de cálculos:**
- Margen neto = (Utilidad neta / Ingresos) × 100
- ROE = (Utilidad neta / Patrimonio) × 100
- Ratio corriente = Activo corriente / Pasivo corriente
- Liquidez = (Activo corriente - Inventarios) / Pasivo corriente
- Deuda/EBITDA = Deuda total / EBITDA

Extrae los KPIs con confianza de los documentos proporcionados.""",
        }

        return base_prompt + type_prompts.get(analysis_type, type_prompts["comprehensive"])
    
    def _parse_analysis_response(self, analysis_text: str) -> Dict:
        """Parse AI response into structured format"""
        try:
            # Try to extract JSON from response
            start_idx = analysis_text.find("{")
            end_idx = analysis_text.rfind("}") + 1

            if start_idx != -1 and end_idx > start_idx:
                json_str = analysis_text[start_idx:end_idx]
                parsed = json.loads(json_str)

                # Handle both formats: key_metrics (old) and kpis (new for advisor)
                result = {
                    "summary": parsed.get("summary", ""),
                    "period": parsed.get("period"),  # Extract period from document
                    "insights": parsed.get("insights", []),
                    "recommendations": parsed.get("recommendations", []),
                    "risks": parsed.get("risks", []),
                    "opportunities": parsed.get("opportunities", []),
                }

                # Add key_metrics if present (old format)
                if "key_metrics" in parsed:
                    result["key_metrics"] = parsed["key_metrics"]

                # Add kpis if present (new format for advisor)
                if "kpis" in parsed:
                    result["kpis"] = parsed["kpis"]

                return result
        except Exception as e:
            print(f"Error parsing analysis response: {e}")
            print(f"Response text: {analysis_text[:500]}...")  # Print first 500 chars for debugging

        # Fallback: return raw text with at least key_metrics
        return {
            "summary": analysis_text,
            "key_metrics": {},  # Always include for backward compatibility
            "insights": [],
            "recommendations": [],
            "risks": [],
            "opportunities": [],
        }

