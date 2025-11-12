import { Product, Sale, Court, Reservation, User, Table } from '../types.ts';

// La URL base de tu API. En desarrollo, podría ser http://localhost:5000
// En producción, será la URL que te dé Render.
// Es mejor manejar esto con variables de entorno.
// FIX: Property 'env' does not exist on type 'ImportMeta'. Switched to process.env, which is used elsewhere in the project.
const API_BASE_URL = process.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiService {
  private token: string | null = null;

  setAuthToken(token: string | null) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: response.statusText }));
      throw new Error(errorData.message || 'Error en la solicitud a la API');
    }
    
    if (response.status === 204) { // No Content
        return null;
    }

    return response.json();
  }

  // Auth
  async login(username: string, password: string): Promise<{ token: string; user: User }> {
    return this.request('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  // App State
  async getAppState(): Promise<any> {
    return this.request('/app-state');
  }

  // Generic CRUD creator
  private createCrudEndpoints<T>(resource: string) {
    return {
      getAll: (): Promise<T[]> => this.request(`/${resource}`),
      getById: (id: number | string): Promise<T> => this.request(`/${resource}/${id}`),
      create: (data: Omit<T, 'id'>): Promise<T> => this.request(`/${resource}`, { method: 'POST', body: JSON.stringify(data) }),
      update: (id: number | string, data: Partial<T>): Promise<T> => this.request(`/${resource}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
      delete: (id: number | string): Promise<void> => this.request(`/${resource}/${id}`, { method: 'DELETE' }),
    };
  }

  // Products
  public products = this.createCrudEndpoints<Product>('products');
  async createProduct(data: Omit<Product, 'id'>) { return this.products.create(data); }
  async updateProduct(id: number, data: Product) { return this.products.update(id, data); }
  async deleteProduct(id: number) { return this.products.delete(id); }

  // Courts
  public courts = this.createCrudEndpoints<Court>('courts');
  async createCourt(data: Omit<Court, 'id'>) { return this.courts.create(data); }
  async updateCourt(id: number, data: Court) { return this.courts.update(id, data); }
  async deleteCourt(id: number) { return this.courts.delete(id); }

  // Users
  public users = this.createCrudEndpoints<User>('users');
  async createUser(data: Omit<User, 'id'> & { password?: string }) { return this.users.create(data); }
  async updateUser(id: number, data: User) { return this.users.update(id, data); }
  async deleteUser(id: number) { return this.users.delete(id); }

  // Sales
  public sales = this.createCrudEndpoints<Sale>('sales');
  async createSale(data: Omit<Sale, 'id'>) { return this.sales.create(data); }

  // Tables
  public tables = this.createCrudEndpoints<Table>('tables');
  async updateTable(id: number, data: Table) { return this.tables.update(id, data); }

  // Reservations
  async getReservationsForDate(date: string): Promise<Reservation[]> {
    return this.request(`/reservations?date=${date}`);
  }
  
  async createBulkReservations(reservations: Reservation[]): Promise<any> {
    return this.request('/reservations/bulk', {
      method: 'POST',
      body: JSON.stringify(reservations),
    });
  }
  
  async updateReservation(id: string, data: Partial<Reservation>): Promise<Reservation> {
     return this.request(`/reservations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

}

const apiService = new ApiService();
export default apiService;