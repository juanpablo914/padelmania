import React, { useState, useMemo } from 'react';
import { CajaSession, Sale } from '../types.ts';
import { ChevronDown, ChevronUp } from 'lucide-react';

const SalesTable: React.FC<{ sales: Sale[] }> = ({ sales }) => (
  <div className="overflow-x-auto mt-4">
    <table className="min-w-full">
      <thead className="bg-gray-200">
        <tr>
          <th className="py-2 px-3 text-left text-xs font-medium text-gray-600 uppercase">Hora</th>
          <th className="py-2 px-3 text-left text-xs font-medium text-gray-600 uppercase">Concepto</th>
          <th className="py-2 px-3 text-left text-xs font-medium text-gray-600 uppercase">Método</th>
          <th className="py-2 px-3 text-right text-xs font-medium text-gray-600 uppercase">Monto</th>
        </tr>
      </thead>
      <tbody className="bg-white divide-y divide-gray-200">
        {sales.length > 0 ? (
          sales.map(sale => (
            <tr key={sale.id}>
              <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">
                {sale.timestamp.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
              </td>
              <td className="py-2 px-3 whitespace-nowrap text-sm font-medium text-gray-900">{sale.concept}</td>
              <td className="py-2 px-3 whitespace-nowrap text-sm text-gray-500">{sale.paymentMethod}</td>
              <td className="py-2 px-3 whitespace-nowrap text-sm font-bold text-gray-800 text-right">${sale.amount.toFixed(2)}</td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan={4} className="text-center py-6 text-gray-500">No hay ventas registradas en esta sesión.</td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);

const InfoCard = ({ title, amount }: { title: string; amount: number }) => (
  <div className="bg-slate-100 p-4 rounded-lg text-center">
    <h4 className="text-gray-500 font-medium text-sm">{title}</h4>
    <p className="text-2xl font-bold text-dark mt-1">${amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
  </div>
);

const CashHistoryView: React.FC<{ history: CajaSession[] }> = ({ history }) => {
  const [openSessionId, setOpenSessionId] = useState<number | null>(history.length > 0 ? history[0].id : null);

  const toggleSession = (id: number) => {
    setOpenSessionId(prevId => (prevId === id ? null : id));
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800">Historial de Caja</h2>
      {history.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-md">
          <p className="text-gray-500">No hay sesiones de caja cerradas en el historial.</p>
          <p className="text-sm text-gray-400 mt-2">Cierre una caja desde "Ventas y Cobros" para verla aquí.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map(session => {
            const isOpen = openSessionId === session.id;
            
            const stats = useMemo(() => {
                const regularSales = session.sales.filter(s => s.concept !== 'Apertura de Caja');
                const totalEfectivo = regularSales.filter(s => s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + s.amount, 0);
                const totalTransferencia = regularSales.filter(s => s.paymentMethod === 'Transferencia').reduce((sum, s) => sum + s.amount, 0);
                const totalMercadoPago = regularSales.filter(s => s.paymentMethod === 'Mercado Pago').reduce((sum, s) => sum + s.amount, 0);
                const totalVentas = totalEfectivo + totalTransferencia + totalMercadoPago;
                const cajaFinalEfectivo = session.initialCash + totalEfectivo;

                return { totalEfectivo, totalTransferencia, totalMercadoPago, totalVentas, cajaFinalEfectivo };
            }, [session]);
            
            return (
              <div key={session.id} className="bg-white rounded-xl shadow-md overflow-hidden">
                <button
                  onClick={() => toggleSession(session.id)}
                  className="w-full flex justify-between items-center p-4 bg-slate-800 text-white text-left hover:bg-slate-700 transition-colors"
                >
                  <div className="font-bold">
                    Caja del {new Date(session.openingTimestamp).toLocaleDateString('es-ES')} - 
                    <span className="font-normal text-sm ml-2">
                        {new Date(session.openingTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} a {new Date(session.closingTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-semibold text-brand-orange">${stats.totalVentas.toLocaleString('es-ES')}</span>
                    {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </button>
                {isOpen && (
                  <div className="p-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <InfoCard title="Monto Inicial" amount={session.initialCash} />
                        <InfoCard title="Ventas Efectivo" amount={stats.totalEfectivo} />
                        <InfoCard title="Total en Caja (Efectivo)" amount={stats.cajaFinalEfectivo} />
                        <InfoCard title="Total Ventas" amount={stats.totalVentas} />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        <InfoCard title="Total Transferencia" amount={stats.totalTransferencia} />
                        <InfoCard title="Total Mercado Pago" amount={stats.totalMercadoPago} />
                    </div>
                    <SalesTable sales={session.sales.filter(s => s.concept !== 'Apertura de Caja')} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default CashHistoryView;