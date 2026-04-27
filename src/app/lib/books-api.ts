import type { Book } from '../types/book';
import { apiClient } from './api-client';

export const booksApi = {
  getBooks() {
    return apiClient.get<Book[]>('/books');
  },

  getCategories() {
    return apiClient.get<string[]>('/books/categories');
  },
};
