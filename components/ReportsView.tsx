
import React, { useState, useEffect } from 'react';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { getSalesTrendData, getPaymentMethodData, getSalesByHourData } from '../services/mockDb.ts';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { SalesTrendData, PaymentMethodData, SalesByHourData } from '../types.ts';

const ReportsView: React.FC = () => {
    const [salesTrend, setSalesTrend] = useState<SalesTrendData[]>([]);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethodData[]>([]);
    const [salesByHour, setSalesByHour] = useState<SalesByHourData[]>([]);
    
    useEffect(() => {
        setSalesTrend(getSalesTrendData());
        setPaymentMethods(getPaymentMethodData());
        setSalesByHour(getSalesByHourData());
    }, []);

    const Card: React.FC<{ title: string, children: React.ReactNode, className?: string }> = ({ title, children, className }) => (
        <div className={`bg-white p-6 rounded-xl shadow-md ${className}`}>
            <h3 className="text-lg font-bold text-gray-800 mb-4">{title}</h3>
            {children}
        </div>
    );
    
    const BarChart = ({ data, dataKey, labelKey }: { data: any[], dataKey: string, labelKey: string }) => {
        const maxValue = Math.max(...data.map(item => item[dataKey]));
        return (
            <div className="flex items-end h-52 gap-2 border-l border-b border-gray-300 pl-2 pt-2">
                {data.map((item, index) => (
                    <div key={index} className="flex-1 flex flex-col items-center justify-end">
                         <div 
                            className="w-full bg-secondary transition-all duration-300 hover:bg-blue-600"
                            style={{ height: `${(item[dataKey] / maxValue) * 100}%` }} 
                            title={`${item[labelKey]}: $${item[dataKey].toLocaleString()}`}>
                         </div>
                         <span className="text-xs text-gray-500 mt-2">{item[labelKey].split('-')[0]}</span>
                    </div>
                ))}
            </div>
        );
    };

    return (
        <div className="space-y-8">
            <h2 className="text-3xl font-bold text-gray-800">Reportes de Ventas</h2>

            <Card title="Tendencia de Ventas (Últimos 7 Días)">
                 <div className="flex justify-around py-4">
                    {salesTrend.map(d => (
                        <div key={d.day} className="text-center">
                            <div className="font-bold text-gray-600">{d.day}</div>
                            <div className="text-xl font-semibold text-primary">${(d.courts + d.buffet).toLocaleString()}</div>
                            <div className="text-xs text-gray-400">Canchas: ${d.courts.toLocaleString()}</div>
                            <div className="text-xs text-gray-400">Buffet: ${d.buffet.toLocaleString()}</div>
                        </div>
                    ))}
                </div>
            </Card>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Card title="Ventas por Horario (Pico)">
                    <BarChart data={salesByHour} dataKey="sales" labelKey="time" />
                </Card>

                <Card title="Distribución por Método de Pago">
                    <ul className="space-y-4">
                        {paymentMethods.map(p => (
                            <li key={p.name} className="flex items-center">
                                <span style={{backgroundColor: p.color}} className="w-3 h-3 rounded-full mr-3"></span>
                                <span className="text-gray-700">{p.name}:</span>
                                <strong className="ml-auto font-semibold text-gray-800">${p.value.toLocaleString()}</strong>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>

        </div>
    );
};

export default ReportsView;