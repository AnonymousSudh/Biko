import React, { useState } from 'react';
import api from '../api';
import { 
  ClipboardList, 
  MapPin, 
  User, 
  Phone, 
  Calendar, 
  Clock, 
  HelpCircle,
  Loader2,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface RentalsProps {
  bookings: any[];
  onRefresh: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const Rentals: React.FC<RentalsProps> = ({ bookings, onRefresh, showToast }) => {
  const [updating, setUpdating] = useState<string | null>(null);
  const [otps, setOtps] = useState<{ [key: string]: string }>({});

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    if (confirm(`Are you sure you want to mark this booking order as ${newStatus}?`)) {
      setUpdating(id);
      try {
        await api.post(`/partners/bookings/${id}/status`, { status: newStatus });
        showToast(`Booking order status updated to ${newStatus}!`, 'success');
        onRefresh();
      } catch (err: any) {
        console.error('Failed to update booking status:', err);
        const errMsg = err.response?.data?.error || 'Failed to update booking status.';
        showToast(errMsg, 'error');
      } finally {
        setUpdating(null);
      }
    }
  };

  const handleStartRideWithOTP = async (id: string) => {
    const code = otps[id];
    if (!code || code.length !== 4) {
      showToast('Please enter a valid 4-digit OTP.', 'warning');
      return;
    }

    setUpdating(id);
    try {
      await api.post(`/partners/bookings/${id}/status`, { status: 'active', otp: code });
      showToast('OTP verified! Vehicle ride active.', 'success');
      onRefresh();
      // Clear local OTP input state on success
      setOtps(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch (err: any) {
      console.error('Failed to start ride:', err);
      const errMsg = err.response?.data?.error || 'Verification failed. Please check the OTP.';
      showToast(errMsg, 'error');
    } finally {
      setUpdating(null);
    }
  };

  // Filter Bookings
  const activeBookings = bookings.filter(b => b.booking_status === 'active' || b.booking_status === 'pending');
  const completedBookings = bookings.filter(b => b.booking_status === 'completed' || b.booking_status === 'cancelled');

  return (
    <div className="rentals-wrapper animate-slide-up">
      <header className="rentals-header">
        <div>
          <h1 className="page-title">Rentals & Orders Console</h1>
          <p className="page-subtitle">Track customer checkouts, dispatch active keys, and audit past rental transactions.</p>
        </div>
        <div className="header-telemetry">
          <div className="telemetry-chip">
            <span className="dot pulse-accent"></span>
            <span className="label">ACTIVE RIDES: {activeBookings.length}</span>
          </div>
          <div className="telemetry-chip">
            <span className="dot pulse-green"></span>
            <span className="label">KEYS SYNCHRONIZED</span>
          </div>
        </div>
      </header>

      {/* --- ACTIVE RENTAL BOOKING ORDERS --- */}
      <section className="active-rentals-section">
        <h2 className="section-subtitle">Active Rental Requests</h2>
        {activeBookings.length === 0 ? (
          <div className="empty-card glass-card">
            <ClipboardList className="empty-icon" />
            <p>No active rental orders on the board right now.</p>
          </div>
        ) : (
          <div className="orders-grid">
            {activeBookings.map((b) => {
              const start = new Date(b.start_time);
              const end = new Date(b.end_time);
              
              const isPending = b.booking_status === 'pending';

              return (
                <div key={b.booking_id} className="order-card glass-card">
                  <div className="order-head">
                    <div className="monospace font-small text-muted">ORDER #{b.booking_id.substring(0, 8).toUpperCase()}</div>
                    <span className={`badge ${isPending ? 'badge-warning' : 'badge-primary'}`}>
                      {b.booking_status.toUpperCase()}
                    </span>
                  </div>

                  {/* Rider & Vehicle details */}
                  <div className="order-info-grid">
                    <div className="bike-row">
                      <img src={b.bike_image} alt={b.bike_name} className="bike-img-small" />
                      <div>
                        <h4>{b.bike_name}</h4>
                        <span className="spec-tag">{b.bike_type.toUpperCase()}</span>
                      </div>
                    </div>

                    <div className="user-info">
                      <div className="info-line"><User className="info-icon" /> <span>{b.customer_name}</span></div>
                      <div className="info-line"><Phone className="info-icon" /> <span>{b.customer_phone}</span></div>
                      <div className="info-line"><Calendar className="info-icon" /> <span>{start.toLocaleString()}</span></div>
                      <div className="info-line"><Clock className="info-icon" /> <span>To {end.toLocaleString()}</span></div>
                    </div>
                  </div>

                  {/* Interactive Platform Splitting split */}
                  <div className="split-visualizer glass-card">
                    <div className="split-header">
                      <span className="bold-text">Revenue Split (₹{parseFloat(b.total_price).toFixed(2)})</span>
                      <span className="badge badge-success">85/15 ratio</span>
                    </div>
                    <div className="split-bar-wrapper">
                      <div style={{ width: '85%' }} className="split-bar-host" title="85% Host Share"></div>
                      <div style={{ width: '15%' }} className="split-bar-comm" title="15% BIKO Fee"></div>
                    </div>
                    <div className="split-labels">
                      <span className="text-green">₹{(parseFloat(b.total_price) * 0.85).toFixed(2)} Net Host</span>
                      <span className="text-error">₹{(parseFloat(b.total_price) * 0.15).toFixed(2)} Fee</span>
                    </div>
                  </div>

                  {/* Dispatch Controls */}
                  <div className="order-actions">
                    {isPending ? (
                      <div className="otp-dispatch-container">
                        <div className="otp-input-row">
                          <input
                            type="text"
                            placeholder="Enter OTP"
                            maxLength={4}
                            value={otps[b.booking_id] || ''}
                            onChange={(e) => {
                              const val = e.target.value.replace(/[^0-9]/g, '');
                              setOtps({ ...otps, [b.booking_id]: val });
                            }}
                            className="otp-input"
                          />
                          <button 
                            onClick={() => handleStartRideWithOTP(b.booking_id)}
                            disabled={updating === b.booking_id || (otps[b.booking_id] || '').length !== 4}
                            className="glass-btn glass-btn-primary action-dispatch-btn"
                          >
                            {updating === b.booking_id ? <Loader2 className="spinner" /> : 'Verify & Start'}
                          </button>
                        </div>
                        <button 
                          onClick={() => handleUpdateStatus(b.booking_id, 'cancelled')}
                          disabled={updating === b.booking_id}
                          className="glass-btn action-decline-btn cancel-full-width"
                        >
                          Decline Booking
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={() => handleUpdateStatus(b.booking_id, 'completed')}
                        disabled={updating === b.booking_id}
                        className="glass-btn glass-btn-primary action-complete-btn"
                      >
                        {updating === b.booking_id ? <Loader2 className="spinner" /> : 'Mark Completed (Settle Split)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* --- COMPLETED RENTALS AUDITED LEDGER --- */}
      <section className="historical-ledger-section">
        <h2 className="section-subtitle">Rental History & Completed Ledger</h2>
        <div className="ledger-card glass-card">
          <div className="glass-table-container">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer Info</th>
                  <th>Vehicle Info</th>
                  <th>Rented Date Range</th>
                  <th>Split Accounting</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {completedBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="no-data-cell">No completed transactions on the ledger.</td>
                  </tr>
                ) : (
                  completedBookings.map((b) => {
                    const start = new Date(b.start_time);
                    const end = new Date(b.end_time);
                    
                    const gross = parseFloat(b.total_price);
                    const comm = gross * 0.15;
                    const net = gross - comm;

                    const isCancelled = b.booking_status === 'cancelled';

                    return (
                      <tr key={b.booking_id}>
                        <td className="monospace font-small" title={b.booking_id}>
                          #{b.booking_id.substring(0, 8).toUpperCase()}
                        </td>
                        <td>
                          <p className="cust-name">{b.customer_name}</p>
                          <p className="cust-meta">{b.customer_phone}</p>
                        </td>
                        <td>
                          <p className="bike-name-ledger">{b.bike_name}</p>
                          <span className="spec-tag">{b.bike_type.toUpperCase()}</span>
                        </td>
                        <td>
                          <p className="date-text">{start.toLocaleDateString()} - {end.toLocaleDateString()}</p>
                          <p className="cust-meta">{start.toLocaleTimeString()} to {end.toLocaleTimeString()}</p>
                        </td>
                        <td>
                          {isCancelled ? (
                            <span className="text-muted">— (Cancelled)</span>
                          ) : (
                            <div>
                              <p className="net-val text-green">+₹{net.toFixed(2)} Net</p>
                              <p className="gross-val text-muted">₹{gross.toFixed(2)} Gross • 15% fee</p>
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`badge ${isCancelled ? 'badge-error' : 'badge-success'}`}>
                            {b.booking_status.toUpperCase()}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <style>{`
        .rentals-wrapper {
          display: flex;
          flex-direction: column;
          gap: 35px;
        }

        .rentals-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .section-subtitle {
          font-family: var(--font-display);
          font-size: 18px;
          font-weight: 700;
          color: #fff;
          margin-bottom: 20px;
        }

        .empty-card {
          padding: 50px;
          text-align: center;
          border-radius: 18px;
          color: var(--text-secondary);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
        }

        .empty-icon {
          width: 48px;
          height: 48px;
          color: var(--text-muted);
        }

        /* Active Orders Grid */
        .orders-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
          gap: 24px;
        }

        .order-card {
          padding: 24px;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .order-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 1px solid var(--glass-border);
          padding-bottom: 12px;
        }

        .order-info-grid {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .bike-row {
          display: flex;
          align-items: center;
          gap: 16px;
          background: rgba(0, 0, 0, 0.15);
          padding: 10px 14px;
          border-radius: 12px;
          border: 1px solid var(--glass-border);
        }

        .bike-img-small {
          width: 50px;
          height: 50px;
          border-radius: 8px;
          object-fit: cover;
          flex-shrink: 0;
        }

        .bike-row h4 {
          font-size: 14px;
          color: #fff;
          font-weight: 700;
        }

        .spec-tag {
          font-size: 9px;
          background: rgba(255, 255, 255, 0.05);
          padding: 2px 6px;
          border-radius: 4px;
          color: var(--text-secondary);
          font-weight: 700;
        }

        .user-info {
          display: grid;
          grid-template-columns: 1fr;
          gap: 8px;
        }

        .info-line {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          color: var(--text-secondary);
        }

        .info-icon {
          width: 16px;
          height: 16px;
          color: var(--color-primary);
          flex-shrink: 0;
        }

        /* Split design */
        .split-visualizer {
          padding: 14px;
          border-radius: 12px;
          background: rgba(0, 0, 0, 0.2);
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .split-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
        }

        .bold-text {
          font-weight: 700;
          color: #fff;
        }

        .split-bar-wrapper {
          height: 8px;
          border-radius: 4px;
          display: flex;
          overflow: hidden;
          background: rgba(255, 255, 255, 0.05);
        }

        .split-bar-host {
          height: 100%;
          background: var(--color-success);
        }

        .split-bar-comm {
          height: 100%;
          background: var(--color-error);
        }

        .split-labels {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          font-weight: 600;
        }

        .text-green { color: var(--color-success) !important; }
        .text-error { color: var(--color-error) !important; }

        /* Actions buttons */
        .order-actions {
          display: flex;
          gap: 12px;
        }

        .order-actions button {
          flex: 1;
          height: 40px;
          font-size: 12px;
          justify-content: center;
        }

        .action-decline-btn {
          border-color: rgba(239, 68, 68, 0.2);
          background: rgba(239, 68, 68, 0.04);
          color: #fca5a5;
        }

        .action-decline-btn:hover {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .action-complete-btn {
          width: 100%;
        }

        /* Historical ledger */
        .ledger-card {
          padding: 24px;
          border-radius: 20px;
        }

        .monospace {
          font-family: monospace;
          letter-spacing: 0.05em;
        }

        .font-small {
          font-size: 12px;
        }

        .cust-name {
          font-weight: 600;
          color: #fff;
          font-size: 14px;
        }

        .cust-meta {
          font-size: 11px;
          color: var(--text-muted);
          font-weight: 500;
        }

        .bike-name-ledger {
          font-weight: 600;
          color: #fff;
          font-size: 14px;
          margin-bottom: 4px;
        }

        .date-text {
          color: var(--text-secondary);
          font-size: 13px;
          font-weight: 500;
        }

        .net-val {
          font-weight: 700;
          font-size: 14px;
        }

        .gross-val {
          font-size: 11px;
          font-weight: 500;
        }

        .no-data-cell {
          text-align: center;
          color: var(--text-muted);
          padding: 40px !important;
        }

        .spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .otp-dispatch-container {
          display: flex;
          flex-direction: column;
          gap: 10px;
          width: 100%;
        }

        .otp-input-row {
          display: flex;
          gap: 10px;
          width: 100%;
        }

        .otp-input {
          width: 140px;
          height: 40px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--glass-border);
          border-radius: 8px;
          padding: 0 12px;
          color: #fff;
          font-weight: 700;
          font-size: 14px;
          text-align: center;
          letter-spacing: 0.1em;
          outline: none;
        }

        .otp-input:focus {
          border-color: var(--color-primary);
          box-shadow: 0 0 8px var(--color-primary-glow);
        }

        .cancel-full-width {
          width: 100%;
          justify-content: center;
        }
      `}</style>
    </div>
  );
};
