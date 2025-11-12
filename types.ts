export type ReservationStatus = 'available' | 'reserved' | 'occupied' | 'past' | 'maintenance';

export interface Reservation {
  id: string;
  date: string; // YYYY-MM-DD
  courtId: number;
  startTime: string; // HH:MM
  endTime?: string;
  customerName: string;
  phone?: string;
  status: ReservationStatus;
  isFixed?: boolean;
}

export interface Court {
  id: number;
  name: string;
  status: 'active' | 'maintenance';
}

export interface Sale {
  id: number;
  timestamp: Date;
  concept: string;
  customerName?: string;
  paymentMethod: 'Efectivo' | 'Transferencia' | 'Mercado Pago' | string;
  amount: number;
  origin: 'Cancha' | 'Buffet' | 'Gasto';
}

export interface Product {
  id: number;
  name: string;
  description: string;
  category: 'Bebidas' | 'Comidas' | 'Snacks' | string;
  price: number;
  costPrice: number;
  stock: number;
  imageUrl: string;
  dueDate?: string; // YYYY-MM-DD
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Table {
  id: number;
  name: string;
  comment?: string;
  cart: CartItem[];
}

export type UserRole = 'admin' | 'operator';

export interface User {
  id: number;
  username: string;
  password?: string; // Should be handled securely, not stored in plain text
  role: UserRole;
}

export interface CajaSession {
  id: number;
  openingTimestamp: Date;
  closingTimestamp: Date;
  initialCash: number;
  sales: Sale[];
}


// For Dashboard & Gemini Service
export interface WeekData {
  sales: number;
  expenses: number;
  profit: number;
  occupation: number;
}

export interface PeriodComparisonData {
  currentWeek: WeekData;
  previousWeek: WeekData;
}

export interface SalesByHourData {
  time: string; // "HH:MM-HH:MM"
  sales: number;
}

export interface PaymentMethodData {
  name: string;
  value: number;
  color: string;
}

export interface SalesTrendData {
  day: string; // "Lunes", "Martes", etc.
  courts: number;
  buffet: number;
}