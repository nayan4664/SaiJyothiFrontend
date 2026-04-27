import type { DashboardStats, AdminBook, AdminBookPayload, AdminOrder, AdminUser } from '../types/admin';
import type { OrderDetails } from '../types/order';
import { apiClient } from './api-client';

interface BackendOrderItem {
  bookId: number;
  title: string;
  author: string;
  category: string;
  price: number;
  image: string;
  quantity: number;
}

interface BackendOrder {
  id: number;
  orderId: string;
  status: string;
  total: number;
  shippingCost: number;
  orderDate: string;
  customerInfo: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    pincode: string;
    paymentMethod: string;
  };
  items: BackendOrderItem[];
}

const mapOrder = (order: BackendOrder): OrderDetails => ({
  id: order.id,
  orderId: order.orderId,
  status: order.status,
  total: order.total,
  shippingCost: order.shippingCost,
  orderDate: order.orderDate,
  customerInfo: order.customerInfo,
  items: order.items.map((item) => ({
    id: item.bookId,
    title: item.title,
    author: item.author,
    category: item.category,
    price: item.price,
    image: item.image,
    quantity: item.quantity,
    description: '',
    rating: 0,
    isbn: '',
    pages: 0,
    publisher: '',
    language: '',
  })),
});

export const adminApi = {
  getDashboardStats(token: string) {
    return apiClient.get<DashboardStats>('/admin/dashboard', token);
  },

  getBooks(token: string) {
    return apiClient.get<AdminBook[]>('/admin/books', token);
  },

  createBook(token: string, payload: AdminBookPayload) {
    return apiClient.post<AdminBook>('/admin/books', payload, token);
  },

  updateBook(token: string, bookId: number, payload: AdminBookPayload) {
    return apiClient.put<AdminBook>(`/admin/books/${bookId}`, payload, token);
  },

  async deleteBook(token: string, bookId: number) {
    await apiClient.delete<void>(`/admin/books/${bookId}`, token);
  },

  async getOrders(token: string): Promise<AdminOrder[]> {
    return (await apiClient.get<BackendOrder[]>('/admin/orders', token)).map(mapOrder);
  },

  async updateOrderStatus(token: string, orderId: number, status: string): Promise<AdminOrder> {
    return mapOrder(await apiClient.put<BackendOrder>(`/admin/orders/${orderId}/status`, { status }, token));
  },

  getUsers(token: string) {
    return apiClient.get<AdminUser[]>('/admin/users', token);
  },

  updateUserRole(token: string, userId: number, role: string) {
    return apiClient.put<AdminUser>(`/admin/users/${userId}/role`, { role }, token);
  },
};
