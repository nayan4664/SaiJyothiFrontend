import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { accountApi } from '../lib/account-api';
import type { WishlistItem } from '../types/account';

interface WishlistContextType {
  wishlist: WishlistItem[];
  isWishlistReady: boolean;
  isWishlisted: (bookId: number) => boolean;
  refreshWishlist: () => Promise<void>;
  addWishlistItem: (bookId: number) => Promise<void>;
  removeWishlistItem: (bookId: number) => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { authToken } = useAuth();
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [isWishlistReady, setIsWishlistReady] = useState(false);

  const refreshWishlist = async () => {
    if (!authToken) {
      setWishlist([]);
      setIsWishlistReady(true);
      return;
    }

    setIsWishlistReady(false);
    try {
      setWishlist(await accountApi.getWishlist(authToken));
    } finally {
      setIsWishlistReady(true);
    }
  };

  useEffect(() => {
    void refreshWishlist();
  }, [authToken]);

  const addItem = async (bookId: number) => {
    if (!authToken) return;
    setWishlist(await accountApi.addWishlistItem(authToken, bookId));
  };

  const removeItem = async (bookId: number) => {
    if (!authToken) return;
    setWishlist(await accountApi.removeWishlistItem(authToken, bookId));
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        isWishlistReady,
        isWishlisted: (bookId: number) => wishlist.some((item) => item.id === bookId),
        refreshWishlist,
        addWishlistItem: addItem,
        removeWishlistItem: removeItem,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
