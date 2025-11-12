import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Court, Reservation, Sale, ReservationStatus } from '../types.ts';
import { Clock, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Users, PlusCircle, Trash2 } from 'lucide-react';

// Props definition
interface ReservationsViewProps {
  addSale: (saleData: Omit<Sale, 'id' | 'timestamp'>) => void;
  courts: Court[];
  courtPricePerHour: number;
  allReservations: Reservation[];
  onAddReservations: (reservations: Reservation[]) => void;
  onUpdateReservation: (reservation: Reservation) => void;
  onDeleteFixedTurn: (reservation: Reservation) => void;
  isCajaOpen: boolean;
  onDateChange: (date: Date) => void;
}

const toYMD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Main Component
const ReservationsView: React.FC<ReservationsViewProps> = ({
  addSale,
  courts,
  courtPricePerHour,
  allReservations,
  onAddReservations,
  onUpdateReservation,
  onDeleteFixedTurn,
  isCajaOpen,
  onDateChange
}) => {
  // State management
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isNewReservationModalOpen, setNewReservationModalOpen] = useState(false);
  const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);
  const [isCalendarOpen, setCalendarOpen] = useState(false);
  const [isFixedTurnsModalOpen, setFixedTurnsModalOpen] = useState(false);
  const [reservationToPay, setReservationToPay] = useState<Reservation | null>(null);
  const [reservationDetailsToShow, setReservationDetailsToShow] = useState<Reservation | null>(null);
  const intervalRef = useRef<number | null>(null);
  
  const activeCourts = useMemo(() => courts.filter(c => c.status === 'active'), [courts]);
  
  // Memoized daily reservations
  const dailyReservations = useMemo(() => {
    const dateString = toYMD(selectedDate);
    // This now correctly only filters what it receives. 
    // The fallback logic that caused the crash has been removed.
    return allReservations.filter(r => r.date === dateString);
  }, [selectedDate, allReservations]);


  // Effect for fetching data for new dates
  useEffect(() => {
    onDateChange(selectedDate);
  }, [selectedDate, onDateChange]);

  // Effect for managing clock
  useEffect(() => {
    const tick = () => setCurrentTime(new Date());
    intervalRef.current = window.setInterval(tick, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // Time slots for the reservation grid
  const timeSlots = useMemo(() => {
    const slots = [];
    for (let h = 9; h < 24; h++) {
      slots.push(`${String(h).padStart(2, '0')}:00`);
      slots.push(`${String(h).padStart(2, '0')}:30`);
    }
    slots.push('00:00', '00:30');
    return slots;
  }, []);
  
  const handleCreateReservation = (newReservationData: Omit<Reservation, 'id' | 'date'>) => {
      const dateString = toYMD(selectedDate);

      const createReservation = (date: string): Reservation => ({
        ...newReservationData,
        id: `${date}-${newReservationData.courtId}-${newReservationData.startTime}`,
        date: date,
      });
      
      const mainReservation = createReservation(dateString);
      const reservationsToAdd: Reservation[] = [mainReservation];

      if (mainReservation.isFixed) {
        for (let i = 1; i <= 8; i++) { // Create for next 8 weeks
          const futureDate = new Date(selectedDate);
          futureDate.setDate(futureDate.getDate() + 7 * i);
          const futureDateString = toYMD(futureDate);
          
          const conflict = allReservations.find(r => 
            r.date === futureDateString && 
            r.courtId === mainReservation.courtId && 
            r.startTime === mainReservation.startTime &&
            r.status !== 'available'
          );

          if (!conflict) {
            reservationsToAdd.push(createReservation(futureDateString));
          }
        }
      }
      
      onAddReservations(reservationsToAdd);
      setNewReservationModalOpen(false);
  };

  const changeDate = (offset: number) => {
    setSelectedDate(currentDate => {
        const newDate = new Date(currentDate);
        newDate.setDate(newDate.getDate() + offset);
        return newDate;
    });
  };
  
  // Render reservation cell content
  const renderCellContent = (reservation: Reservation | undefined, courtId: number, time: string) => {
    if (!reservation) {
       const court = courts.find(c => c.id === courtId);
       if (court?.status === 'maintenance') return <div className="text-gray-400 text-xs">Mantenimiento</div>;
       return null;
    }

    const { status, customerName } = reservation;

    switch (status) {
      case 'reserved':
      case 'occupied':
        return (
          <div className="p-1 text-left text-xs">
            <p className="font-bold truncate">{customerName}</p>
            <div className="mt-1 flex gap-1">
              {status === 'reserved' && (
                <>
                  <button onClick={(e) => { e.stopPropagation(); onUpdateReservation({ ...reservation, status: 'occupied' }); }} className="text-xs bg-green-500 text-white px-1 rounded hover:bg-green-600">Llegó</button>
                  <button onClick={(e) => { e.stopPropagation(); onUpdateReservation({ ...reservation, status: 'available', customerName: '', isFixed: false, endTime: undefined }); }} className="text-xs bg-red-500 text-white px-1 rounded hover:bg-red-600">Cancelar</button>
                </>
              )}
              {status === 'occupied' && (
                 <button 
                    onClick={(e) => { 
                        e.stopPropagation(); 
                        if (!isCajaOpen) return;
                        setReservationToPay(reservation); 
                        setPaymentModalOpen(true); 
                    }} 
                    disabled={!isCajaOpen}
                    title={!isCajaOpen ? "Abra la caja para poder cobrar" : "Cobrar turno"}
                    className="text-xs bg-green-700 text-white px-1 rounded hover:bg-green-800 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    Cobrar
                </button>
              )}
            </div>
          </div>
        );
      case 'past':
        return (
          <div className="p-1 text-left text-xs">
            <p className="font-bold truncate text-gray-700">{customerName}</p>
            <p className="text-xs text-gray-500">Pagado</p>
          </div>
        );
      default:
        return null;
    }
  };

  const getCellClass = (courtId: number, time: string) => {
      const court = courts.find(c => c.id === courtId);
      if (court?.status === 'maintenance') return 'bg-gray-200 text-gray-500';
      
      const reservation = dailyReservations.find(r => r.courtId === courtId && r.startTime === time);
      if (!reservation) return 'bg-gray-50 hover:bg-green-100 cursor-pointer';

      switch (reservation.status) {
          case 'available': return 'bg-gray-50 hover:bg-green-200 cursor-pointer';
          case 'reserved': return reservation.isFixed ? 'bg-brand-orange text-black' : 'bg-yellow-200 text-yellow-900';
          case 'occupied': return 'bg-red-300 text-red-900';
          case 'past': return 'bg-gray-300 text-gray-600';
          default: return 'bg-gray-100';
      }
  };


  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg">
       {/* Modals */}
       {isNewReservationModalOpen && (
        <NewReservationModal
          onClose={() => setNewReservationModalOpen(false)}
          onConfirm={handleCreateReservation}
          courts={activeCourts}
          date={selectedDate}
          dailyReservations={dailyReservations}
          courtPricePerHour={courtPricePerHour}
          currentTime={currentTime}
        />
      )}
      {isPaymentModalOpen && reservationToPay && (
        <PaymentModal
            reservation={reservationToPay}
            onClose={() => setPaymentModalOpen(false)}
            onConfirm={(paymentMethod) => {
              const durationInHours = (new Date(`1970-01-01T${reservationToPay.endTime}`).getTime() - new Date(`1970-01-01T${reservationToPay.startTime}`).getTime()) / 3600000;
              const amount = durationInHours * courtPricePerHour;
              addSale({
                  concept: `Alquiler ${courts.find(c => c.id === reservationToPay.courtId)?.name}`,
                  customerName: reservationToPay.customerName,
                  paymentMethod,
                  amount,
                  origin: 'Cancha'
              });
              onUpdateReservation({ ...reservationToPay, status: 'past' });
              setPaymentModalOpen(false);
            }}
            courtPricePerHour={courtPricePerHour}
            courts={courts}
        />
      )}
       {isCalendarOpen && (
        <CalendarModal 
            currentDate={selectedDate} 
            onClose={() => setCalendarOpen(false)} 
            onDateSelect={(date) => {
                setSelectedDate(date);
                setCalendarOpen(false);
            }}
        />
      )}
      {isFixedTurnsModalOpen && (
        <FixedTurnsModal
          allReservations={allReservations}
          courts={courts}
          onClose={() => setFixedTurnsModalOpen(false)}
          onDeleteFixedTurn={onDeleteFixedTurn}
        />
      )}
      {reservationDetailsToShow && (
        <ReservationDetailsModal
          reservation={reservationDetailsToShow}
          onClose={() => setReservationDetailsToShow(null)}
          courtPricePerHour={courtPricePerHour}
          courts={courts}
        />
       )}

      {/* Header */}
      <header className="p-4 border-b flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-800">Turnos y Reservas</h2>
          <div className="bg-slate-800 text-white px-3 py-1 rounded-lg font-mono text-lg">
            {currentTime.toLocaleTimeString('es-ES')}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 bg-slate-800 p-2 rounded-lg">
            <button onClick={() => changeDate(-1)} className="px-3 py-2 bg-brand-orange text-black rounded-md hover:bg-orange-600"><ChevronLeft size={20}/></button>
            <button onClick={() => setSelectedDate(new Date())} className="px-3 py-2 bg-brand-orange text-black rounded-md hover:bg-orange-600 font-semibold">HOY</button>
            <button onClick={() => setCalendarOpen(true)} className="px-4 py-2 bg-white text-slate-800 rounded-md font-semibold text-center w-64">
                {selectedDate.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
            </button>
            <button onClick={() => changeDate(1)} className="px-3 py-2 bg-brand-orange text-black rounded-md hover:bg-orange-600"><ChevronRight size={20}/></button>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={() => setFixedTurnsModalOpen(true)} className="flex items-center gap-2 bg-secondary text-white font-bold py-2 px-4 rounded-lg shadow-md hover:bg-blue-700">
             <Users size={20} />
             Turnos Fijos
           </button>
           <button onClick={() => setNewReservationModalOpen(true)} className="flex items-center gap-2 bg-brand-orange text-black font-bold py-2 px-4 rounded-lg shadow-md hover:bg-orange-600">
             <PlusCircle size={20} />
             + Nueva Reserva
           </button>
         </div>
      </header>

      {/* Grid */}
      <div className="flex-1 overflow-auto">
        <table className="min-w-full border-collapse">
          <thead className="sticky top-0 bg-white z-10">
            <tr>
              <th className="w-24 px-3 py-2 text-sm font-semibold bg-slate-800 text-brand-orange border-r border-slate-700">Hora</th>
              {courts.map(court => (
                <th key={court.id} className="px-3 py-2 text-sm font-semibold bg-slate-800 text-brand-orange border-r border-slate-700 text-center">{court.name}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {timeSlots.map(time => (
              <tr key={time} className="divide-x divide-gray-200">
                <td className="w-24 px-3 py-2 text-sm font-medium text-brand-orange bg-slate-800 text-center">{time}</td>
                {courts.map(court => (
                  <td key={court.id} className={`p-0 align-top ${getCellClass(court.id, time)}`} onClick={() => {
                      if (court.status === 'maintenance') return;
                      const reservation = dailyReservations.find(r => r.courtId === court.id && r.startTime === time);
                      if (reservation && reservation.status !== 'available') {
                        setReservationDetailsToShow(reservation);
                      } else {
                        setNewReservationModalOpen(true);
                      }
                  }}>
                    {renderCellContent(dailyReservations.find(r => r.courtId === court.id && r.startTime === time), court.id, time)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// New Reservation Modal Component
const NewReservationModal: React.FC<{
  onClose: () => void;
  onConfirm: (reservation: Omit<Reservation, 'id' | 'date'>) => void;
  courts: Court[];
  date: Date;
  dailyReservations: Reservation[];
  courtPricePerHour: number;
  currentTime: Date;
}> = ({ onClose, onConfirm, courts, date, dailyReservations, courtPricePerHour, currentTime }) => {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [courtId, setCourtId] = useState<number | null>(courts[0]?.id || null);
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [isFixed, setIsFixed] = useState(false);
    
    const timeOptions = useMemo(() => {
        const options: string[] = [];
        for (let h = 9; h < 24; h++) {
            options.push(`${String(h).padStart(2, '0')}:00`);
            options.push(`${String(h).padStart(2, '0')}:30`);
        }
        options.push('00:00', '00:30', '01:00');
        return options;
    }, []);

    const startTimeOptions = useMemo(() => {
        const isToday = new Date().toDateString() === date.toDateString();
        const allStartOptions = timeOptions.slice(0, -1);
        
        if (!isToday) {
            return allStartOptions;
        }

        const currentHour = currentTime.getHours();
        const currentMinute = currentTime.getMinutes();

        return allStartOptions.filter(time => {
            const [hour, minute] = time.split(':').map(Number);
            if (hour > currentHour) return true;
            if (hour === currentHour && minute >= currentMinute) return true;
            return false;
        });
    }, [date, currentTime, timeOptions]);

    const availableCourts = useMemo(() => {
        if (!startTime || !endTime) return courts;
        return courts.filter(court => {
            const startIndex = timeOptions.indexOf(startTime);
            const endIndex = timeOptions.indexOf(endTime);

            for (let i = startIndex; i < endIndex; i++) {
                if (dailyReservations.some(r => r.courtId === court.id && r.startTime === timeOptions[i] && r.status !== 'available')) {
                    return false;
                }
            }
            return true;
        });
    }, [startTime, endTime, dailyReservations, courts, timeOptions]);

    const duration = useMemo(() => {
        if (!startTime || !endTime) return 0;
        const start = new Date(`1970-01-01T${startTime}:00`);
        const end = new Date(`1970-01-01T${endTime}:00`);
        return (end.getTime() - start.getTime()) / 3600000;
    }, [startTime, endTime]);

    const totalCost = duration * courtPricePerHour;

    const handleSubmit = () => {
        if (name && courtId && startTime && endTime) {
            onConfirm({
                courtId,
                startTime,
                endTime,
                customerName: name,
                phone,
                status: 'reserved',
                isFixed,
            });
        } else {
            alert('Por favor, complete todos los campos requeridos.');
        }
    };
    
    return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Crear Nueva Reserva</h3>
        <div className="space-y-4">
            <div>
                <label className="font-semibold text-sm text-gray-800">Nombre y Apellido</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800" />
            </div>
             <div>
                <label className="font-semibold text-sm text-gray-800">Teléfono (Opcional)</label>
                <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800" />
            </div>
             <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="font-semibold text-sm text-gray-800">Hora Ingreso</label>
                    <select value={startTime} onChange={e => setStartTime(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800">
                        <option value="">Seleccionar</option>
                        {startTimeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>
                 <div>
                    <label className="font-semibold text-sm text-gray-800">Hora Salida</label>
                     <select value={endTime} onChange={e => setEndTime(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800" disabled={!startTime}>
                        <option value="">Seleccionar</option>
                        {timeOptions.slice(timeOptions.indexOf(startTime) + 1).map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                </div>
             </div>
             {duration > 0 && (
                <div className="p-3 bg-slate-800 rounded text-center text-brand-orange">
                    <p>Duración: <span className="font-bold">{duration} hs</span> - Costo Total: <span className="font-bold">${totalCost.toLocaleString()}</span></p>
                </div>
             )}
            <div>
                <label className="font-semibold text-sm">Canchas Disponibles</label>
                <div className="flex flex-wrap gap-2 mt-2">
                    {availableCourts.map(c => 
                        <button key={c.id} onClick={() => setCourtId(c.id)} className={`px-3 py-1 rounded-full text-sm ${courtId === c.id ? 'bg-blue-600 text-white' : 'bg-gray-600 text-white'}`}>
                            {c.name}
                        </button>
                    )}
                     {startTime && endTime && availableCourts.length === 0 && <p className="text-sm text-red-500">No hay canchas disponibles para este horario.</p>}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <input type="checkbox" id="isFixed" checked={isFixed} onChange={e => setIsFixed(e.target.checked)} />
                <label htmlFor="isFixed" className="text-sm font-semibold text-gray-800">Turno Fijo</label>
            </div>

            <div className="flex justify-end gap-4 border-t pt-4 mt-4">
                <button onClick={onClose} className="px-6 py-2 bg-danger text-white rounded-lg">Cancelar</button>
                <button onClick={handleSubmit} className="px-6 py-2 bg-success text-white rounded-lg">Reservar Turno</button>
            </div>
        </div>
      </div>
    </div>
    );
};

// Payment Modal Component
const PaymentModal: React.FC<{
  reservation: Reservation;
  onClose: () => void;
  onConfirm: (paymentMethod: 'Efectivo' | 'Transferencia' | 'Mercado Pago') => void;
  courtPricePerHour: number;
  courts: Court[];
}> = ({ reservation, onClose, onConfirm, courtPricePerHour, courts }) => {
    const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Transferencia' | 'Mercado Pago' | null>(null);
    const [cashReceived, setCashReceived] = useState<string>('');
    const { customerName, startTime, endTime, courtId } = reservation;
    
    const duration = (new Date(`1970-01-01T${endTime}`).getTime() - new Date(`1970-01-01T${startTime}`).getTime()) / 3600000;
    const totalCost = duration * courtPricePerHour;
    const change = Number(cashReceived) >= totalCost ? Number(cashReceived) - totalCost : 0;

    const suggestedAmounts = useMemo(() => {
        if (totalCost <= 0) return [];
        const amounts = new Set<number>();
        amounts.add(totalCost);

        const next100 = Math.ceil(totalCost / 100) * 100;
        if (next100 > totalCost) amounts.add(next100);

        const next500 = Math.ceil(totalCost / 500) * 500;
        if (next500 > totalCost) amounts.add(next500);

        const next1000 = Math.ceil(totalCost / 1000) * 1000;
        if (next1000 > totalCost) {
            amounts.add(next1000);
        } else if (totalCost > 0) {
            amounts.add(totalCost % 1000 === 0 ? totalCost + 1000 : next1000);
        }
        
        return Array.from(amounts).sort((a, b) => a - b).slice(0, 4);
    }, [totalCost]);
    
    return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-slate-900 p-6 rounded-lg shadow-xl w-full max-w-md">
        <h3 className="text-xl font-bold text-brand-orange mb-4 text-center">Cobrar Cancha</h3>
        <div className="bg-slate-800 p-4 rounded text-center text-brand-orange space-y-1">
            <p className="font-bold text-lg">{customerName}</p>
            <p>Horario: {startTime} - {endTime} ({duration} hs)</p>
            <p>Cancha: {courts.find(c => c.id === courtId)?.name}</p>
            <p className="text-3xl font-bold text-white pt-2">${totalCost.toLocaleString()}</p>
        </div>
        <div className="my-4 space-y-2">
            <h4 className="text-center font-semibold text-brand-orange">Método de Pago</h4>
            <div className="flex justify-center gap-2">
                 {['Efectivo', 'Transferencia', 'Mercado Pago'].map(method => (
                    <button key={method} onClick={() => setPaymentMethod(method as any)} className={`px-4 py-2 rounded-lg font-semibold ${paymentMethod === method ? 'bg-brand-orange text-black' : 'bg-slate-700 text-white'}`}>{method}</button>
                 ))}
            </div>
        </div>
        {paymentMethod === 'Efectivo' && (
            <div className="p-3 bg-slate-800 rounded space-y-3">
                <div>
                    <label className="text-brand-orange font-semibold text-sm">Paga con:</label>
                    <input
                        type="number"
                        value={cashReceived}
                        onChange={e => setCashReceived(e.target.value)}
                        className="w-full p-2 rounded mt-1 bg-white text-gray-800 text-lg font-bold"
                        placeholder={totalCost.toLocaleString()}
                        autoFocus
                    />
                </div>
                <div>
                    <label className="text-brand-orange font-semibold text-sm">Sugerencias:</label>
                    <div className="flex flex-wrap gap-2 mt-1">
                        {suggestedAmounts.map(amount => (
                            <button
                                key={amount}
                                onClick={() => setCashReceived(String(amount))}
                                className="flex-1 bg-slate-600 text-white p-2 rounded text-sm hover:bg-slate-500 min-w-[80px]"
                            >
                                ${amount.toLocaleString()}
                            </button>
                        ))}
                    </div>
                </div>
                {Number(cashReceived) >= totalCost && cashReceived !== '' && (
                    <p className="text-right text-white mt-2">Vuelto: <span className="font-bold text-xl">${change.toLocaleString()}</span></p>
                )}
            </div>
        )}
        <div className="flex justify-end gap-4 border-t border-slate-700 pt-4 mt-4">
          <button onClick={onClose} className="px-6 py-2 bg-danger text-white rounded-lg">Cancelar</button>
          <button onClick={() => onConfirm(paymentMethod!)} disabled={!paymentMethod || (paymentMethod === 'Efectivo' && (Number(cashReceived) < totalCost || cashReceived === ''))} className="px-6 py-2 bg-success text-white rounded-lg disabled:bg-gray-500">Confirmar Cobro</button>
        </div>
      </div>
    </div>
    );
};


// Calendar Modal Component
const CalendarModal: React.FC<{
  currentDate: Date;
  onClose: () => void;
  onDateSelect: (date: Date) => void;
}> = ({ currentDate, onClose, onDateSelect }) => {
  const [displayDate, setDisplayDate] = useState(new Date(currentDate));

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const year = displayDate.getFullYear();
  const month = displayDate.getMonth();

  const daysCount = daysInMonth(year, month);
  const firstDay = firstDayOfMonth(year, month);

  const blanks = Array(firstDay).fill(null);
  const days = Array.from({ length: daysCount }, (_, i) => i + 1);

  const handlePrevMonth = () => setDisplayDate(new Date(year, month - 1, 1));
  const handleNextMonth = () => setDisplayDate(new Date(year, month + 1, 1));

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50" onClick={onClose}>
      <div className="bg-white p-4 rounded-lg shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <button onClick={handlePrevMonth} className="p-2 rounded-full hover:bg-gray-200 text-gray-800">‹</button>
          <div className="font-bold text-gray-800">
            {displayDate.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
          </div>
          <button onClick={handleNextMonth} className="p-2 rounded-full hover:bg-gray-200 text-gray-800">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500">
          <div>Dom</div><div>Lun</div><div>Mar</div><div>Mié</div><div>Jue</div><div>Vie</div><div>Sáb</div>
        </div>
        <div className="grid grid-cols-7 gap-1 mt-2">
          {blanks.map((_, i) => <div key={`blank-${i}`}></div>)}
          {days.map(day => {
            const date = new Date(year, month, day);
            const isSelected = date.toDateString() === currentDate.toDateString();
            return (
              <button
                key={day}
                onClick={() => onDateSelect(date)}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                  isSelected ? 'bg-brand-orange text-white' : 'hover:bg-gray-200 text-gray-800'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Fixed Turns Modal Component
const FixedTurnsModal: React.FC<{
  allReservations: Reservation[];
  courts: Court[];
  onClose: () => void;
  onDeleteFixedTurn: (turn: Reservation) => void;
}> = ({ allReservations, courts, onClose, onDeleteFixedTurn }) => {
  const getDayOfWeek = (dateString: string) => {
    const date = new Date(`${dateString}T12:00:00`);
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return days[date.getUTCDay()];
  };

  const uniqueFixedTurns = useMemo(() => {
    const fixedReservations = allReservations.filter(r => r.isFixed);
    const uniqueTurns = new Map<string, Reservation>();

    fixedReservations.forEach(res => {
      const dayOfWeek = getDayOfWeek(res.date);
      const key = `${res.customerName}-${dayOfWeek}-${res.startTime}-${res.endTime}-${res.courtId}`;
      if (!uniqueTurns.has(key)) {
        uniqueTurns.set(key, res);
      }
    });
    return Array.from(uniqueTurns.values());
  }, [allReservations]);

  const getCourtName = (courtId: number) => {
    return courts.find(c => c.id === courtId)?.name || `Cancha #${courtId}`;
  };

  const handleDeleteFixedTurn = (turnToDelete: Reservation) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar todos los turnos fijos de ${turnToDelete.customerName}? Esta acción es irreversible.`)) {
      return;
    }
    onDeleteFixedTurn(turnToDelete);
  };


  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Listado de Turnos Fijos</h3>
        {uniqueFixedTurns.length > 0 ? (
          <ul className="space-y-3">
            {uniqueFixedTurns.map((turn) => (
              <li key={`${turn.id}-unique`} className="p-4 bg-gray-100 rounded-lg flex justify-between items-center">
                <div>
                  <p className="font-bold text-gray-900">{turn.customerName}</p>
                  <p className="text-sm text-gray-600">
                    {getDayOfWeek(turn.date)} de {turn.startTime} a {turn.endTime}
                  </p>
                  <p className="text-sm text-gray-500 font-semibold">
                    {getCourtName(turn.courtId)}
                  </p>
                </div>
                <div>
                  <button
                    onClick={() => handleDeleteFixedTurn(turn)}
                    className="text-red-600 hover:text-red-800 p-2 rounded-full hover:bg-red-100"
                    title="Eliminar turno fijo permanentemente"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-gray-500 py-8">No hay turnos fijos registrados.</p>
        )}
        <div className="flex justify-end mt-6">
          <button onClick={onClose} className="px-6 py-2 bg-danger text-white rounded-lg">Cerrar</button>
        </div>
      </div>
    </div>
  );
};

// Reservation Details Modal Component
const ReservationDetailsModal: React.FC<{
  reservation: Reservation;
  onClose: () => void;
  courtPricePerHour: number;
  courts: Court[];
}> = ({ reservation, onClose, courtPricePerHour, courts }) => {
    const { customerName, startTime, endTime, courtId } = reservation;
    const court = courts.find(c => c.id === courtId);
    
    const duration = endTime ? (new Date(`1970-01-01T${endTime}`).getTime() - new Date(`1970-01-01T${startTime}`).getTime()) / 3600000 : 0;
    const totalCost = duration * courtPricePerHour;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center border-b pb-3">Detalles de la Reserva</h3>
                <div className="space-y-4 text-gray-700">
                    <div className="flex justify-between">
                        <span className="font-semibold">Cliente:</span>
                        <span className="font-bold">{customerName}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="font-semibold">Horario:</span>
                        <span>{startTime} - {endTime} ({duration} hs)</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="font-semibold">Cancha:</span>
                        <span>{court?.name || 'N/A'}</span>
                    </div>
                     <div className="flex justify-between items-center pt-2 border-t mt-4">
                        <span className="font-semibold text-lg">Costo Total:</span>
                        <span className="font-bold text-xl text-primary">${totalCost.toLocaleString()}</span>
                    </div>
                </div>
                <div className="flex justify-end mt-8">
                    <button onClick={onClose} className="px-6 py-2 bg-secondary text-white rounded-lg hover:bg-blue-700">Cerrar</button>
                </div>
            </div>
        </div>
    );
};

export default ReservationsView;