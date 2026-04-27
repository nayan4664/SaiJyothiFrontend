import type { AdminBookPayload } from '../types/admin';
import type { ReviewPayload } from '../types/account';

export interface ValidationResult<T extends string> {
  isValid: boolean;
  errors: Partial<Record<T, string>>;
}

export type ReviewField = 'rating' | 'comment';
export type AdminBookField =
  | 'title'
  | 'author'
  | 'price'
  | 'category'
  | 'rating'
  | 'image'
  | 'description'
  | 'isbn'
  | 'pages'
  | 'publisher'
  | 'language'
  | 'stock';

const isValidHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

export const validateReview = (payload: ReviewPayload): ValidationResult<ReviewField> => {
  const errors: Partial<Record<ReviewField, string>> = {};

  if (payload.rating < 1 || payload.rating > 5) {
    errors.rating = 'Rating must be between 1 and 5.';
  }

  if (!Number.isFinite(payload.rating)) {
    errors.rating = 'Rating is required.';
  }

  const comment = payload.comment.trim();
  if (!comment) {
    errors.comment = 'Comment is required.';
  } else if (comment.length > 2000) {
    errors.comment = 'Comment must be at most 2000 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateAdminBook = (payload: AdminBookPayload): ValidationResult<AdminBookField> => {
  const errors: Partial<Record<AdminBookField, string>> = {};

  if (!payload.title.trim()) errors.title = 'Title is required.';
  if (!payload.author.trim()) errors.author = 'Author is required.';
  if (!payload.category.trim()) errors.category = 'Category is required.';
  if (!payload.publisher.trim()) errors.publisher = 'Publisher is required.';
  if (!payload.language.trim()) errors.language = 'Language is required.';
  if (!payload.isbn.trim()) errors.isbn = 'ISBN is required.';
  if (!payload.description.trim()) errors.description = 'Description is required.';

  if (!isValidHttpUrl(payload.image.trim())) {
    errors.image = 'Image URL must be a valid http or https link.';
  }

  if (!Number.isFinite(payload.price) || payload.price < 0) {
    errors.price = 'Price must be 0 or higher.';
  }

  if (!Number.isFinite(payload.rating) || payload.rating < 0 || payload.rating > 5) {
    errors.rating = 'Rating must be between 0 and 5.';
  }

  if (!Number.isInteger(payload.pages) || payload.pages < 1) {
    errors.pages = 'Pages must be at least 1.';
  }

  if (!Number.isInteger(payload.stock) || payload.stock < 0) {
    errors.stock = 'Stock must be 0 or higher.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
