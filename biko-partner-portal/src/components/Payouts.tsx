import React, { useState } from 'react';
import api from '../api';
import { 
  Wallet, 
  Landmark, 
  TrendingUp, 
  HelpCircle, 
  CheckCircle, 
  Loader2 
} from 'lucide-react';

interface PayoutsProps {
  analytics: any;
  bookings: any[];
  onRefresh: () => void;
}

export const Payouts: React.FC<PayoutsProps> = ({ analytics, bookings, onRefresh }) => {
  const [withdrawing, setWithdrawing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!analytics) return null;
  const { earnings } = analytics;

  // Filter Completed Bookings to build local earnings ledger log
  const completedPaid = bookings.filter((b: any) => 
    b.booking_status === 'completed' && b.payment_status === 'paid'
  );

  const handleWithdraw = async () => {
    const withdrawableAmt = parseFloat(earnings.withdrawable) || 0;
    if (withdrawableAmt <= 0) {
      setError('You do not have any withdrawable balance in your BIKO wallet at this time.');
      return;
    }

    if (confirm(`Withdraw ₹${withdrawableAmt.toFixed(2)} to your registered State Bank of India account?`)) {
      setWithdrawing(true);
      setError(null);
      setMessage(null);

      try {
        const res = await api.post('/partners/withdrawals');
        setMessage(res.data.message);
        onRefresh();
      } catch (err: any) {
        setError(err.response?.data?.error || 'Failed to settle BIKO ledger.');
      } finally {
        setWithdrawing(false);
      }
    }
  };

  return (
    <div className="payouts-wrapper animate-slide-up">
      <header className="payouts-header">
        <div>
          <h1 className="page-title">Earnings & Payouts Panel</h1>
          <p className="page-subtitle">Track host revenues, platform splits, and settle balances instantly to your bank.</p>
        </div>
        <div className="header-telemetry">
          <div className="telemetry-chip highlight-green">
            <Wallet className="chip-icon text-green" />
            <span className="label">WALLET: ₹{parseFloat(earnings.withdrawable).toFixed(2)}</span>
          </div>
          <div className="telemetry-chip">
            <span className="dot pulse-blue"></span>
            <span className="label">IMPS DOCK: READY</span>
          </div>
        </div>
      </header>

      {/* --- STATS GRID --- */}
      <section className="stats-grid">
        <div className="stat-card glass-card">
          <div className="stat-icon-box gross-icon">
            <TrendingUp className="stat-icon" />
          </div>
          <div className="stat-content">
            <p className="stat-label">Gross Bookings</p>
            <h2 className="stat-value">₹{parseFloat(earnings.gross).toFixed(2)}</h2>
            <p className="stat-sub">Before commissions</p>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon-box comm-icon">
            <HelpCircle className="stat-icon" />
          </div>
          <div className="stat-content">
            <p className="stat-label">Platform Share (15%)</p>
            <h2 className="stat-value">₹{parseFloat(earnings.commission).toFixed(2)}</h2>
            <p className="stat-sub">BIKO support commission</p>
          </div>
        </div>

        <div className="stat-card glass-card">
          <div className="stat-icon-box settled-icon">
            <CheckCircle className="stat-icon" />
          </div>
          <div className="stat-content">
            <p className="stat-label">Settled Payouts</p>
            <h2 className="stat-value">₹{parseFloat(earnings.settled).toFixed(2)}</h2>
            <p className="stat-sub">Disbursed to bank account</p>
          </div>
        </div>
      </section>

      {/* --- WITHDRAW & LEDGER GRID --- */}
      <div className="payouts-content">
        {/* Left: Withdrawal Wallet Card */}
        <div className="withdraw-card glass-card">
          <div className="wallet-header">
            <Wallet className="wallet-icon" />
            <h3>Available for Settlement</h3>
          </div>

          <div className="balance-box">
            <span className="currency">₹</span>
            <span className="balance">{parseFloat(earnings.withdrawable).toFixed(2)}</span>
          </div>

          {error && <div className="payout-alert error">{error}</div>}
          {message && <div className="payout-alert success">{message}</div>}

          <div className="account-details glass-card">
            <Landmark className="bank-icon" />
            <div>
              <p className="bank-name">Registered Partner Bank Account</p>
              <p className="bank-num">State Bank of India •••• 9845</p>
            </div>
          </div>

          <button 
            onClick={handleWithdraw}
            disabled={withdrawing || earnings.withdrawable <= 0}
            className="glass-btn glass-btn-primary withdraw-btn"
          >
            {withdrawing ? (
              <>
                <Loader2 className="spinner" /> Settling Ledger...
              </>
            ) : (
              'Instant Withdrawal to Bank'
            )}
          </button>

          <p className="settle-notice">Instant payouts settle to bank account within 24 hours under IMPS rules.</p>
        </div>

        {/* Right: historical rentals log */}
        <div className="ledger-card glass-card">
          <div className="ledger-header">
            <h3>Completed Rentals Ledger</h3>
            <span className="badge badge-success">Audit Compliant</span>
          </div>

          <div className="glass-table-container">
            <table className="glass-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Vehicle</th>
                  <th>Total Rent</th>
                  <th>Platform Split</th>
                  <th>Net Earnings</th>
                </tr>
              </thead>
              <tbody>
                {completedPaid.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="no-data-cell">No completed transactions on the ledger yet.</td>
                  </tr>
                ) : (
                  completedPaid.map((e) => {
                    const grossAmt = parseFloat(e.total_price);
                    const commAmt = grossAmt * 0.15;
                    const netAmt = grossAmt - commAmt;
                    
                    return (
                      <tr key={e.booking_id}>
                        <td className="monospace font-small" title={e.booking_id}>
                          #{e.booking_id.substring(0, 8).toUpperCase()}
                        </td>
                        <td>
                          <p className="bike-name">{e.bike_name}</p>
                          <p className="bike-type">{e.bike_type}</p>
                        </td>
                        <td>
                          <span className="bold-text">₹{grossAmt.toFixed(2)}</span>
                        </td>
                        <td>
                          <span className="comm-text">-₹{commAmt.toFixed(2)}</span>
                        </td>
                        <td>
                          <span className="net-text">₹{netAmt.toFixed(2)}</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <style>{`
        .payouts-wrapper {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .payouts-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .payouts-content {
          display: grid;
          grid-template-columns: 1fr 1.8fr;
          gap: 24px;
        }

        /* --- STATS GRID --- */
        .stats-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 20px;
        }

        .stat-card {
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 20px;
          border-radius: 18px;
        }

        .stat-icon-box {
          width: 54px;
          height: 54px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .stat-icon {
          width: 26px;
          height: 26px;
        }

        .gross-icon {
          background: rgba(59, 130, 246, 0.08);
          border: 1px solid rgba(59, 130, 246, 0.15);
          color: hsl(210, 100%, 50%);
        }

        .comm-icon {
          background: rgba(245, 158, 11, 0.08);
          border: 1px solid rgba(245, 158, 11, 0.15);
          color: var(--color-warning);
        }

        .settled-icon {
          background: rgba(16, 185, 129, 0.08);
          border: 1px solid rgba(16, 185, 129, 0.15);
          color: var(--color-success);
        }

        .stat-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .stat-label {
          font-size: 13px;
          color: var(--text-secondary);
          font-weight: 500;
        }

        .stat-value {
          font-size: 24px;
          font-weight: 800;
          color: #fff;
          letter-spacing: -0.02em;
        }

        .stat-sub {
          font-size: 11px;
          color: var(--text-muted);
        }

        /* --- CONTENT --- */
        .withdraw-card, .ledger-card {
          padding: 24px;
          border-radius: 20px;
        }

        .wallet-header, .ledger-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 24px;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--glass-border);
        }

        .wallet-header h3, .ledger-header h3 {
          font-size: 16px;
          font-weight: 700;
          color: #fff;
        }

        .wallet-icon {
          width: 20px;
          height: 20px;
          color: var(--color-primary);
        }

        .balance-box {
          text-align: center;
          margin: 30px 0;
        }

        .balance-box .currency {
          font-size: 28px;
          font-weight: 800;
          color: var(--color-primary);
          vertical-align: super;
          margin-right: 4px;
        }

        .balance-box .balance {
          font-size: 48px;
          font-weight: 800;
          color: #fff;
          letter-spacing: -0.03em;
        }

        .payout-alert {
          padding: 12px 16px;
          border-radius: 10px;
          font-size: 13px;
          margin-bottom: 20px;
        }

        .payout-alert.error {
          background: rgba(239, 68, 68, 0.08);
          border: 1px solid rgba(239, 68, 68, 0.15);
          color: #fca5a5;
        }

        .payout-alert.success {
          background: rgba(16, 185, 129, 0.08);
          border: 1px solid rgba(16, 185, 129, 0.15);
          color: #a7f3d0;
        }

        .account-details {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 16px;
          background: rgba(0, 0, 0, 0.2);
          border-radius: 12px;
          margin-bottom: 24px;
        }

        .bank-icon {
          width: 22px;
          height: 22px;
          color: var(--text-secondary);
          flex-shrink: 0;
        }

        .bank-name {
          font-size: 12px;
          font-weight: 700;
          color: #fff;
        }

        .bank-num {
          font-size: 11px;
          color: var(--text-muted);
        }

        .withdraw-btn {
          width: 100%;
          justify-content: center;
          height: 48px;
          font-size: 14px;
        }

        .settle-notice {
          font-size: 11px;
          color: var(--text-muted);
          text-align: center;
          margin-top: 14px;
          line-height: 1.4;
        }

        /* Ledger specifics */
        .monospace {
          font-family: monospace;
          letter-spacing: 0.05em;
        }

        .font-small {
          font-size: 12px;
        }

        .bold-text {
          font-weight: 600;
          color: #fff;
        }

        .comm-text {
          color: #fca5a5;
          font-size: 12px;
        }

        .net-text {
          font-weight: 700;
          color: #34d399;
        }

        .spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @media (max-width: 1024px) {
          .payouts-content {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
