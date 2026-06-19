import React, { createContext, useState, useEffect, useContext } from 'react';
const AsyncStorage = require('@react-native-async-storage/async-storage').default;
const { api, setAuthToken } = require('../utils/api');

// Declare Context Interface types
interface AppContextType {
  isAuthenticated: boolean;
  user: any;
  token: string | null;
  bikes: any[];
  bookings: any[];
  adminBookings: any[];
  loading: boolean;
  bikesLoading: boolean;
  bookingsLoading: boolean;
  toast: { message: string; type: 'success' | 'error' | 'info' | 'warning' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
  hideToast: () => void;
  login: (email: string, password: string) => Promise<any>;
  register: (name: string, email: string, password: string, phone: string, city: string, pincode: string) => Promise<any>;
  updateProfile: (name: string, phone: string, city: string, pincode: string, avatar_url?: string) => Promise<any>;
  logout: () => Promise<void>;
  fetchBikes: (type?: string, pincode?: string) => Promise<void>;
  fetchUserBookings: () => Promise<void>;
  createBooking: (bikeId: string, startTime: string, endTime: string) => Promise<any>;
  payBooking: (bookingId: string) => Promise<any>;
  adminAddBike: (bikeData: any) => Promise<any>;
  adminEditBike: (id: string, bikeData: any) => Promise<any>;
  adminDeleteBike: (id: string) => Promise<any>;
  adminFetchAllBookings: () => Promise<void>;
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState<string | null>(null);
  const [bikes, setBikes] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [adminBookings, setAdminBookings] = useState<any[]>([]);

  // Toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);

  // Loading flags
  const [loading, setLoading] = useState<boolean>(true);
  const [bikesLoading, setBikesLoading] = useState<boolean>(false);
  const [bookingsLoading, setBookingsLoading] = useState<boolean>(false);

  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setToast({ message, type });
  };

  const hideToast = () => {
    setToast(null);
  };

