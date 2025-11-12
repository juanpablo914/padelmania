import React, { useState } from 'react';
// FIX: Added .ts extension to ensure the module is resolved correctly.
import { Court, User, UserRole, Product, Sale, Reservation } from '../types.ts';
import { Plus, Trash2, Edit2, Users, Download } from 'lucide-react';

interface ConfigurationViewProps {
  courts: Court[];
  courtPricePerHour: number;
  onPriceChange: (newPrice: number) => void;
  users: User[];
  onAddCourt: (court: Omit<Court, 'id'>) => void;
  onUpdateCourt: (court: Court) => void;
  onDeleteCourt: (courtId: number) => void;
  onAddUser: (user: Omit<User, 'id'>) => void;
  onUpdateUser: (user: User) => void;
  onDeleteUser: (userId: number) => void;
  products: Product[];
  sales: Sale[];
  reservations: Reservation[];
}

const ConfigurationView: React.FC<ConfigurationViewProps> = ({ 
  courts, courtPricePerHour, onPriceChange,
  users, onAddCourt, onUpdateCourt, onDeleteCourt,
  onAddUser, onUpdateUser, onDeleteUser,
  products, sales, reservations
}) => {
  const [isCourtModalOpen, setCourtModalOpen] = useState(false);
  const [isUserModalOpen, setUserModalOpen] = useState(false);

  const handleExportData = () => {
    const backupData = {
      products,
      courts,
      sales,
      reservations,
      courtPricePerHour,
      users,
      backupDate: new Date().toISOString(),
    };

    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-padel-mania-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // User Management Modal Component
  const UserManagementModal = () => {
    const [isUserFormOpen, setUserFormOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    const openUserForm = (user: User | null = null) => {
        setEditingUser(user);
        setUserFormOpen(true);
    };

    const handleSaveUser = (user: User | Omit<User, 'id'>) => {
        if ('id' in user && user.id) {
            onUpdateUser(user as User);
        } else {
            onAddUser(user);
        }
        setUserFormOpen(false);
        setEditingUser(null);
    };

    const handleDeleteUser = (userId: number) => {
        if (window.confirm('¿Estás seguro de que quieres eliminar este usuario?')) {
            onDeleteUser(userId);
        }
    };

    const UserForm = ({ user, onSave, onCancel }: { user: User | null, onSave: (user: User | Omit<User, 'id'>) => void, onCancel: () => void }) => {
        const [formData, setFormData] = useState<Omit<User, 'id'>>({
            username: user?.username || '',
            password: '',
            role: user?.role || 'operator'
        });

        const handleSubmit = (e: React.FormEvent) => {
            e.preventDefault();
            if (user) {
                onSave({ ...formData, id: user.id });
            } else {
                onSave(formData);
            }
        };

        return (
             <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50">
                <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md">
                    <h4 className="text-xl font-bold mb-4">{user ? 'Editar' : 'Nuevo'} Usuario</h4>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <input type="text" placeholder="Nombre de usuario" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full p-2 border rounded" required />
                        <input type="password" placeholder={user ? "Nueva contraseña (opcional)" : "Contraseña"} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-2 border rounded" required={!user} />
                        <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as UserRole})} className="w-full p-2 border rounded">
                            <option value="admin">Administrador</option>
                            <option value="operator">Operador</option>
                        </select>
                        <div className="flex justify-end gap-4">
                            <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-300 rounded">Cancelar</button>
                            <button type="submit" className="px-4 py-2 bg-success text-white rounded">Guardar</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
            <div className="bg-slate-900 p-6 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-brand-orange">Gestión de Usuarios</h3>
                    <button onClick={() => openUserForm()} className="bg-success text-white text-sm font-bold py-2 px-3 rounded flex items-center gap-1"><Plus size={16}/>Añadir Usuario</button>
                </div>

                {isUserFormOpen && <UserForm user={editingUser} onSave={handleSaveUser} onCancel={() => setUserFormOpen(false)} />}

                <ul className="space-y-2">
                    {users.map(user => (
                        <li key={user.id} className="flex justify-between items-center p-3 bg-white rounded">
                            <div>
                                <span className="font-semibold text-gray-800">{user.username}</span>
                                <span className="ml-3 text-xs text-white px-2 py-0.5 rounded-full bg-slate-500">{user.role}</span>
                            </div>
                            <div>
                                <button onClick={() => openUserForm(user)} className="mr-3 text-blue-600"><Edit2 size={16}/></button>
                                <button onClick={() => handleDeleteUser(user.id)} className="text-red-600"><Trash2 size={16}/></button>
                            </div>
                        </li>
                    ))}
                </ul>
                 <div className="text-right mt-6">
                    <button onClick={() => setUserModalOpen(false)} className="px-6 py-2 bg-danger text-white rounded-lg">Cerrar</button>
                 </div>
            </div>
        </div>
    );
  };
  
  // Court Management Modal Component
  const CourtManagementModal = () => {
    const [localPrice, setLocalPrice] = useState(courtPricePerHour);

    const handlePriceUpdate = () => onPriceChange(localPrice);

    const handleAddCourt = () => {
        const name = prompt('Nombre de la nueva cancha:');
        if (name) {
          onAddCourt({ name, status: 'active' });
        }
    };

    const handleToggleCourtStatus = (court: Court) => {
        onUpdateCourt({ ...court, status: court.status === 'active' ? 'maintenance' : 'active' });
    };
    
    const handleDeleteCourt = (courtId: number) => {
        if (window.confirm('¿Seguro que quieres eliminar esta cancha?')) {
            onDeleteCourt(courtId);
        }
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto space-y-6">
                {/* Price */}
                 <div>
                    <h3 className="text-lg font-bold text-gray-800 mb-2">Precio de Alquiler</h3>
                    <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                        <label htmlFor="price" className="font-medium text-gray-700">Precio por hora ($):</label>
                        <input type="number" id="price" value={localPrice} onChange={(e) => setLocalPrice(Number(e.target.value))} className="p-2 border rounded-lg w-32" />
                        <button onClick={handlePriceUpdate} className="bg-success text-white font-bold py-2 px-4 rounded-lg">Guardar Precio</button>
                    </div>
                </div>
                {/* Courts */}
                <div>
                     <div className="flex justify-between items-center mb-2">
                        <h3 className="text-lg font-bold text-gray-800">Canchas</h3>
                        <button onClick={handleAddCourt} className="bg-success text-white text-sm font-bold py-2 px-3 rounded flex items-center gap-1"><Plus size={16} />Añadir Cancha</button>
                    </div>
                    <ul className="space-y-3">
                        {courts.map(court => (
                            <li key={court.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div>
                                <span className="font-semibold text-gray-800">{court.name}</span>
                                <span className={`ml-4 text-xs font-bold px-2 py-1 rounded-full ${court.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{court.status === 'active' ? 'Activa' : 'Mantenimiento'}</span>
                            </div>
                            <div className="flex items-center gap-4">
                                <button onClick={() => handleToggleCourtStatus(court)} className="text-sm text-blue-600 hover:underline">{court.status === 'active' ? 'Desactivar' : 'Activar'}</button>
                                <button onClick={() => handleDeleteCourt(court.id)} className="text-red-600"><Trash2 size={18} /></button>
                            </div>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="text-right pt-4 border-t">
                    <button onClick={() => setCourtModalOpen(false)} className="px-6 py-2 bg-danger text-white rounded-lg">Cerrar</button>
                </div>
            </div>
        </div>
    );
  };


  return (
    <div className="space-y-8">
      <h2 className="text-3xl font-bold text-gray-800">Configuración General</h2>
      
      {isCourtModalOpen && <CourtManagementModal />}
      {isUserModalOpen && <UserManagementModal />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Courts Card */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Gestión de Canchas</h3>
            <p className="text-sm text-gray-600 mb-4">Añade, edita, elimina y establece precios para las canchas del club.</p>
            <button onClick={() => setCourtModalOpen(true)} className="bg-brand-orange text-black font-bold py-2 px-4 rounded-lg shadow-md">
                Administrar Canchas
            </button>
        </div>

         {/* Users Card */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Gestión de Usuarios</h3>
            <p className="text-sm text-gray-600 mb-4">Crea, edita y asigna roles a los usuarios que acceden al sistema.</p>
            <button onClick={() => setUserModalOpen(true)} className="bg-brand-orange text-black font-bold py-2 px-4 rounded-lg shadow-md">
                Administrar Usuarios
            </button>
        </div>

        {/* Backup Card */}
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Copia de Seguridad (Backup)</h3>
            <p className="text-sm text-gray-600 mb-4">Exporta todos los datos de la aplicación (productos, ventas, reservas, etc.) a un archivo JSON.</p>
            <button onClick={handleExportData} className="bg-secondary text-white font-bold py-2 px-4 rounded-lg shadow-md flex items-center gap-2">
                <Download size={18} />
                Exportar Datos
            </button>
        </div>
      </div>
    </div>
  );
};

export default ConfigurationView;