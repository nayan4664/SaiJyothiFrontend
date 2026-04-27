import React from 'react';
import type { AdminBookPayload } from '../../types/admin';
import type { AdminBookField } from '../../lib/validation';

interface AdminBookFormProps {
  bookForm: AdminBookPayload;
  errors: Partial<Record<AdminBookField, string>>;
  editingBookId: number | null;
  isSavingBook: boolean;
  copy: {
    title: string;
    author: string;
    category: string;
    publisher: string;
    price: string;
    rating: string;
    pages: string;
    stock: string;
    bookLanguage: string;
    isbn: string;
    imageUrl: string;
    description: string;
    saving: string;
    createBook: string;
    saveChanges: string;
  };
  onSubmit: (event: React.FormEvent) => void;
  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

const fields: Array<{
  name: keyof AdminBookPayload;
  type?: string;
  step?: string;
  min?: string;
  max?: string;
  span?: string;
}> = [
  { name: 'title' },
  { name: 'author' },
  { name: 'category' },
  { name: 'publisher' },
  { name: 'price', type: 'number', step: '0.01', min: '0' },
  { name: 'rating', type: 'number', step: '0.1', min: '0', max: '5' },
  { name: 'pages', type: 'number', min: '1' },
  { name: 'stock', type: 'number', min: '0' },
  { name: 'language' },
  { name: 'isbn' },
  { name: 'image', span: 'md:col-span-2' },
];

export const AdminBookForm: React.FC<AdminBookFormProps> = ({
  bookForm,
  errors,
  editingBookId,
  isSavingBook,
  copy,
  onSubmit,
  onChange,
}) => {
  const labels: Record<keyof AdminBookPayload, string> = {
    title: copy.title,
    author: copy.author,
    category: copy.category,
    publisher: copy.publisher,
    price: copy.price,
    rating: copy.rating,
    pages: copy.pages,
    stock: copy.stock,
    language: copy.bookLanguage,
    isbn: copy.isbn,
    image: copy.imageUrl,
    description: copy.description,
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 grid gap-4 md:grid-cols-2">
      {fields.map((field) => (
        <div key={field.name} className={field.span}>
          <input
            name={field.name}
            type={field.type}
            step={field.step}
            min={field.min}
            max={field.max}
            value={bookForm[field.name]}
            onChange={onChange}
            placeholder={labels[field.name]}
            className={`w-full rounded-2xl border px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-500 focus:bg-white ${
              errors[field.name]
                ? 'border-rose-300 bg-rose-50'
                : 'border-slate-200 bg-slate-50'
            }`}
          />
          {errors[field.name] && <p className="mt-2 text-sm text-rose-600">{errors[field.name]}</p>}
        </div>
      ))}

      <div className="md:col-span-2">
        <textarea
          name="description"
          value={bookForm.description}
          onChange={onChange}
          placeholder={copy.description}
          rows={5}
          className={`w-full rounded-3xl border px-4 py-3 text-slate-900 outline-none transition focus:border-cyan-500 focus:bg-white ${
            errors.description ? 'border-rose-300 bg-rose-50' : 'border-slate-200 bg-slate-50'
          }`}
        />
        {errors.description && <p className="mt-2 text-sm text-rose-600">{errors.description}</p>}
      </div>

      <button
        type="submit"
        disabled={isSavingBook}
        className="md:col-span-2 inline-flex items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 font-semibold text-white transition hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSavingBook ? copy.saving : editingBookId === null ? copy.createBook : copy.saveChanges}
      </button>
    </form>
  );
};
