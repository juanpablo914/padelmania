import React, { useMemo, useState } from 'react';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { Sale } from '../types.ts';

interface SalesViewProps {
  sales: Sale[];
  isCajaOpen: boolean;
  onOpenCaja: (initialAmount: number) => void;
  onCloseCaja: () => void;
  initialCash: number;
}

// Reusable table component
const SalesTable: React.FC<{ title: string; data: Sale[] }> = ({ title, data }) => (
  <div className="bg-white rounded-xl shadow-md overflow-hidden">
    <h3 className={`text-xl font-bold text-black p-4 ${title.includes('Salidas') ? 'bg-danger' : 'bg-brand-orange'}`}>{title}</h3>
    <div className="overflow-x-auto">
      <table className="min-w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha y Hora</th>
            <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Concepto</th>
            <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
            <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Método de Pago</th>
            <th className="py-3 px-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Monto</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {data.length > 0 ? (
            data.map(sale => (
              <tr key={sale.id}>
                <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-500">
                  {sale.timestamp.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </td>
                <td className="py-4 px-4 whitespace-nowrap text-sm font-medium text-gray-900">{sale.concept}</td>
                <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-500">{sale.customerName || 'N/A'}</td>
                <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-500">{sale.paymentMethod}</td>
                <td className={`py-4 px-4 whitespace-nowrap text-sm font-bold text-right ${sale.amount < 0 ? 'text-danger' : 'text-gray-800'}`}>${sale.amount.toFixed(2)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} className="text-center py-10 text-gray-500">No hay transacciones registradas en esta categoría.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

const OpenCajaModal: React.FC<{
  onClose: () => void;
  onConfirm: (amount: number) => void;
}> = ({ onClose, onConfirm }) => {
  const [amount, setAmount] = useState('');

  const handleConfirm = () => {
    const numericAmount = parseFloat(amount);
    if (!isNaN(numericAmount) && numericAmount >= 0) {
      onConfirm(numericAmount);
      onClose();
    } else {
      alert('Por favor, ingrese un monto inicial válido.');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Abrir Caja</h3>
        <p className="text-gray-600 mb-4">Ingrese el monto inicial de efectivo en caja para comenzar el día.</p>
        <div>
          <label htmlFor="initial-cash" className="font-semibold text-sm text-gray-800">Monto Inicial ($)</label>
          <input
            id="initial-cash"
            type="number"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className="w-full p-2 border rounded mt-1 bg-white text-gray-800"
            placeholder="Ej: 5000"
            autoFocus
          />
        </div>
        <div className="flex justify-end gap-4 mt-6">
          <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg">Cancelar</button>
          <button onClick={handleConfirm} className="px-6 py-2 bg-success text-white rounded-lg">Confirmar</button>
        </div>
      </div>
    </div>
  );
};


const SalesView: React.FC<SalesViewProps> = ({ sales, isCajaOpen, onOpenCaja, onCloseCaja, initialCash }) => {
  const [isModalOpen, setModalOpen] = useState(false);
  const { 
    totalCanchas, 
    totalBuffet, 
    canchaSales, 
    buffetSales,
    gastos,
    totalIngresosEfectivo,
    totalGastosEfectivo,
    totalIngresosTransferencia,
    totalGastosTransferencia,
    totalMercadoPago,
  } = useMemo(() => {
    const regularTransactions = sales.filter(s => s.concept !== 'Apertura de Caja');
    
    const ingresos = regularTransactions.filter(s => s.amount >= 0);
    const gastos = regularTransactions.filter(s => s.amount < 0);

    const canchaSales = ingresos.filter(sale => sale.origin === 'Cancha');
    const buffetSales = ingresos.filter(sale => sale.origin === 'Buffet');

    const totalCanchas = canchaSales.reduce((sum, sale) => sum + sale.amount, 0);
    const totalBuffet = buffetSales.reduce((sum, sale) => sum + sale.amount, 0);
    
    const totalIngresosEfectivo = ingresos.filter(s => s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + s.amount, 0);
    const totalGastosEfectivo = gastos.filter(s => s.paymentMethod === 'Efectivo').reduce((sum, s) => sum + s.amount, 0);
    const totalIngresosTransferencia = ingresos.filter(s => s.paymentMethod === 'Transferencia').reduce((sum, s) => sum + s.amount, 0);
    const totalGastosTransferencia = gastos.filter(s => s.paymentMethod === 'Transferencia').reduce((sum, s) => sum + s.amount, 0);
    const totalMercadoPago = ingresos.filter(s => s.paymentMethod === 'Mercado Pago').reduce((sum, s) => sum + s.amount, 0);

    return { 
        totalCanchas, totalBuffet, canchaSales, buffetSales, gastos, 
        totalIngresosEfectivo, totalGastosEfectivo, 
        totalIngresosTransferencia, totalGastosTransferencia, totalMercadoPago 
    };
  }, [sales]);

  const SummaryCard = ({ title, amount }: { title: string, amount: number }) => (
    <div className="bg-brand-orange p-6 rounded-xl shadow-md">
      <h3 className="text-black font-medium">{title}</h3>
      <p className="text-3xl font-bold text-black mt-2">${amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
    </div>
  );
  
  const InfoCard = ({ title, amount, isExpense = false }: { title: string, amount: number, isExpense?: boolean }) => (
    <div className={`bg-white p-4 rounded-xl shadow-md text-center ${isExpense ? 'border-2 border-danger' : ''}`}>
      <h4 className="text-gray-500 font-medium text-sm">{title}</h4>
      <p className={`text-2xl font-bold mt-2 ${isExpense ? 'text-danger' : 'text-dark'}`}>${amount.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {isModalOpen && <OpenCajaModal onConfirm={onOpenCaja} onClose={() => setModalOpen(false)} />}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-3xl font-bold text-gray-800">Ventas y Cobros</h2>
        {!isCajaOpen ? (
            <button 
              onClick={() => setModalOpen(true)} 
              className="bg-success text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-green-700 transition-colors"
            >
                Abrir Caja
            </button>
        ) : (
            <button 
              onClick={onCloseCaja} 
              className="bg-danger text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-red-700 transition-colors"
            >
                Cerrar Caja
            </button>
        )}
      </div>

      {isCajaOpen && (
        <>
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <InfoCard title="Monto Inicial (Efectivo)" amount={initialCash} />
            <InfoCard title="Ingresos en Efectivo" amount={totalIngresosEfectivo} />
            <InfoCard title="Salidas en Efectivo" amount={Math.abs(totalGastosEfectivo)} isExpense />
            <div className="bg-slate-800 p-4 rounded-xl shadow-md text-center">
                <h4 className="text-gray-300 font-medium text-sm">Total en Caja (Efectivo)</h4>
                <p className="text-3xl font-bold text-brand-orange mt-2">
                    ${(initialCash + totalIngresosEfectivo + totalGastosEfectivo).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <InfoCard title="Ingresos Transferencia" amount={totalIngresosTransferencia} />
            <InfoCard title="Salidas Transferencia" amount={Math.abs(totalGastosTransferencia)} isExpense />
            <InfoCard title="Ingresos Mercado Pago" amount={totalMercadoPago} />
        </div>
        </>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SummaryCard title="Total Ingresos Canchas" amount={totalCanchas} />
        <SummaryCard title="Total Ventas Buffet" amount={totalBuffet} />
      </div>

      <div className="space-y-8">
        <SalesTable title="Historial de Cobros - Canchas" data={canchaSales} />
        <SalesTable title="Historial de Ventas - Buffet" data={buffetSales} />
        <SalesTable title="Historial de Salidas de Caja" data={gastos} />
      </div>
    </div>
  );
};

export default SalesView;