import React, { useState, useEffect, useMemo } from 'react';
import { Product, User } from '../types.ts';
import { Plus, Edit2, Trash2, UploadCloud, PackagePlus } from 'lucide-react';

interface StockManagementProps {
  currentUser: User;
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: number) => void;
}

const ConfirmationModal: React.FC<{
  product: Product;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ product, onClose, onConfirm }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Confirmar Eliminación</h3>
        <p className="text-gray-600 mb-6">
          ¿Estás seguro de que quieres eliminar el producto "<strong>{product.name}</strong>"? Esta acción es irreversible.
        </p>
        <div className="flex justify-end gap-4">
          <button onClick={onClose} className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300">
            Cancelar
          </button>
          <button onClick={onConfirm} className="px-6 py-2 bg-danger text-white rounded-lg hover:bg-red-600">
            Eliminar
          </button>
        </div>
      </div>
    </div>
  );
};

const RestockModal: React.FC<{
  product: Product;
  onClose: () => void;
  onConfirm: (updates: Partial<Product> & { quantityToAdd: number }) => void;
}> = ({ product, onClose, onConfirm }) => {
    const [quantityToAdd, setQuantityToAdd] = useState('');
    const [newDueDate, setNewDueDate] = useState('');
    const [newCostPrice, setNewCostPrice] = useState('');
    const [updateSalePrice, setUpdateSalePrice] = useState(true);

    const gainPercentage = useMemo(() => {
        if (product.costPrice > 0 && product.price > product.costPrice) {
            return (product.price - product.costPrice) / product.costPrice;
        }
        return 0;
    }, [product]);

    const suggestedSalePrice = useMemo(() => {
        const cost = parseFloat(newCostPrice);
        if (!isNaN(cost) && cost > 0 && gainPercentage > 0) {
            return cost * (1 + gainPercentage);
        }
        return null;
    }, [newCostPrice, gainPercentage]);

    const handleSubmit = () => {
        const updates: Partial<Product> & { quantityToAdd: number } = {
            quantityToAdd: parseInt(quantityToAdd, 10) || 0,
        };

        if (newDueDate) updates.dueDate = newDueDate;
        
        const cost = parseFloat(newCostPrice);
        if (!isNaN(cost) && cost > 0) {
            updates.costPrice = cost;
            if (updateSalePrice && suggestedSalePrice) {
                updates.price = parseFloat(suggestedSalePrice.toFixed(2));
            }
        }
        
        if (updates.quantityToAdd > 0) {
            onConfirm(updates);
        } else {
            alert('Por favor, ingrese una cantidad válida.');
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
                <h3 className="text-xl font-bold text-gray-800 mb-2">Cargar Stock: {product.name}</h3>
                <p className="text-sm text-gray-500 mb-4">Stock actual: {product.stock} unidades.</p>
                <div className="space-y-4">
                    <div>
                        <label className="font-semibold text-sm text-gray-800">Cantidad a Agregar</label>
                        <input type="number" value={quantityToAdd} onChange={e => setQuantityToAdd(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800" autoFocus required />
                    </div>
                    <div>
                        <label className="font-semibold text-sm text-gray-800">Nueva Fecha de Vencimiento (Opcional)</label>
                        <input type="date" value={newDueDate} onChange={e => setNewDueDate(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800" />
                    </div>
                    <div>
                        <label className="font-semibold text-sm text-gray-800">Nuevo Precio de Costo (Opcional)</label>
                        <input type="number" step="0.01" placeholder={`Actual: $${product.costPrice.toFixed(2)}`} value={newCostPrice} onChange={e => setNewCostPrice(e.target.value)} className="w-full p-2 border rounded mt-1 bg-white text-gray-800" />
                    </div>
                    {suggestedSalePrice && (
                        <div className="p-3 bg-gray-100 rounded-md">
                            <div className="flex items-center">
                                <input type="checkbox" id="updatePrice" checked={updateSalePrice} onChange={e => setUpdateSalePrice(e.target.checked)} className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded" />
                                <label htmlFor="updatePrice" className="ml-2 block text-sm text-gray-900">
                                    Actualizar precio de venta a <span className="font-bold">${suggestedSalePrice.toFixed(2)}</span> (mantiene margen de ganancia).
                                </label>
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex justify-end gap-4 border-t pt-4 mt-6">
                    <button onClick={onClose} className="px-6 py-2 bg-danger text-white rounded-lg">Cancelar</button>
                    <button onClick={handleSubmit} className="px-6 py-2 bg-success text-white rounded-lg">Guardar Carga</button>
                </div>
            </div>
        </div>
    );
};


const StockManagement: React.FC<StockManagementProps> = ({ currentUser, products, onAddProduct, onUpdateProduct, onDeleteProduct }) => {
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [productToRestock, setProductToRestock] = useState<Product | null>(null);

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const openModal = (product: Product | null = null) => {
    setEditingProduct(product);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingProduct(null);
  };

  const handleSave = (productToSave: Product | Omit<Product, 'id'>) => {
    if ('id' in productToSave && productToSave.id) {
      onUpdateProduct(productToSave as Product);
    } else {
      onAddProduct(productToSave);
    }
    closeModal();
  };
  
  const handleDeleteRequest = (product: Product) => {
    setProductToDelete(product);
  };

  const confirmDelete = () => {
    if (!productToDelete) return;
    onDeleteProduct(productToDelete.id);
    setProductToDelete(null);
  };

  const handleRestock = (updates: Partial<Product> & { quantityToAdd: number }) => {
    if (!productToRestock) return;
    
    const { quantityToAdd, ...productUpdates } = updates;
    
    const updatedProduct = {
        ...productToRestock,
        ...productUpdates,
        stock: productToRestock.stock + quantityToAdd,
    };
    
    onUpdateProduct(updatedProduct);
    setProductToRestock(null);
  };

  const getDueDateColor = (dueDate?: string): string => {
    if (!dueDate) return 'text-gray-500';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expirationDate = new Date(dueDate.replace(/-/g, '/')); // Use local timezone
    expirationDate.setHours(0, 0, 0, 0);

    if (expirationDate < today) {
        return 'text-red-600 font-bold';
    }

    const diffTime = expirationDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 7) {
        return 'text-yellow-600 font-bold';
    }
    
    return 'text-gray-800';
  };

  const ProductModal = () => {
    const [productData, setProductData] = useState<Omit<Product, 'id'>>(() => {
        const defaults = { name: '', description: '', category: 'Bebidas', price: 0, costPrice: 0, stock: 0, imageUrl: '', dueDate: '' };
        return editingProduct ? { ...editingProduct, dueDate: editingProduct.dueDate || '' } : defaults;
    });
    const [gainPercentage, setGainPercentage] = useState<number | string>('');
    const [imagePreview, setImagePreview] = useState<string | null>(editingProduct?.imageUrl || null);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setImagePreview(result);
                setProductData({ ...productData, imageUrl: result });
            };
            reader.readAsDataURL(file);
        }
    };

    useEffect(() => {
        const { costPrice, price } = productData;
        if (costPrice != null && costPrice > 0 && price > costPrice) {
            const gain = ((price - costPrice) / costPrice) * 100;
            setGainPercentage(parseFloat(gain.toFixed(2)));
        } else {
            setGainPercentage('');
        }
    }, [productData.costPrice, productData.price]);

    const handlePercentageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const percentage = e.target.value;
        setGainPercentage(percentage);
        if (productData.costPrice != null && percentage) {
            const newPrice = productData.costPrice * (1 + parseFloat(percentage) / 100);
            setProductData({ ...productData, price: parseFloat(newPrice.toFixed(2)) });
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (editingProduct) {
        handleSave({ ...productData, id: editingProduct.id });
      } else {
        handleSave(productData);
      }
    };
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <h3 className="text-2xl font-bold text-gray-800 mb-6">{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Nombre del Producto</label>
                <input type="text" value={productData.name} onChange={e => setProductData({...productData, name: e.target.value})} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" required />
            </div>
             <div>
                <label className="block text-sm font-medium text-gray-700">Descripción</label>
                <textarea value={productData.description} onChange={e => setProductData({...productData, description: e.target.value})} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" rows={2}></textarea>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                  <label className="block text-sm font-medium text-gray-700">Cantidad (Stock)</label>
                  <input type="number" value={productData.stock} onChange={e => setProductData({...productData, stock: Number(e.target.value)})} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" required />
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700">Categoría</label>
                  <select value={productData.category} onChange={e => setProductData({...productData, category: e.target.value})} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" required>
                      <option value="Bebidas">Bebidas</option>
                      <option value="Comidas">Comidas</option>
                      <option value="Snacks">Snacks</option>
                  </select>
              </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Fecha de Vencimiento (Opcional)</label>
                <input 
                    type="date" 
                    value={productData.dueDate || ''} 
                    onChange={e => setProductData({...productData, dueDate: e.target.value})} 
                    className="mt-1 w-full p-2 border rounded bg-white text-gray-800" 
                />
            </div>
             <div className="grid grid-cols-3 gap-4">
               <div>
                  <label className="block text-sm font-medium text-gray-700">Precio de Costo</label>
                  <input type="number" step="0.01" value={productData.costPrice} onChange={e => setProductData({...productData, costPrice: Number(e.target.value)})} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" />
              </div>
               <div>
                  <label className="block text-sm font-medium text-gray-700">% Ganancia</label>
                  <input type="number" step="0.01" value={gainPercentage} onChange={handlePercentageChange} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" />
              </div>
               <div>
                  <label className="block text-sm font-medium text-gray-700">Precio de Venta</label>
                  <input type="number" step="0.01" value={productData.price} onChange={e => setProductData({...productData, price: Number(e.target.value)})} className="mt-1 w-full p-2 border rounded bg-white text-gray-800" required />
              </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Proveedor</label>
                {/* Asumiendo que el proveedor se guarda en la descripción por ahora */}
                <input type="text" placeholder="Nombre del proveedor" className="mt-1 w-full p-2 border rounded bg-white text-gray-800" />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Imagen del Producto</label>
                <div className="mt-1 flex items-center gap-4">
                    <div className="w-24 h-24 bg-gray-100 rounded-md flex items-center justify-center">
                        {imagePreview ? <img src={imagePreview} alt="Preview" className="w-full h-full object-contain rounded-md" /> : <span className="text-xs text-gray-400">Sin Imagen</span>}
                    </div>
                    <label htmlFor="file-upload" className="cursor-pointer bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2">
                        <UploadCloud size={16} />
                        Seleccionar Imagen
                    </label>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleImageChange} accept="image/*" />
                </div>
            </div>
            <div className="flex justify-end gap-4 pt-4">
              <button type="button" onClick={closeModal} className="px-6 py-2 bg-danger text-white rounded-lg">Cancelar</button>
              <button type="submit" className="px-6 py-2 bg-success text-white rounded-lg">Guardar</button>
            </div>
          </form>
        </div>
      </div>
    );
  };


  return (
    <div className="space-y-6">
      {isModalOpen && <ProductModal />}
      {productToRestock && (
        <RestockModal
            product={productToRestock}
            onClose={() => setProductToRestock(null)}
            onConfirm={handleRestock}
        />
      )}
      {productToDelete && (
        <ConfirmationModal
          product={productToDelete}
          onClose={() => setProductToDelete(null)}
          onConfirm={confirmDelete}
        />
      )}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-3xl font-bold text-gray-800">Gestión de Stock - Buffet</h2>
         <div className="flex items-center gap-4">
          <input 
            type="text" 
            placeholder="Buscar producto por nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="p-2 border rounded-lg"
          />
          <button onClick={() => openModal()} className="bg-brand-orange text-black font-bold py-2 px-4 rounded-lg shadow-md hover:bg-orange-600 transition-colors flex items-center gap-2">
              <Plus size={20} /> Nuevo Producto
          </button>
        </div>
      </div>
      
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
              <thead className="bg-gray-50">
                  <tr>
                      <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Producto</th>
                      <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Categoría</th>
                      <th className="py-3 px-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
                      <th className="py-3 px-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Stock</th>
                      <th className="py-3 px-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vencimiento</th>
                      <th className="py-3 px-4 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
                  </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                  {filteredProducts.map(product => (
                      <tr key={product.id}>
                          <td className="py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-4">
                                  <img src={product.imageUrl} alt={product.name} className="w-12 h-12 object-contain rounded-md bg-gray-100 p-1" />
                                  <span className="font-medium text-gray-900">{product.name}</span>
                              </div>
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-500">{product.category}</td>
                          <td className="py-4 px-4 whitespace-nowrap text-sm text-gray-800 text-right font-semibold">${product.price.toFixed(2)}</td>
                          <td className={`py-4 px-4 whitespace-nowrap text-sm text-right font-bold ${product.stock <= 5 ? 'text-red-500' : product.stock <= 10 ? 'text-yellow-500' : 'text-gray-800'}`}>
                              {product.stock}
                          </td>
                          <td className={`py-4 px-4 whitespace-nowrap text-sm text-left ${getDueDateColor(product.dueDate)}`}>
                            {product.dueDate ? new Date(product.dueDate.replace(/-/g, '/')).toLocaleDateString('es-ES') : 'N/A'}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap text-center text-sm">
                              <button onClick={() => setProductToRestock(product)} className="text-green-600 hover:text-green-800 mr-4" title="Cargar Stock"><PackagePlus size={18} /></button>
                              {currentUser.role === 'admin' && (
                                <>
                                  <button onClick={() => openModal(product)} className="text-blue-600 hover:text-blue-800 mr-4" title="Editar Producto"><Edit2 size={18} /></button>
                                  <button onClick={() => handleDeleteRequest(product)} className="text-red-600 hover:text-red-800" title="Eliminar Producto"><Trash2 size={18} /></button>
                                </>
                              )}
                          </td>
                      </tr>
                  ))}
              </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StockManagement;
