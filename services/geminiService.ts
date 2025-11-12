
import { GoogleGenAI, Type } from "@google/genai";
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { PeriodComparisonData, SalesByHourData, PaymentMethodData, SalesTrendData } from '../types.ts';

// FIX: Initialize client directly with process.env.API_KEY and remove manual checks, as per guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

interface AnalysisPayload {
    periodComparison: PeriodComparisonData;
    salesByHour: SalesByHourData[];
    paymentMethods: PaymentMethodData[];
    salesTrend: SalesTrendData[];
}

export const generateInsights = async (data: AnalysisPayload): Promise<{ insights: string[]; recommendations: string[] }> => {
    
  const model = "gemini-2.5-flash";
  const prompt = `
    Eres un analista de negocios experto para un club de pádel llamado "Padel Mania".
    Analiza los siguientes datos de rendimiento en formato JSON y proporciona insights y recomendaciones concisas y accionables en español.
    
    Datos:
    ${JSON.stringify(data, null, 2)}

    Responde en formato JSON con dos claves: "insights" y "recommendations".
    - "insights": Una lista de 2-3 observaciones clave o conclusiones extraídas de los datos.
    - "recommendations": Una lista de 2-3 sugerencias específicas y prácticas para mejorar el negocio basadas en los insights.

    Ejemplo de insight: "El horario de 19:00 a 20:00 concentra el 25% de las ventas totales del día."
    Ejemplo de recomendación: "Considerar promociones especiales para los horarios de menor afluencia (ej. antes de las 18:00) para aumentar la ocupación."
  `;

  try {
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    insights: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: "Observaciones clave de los datos."
                    },
                    recommendations: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        description: "Sugerencias prácticas para mejorar el negocio."
                    }
                }
            }
        }
    });

    const jsonText = response.text.trim();
    const parsedResponse = JSON.parse(jsonText);
    
    if (parsedResponse && parsedResponse.insights && parsedResponse.recommendations) {
      return parsedResponse;
    } else {
       throw new Error("Estructura JSON inválida en la respuesta");
    }
  } catch (error) {
    console.error("Error generating insights with Gemini:", error);
    return {
        insights: ["Hubo un error al generar los insights con la IA."],
        recommendations: ["Por favor, verifica la configuración de la API y la conexión."],
    };
  }
};