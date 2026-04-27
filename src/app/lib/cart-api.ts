import type { Book } from '../types/book';
import { apiClient } from './api-client';

export interface CartItem extends Book {
  quantity: number;
  lineTotal: number;
}

export interface CartResponse {
  userId: number;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

interface BackendCartItem {
  bookId: number;
  title: string;
  author: string;
  price: number;
  category: string;
  rating: number;
  image: string;
  description: string;
  isbn: string;
  pages: number;
  publisher: string;
  language: string;
  quantity: number;
  lineTotal: number;
}

interface BackendCartResponse {
  userId: number;
  items: BackendCartItem[];
  itemCount: number;
  subtotal: number;
}

const mapCartResponse = (response: BackendCartResponse): CartResponse => ({
  userId: response.userId,
  itemCount: response.itemCount,
  subtotal: response.subtotal,
  items: response.items.map((item) => ({
    id: item.bookId,
    title: item.title,
    author: item.author,
    price: item.price,
    category: item.category,
    rating: item.rating,
    image: item.image,
    description: item.description,
    isbn: item.isbn,
    pages: item.pages,
    publisher: item.publisher,
    language: item.language,
    quantity: item.quantity,
    lineTotal: item.lineTotal,
  })),
});

export const cartApi = {
  async getCart(token: string): Promise<CartResponse> {
    return mapCartResponse(await apiClient.get<BackendCartResponse>('/cart', token));
  },

  async addOrUpdateItem(token: string, bookId: number, quantity: number): Promise<CartResponse> {
    const response = await apiClient.post<BackendCartResponse>(
      '/cart/items',
      { bookId: Math.floor(bookId), quantity: Math.floor(quantity) },
      token
    );
    return mapCartResponse(response);
  },

  async removeItem(token: string, bookId: number): Promise<CartResponse> {
    return mapCartResponse(await apiClient.delete<BackendCartResponse>(`/cart/items/${bookId}`, token));
  },

  async clearCart(token: string): Promise<void> {
    await apiClient.delete<void>('/cart', token);
  },
};
