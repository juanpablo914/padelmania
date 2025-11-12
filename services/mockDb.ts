import { PeriodComparisonData, SalesByHourData, PaymentMethodData, SalesTrendData, Reservation } from '../types.ts';

export const getPeriodComparisonData = (): PeriodComparisonData => ({
  currentWeek: {
    sales: 450000,
    expenses: 80000,
    profit: 370000,
    occupation: 85,
  },
  previousWeek: {
    sales: 420000,
    expenses: 75000,
    profit: 345000,
    occupation: 82,
  },
});

export const getSalesByHourData = (): SalesByHourData[] => [
  { time: "09:00-10:00", sales: 15000 },
  { time: "10:00-11:00", sales: 18000 },
  { time: "11:00-12:00", sales: 22000 },
  { time: "17:00-18:00", sales: 30000 },
  { time: "18:00-19:00", sales: 45000 },
  { time: "19:00-20:00", sales: 60000 },
  { time: "20:00-21:00", sales: 55000 },
  { time: "21:00-22:00", sales: 40000 },
];

export const getPaymentMethodData = (): PaymentMethodData[] => [
  { name: 'Efectivo', value: 250000, color: '#4CAF50' },
  { name: 'Mercado Pago', value: 120000, color: '#00BFFF' },
  { name: 'Transferencia', value: 80000, color: '#FFC107' },
];

export const getSalesTrendData = (): SalesTrendData[] => [
    { day: "Lunes", courts: 50000, buffet: 15000 },
    { day: "Martes", courts: 55000, buffet: 18000 },
    { day: "Miércoles", courts: 60000, buffet: 20000 },
    { day: "Jueves", courts: 65000, buffet: 22000 },
    { day: "Viernes", courts: 80000, buffet: 30000 },
    { day: "Sábado", courts: 90000, buffet: 40000 },
    { day: "Domingo", courts: 70000, buffet: 25000 },
];

// This function seems to be a remnant from when mock data was used for reservations.
// The app now uses apiService for this. Implementing a mock to satisfy imports.
export const getReservationsData = (date: string): Reservation[] => {
    console.warn(`[mockDb] getReservationsData called for ${date}. This should be handled by apiService.`);
    return [];
};
