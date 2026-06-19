import axios from 'axios';

// Active Express API Server Endpoint
const SERVER_URL = 'http://localhost:5001/api';

// Create standard axios instance
const apiInstance = axios.create({
  baseURL: SERVER_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Set Auth Token header utility
export const setAuthToken = (token: string | null) => {
  if (token) {
    apiInstance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem('biko_partner_token', token);
  } else {
    delete apiInstance.defaults.headers.common['Authorization'];
    localStorage.removeItem('biko_partner_token');
  }
};

// Check for existing token on startup
const storedToken = localStorage.getItem('biko_partner_token');
if (storedToken) {
  apiInstance.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
}

// ==========================================
// MOCK DATA SYSTEM (Fallback for Offline Dev)
// ==========================================

const INITIAL_MOCK_BIKES = [
  {
    id: 'volt- stallion-123',
    name: 'Volt e-Stallion X',
    brand: 'Volt',
    type: 'electric',
    price_per_hour: 95.0,
    price_per_day: 599.0,
    price_per_week: 2999.0,
    battery_range: 120,
    fuel_type: 'electric',
    availability: true,
    approved: true,
    rc_number: 'KA-03-EX-1234',
    insurance_number: 'INS-888999777',
    deposit_amount: 500.0,
    description: 'Premium smart electric cycle with throttle/pedal-assist, long-lasting battery, and GPS tracking.',
    location: 'Indiranagar Hub, Bangalore',
    image_url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'vespa-vxl-456',
    name: 'Vespa VXL 150',
    brand: 'Vespa',
    type: 'scooter',
    price_per_hour: 80.0,
    price_per_day: 499.0,
    price_per_week: 2499.0,
    battery_range: 0,
    fuel_type: 'petrol',
    availability: false,
    approved: true,
    rc_number: 'KA-03-HL-9012',
    insurance_number: 'INS-55667788',
    deposit_amount: 1000.0,
    description: 'Vintage styled Italian scooter with monocoque steel chassis and retro handling.',
    location: 'Indiranagar Hub, Bangalore',
    image_url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&q=80&w=600',
  },
  {
    id: 'honda-activa-789',
    name: 'Honda Activa 6G',
    brand: 'Honda',
    type: 'scooter',
    price_per_hour: 50.0,
    price_per_day: 349.0,
    price_per_week: 1799.0,
    battery_range: 0,
    fuel_type: 'petrol',
    availability: true,
    approved: false, // Pending approval
    rc_number: 'KA-04-AB-9876',
    insurance_number: 'INS-99008811',
    deposit_amount: 500.0,
    description: 'Reliable workhorse scooter. Smooth engine, superb mileage, and light city errands.',
    location: 'Connaught Place Hub, Delhi',
    image_url: 'https://images.unsplash.com/photo-1599819811279-d5ad9cccf838?auto=format&fit=crop&q=80&w=600',
  }
];

const INITIAL_MOCK_BOOKINGS = [
  {
    booking_id: 'bk-active-001',
    bike_name: 'Vespa VXL 150',
    bike_type: 'scooter',
    bike_image: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&q=80&w=600',
    customer_name: 'Sudhanshu Kumar',
    customer_phone: '+91 7666655555',
    customer_email: 'user@biko.com',
    start_time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hrs ago
    end_time: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),  // 4 hrs left
    total_price: 480.0,
    payment_status: 'paid',
    payment_method: 'UPI',
    booking_status: 'active',
  },
  {
    booking_id: 'bk-comp-002',
    bike_name: 'Volt e-Stallion X',
    bike_type: 'electric',
    bike_image: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&q=80&w=600',
    customer_name: 'Anjali Sharma',
    customer_phone: '+91 9900887766',
    customer_email: 'anjali@biko.com',
    start_time: new Date(Date.now() - 28 * 60 * 60 * 1000).toISOString(),
    end_time: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    total_price: 380.0,
    payment_status: 'paid',
    payment_method: 'Card',
    booking_status: 'completed',
  }
];

// Initialize Local Storage Mock Databases if empty
if (!localStorage.getItem('mock_bikes')) {
  localStorage.setItem('mock_bikes', JSON.stringify(INITIAL_MOCK_BIKES));
}
if (!localStorage.getItem('mock_bookings')) {
  localStorage.setItem('mock_bookings', JSON.stringify(INITIAL_MOCK_BOOKINGS));
}
if (!localStorage.getItem('mock_earnings')) {
  // Gross = 380 (from completed booking), Commission = 15%, Net = 323
  const mockEarnings = {
    gross: 380.00,
    commission: 57.00,
    net: 323.00,
    withdrawable: 323.00,
    settled: 0.00,
  };
  localStorage.setItem('mock_earnings', JSON.stringify(mockEarnings));
}
if (!localStorage.getItem('mock_partner_profile')) {
  const profile = {
    business_name: 'GreenFleet Rentals Ltd.',
    address: 'Indiranagar Hub, Bangalore',
    gst_number: '29AAAAA0000A1Z5',
    driving_license: 'DL-123456789012',
    id_proof: 'Aadhar-444455556666',
    status: 'approved', // pending, approved, suspended
  };
  localStorage.setItem('mock_partner_profile', JSON.stringify(profile));
}

// Helper getter/setters
const getMockBikes = () => JSON.parse(localStorage.getItem('mock_bikes') || '[]');
const saveMockBikes = (bikes: any[]) => localStorage.setItem('mock_bikes', JSON.stringify(bikes));
const getMockBookings = () => JSON.parse(localStorage.getItem('mock_bookings') || '[]');
const saveMockBookings = (bookings: any[]) => localStorage.setItem('mock_bookings', JSON.stringify(bookings));
const getMockEarnings = () => JSON.parse(localStorage.getItem('mock_earnings') || '{}');
const saveMockEarnings = (earnings: any) => localStorage.setItem('mock_earnings', JSON.stringify(earnings));
const getMockProfile = () => JSON.parse(localStorage.getItem('mock_partner_profile') || '{}');
const saveMockProfile = (profile: any) => localStorage.setItem('mock_partner_profile', JSON.stringify(profile));

// Check if Server is Online
export const checkServerOnline = async (): Promise<boolean> => {
  try {
    const res = await axios.get(SERVER_URL + '/', { timeout: 1500 });
    return res.data?.status === 'online';
  } catch (err) {
    return false;
  }
};

// Unified Wrapper Object with Fallback interceptors
export const api = {
  get: async (url: string) => {
    const isOnline = await checkServerOnline();
    if (isOnline) {
      try {
        return await apiInstance.get(url);
      } catch (err) {
        console.warn(`Axios call failed, falling back to local mock data. URL: ${url}`);
      }
    }
    
    // Fallback Mock Implementations
    const resMock = (data: any) => ({ data, status: 200 });

    if (url === '/partners/analytics') {
      const bikes = getMockBikes();
      const bookings = getMockBookings();
      const earnings = getMockEarnings();
      const profile = getMockProfile();
      
      const activeRentals = bookings.filter((b: any) => b.booking_status === 'active').length;
      
      const monthly_chart = [];
      const baseValues = [1200, 2400, 3800, 4500, 5200, 6000];
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - i);
        const monthName = d.toLocaleString('en-US', { month: 'short' });
        monthly_chart.push({
          month: monthName,
          earnings: i === 0 ? earnings.net : baseValues[5 - i]
        });
      }
      
      return resMock({
        fleet_size: bikes.length,
        earnings,
        active_rentals: activeRentals,
        monthly_chart,
        profile
      });
    }

    if (url === '/partners/vehicles') {
      return resMock(getMockBikes());
    }

    if (url === '/partners/bookings') {
      return resMock(getMockBookings());
    }

    throw new Error(`Endpoint mock fallback not supported: ${url}`);
  },

  post: async (url: string, body?: any) => {
    const isOnline = await checkServerOnline();
    if (isOnline) {
      try {
        return await apiInstance.post(url, body);
      } catch (err) {
        console.warn(`Axios call failed, falling back to local mock. URL: ${url}`);
      }
    }

    const resMock = (data: any) => ({ data, status: 200 });

    if (url === '/auth/login') {
      const { email } = body;
      const role = email === 'admin@biko.com' ? 'admin' : 'partner';
      
      const user = {
        name: role === 'admin' ? 'BIKO Operations Controller' : 'Rajesh Patel (GreenFleet)',
        email,
        role,
      };

      if (role === 'partner') {
        const profile = getMockProfile();
        // If partner is pending approval
        if (profile.status === 'pending') {
          return resMock({
            token: 'MOCK_TOKEN',
            user: { ...user, role: 'partner', status: 'pending' }
          });
        }
      }

      return resMock({
        token: 'MOCK_TOKEN',
        user
      });
    }

    if (url === '/partners/register') {
      const profile = {
        business_name: body.business_name,
        address: body.address || '',
        gst_number: body.gst_number || '',
        driving_license: body.driving_license,
        id_proof: body.id_proof,
        status: 'pending', // PENDING APPROVAL
      };
      saveMockProfile(profile);
      return resMock({
        message: 'Onboarding application submitted successfully! Pending Admin verification.',
        partner: profile
      });
    }

    if (url === '/partners/vehicles') {
      const bikes = getMockBikes();
      const newBike = {
        id: 'mock-bike-' + Math.random().toString(36).substr(2, 9),
        availability: true,
        approved: false, // Force false until Admin verification!
        ...body
      };
      bikes.unshift(newBike);
      saveMockBikes(bikes);
      return resMock({
        message: 'Vehicle listing request registered successfully! Awaiting Admin verification.',
        vehicle: newBike
      });
    }

    if (url.startsWith('/partners/bookings/') && url.endsWith('/status')) {
      const match = url.match(/\/partners\/bookings\/(.+)\/status/);
      const bookingId = match ? match[1] : null;
      const { status } = body;
      
      const bookings = getMockBookings();
      const bkIndex = bookings.findIndex((b: any) => b.booking_id === bookingId);
      
      if (bkIndex !== -1) {
        bookings[bkIndex].booking_status = status;
        saveMockBookings(bookings);

        // If completed, add to earnings
        if (status === 'completed') {
          const earnings = getMockEarnings();
          const price = parseFloat(bookings[bkIndex].total_price);
          const comm = price * 0.15;
          const net = price - comm;
          
          earnings.gross += price;
          earnings.commission += comm;
          earnings.net += net;
          earnings.withdrawable += net;
          saveMockEarnings(earnings);

          // Mark vehicle available
          const bikes = getMockBikes();
          const bkName = bookings[bkIndex].bike_name;
          const bikeIdx = bikes.findIndex((b: any) => b.name === bkName);
          if (bikeIdx !== -1) {
            bikes[bikeIdx].availability = true;
            saveMockBikes(bikes);
          }
        }
      }

      return resMock({ message: `Ride marked as ${status}!` });
    }

    if (url === '/partners/withdrawals') {
      const earnings = getMockEarnings();
      const amount = earnings.withdrawable;
      
      earnings.settled += amount;
      earnings.withdrawable = 0.00;
      saveMockEarnings(earnings);

      return resMock({
        message: `Withdrawal payout of ₹${amount.toFixed(2)} requested successfully! Funds will credit within 24 hours.`,
        withdrawn_amount: amount
      });
    }

    if (url === '/upload') {
      return resMock({
        message: 'Upload successful (Mock Mode)',
        url: body.base64
      });
    }

    throw new Error(`Endpoint mock fallback not supported: ${url}`);
  },

  put: async (url: string, body?: any) => {
    const isOnline = await checkServerOnline();
    if (isOnline) {
      try {
        return await apiInstance.put(url, body);
      } catch (err) {
        console.warn(`Axios call failed, falling back to local mock. URL: ${url}`);
      }
    }

    const resMock = (data: any) => ({ data, status: 200 });

    if (url === '/partners/profile') {
      const profile = getMockProfile();
      const updatedProfile = {
        ...profile,
        business_name: body.business_name !== undefined ? body.business_name : profile.business_name,
        address: body.address !== undefined ? body.address : profile.address,
        gst_number: body.gst_number !== undefined ? body.gst_number : profile.gst_number,
        driving_license: body.driving_license !== undefined ? body.driving_license : profile.driving_license,
        id_proof: body.id_proof !== undefined ? body.id_proof : profile.id_proof,
        pincode: body.pincode !== undefined ? body.pincode : profile.pincode
      };
      saveMockProfile(updatedProfile);

      const storedUser = localStorage.getItem('biko_partner_user');
      let sessionUser = storedUser ? JSON.parse(storedUser) : {};
      sessionUser = {
        ...sessionUser,
        name: body.name !== undefined ? body.name : sessionUser.name,
        phone: body.phone !== undefined ? body.phone : sessionUser.phone,
        avatar_url: body.avatar_url !== undefined ? body.avatar_url : sessionUser.avatar_url,
        partner: updatedProfile
      };
      localStorage.setItem('biko_partner_user', JSON.stringify(sessionUser));

      return resMock({
        message: 'Profile updated successfully!',
        user: sessionUser
      });
    }

    throw new Error(`Endpoint mock fallback not supported: ${url}`);
  }
};

export default api;
