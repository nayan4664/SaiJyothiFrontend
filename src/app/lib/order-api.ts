import type { OrderDetails } from '../types/order';
import { apiClient } from './api-client';

export interface CheckoutPayload {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  paymentMethod: string;
}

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
  customerInfo: CheckoutPayload;
  items: BackendOrderItem[];
  tracking?: {
    trackingCode: string;
    currentLabel: string;
    estimatedDeliveryText: string;
    carrier: string;
    trackingAddress: string;
    milestones: Array<{
      label: string;
      description: string;
      completed: boolean;
    }>;
  };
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
  tracking: order.tracking,
});

export const orderApi = {
  async checkout(token: string, payload: CheckoutPayload): Promise<OrderDetails> {
    return mapOrder(await apiClient.post<BackendOrder>('/orders/checkout', payload, token));
  },

  async getOrders(token: string): Promise<OrderDetails[]> {
    return (await apiClient.get<BackendOrder[]>('/orders', token)).map(mapOrder);
  },

  async getOrder(token: string, orderId: number): Promise<OrderDetails> {
    return mapOrder(await apiClient.get<BackendOrder>(`/orders/${orderId}`, token));
  },
};
