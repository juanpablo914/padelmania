import React, { useState, useMemo, useEffect } from 'react';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { Product, Sale, CartItem, Table } from '../types.ts';
import { Plus, Minus, X, CreditCard, DollarSign, Smartphone, Users, ArrowDownCircle } from 'lucide-react';

interface BuffetPOSProps {
  products: Product[];
  addSale: (saleData: Omit<Sale, 'id' | 'timestamp'>) => void;
  onUpdateProduct: (product: Product) => void;
  isCajaOpen: boolean;
  tables: Table[];
  onTablesChange: (tables: Table[]) => void;
}

const BuffetPOS: React.FC<BuffetPOSProps> = ({ products, addSale, onUpdateProduct, isCajaOpen, tables, onTablesChange }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);
  const [isTablesModalOpen, setTablesModalOpen] = useState(false);
  const [isCreateTableModalOpen, setCreateTableModalOpen] = useState(false);
  const [isCashOutModalOpen, setCashOutModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [activeTableId, setActiveTableId] = useState<number | null>(null);

  const activeTable = useMemo(() => tables.find(t => t.id === activeTableId), [tables, activeTableId]);
  
  // Sync cart with active table
  useEffect(() => {
    setCart(activeTable?.cart || []);
  }, [activeTable]);

  const categories = ['Todos', ...Array.from(new Set(products.map(p => p.category)))];

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'Todos' || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch && p.stock > 0;
  });

  const updateCart = (newCart: CartItem[]) => {
    if (activeTableId) {
      onTablesChange(
        tables.map(t => t.id === activeTableId ? { ...t, cart: newCart } : t)
      );
    }
    setCart(newCart);
  };
  
  const addToCart = (product: Product) => {
    const currentCart = activeTable?.cart || cart;
    const existingItem = currentCart.find(item => item.id === product.id);
    let newCart;
    if (existingItem) {
      if (existingItem.quantity < product.stock) {
        newCart = currentCart.map(item =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        newCart = currentCart;
      }
    } else {
      newCart = [...currentCart, { ...product, quantity: 1 }];
    }
    updateCart(newCart);
  };

  const updateQuantity = (productId: number, newQuantity: number) => {
    const productInStock = products.find(p => p.id === productId);
    if (!productInStock) return;
    
    const currentCart = activeTable?.cart || cart;
    let newCart;

    if (newQuantity <= 0) {
      newCart = currentCart.filter(item => item.id !== productId);
    } else if (newQuantity > productInStock.stock) {
      newCart = currentCart.map(item =>
        item.id === productId ? { ...item, quantity: productInStock.stock } : item
      );
    } else {
      newCart = currentCart.map(item =>
        item.id === productId ? { ...item, quantity: newQuantity } : item
      );
    }
    updateCart(newCart);
  };

  const removeFromCart = (productId: number) => {
    const currentCart = activeTable?.cart || cart;
    const newCart = currentCart.filter(item => item.id !== productId);
    updateCart(newCart);
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handleCheckout = (paymentMethod: 'Efectivo' | 'Transferencia' | 'Mercado Pago' | string) => {
    if (cart.length === 0 || !paymentMethod) return;

    const saleConcept = cart.map(item => `${item.quantity}x ${item.name}`).join(', ');
    
    addSale({
      concept: saleConcept,
      customerName: activeTable ? `Mesa: ${activeTable.name}` : 'Cliente Buffet',
      paymentMethod,
      amount: total,
      origin: 'Buffet',
    });

    for (const cartItem of cart) {
      const product = products.find(p => p.id === cartItem.id);
      if (product) {
        onUpdateProduct({ ...product, stock: product.stock - cartItem.quantity });
      }
    }
    
    if (activeTableId) {
        onTablesChange(tables.filter(t => t.id !== activeTableId));
        setActiveTableId(null);
    }
    setCart([]);
    setPaymentModalOpen(false);
  };
  
  const handleCreateTable = (name: string, comment: string) => {
    const newTable: Table = {
        id: Date.now(),
        name,
        comment: comment || undefined,
        cart: [],
    };
    onTablesChange([...tables, newTable]);
  };
  
  const handleSelectTable = (tableId: number) => {
    setActiveTableId(tableId);
    setTablesModalOpen(false);
  };

  const handleDeselectTable = () => {
    setActiveTableId(null);
    setCart([]);
  };

  const CashOutModal = ({ onClose, onConfirm }: { onClose: () => void; onConfirm: (reason: string, amount: number, paymentMethod: 'Efectivo' | 'Transferencia') => void; }) => {
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<'Efectivo' | 'Transferencia'>('Efectivo');

    const handleSubmit = () => {
        const numericAmount = parseFloat(amount);
        if (!reason.trim() || isNaN(numericAmount) || numericAmount <= 0) {
            alert('Por favor complete todos los campos con valores válidos.');
            return;
        }
        onConfirm(reason, numericAmount, paymentMethod);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Registrar Salida de Dinero</h3>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="cashout-reason" className="font-semibold text-sm text-gray-800">Motivo / Concepto</label>
                        <input
                            id="cashout-reason"
                            type="text"
                            value={reason}
                            onChange={e => setReason(e.target.value)}
                            className="w-full p-2 border rounded mt-1 bg-white text-gray-800"
                            placeholder="Ej: Pago a proveedor, compra de hielo"
                            autoFocus
                        />
                    </div>
                    <div>
                        <label htmlFor="cashout-amount" className="font-semibold text-sm text-gray-800">Monto</label>
                        <input
                            id="cashout-amount"
                            type="number"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            className="w-full p-2 border rounded mt-1 bg-white text-gray-800"
                            placeholder="0.00"
                        />
                    </div>
                    <div>
                        <label className="font-semibold text-sm text-gray-800">Método de Pago</label>
                        <div className="flex gap-4 mt-1">
                            <button onClick={() => setPaymentMethod('Efectivo')} className={`flex-1 p-2 rounded border-2 text-black ${paymentMethod === 'Efectivo' ? 'border-primary bg-green-50 font-semibold' : 'border-gray-300'}`}>Efectivo</button>
                            <button onClick={() => setPaymentMethod('Transferencia')} className={`flex-1 p-2 rounded border-2 text-black ${paymentMethod === 'Transferencia' ? 'border-primary bg-green-50 font-semibold' : 'border-gray-300'}`}>Transferencia</button>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end gap-4 border-t pt-4 mt-6">
                    <button onClick={onClose} className="px-6 py-2 bg-gray-300 text-gray-800 rounded-lg">Cancelar</button>
                    <button onClick={handleSubmit} className="px-6 py-2 bg-danger text-white rounded-lg">Confirmar Salida</button>
                </div>
            </div>
        </div>
    );
  };

  const PaymentModal = () => {
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
    const [cashReceived, setCashReceived] = useState<string>('');
    
    const change = Number(cashReceived) >= total ? Number(cashReceived) - total : 0;
    const isPayDisabled = !selectedPaymentMethod || (selectedPaymentMethod === 'Efectivo' && (Number(cashReceived) < total || cashReceived === ''));

    const handleMethodSelection = (method: string) => {
        setSelectedPaymentMethod(method);
        if (method !== 'Efectivo') {
            setCashReceived('');
        }
    };
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-lg space-y-4">
          <h3 className="text-2xl font-bold text-center text-gray-800">Finalizar Venta</h3>
          <div className="text-center bg-gray-100 p-3 rounded-md">
              <p className="text-gray-600">Total a Pagar</p>
              <p className="text-4xl font-bold text-primary">${total.toFixed(2)}</p>
          </div>
          
          <div className="border rounded-lg overflow-hidden max-h-60 overflow-y-auto">
            <table className="min-w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase">Cant.</th>
                  <th className="py-2 px-3 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                  <th className="py-2 px-3 text-right text-xs font-medium text-gray-500 uppercase">Total</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {cart.map(item => (
                  <tr key={item.id}>
                    <td className="px-3 py-2 whitespace-nowrap text-sm font-bold text-black">{item.quantity}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-700">{item.name}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-sm text-gray-800 text-right font-semibold">${(item.quantity * item.price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-end pr-2">
            <p className="text-lg font-bold text-gray-800">Subtotal: ${total.toFixed(2)}</p>
          </div>

          <div>
              <h4 className="font-semibold mb-3 text-center text-gray-700">Seleccionar Método de Pago</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                   <button onClick={() => handleMethodSelection('Efectivo')} className={`flex items-center justify-center gap-2 w-full p-3 rounded-lg font-bold transition-colors border-2 ${selectedPaymentMethod === 'Efectivo' ? 'bg-green-500 text-white border-green-600' : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'}`}>
                      <DollarSign size={20} /> Efectivo
                  </button>
                  <button onClick={() => handleMethodSelection('Mercado Pago')} className={`flex items-center justify-center gap-2 w-full p-3 rounded-lg font-bold transition-colors border-2 ${selectedPaymentMethod === 'Mercado Pago' ? 'bg-blue-500 text-white border-blue-600' : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'}`}>
                      <CreditCard size={20} /> Mercado Pago
                  </button>
                  <button onClick={() => handleMethodSelection('Transferencia')} className={`flex items-center justify-center gap-2 w-full p-3 rounded-lg font-bold transition-colors border-2 ${selectedPaymentMethod === 'Transferencia' ? 'bg-gray-700 text-white border-gray-800' : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'}`}>
                      <Smartphone size={20} /> Transferencia
                  </button>
              </div>
          </div>
          
          {selectedPaymentMethod === 'Efectivo' && (
            <div className="bg-gray-100 p-4 rounded-lg space-y-3 transition-all duration-300">
                <div>
                    <label htmlFor="cash-received" className="block text-sm font-medium text-gray-700 mb-1">Paga con:</label>
                    <input
                        type="number"
                        id="cash-received"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        className="w-full p-2 rounded bg-white text-gray-800 border border-gray-300 text-lg"
                        placeholder="0.00"
                    />
                </div>
                {Number(cashReceived) >= total && cashReceived !== '' && (
                    <div className="text-right">
                        <span className="text-gray-600">Vuelto: </span>
                        <span className="text-2xl font-bold text-success">${change.toFixed(2)}</span>
                    </div>
                )}
            </div>
          )}

          <div className="flex justify-end gap-4 pt-4 border-t mt-4">
              <button onClick={() => setPaymentModalOpen(false)} className="px-6 py-2 bg-danger text-white rounded-lg">Cancelar</button>
              <button 
                onClick={() => handleCheckout(selectedPaymentMethod!)} 
                disabled={isPayDisabled}
                className="px-8 py-2 bg-success text-white rounded-lg font-bold disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                Pagar
              </button>
          </div>
        </div>
      </div>
    );
  }

  const CreateTableModal = ({ onClose, onConfirm }: { onClose: () => void, onConfirm: (name: string, comment: string) => void }) => {
    const [name, setName] = useState('');
    const [comment, setComment] = useState('');

    const handleAccept = () => {
        if (!name.trim()) {
            alert('Por favor, ingrese un nombre o número para la mesa.');
            return;
        }
        onConfirm(name, comment);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Crear Nueva Mesa</h3>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="table-name" className="font-semibold text-sm text-gray-800">Nombre o Número de Mesa</label>
                        <input
                            id="table-name"
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="w-full p-2 border rounded mt-1 bg-white text-gray-800"
                            autoFocus
                        />
                    </div>
                    <div>
                        <label htmlFor="table-comment" className="font-semibold text-sm text-gray-800">Comentario (Opcional)</label>
                        <input
                            id="table-comment"
                            type="text"
                            value={comment}
                            onChange={e => setComment(e.target.value)}
                            className="w-full p-2 border rounded mt-1 bg-white text-gray-800"
                        />
                    </div>
                </div>
                <div className="flex justify-end gap-4 border-t pt-4 mt-6">
                    <button onClick={onClose} className="px-6 py-2 bg-danger text-white rounded-lg">Cancelar</button>
                    <button onClick={handleAccept} className="px-6 py-2 bg-success text-white rounded-lg">Aceptar</button>
                </div>
            </div>
        </div>
    );
  };


  const TablesModal = () => {
    const handleCreateClick = () => {
        setCreateTableModalOpen(true);
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center mb-4 border-b pb-4">
                    <h3 className="text-2xl font-bold text-gray-800">Mesas Abiertas</h3>
                    <button 
                        onClick={handleCreateClick} 
                        className="bg-success text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 disabled:bg-gray-400 disabled:cursor-not-allowed"
                        disabled={!isCajaOpen}
                        title={!isCajaOpen ? "Debe abrir la caja para crear mesas" : "Crear una nueva mesa"}
                    >
                        <Plus size={18} /> Crear Mesa
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {tables.length === 0 ? (
                        <p className="text-center text-gray-500 py-16">No hay mesas abiertas.</p>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {tables.map(table => {
                                const tableTotal = table.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
                                const itemCount = table.cart.reduce((sum, item) => sum + item.quantity, 0);
                                return (
                                    <button key={table.id} onClick={() => handleSelectTable(table.id)} className="bg-slate-800 text-white p-4 rounded-lg text-left hover:bg-brand-orange hover:text-black transition-colors flex flex-col justify-between">
                                        <div>
                                            <p className="font-bold text-lg truncate">{table.name}</p>
                                            {table.comment && <p className="text-xs text-gray-400 italic truncate">{table.comment}</p>}
                                            <p className="text-sm mt-1">{itemCount} productos</p>
                                        </div>
                                        <p className="text-2xl font-bold mt-2">${tableTotal.toFixed(2)}</p>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>
                <div className="flex justify-end mt-6">
                    <button onClick={() => setTablesModalOpen(false)} className="px-6 py-2 bg-danger text-white rounded-lg">Cerrar</button>
                </div>
            </div>
        </div>
    );
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-gray-50">
      {isPaymentModalOpen && <PaymentModal />}
      {isTablesModalOpen && <TablesModal />}
      {isCreateTableModalOpen && (
          <CreateTableModal 
              onClose={() => setCreateTableModalOpen(false)}
              onConfirm={(name, comment) => {
                  handleCreateTable(name, comment);
                  setCreateTableModalOpen(false);
              }}
          />
      )}
       {isCashOutModalOpen && (
        <CashOutModal
          onClose={() => setCashOutModalOpen(false)}
          onConfirm={(reason, amount, paymentMethod) => {
            addSale({
              concept: reason,
              amount: -amount,
              paymentMethod,
              origin: 'Gasto',
              customerName: 'Retiro Caja',
            });
            setCashOutModalOpen(false);
          }}
        />
      )}
      {/* Product Grid */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
            <input 
                type="text"
                placeholder="Buscar producto..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full max-w-sm p-3 border rounded-lg shadow-sm bg-white text-gray-800"
            />
            <div className="flex items-center gap-2">
              <button 
                  onClick={() => setTablesModalOpen(true)}
                  className="bg-secondary text-white font-bold py-3 px-5 rounded-lg flex items-center gap-2"
              >
                  <Users size={20} /> Mesas ({tables.length})
              </button>
              <button 
                  onClick={() => setCashOutModalOpen(true)}
                  disabled={!isCajaOpen}
                  title={!isCajaOpen ? "Debe abrir la caja para registrar salidas" : "Registrar Salida"}
                  className="bg-danger text-white font-bold py-3 px-5 rounded-lg flex items-center gap-2 disabled:bg-gray-400"
              >
                  <ArrowDownCircle size={20} /> Salidas
              </button>
            </div>
        </div>
         <div className="flex gap-2 mb-4 flex-wrap">
            {categories.map(cat => (
                <button 
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${selectedCategory === cat ? 'bg-brand-orange text-black' : 'bg-white text-gray-700 hover:bg-gray-200'}`}
                >{cat}</button>
            ))}
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredProducts.map(product => (
            <button
              key={product.id}
              onClick={() => addToCart(product)}
              disabled={product.stock <= 0}
              className="bg-white rounded-lg shadow-md p-3 text-center flex flex-col justify-between hover:shadow-lg transition-shadow disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <img src={product.imageUrl} alt={product.name} className="w-full h-24 object-contain mb-2" />
              <div className="flex-1 flex flex-col justify-end">
                <h4 className="font-semibold text-sm text-gray-800">{product.name}</h4>
                <p className="font-bold text-lg text-primary">${product.price.toFixed(2)}</p>
                <p className={`text-xs font-medium ${product.stock <= 5 ? 'text-red-500' : 'text-gray-500'}`}>Stock: {product.stock}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Cart */}
      <div className="w-96 bg-white shadow-lg flex flex-col p-6">
        <div className="border-b pb-4 mb-4">
            {activeTable ? (
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Consumo de:</h3>
                    <div className="flex justify-between items-center bg-slate-800 text-brand-orange p-2 rounded-md">
                        <span className="text-xl font-bold">{activeTable.name}</span>
                        <button onClick={handleDeselectTable} className="text-xs bg-danger text-white px-2 py-1 rounded hover:bg-red-700">
                           Desvincular
                        </button>
                    </div>
                </div>
            ) : (
                 <h3 className="text-2xl font-bold text-gray-800">Carrito de Compras</h3>
            )}
        </div>
        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <p className="text-gray-500 text-center mt-10">
                {activeTableId ? "Añada productos a la mesa." : "El carrito está vacío."}
            </p>
          ) : (
            <ul className="space-y-4">
              {cart.map(item => (
                <li key={item.id} className="flex items-center gap-4">
                  <img src={item.imageUrl} alt={item.name} className="w-16 h-16 object-contain rounded-md bg-gray-100" />
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-black">{item.name}</p>
                    <p className="text-gray-600 font-bold">${(item.quantity * item.price).toFixed(2)}</p>
                     <div className="flex items-center gap-2 mt-1">
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="w-6 h-6 bg-danger text-white rounded-full flex items-center justify-center text-lg font-bold">-</button>
                        <span className="font-bold text-black">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="w-6 h-6 bg-success text-white rounded-full flex items-center justify-center text-lg font-bold">+</button>
                    </div>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-red-500 hover:text-red-700"><X size={16} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t pt-6 mt-6">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xl font-bold text-gray-800">Total:</span>
            <span className="text-2xl font-bold text-primary">${total.toFixed(2)}</span>
          </div>
          {!isCajaOpen && (
              <p className="text-center text-red-600 bg-red-100 p-2 rounded-md mb-3 text-sm font-semibold">
                  La caja está cerrada. No se pueden registrar ventas.
              </p>
          )}
          <button
            onClick={() => setPaymentModalOpen(true)}
            disabled={cart.length === 0 || !isCajaOpen}
            className="w-full bg-success text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Cobrar
          </button>
        </div>
      </div>
    </div>
  );
};

export default BuffetPOS;