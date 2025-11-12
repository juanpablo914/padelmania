
import React, { useState, useEffect } from 'react';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { getPeriodComparisonData, getSalesByHourData, getPaymentMethodData, getSalesTrendData } from '../services/mockDb.ts';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { generateInsights } from '../services/geminiService.ts';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { PeriodComparisonData } from '../types.ts';

const Dashboard: React.FC = () => {
    const [periodData, setPeriodData] = useState<PeriodComparisonData | null>(null);
    const [insights, setInsights] = useState<string[]>([]);
    const [recommendations, setRecommendations] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    
    useEffect(() => {
        const fetchDataAndInsights = async () => {
            setLoading(true);
            try {
                const pData = getPeriodComparisonData();
                const sbhData = getSalesByHourData();
                const pmData = getPaymentMethodData();
                const stData = getSalesTrendData();

                setPeriodData(pData);
                
                const analysisData = {
                    periodComparison: pData,
                    salesByHour: sbhData,
                    paymentMethods: pmData,
                    salesTrend: stData,
                };

                const geminiResponse = await generateInsights(analysisData);
                setInsights(geminiResponse.insights);
                setRecommendations(geminiResponse.recommendations);
            } catch (error) {
                console.error("Failed to fetch data or generate insights:", error);
                setInsights(["Error al cargar insights."]);
                setRecommendations(["Intente refrescar la página."]);
            } finally {
                setLoading(false);
            }
        };

        fetchDataAndInsights();
    }, []);

    const MetricCard = ({ label, value, change, isPercentage = false, currency = '$' }: { label: string, value: string | number, change: number, isPercentage?: boolean, currency?: string }) => {
        const changeColor = change >= 0 ? 'text-green-500' : 'text-red-500';
        const changeSymbol = change >= 0 ? '▲' : '▼';
        const formattedChange = isPercentage ? `${Math.abs(change).toFixed(1)}%` : `${currency}${Math.abs(change).toLocaleString()}`;
        
        return (
            <div className="bg-white p-6 rounded-xl shadow-md flex-1 min-w-[220px]">
                <h3 className="text-gray-500 font-medium">{label}</h3>
                <p className="text-3xl font-bold text-dark my-2">{isPercentage ? `${value}%` : `${currency}${Number(value).toLocaleString()}`}</p>
                <p className={`font-semibold ${changeColor}`}>
                    {changeSymbol} {formattedChange} vs semana anterior
                </p>
            </div>
        );
    };

    const InfoCard = ({ title, items, icon }: { title: string, items: string[], icon: string }) => (
        <div className="bg-white p-6 rounded-xl shadow-md flex-1 basis-[calc(50%-1rem)]">
            <h4 className="text-lg font-bold text-dark mb-4 flex items-center">
                <span className="text-2xl mr-2">{icon}</span> {title}
            </h4>
            <ul className="space-y-3 list-disc list-inside text-gray-600">
                {items.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
        </div>
    );

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-gray-800">Dashboard Ejecutivo</h2>
            {periodData && (
                 <div className="flex gap-6 flex-wrap">
                    <MetricCard label='Ventas Semana Actual' value={periodData.currentWeek.sales} change={periodData.currentWeek.sales - periodData.previousWeek.sales} />
                    <MetricCard label='Gastos Semana Actual' value={periodData.currentWeek.expenses} change={periodData.currentWeek.expenses - periodData.previousWeek.expenses} />
                    <MetricCard label='Ganancia Semana Actual' value={periodData.currentWeek.profit} change={periodData.currentWeek.profit - periodData.previousWeek.profit} />
                    <MetricCard label='Ocupación' value={periodData.currentWeek.occupation} change={periodData.currentWeek.occupation - periodData.previousWeek.occupation} isPercentage={true} />
                </div>
            )}
            
            <div>
                <h3 className="text-2xl font-bold text-gray-800 mb-4">Análisis y Recomendaciones (IA)</h3>
                {loading ? (
                     <div className="text-center p-10 bg-white rounded-xl shadow-md">
                        <p className="text-lg font-medium text-gray-600">🧠 Generando insights con Gemini...</p>
                    </div>
                ) : (
                    <div className="flex gap-6 flex-wrap">
                       <InfoCard title="Insights Clave" items={insights} icon="💡" />
                       <InfoCard title="Recomendaciones" items={recommendations} icon="🚀" />
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;