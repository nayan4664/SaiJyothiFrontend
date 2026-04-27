import type {
  PasswordChangePayload,
  Profile,
  ProfilePayload,
  Review,
  ReviewPayload,
  WishlistItem,
} from '../types/account';
import { apiClient } from './api-client';

interface BackendWishlistItem {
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
  addedAt: string;
}

const mapWishlistItem = (item: BackendWishlistItem): WishlistItem => ({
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
  addedAt: item.addedAt,
});

export const accountApi = {
  getProfile(token: string) {
    return apiClient.get<Profile>('/profile', token);
  },

  updateProfile(token: string, payload: ProfilePayload) {
    return apiClient.put<Profile>('/profile', payload, token);
  },

  async changePassword(token: string, payload: PasswordChangePayload) {
    await apiClient.put<void>('/profile/password', payload, token);
  },

  async getWishlist(token: string): Promise<WishlistItem[]> {
    return (await apiClient.get<BackendWishlistItem[]>('/wishlist', token)).map(mapWishlistItem);
  },

  async addWishlistItem(token: string, bookId: number): Promise<WishlistItem[]> {
    return (await apiClient.post<BackendWishlistItem[]>(`/wishlist/${bookId}`, undefined, token)).map(
      mapWishlistItem
    );
  },

  async removeWishlistItem(token: string, bookId: number): Promise<WishlistItem[]> {
    return (await apiClient.delete<BackendWishlistItem[]>(`/wishlist/${bookId}`, token)).map(mapWishlistItem);
  },

  getReviews(bookId: number) {
    return apiClient.get<Review[]>(`/books/${bookId}/reviews`);
  },

  createReview(token: string, bookId: number, payload: ReviewPayload) {
    return apiClient.post<Review>(`/books/${bookId}/reviews`, payload, token);
  },

  updateReview(token: string, bookId: number, reviewId: number, payload: ReviewPayload) {
    return apiClient.put<Review>(`/books/${bookId}/reviews/${reviewId}`, payload, token);
  },

  async deleteReview(token: string, bookId: number, reviewId: number) {
    await apiClient.delete<void>(`/books/${bookId}/reviews/${reviewId}`, token);
  },
};
