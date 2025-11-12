import React, { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  LayoutDashboard,
  CalendarDays,
  BarChart3,
  Archive,
  ShoppingCart,
  Users,
  History,
  LogOut,
} from 'lucide-react';
import Dashboard from './components/Dashboard.tsx';
import ReservationsView from './components/ReservationsView.tsx';
import SalesView from './components/SalesView.tsx';
import BuffetPOS from './components/BuffetPOS.tsx';
import StockManagement from './components/StockManagement.tsx';
import ConfigurationView from './components/ConfigurationView.tsx';
import CashHistoryView from './components/CashHistoryView.tsx';
import LoginView from './components/LoginView.tsx';
import { Product, Sale, Court, Reservation, User, CajaSession, Table } from './types.ts';
import apiService from './services/apiService.ts';

type View = 'dashboard' | 'reservations' | 'sales' | 'pos' | 'stock' | 'config' | 'cashHistory';

const toYMD = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('reservations');
  const [isInitialized, setIsInitialized] = useState(false);
  
  // Auth state
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // App-level state
  const [products, setProducts] = useState<Product[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [courtPricePerHour, setCourtPricePerHour] = useState<number>(3000);
  const [users, setUsers] = useState<User[]>([]);
  const [cajaHistory, setCajaHistory] = useState<CajaSession[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  
  // State for Cash Register
  const [isCajaOpen, setIsCajaOpen] = useState(false);
  const [initialCash, setInitialCash] = useState(0);
  const [cajaOpeningTimestamp, setCajaOpeningTimestamp] = useState<Date | null>(null);

  const fetchInitialData = useCallback(async () => {
    try {
        const initialState = await apiService.getAppState();
        setProducts(initialState.products);
        setCourts(initialState.courts);
        setSales(initialState.sales.map(s => ({...s, timestamp: new Date(s.timestamp)})));
        setReservations(initialState.reservations);
        setUsers(initialState.users);
        setCajaHistory(initialState.cajaHistory.map(ch => ({
            ...ch, 
            openingTimestamp: new Date(ch.openingTimestamp),
            closingTimestamp: new Date(ch.closingTimestamp),
            sales: ch.sales.map(s => ({...s, timestamp: new Date(s.timestamp)}))
        })));
        setTables(initialState.tables);
        // NOTE: Caja state will be handled separately by specific endpoints
    } catch (error) {
        console.error("Failed to fetch initial app state:", error);
        // If token is invalid, log out
        handleLogout();
    } finally {
        setIsInitialized(true);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    if (token && user) {
        apiService.setAuthToken(token);
        setCurrentUser(JSON.parse(user));
        fetchInitialData();
    } else {
        setIsInitialized(true);
    }
  }, [fetchInitialData]);

  // Auth handlers
  const handleLogin = async (username, password) => {
    try {
        const { token, user } = await apiService.login(username, password);
        localStorage.setItem('authToken', token);
        localStorage.setItem('currentUser', JSON.stringify(user));
        apiService.setAuthToken(token);
        setCurrentUser(user);
        await fetchInitialData();
        return true;
    } catch (error) {
        console.error('Login failed:', error);
        return false;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    apiService.setAuthToken(null);
    setCurrentUser(null);
    // Reset all state
    setProducts([]);
    setCourts([]);
    setSales([]);
    setReservations([]);
    setUsers([]);
    setCajaHistory([]);
    setTables([]);
  };


  // Data modification handlers
  const handleAddSale = async (saleData: Omit<Sale, 'id' | 'timestamp'>) => {
    const newSaleData = { ...saleData, timestamp: new Date() };
    const newSale = await apiService.createSale(newSaleData);
    setSales(prevSales => [{ ...newSale, timestamp: new Date(newSale.timestamp) }, ...prevSales]);
  };

  const handleAddProduct = async (productData: Omit<Product, 'id'>) => {
      const newProduct = await apiService.createProduct(productData);
      setProducts(prev => [...prev, newProduct]);
  };

  const handleUpdateProduct = async (product: Product) => {
      const updatedProduct = await apiService.updateProduct(product.id, product);
      setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
  };

  const handleDeleteProduct = async (productId: number) => {
      await apiService.deleteProduct(productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
  };
  
  const handleAddCourt = async (court: Omit<Court, 'id'>) => {
      const newCourt = await apiService.createCourt(court);
      setCourts(prev => [...prev, newCourt]);
  };
  const handleUpdateCourt = async (court: Court) => {
      const updatedCourt = await apiService.updateCourt(court.id, court);
      setCourts(prev => prev.map(c => c.id === updatedCourt.id ? updatedCourt : c));
  };
  const handleDeleteCourt = async (courtId: number) => {
      await apiService.deleteCourt(courtId);
      setCourts(prev => prev.filter(c => c.id !== courtId));
  };
  
  const handlePriceChange = (newPrice: number) => {
      // This might become a general configuration setting in the backend
      setCourtPricePerHour(newPrice);
      console.warn("Precio de la cancha guardado localmente, considere mover esto a una configuración de backend.");
  };
  
  const handleAddUser = async (user: Omit<User, 'id'> & { password?: string }) => {
      const newUser = await apiService.createUser(user);
      setUsers(prev => [...prev, newUser]);
  };
  const handleUpdateUser = async (user: User) => {
      const updatedUser = await apiService.updateUser(user.id, user);
      setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
  };
  const handleDeleteUser = async (userId: number) => {
      await apiService.deleteUser(userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
  };

  const handleAddReservations = async (reservationsToAdd: Reservation[]) => {
      await apiService.createBulkReservations(reservationsToAdd);
      // Refetch reservations for the current date to ensure consistency
      await handleDateChange(new Date(reservationsToAdd[0].date));
  };
  
  const handleUpdateReservation = async (reservation: Reservation) => {
      const updatedReservation = await apiService.updateReservation(reservation.id, reservation);
      setReservations(prev => prev.map(r => r.id === updatedReservation.id ? updatedReservation : r));
  };

  const handleDeleteFixedTurn = async (turnToDelete: Reservation) => {
    // This logic needs a dedicated backend endpoint
    console.warn("Eliminación de turno fijo no implementada en el backend de ejemplo.");
  };

  const handleDateChange = async (date: Date) => {
    const dateString = toYMD(date);
    try {
        const newReservations = await apiService.getReservationsForDate(dateString);
        // Replace reservations for that day, keeping other days
        setReservations(prev => [...prev.filter(r => r.date !== dateString), ...newReservations]);
    } catch (error) {
        console.error(`Error fetching reservations for ${dateString}:`, error);
    }
  };
  
  const handleOpenCaja = (initialAmount: number) => {
    // This will be a call to the backend
    console.warn("Abrir caja no implementado en backend de ejemplo");
    setInitialCash(initialAmount);
    setCajaOpeningTimestamp(new Date());
    setIsCajaOpen(true);
  };

  const handleCloseCaja = () => {
    // This will be a call to the backend
    console.warn("Cerrar caja no implementado en backend de ejemplo");
    setIsCajaOpen(false);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'reservations', label: 'Reservas', icon: <CalendarDays size={20} /> },
    { id: 'pos', label: 'Punto de Venta', icon: <ShoppingCart size={20} /> },
    { id: 'sales', label: 'Ventas y Cobros', icon: <Archive size={20} /> },
    { id: 'cashHistory', label: 'Historial de Caja', icon: <History size={20} /> },
    { id: 'stock', label: 'Gestión de Stock', icon: <BarChart3 size={20} /> },
  ];

  const renderView = () => {
    if (!isInitialized || !currentUser) {
        return <div className="text-center p-10"><p className="text-lg">Cargando sistema...</p></div>;
    }
    switch (currentView) {
      case 'dashboard':
        return <Dashboard />;
      case 'reservations':
        return <ReservationsView 
                  addSale={handleAddSale} 
                  courts={courts}
                  courtPricePerHour={courtPricePerHour}
                  allReservations={reservations}
                  onAddReservations={handleAddReservations}
                  onUpdateReservation={handleUpdateReservation}
                  onDeleteFixedTurn={handleDeleteFixedTurn}
                  isCajaOpen={isCajaOpen}
                  onDateChange={handleDateChange}
                />;
      case 'sales':
        return <SalesView 
                  sales={sales} 
                  isCajaOpen={isCajaOpen}
                  onOpenCaja={handleOpenCaja}
                  onCloseCaja={handleCloseCaja}
                  initialCash={initialCash}
                />;
      case 'pos':
        return <BuffetPOS 
                  products={products} 
                  addSale={handleAddSale} 
                  onUpdateProduct={handleUpdateProduct}
                  isCajaOpen={isCajaOpen} 
                  tables={tables}
                  onTablesChange={setTables} // This might need backend sync
                />;
      case 'stock':
        return <StockManagement 
                  currentUser={currentUser}
                  products={products} 
                  onAddProduct={handleAddProduct}
                  onUpdateProduct={handleUpdateProduct}
                  onDeleteProduct={handleDeleteProduct}
                />;
       case 'cashHistory':
        return <CashHistoryView history={cajaHistory} />;
      case 'config':
        if (currentUser.role !== 'admin') {
            return <Dashboard />; // Redirect if not admin
        }
        return <ConfigurationView 
                  courts={courts} 
                  courtPricePerHour={courtPricePerHour}
                  onPriceChange={handlePriceChange}
                  users={users}
                  onAddCourt={handleAddCourt}
                  onUpdateCourt={handleUpdateCourt}
                  onDeleteCourt={handleDeleteCourt}
                  onAddUser={handleAddUser}
                  onUpdateUser={handleUpdateUser}
                  onDeleteUser={handleDeleteUser}
                  products={products}
                  sales={sales}
                  reservations={reservations}
                />;
      default:
        return <Dashboard />;
    }
  };

  if (!isInitialized) {
      return <div className="flex items-center justify-center h-screen"><p className="text-lg">Cargando sistema...</p></div>;
  }

  if (!currentUser) {
      return <LoginView onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <nav className="w-64 bg-slate-800 text-white flex flex-col">
        <div className="p-4 text-center border-b border-slate-700">
          <h1 className="text-2xl font-bold text-brand-orange">Padel Mania</h1>
        </div>
        <ul className="flex-1 p-2 space-y-2">
          {navItems.map(item => (
            <li key={item.id}>
              <button
                onClick={() => setCurrentView(item.id as View)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${
                  currentView === item.id
                    ? 'bg-brand-orange text-black font-bold'
                    : 'text-gray-300 hover:bg-slate-700'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
         <div className="p-2 border-t border-slate-700">
            {currentUser.role === 'admin' && (
                <button
                    onClick={() => setCurrentView('config')}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors mb-2 ${
                      currentView === 'config'
                        ? 'bg-brand-orange text-black font-bold'
                        : 'text-gray-300 hover:bg-slate-700'
                    }`}
                  >
                    <Settings size={20} />
                    <span>Configuración</span>
                </button>
            )}
            <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors text-gray-300 hover:bg-slate-700"
              >
                <LogOut size={20} />
                <span>Cerrar Sesión ({currentUser.username})</span>
            </button>
        </div>
      </nav>
      <main className="flex-1 p-8 overflow-y-auto">
        {renderView()}
      </main>
    </div>
  );
};

export default App;