  // Check auth status on launch
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const storedToken = await AsyncStorage.getItem('biko_token');
      if (storedToken) {
        setToken(storedToken);
        await setAuthToken(storedToken);
        // Load user profile
        const response = await api.get('/auth/profile');
        setUser(response.data);
        setIsAuthenticated(true);
        // Load operational data
        fetchBikes();
        fetchUserBookings();
        if (response.data.role === 'admin') {
          adminFetchAllBookings();
        }
      }
    } catch (error) {
      console.log('Session expired or no active session found.');
      logout();
    } finally {
      setLoading(false);
    }
  };

  // 1. LOGIN
  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token: userToken, user: userData } = response.data;

      setToken(userToken);
      await setAuthToken(userToken);
      setUser(userData);
      setIsAuthenticated(true);

      // Async loaders
      fetchBikes();
      fetchUserBookings();
      if (userData.role === 'admin') {
        adminFetchAllBookings();
      }

      setLoading(false);
      return { success: true };
    } catch (error: any) {
      setLoading(false);
      const errorMsg = error.response?.data?.error || 'Failed to login. Please try again.';
      return { success: false, error: errorMsg };
    }
  };

  // 2. REGISTER
  const register = async (name: string, email: string, password: string, phone: string, city: string, pincode: string) => {
    setLoading(true);
    try {
      const response = await api.post('/auth/register', { name, email, password });
      const { token: userToken, user: userData } = response.data;

      setToken(userToken);
      await setAuthToken(userToken);

      // Call registration step-2 API with profile details
      const response2 = await api.post('/auth/register-step2', {
        phone,
        city,
        pincode,
        state: 'Karnataka',
      });
      const updatedUser = response2.data.user;

      setUser(updatedUser);
      setIsAuthenticated(true);

      fetchBikes(undefined, pincode); // Instantly filter by their chosen pincode
      fetchUserBookings();

      setLoading(false);
      return { success: true };
    } catch (error: any) {
      setLoading(false);
      const errorMsg = error.response?.data?.error || 'Registration failed. Please try again.';
      return { success: false, error: errorMsg };
    }
  };

  // 2.5 UPDATE PROFILE
  const updateProfile = async (name: string, phone: string, city: string, pincode: string, avatar_url?: string) => {
    try {
      const response = await api.post('/auth/register-step2', {
        name,
        phone,
        city,
        pincode,
        state: 'Karnataka',
        avatar_url: avatar_url !== undefined ? avatar_url : user?.avatar_url,
      });
      setUser(response.data.user);
      return { success: true, user: response.data.user };
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to update profile. Please try again.';
      return { success: false, error: errorMsg };
    }
  };

  // 3. LOGOUT
  const logout = async () => {
    setToken(null);
    await setAuthToken(null);
    setUser(null);
    setIsAuthenticated(false);
    setBikes([]);
    setBookings([]);
    setAdminBookings([]);
  };

  // 4. FETCH BIKES
  const fetchBikes = async (type?: string, pincode?: string) => {
    setBikesLoading(true);
    try {
      let url = '/bikes';
      const params = [];
      if (type && type !== 'all') params.push(`type=${type}`);
      if (pincode) params.push(`pincode=${pincode}`);
      if (params.length > 0) {
        url += '?' + params.join('&');
      }
      const response = await api.get(url);
      setBikes(response.data);
    } catch (error) {
      console.error('Error fetching bikes:', error);
    } finally {
      setBikesLoading(false);
    }
  };

  // 5. FETCH USER BOOKINGS
  const fetchUserBookings = async () => {
    setBookingsLoading(true);
    try {
      const response = await api.get('/bookings/user');
      setBookings(response.data);
    } catch (error) {
      console.error('Error fetching user bookings:', error);
    } finally {
      setBookingsLoading(false);
    }
  };

  // 6. CREATE BOOKING
  const createBooking = async (bikeId: string, startTime: string, endTime: string) => {
    try {
      const response = await api.post('/bookings', {
        bike_id: bikeId,
        start_time: startTime,
        end_time: endTime,
      });
      fetchUserBookings(); // Reload local list
      return { success: true, booking: response.data.booking };
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to place booking.';
      return { success: false, error: errorMsg };
    }
  };

  // 7. PAY BOOKING
  const payBooking = async (bookingId: string) => {
    try {
      const response = await api.post(`/bookings/${bookingId}/pay`, {
        payment_details: { transaction_id: 'MOCK_RAZORPAY_' + Math.random().toString(36).substr(2, 9).toUpperCase() }
      });
      fetchUserBookings();
      fetchBikes(); // Refresh bikes availability
      return { success: true, message: response.data.message };
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Payment failed.';
      return { success: false, error: errorMsg };
    }
  };

  // ================= ADMIN CONTROLS =================

  // 8. ADMIN ADD BIKE
  const adminAddBike = async (bikeData: any) => {
    try {
      const response = await api.post('/bikes/admin', bikeData);
      fetchBikes(); // Refresh inventory list
      return { success: true, bike: response.data.bike };
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to add bike.';
      return { success: false, error: errorMsg };
    }
  };

  // 9. ADMIN EDIT BIKE
  const adminEditBike = async (id: string, bikeData: any) => {
    try {
      const response = await api.put(`/bikes/admin/${id}`, bikeData);
      fetchBikes();
      return { success: true, bike: response.data.bike };
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to update bike.';
      return { success: false, error: errorMsg };
    }
  };

  // 10. ADMIN DELETE BIKE
  const adminDeleteBike = async (id: string) => {
    try {
      await api.delete(`/bikes/admin/${id}`);
      fetchBikes();
      return { success: true };
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to delete bike.';
      return { success: false, error: errorMsg };
    }
  };

  // 11. ADMIN FETCH ALL BOOKINGS
  const adminFetchAllBookings = async () => {
    try {
      const response = await api.get('/bookings/admin');
      setAdminBookings(response.data);
    } catch (error) {
      console.error('Error fetching admin bookings:', error);
    }
  };

  // 12. REFRESH ALL OPERATIONAL DATA
  const refreshAll = async () => {
    await fetchBikes();
    await fetchUserBookings();
    if (user && user.role === 'admin') {
      await adminFetchAllBookings();
    }
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        user,
        token,
        bikes,
        bookings,
        adminBookings,
        loading,
        bikesLoading,
        bookingsLoading,
        toast,
        showToast,
        hideToast,
        login,
        register,
        updateProfile,
        logout,
        fetchBikes,
        fetchUserBookings,
        createBooking,
        payBooking,
        adminAddBike,
        adminEditBike,
        adminDeleteBike,
        adminFetchAllBookings,
        refreshAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
