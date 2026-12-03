import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const { user } = useAuth();
  const { setPrimaryColor } = useTheme();
  const [configData, setConfigData] = useState({
    settings: {
      store_name: 'FreshMart General Store',
      tagline: 'Everything you need, delivered in minutes.',
      currency_symbol: '₹',
      delivery_fee: 40,
      free_delivery_threshold: 499,
      tax_rate: 0.05,
      announcement_text: '',
      hero_title: 'Daily Essentials & Smart Gadgets Delivered Fast',
      hero_subtitle: '',
    },
    banners: [],
    categories: [],
    publicCoupons: [],
  });
  const [cart, setCart] = useState({ items: [], totals: { subtotal: 0, delivery_fee: 0, tax_amount: 0, total_amount: 0 } });
  const [wishlistIds, setWishlistIds] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const refreshStoreConfig = useCallback(async () => {
    try {
      const data = await apiRequest('/store/config');
      setConfigData(data);
      if (data.settings?.primary_color && !localStorage.getItem('fm_primary_color')) {
        setPrimaryColor(data.settings.primary_color);
      }
    } catch (err) {
      console.error('Failed to load store config:', err);
    }
  }, [setPrimaryColor]);

  const refreshUserState = useCallback(async () => {
    if (!user) {
      setCart({ items: [], totals: { subtotal: 0, delivery_fee: 0, tax_amount: 0, total_amount: 0 } });
      setWishlistIds([]);
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const [cartData, wishData, notifData] = await Promise.all([
        apiRequest('/cart'),
        apiRequest('/wishlist'),
        apiRequest('/notifications'),
      ]);
      setCart(cartData);
      setWishlistIds(wishData.items.map((i) => i.id));
      setNotifications(notifData.notifications);
      setUnreadCount(notifData.unreadCount);
    } catch (err) {
      console.error('Failed to load user store state:', err);
    }
  }, [user]);

  useEffect(() => {
    refreshStoreConfig();
  }, [refreshStoreConfig]);

  useEffect(() => {
    refreshUserState();
  }, [refreshUserState]);

  async function addToCart(productId, quantity = 1) {
    if (!user) {
      showToast('Please sign in to add items to your cart', 'error');
      return false;
    }
    try {
      const data = await apiRequest('/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity }),
      });
      setCart(data);
      showToast('Added to cart');
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    }
  }

  async function updateCartQty(productId, quantity) {
    try {
      const data = await apiRequest(`/cart/items/${productId}`, {
        method: 'PUT',
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function removeFromCart(productId) {
    try {
      const data = await apiRequest(`/cart/items/${productId}`, { method: 'DELETE' });
      setCart(data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleWishlist(productId) {
    if (!user) {
      showToast('Please sign in to save items to your wishlist', 'error');
      return;
    }
    try {
      const data = await apiRequest('/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      setWishlistIds(data.productIds);
      showToast(data.wishlisted ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function markAllNotificationsRead() {
    if (!user) return;
    await apiRequest('/notifications/read-all', { method: 'POST' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }

  const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        ...configData,
        cart,
        cartCount,
        wishlistIds,
        notifications,
        unreadCount,
        cartOpen,
        setCartOpen,
        toast,
        showToast,
        refreshStoreConfig,
        refreshUserState,
        addToCart,
        updateCartQty,
        removeFromCart,
        toggleWishlist,
        markAllNotificationsRead,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = () => useContext(StoreContext);
