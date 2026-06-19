import React, { useState, useEffect } from 'react';
import api, { setAuthToken } from './api';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { FleetManager } from './components/FleetManager';
import { Rentals } from './components/Rentals';
import { Payouts } from './components/Payouts';
import { PartnerProfile } from './components/PartnerProfile';
import { 
  Zap, 
  LayoutDashboard, 
  Car, 
  ClipboardList, 
  Wallet, 
  LogOut, 
  User, 
  Lock, 
  Phone, 
  Home, 
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  FileCheck2,
  Loader2
} from 'lucide-react';

export default function App() {
  const [isLanding, setIsLanding] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState<null | 'login' | 'register'>(null);
  
  // Registration Stepper States
  const [regStep, setRegStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [address, setAddress] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [idProof, setIdProof] = useState('Aadhar-887766554433');
  const [drivingLicense, setDrivingLicense] = useState('DL-998877665544');
  const [pincode, setPincode] = useState('');

  // Auth Context State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any | null>(null);

  // Tab & Operational telemetry State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'fleet' | 'rentals' | 'payouts' | 'profile'>('dashboard');
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Global web toast notification state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' | 'warning' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning' = 'info') => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Load state on startup
  useEffect(() => {
    const storedUser = localStorage.getItem('biko_partner_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      setIsAuthenticated(true);
      setIsLanding(false);
      syncOperationalData();
    }
  }, []);

  const syncOperationalData = async () => {
    setLoading(true);
    try {
      const analyticsRes = await api.get('/partners/analytics');
      const analyticsData = analyticsRes.data;
      setAnalytics(analyticsData);

      // Dynamically sync status from database analytics profile
      if (analyticsData.profile && analyticsData.profile.status) {
        const liveStatus = analyticsData.profile.status;
        const storedUser = localStorage.getItem('biko_partner_user');
        if (storedUser) {
          const u = JSON.parse(storedUser);
          if (u.status !== liveStatus) {
            u.status = liveStatus;
            localStorage.setItem('biko_partner_user', JSON.stringify(u));
            setUser(u);
          }
        }
      }

      const fleetRes = await api.get('/partners/vehicles');
      setVehicles(fleetRes.data);

      const bookingsRes = await api.get('/partners/bookings');
      setBookings(bookingsRes.data);
    } catch (err) {
      console.error('Failed to sync partner telemetry:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError('Please fill in both email and password.');
      return;
    }

    setLoading(true);
    setAuthError(null);

    try {
      const res = await api.post('/auth/login', { email, password });
      const { token, user: userData } = res.data;
      
      setAuthToken(token);
      localStorage.setItem('biko_partner_user', JSON.stringify(userData));
      setUser(userData);
      setIsAuthenticated(true);
      setShowAuthModal(null);
      setIsLanding(false);
      
      showToast(`Welcome back, ${userData.name}!`, 'success');
      // Load active data
      await syncOperationalData();
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Invalid credentials or connection error.';
      setAuthError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);

    try {
      // Step 1: Register the User account with role 'partner'
      const authRes = await api.post('/auth/register', {
        name,
        email,
        password,
        role: 'partner'
      });
      const { token, user: registeredUser } = authRes.data;

      // Set the token so subsequent requests are authenticated
      setAuthToken(token);

      // Step 2: Register the Partner profile
      const partnerRes = await api.post('/partners/register', {
        business_name: businessName,
        address,
        gst_number: gstNumber,
        id_proof: idProof,
        driving_license: drivingLicense,
        pincode
      });
      const { partner } = partnerRes.data;
      
      const sessionUser = {
        id: registeredUser.id,
        name: registeredUser.name,
        email: registeredUser.email,
        role: 'partner',
        status: partner.status // PENDING APPROVAL ('pending')
      };

      localStorage.setItem('biko_partner_user', JSON.stringify(sessionUser));
      setUser(sessionUser);
      setIsAuthenticated(true);
      setShowAuthModal(null);
      setIsLanding(false);

      showToast('Registration submitted successfully! Vetting profile credentials...', 'success');
      await syncOperationalData();
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to submit partner application.';
      setAuthError(errMsg);
      showToast(errMsg, 'error');
      setAuthToken(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    localStorage.removeItem('biko_partner_user');
    setUser(null);
    setIsAuthenticated(false);
    setIsLanding(true);
  };

  return (
    <div className="app-container">
      {/* ==========================================
          PUBLIC LANDING PAGE MODE
          ========================================== */}
      {isLanding && (
        <LandingPage 
          onStartRegister={() => { setRegStep(1); setAuthError(null); setShowAuthModal('register'); }} 
          onStartLogin={() => { setAuthError(null); setShowAuthModal('login'); }} 
        />
      )}

      {/* ==========================================
          AUTHENTICATED PARTNER DESKTOP CONSOLE
          ========================================== */}
      {isAuthenticated && user && (
        <div className="console-layout animate-fade-in">
          {/* Futuristic Control Sidebar */}
          <aside className="console-sidebar glass-card">
            <div className="sidebar-logo">
              <div className="logo-badge"><Zap className="logo-icon" /></div>
              <h2>BIKO <span>CONSOLE</span></h2>
            </div>

            {/* Partner Meta details */}
            <div className="sidebar-profile">
              <div className="profile-avatar">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="sidebar-avatar-img" />
                ) : (
                  <span>{user.name ? user.name[0].toUpperCase() : 'B'}</span>
                )}
              </div>
              <div className="profile-info">
                <h4>{user.name}</h4>
                <span className={`badge ${user.status === 'pending' ? 'badge-warning' : 'badge-primary'}`}>
                  {user.status === 'pending' ? 'Pending Approval' : 'Fleet Host'}
                </span>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="sidebar-nav">
              <button 
                onClick={() => { setActiveTab('dashboard'); syncOperationalData(); }} 
                className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              >
                <LayoutDashboard className="nav-icon" /> Dashboard
              </button>
              
              <button 
                onClick={() => { setActiveTab('fleet'); syncOperationalData(); }} 
                disabled={user.status === 'pending'}
                className={`nav-item ${activeTab === 'fleet' ? 'active' : ''}`}
              >
                <Car className="nav-icon" /> Vehicles Fleet
              </button>

              <button 
                onClick={() => { setActiveTab('rentals'); syncOperationalData(); }} 
                disabled={user.status === 'pending'}
                className={`nav-item ${activeTab === 'rentals' ? 'active' : ''}`}
              >
                <ClipboardList className="nav-icon" /> Rental Orders
              </button>

              <button 
                onClick={() => { setActiveTab('payouts'); syncOperationalData(); }} 
                disabled={user.status === 'pending'}
                className={`nav-item ${activeTab === 'payouts' ? 'active' : ''}`}
              >
                <Wallet className="nav-icon" /> Wallet Ledger
              </button>

              <button 
                onClick={() => { setActiveTab('profile'); syncOperationalData(); }} 
                className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
              >
                <User className="nav-icon" /> Host Profile
              </button>
            </nav>

            {/* Bottom Actions */}
            <div className="sidebar-footer">
              <button onClick={handleLogout} className="glass-btn logout-btn">
                <LogOut className="icon-small" /> Sign Out
              </button>
            </div>
          </aside>

          {/* Main Panel Viewport */}
          <main className="console-viewport">
            {loading && !analytics && (
              <div className="sync-spinner">
                <Loader2 className="spinner" />
                <p>Establishing digital bridge to BIKO core database...</p>
              </div>
            )}
            
            {/* Tab Switching */}
            {activeTab === 'dashboard' && (
              <Dashboard 
                analytics={analytics} 
                onNavigate={(tab) => { setActiveTab(tab as any); syncOperationalData(); }} 
              />
            )}
            {activeTab === 'fleet' && (
              <FleetManager vehicles={vehicles} onRefresh={syncOperationalData} showToast={showToast} />
            )}
            {activeTab === 'rentals' && (
              <Rentals bookings={bookings} onRefresh={syncOperationalData} showToast={showToast} />
            )}
            {activeTab === 'payouts' && (
              <Payouts analytics={analytics} bookings={bookings} onRefresh={syncOperationalData} />
            )}
            {activeTab === 'profile' && (
              <PartnerProfile 
                user={user} 
                onProfileUpdate={(updatedUser) => {
                  setUser(updatedUser);
                  localStorage.setItem('biko_partner_user', JSON.stringify(updatedUser));
                }} 
                showToast={showToast} 
              />
            )}
          </main>
        </div>
      )}

      {/* ==========================================
          AUTH FLOATING MODALS (LOGIN / REGISTER)
          ========================================== */}
      {showAuthModal && (
        <div className="modal-overlay animate-fade-in">
          <div className="modal-content auth-modal-content glass-card animate-slide-up">
            
            {/* LOGIN STATE */}
            {showAuthModal === 'login' && (
              <div className="auth-box">
                <header className="auth-header">
                  <h2>Access Partner Dashboard</h2>
                  <p>Log in as Fleet Partner or System Admin.</p>
                </header>

                <form onSubmit={handleLogin} className="auth-form">
                  {authError && <div className="form-alert error">{authError}</div>}

                  <div className="form-group">
                    <label className="glass-label">Registered Email</label>
                    <div className="input-with-icon">
                      <User className="input-icon" />
                      <input 
                        type="email" 
                        value={email} 
                        onChange={(e) => setEmail(e.target.value)} 
                        placeholder="partner@biko.com or admin@biko.com" 
                        className="glass-input has-icon"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="glass-label">Secret Security Key (Password)</label>
                    <div className="input-with-icon">
                      <Lock className="input-icon" />
                      <input 
                        type="password" 
                        value={password} 
                        onChange={(e) => setPassword(e.target.value)} 
                        placeholder="••••••••" 
                        className="glass-input has-icon"
                      />
                    </div>
                  </div>

                  <button type="submit" disabled={loading} className="glass-btn glass-btn-primary submit-auth-btn">
                    {loading ? <Loader2 className="spinner" /> : 'Settle Session Token'}
                  </button>

                  <div className="auth-footer-prompt">
                    <p>Don't have a partner account yet? <span onClick={() => { setAuthError(null); setRegStep(1); setShowAuthModal('register'); }} className="link">Register here</span></p>
                  </div>
                </form>
              </div>
            )}

            {/* MULTI-STEP REGISTER STATE */}
            {showAuthModal === 'register' && (
              <div className="auth-box">
                <header className="auth-header">
                  <h2>Register Fleet Partner Profile</h2>
                  <p>Step {regStep} of 3: {regStep === 1 ? 'Personal Profile' : regStep === 2 ? 'Hosting Details & Location' : 'Licensing Documents'}</p>
                </header>

                <div className="stepper-visual">
                  <div className={`step-dot ${regStep >= 1 ? 'active' : ''}`}>1</div>
                  <ChevronRight className="step-arrow-icon" />
                  <div className={`step-dot ${regStep >= 2 ? 'active' : ''}`}>2</div>
                  <ChevronRight className="step-arrow-icon" />
                  <div className={`step-dot ${regStep >= 3 ? 'active' : ''}`}>3</div>
                </div>

                <form onSubmit={handleRegisterSubmit} className="auth-form">
                  {authError && <div className="form-alert error">{authError}</div>}

                  {/* STEP 1: AUTH PROFILE */}
                  {regStep === 1 && (
                    <div className="step-slide animate-slide-up">
                      <div className="form-group">
                        <label className="glass-label">Full Name *</label>
                        <input 
                          type="text" 
                          value={name} 
                          onChange={(e) => setName(e.target.value)} 
                          placeholder="e.g. Rajesh Patel" 
                          className="glass-input"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="glass-label">Email Address *</label>
                        <input 
                          type="email" 
                          value={email} 
                          onChange={(e) => setEmail(e.target.value)} 
                          placeholder="partner@biko.com" 
                          className="glass-input"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="glass-label">Mobile Number *</label>
                        <div className="input-with-icon">
                          <Phone className="input-icon" />
                          <input 
                            type="tel" 
                            value={phone} 
                            onChange={(e) => setPhone(e.target.value)} 
                            placeholder="+91 9988776655" 
                            className="glass-input has-icon"
                            required
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="glass-label">Set Password *</label>
                        <input 
                          type="password" 
                          value={password} 
                          onChange={(e) => setPassword(e.target.value)} 
                          placeholder="••••••••" 
                          className="glass-input"
                          required
                        />
                      </div>
                      
                      <button 
                        type="button" 
                        onClick={() => { if (name && email && phone && password) setRegStep(2); else setAuthError('Please fill in all profile fields.'); }} 
                        className="glass-btn glass-btn-primary next-step-btn"
                      >
                        Proceed to Hosting Details <ChevronRight className="btn-arrow-small" />
                      </button>
                    </div>
                  )}

                  {/* STEP 2: HOSTING DETAILS */}
                  {regStep === 2 && (
                    <div className="step-slide animate-slide-up">
                      <div className="form-group">
                        <label className="glass-label">Your Name (or Business Name) *</label>
                        <input 
                          type="text" 
                          value={businessName} 
                          onChange={(e) => setBusinessName(e.target.value)} 
                          placeholder="e.g. Rajesh Patel or GreenFleet Rentals" 
                          className="glass-input"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="glass-label">Hosting Address (Pickup Location) *</label>
                        <input 
                          type="text" 
                          value={address} 
                          onChange={(e) => setAddress(e.target.value)} 
                          placeholder="e.g. Indiranagar Hub, Bangalore" 
                          className="glass-input"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="glass-label">Pincode *</label>
                        <input 
                          type="text" 
                          value={pincode} 
                          onChange={(e) => setPincode(e.target.value)} 
                          placeholder="e.g. 560038" 
                          className="glass-input"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="glass-label">GSTIN / GST Number (Optional)</label>
                        <input 
                          type="text" 
                          value={gstNumber} 
                          onChange={(e) => setGstNumber(e.target.value)} 
                          placeholder="e.g. 29AAAAA0000A1Z5" 
                          className="glass-input"
                        />
                      </div>

                      <div className="step-nav-buttons">
                        <button type="button" onClick={() => setRegStep(1)} className="glass-btn"><ArrowLeft className="icon-small" /> Back</button>
                        <button 
                          type="button" 
                          onClick={() => { if (businessName && address && pincode) setRegStep(3); else setAuthError('Please fill in all hosting fields (Name, Address, and Pincode).'); }} 
                          className="glass-btn glass-btn-primary"
                        >
                          Verify Documents <ChevronRight className="btn-arrow-small" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: DOC DETAILS */}
                  {regStep === 3 && (
                    <div className="step-slide animate-slide-up">
                      <div className="form-group">
                        <label className="glass-label">Government ID Proof *</label>
                        <div className="input-with-icon">
                          <ShieldCheck className="input-icon" />
                          <input 
                            type="text" 
                            value={idProof} 
                            onChange={(e) => setIdProof(e.target.value)} 
                            placeholder="e.g. Aadhar-444455556666" 
                            className="glass-input has-icon"
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group">
                        <label className="glass-label">Driving / Business License Number *</label>
                        <div className="input-with-icon">
                          <FileCheck2 className="input-icon" />
                          <input 
                            type="text" 
                            value={drivingLicense} 
                            onChange={(e) => setDrivingLicense(e.target.value)} 
                            placeholder="e.g. DL-123456789012" 
                            className="glass-input has-icon"
                            required
                          />
                        </div>
                      </div>

                      <div className="step-nav-buttons">
                        <button type="button" onClick={() => setRegStep(2)} className="glass-btn"><ArrowLeft className="icon-small" /> Back</button>
                        <button type="submit" disabled={loading} className="glass-btn glass-btn-primary">
                          {loading ? <Loader2 className="spinner" /> : 'Submit Application'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="auth-footer-prompt">
                    <p>Already registered? <span onClick={() => { setAuthError(null); setShowAuthModal('login'); }} className="link">Log in instead</span></p>
                  </div>
                </form>
              </div>
            )}

            {/* Floating absolute Close Modal Button */}
            <button onClick={() => setShowAuthModal(null)} className="auth-modal-close-btn">&times;</button>
          </div>
        </div>
      )}

      {/* Global Toast component */}
      {toast && (
        <div className={`global-web-toast ${toast.type}`}>
          <span className="toast-emoji">
            {toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : toast.type === 'warning' ? '⚠️' : 'ℹ️'}
          </span>
          <span className="toast-message">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
