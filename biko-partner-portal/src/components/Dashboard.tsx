import React from 'react';
import { 
  TrendingUp, 
  Wallet, 
  HelpCircle, 
  CheckCircle, 
  Car, 
  Key, 
  UserCheck, 
  FileSearch, 
  MapPin, 
  Cpu, 
  Activity 
} from 'lucide-react';

interface DashboardProps {
  analytics: any;
  onNavigate: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ analytics, onNavigate }) => {
  if (!analytics) return null;

  const { fleet_size, earnings, active_rentals, profile, monthly_chart } = analytics;
  const isApproved = profile.status === 'approved';

  // ==========================================
  // PENDING VERIFICATION STATE (Futuristic audit)
  // ==========================================
  if (!isApproved) {
    const steps = [
      { id: 1, name: 'Profile Registration', desc: 'Auth credentials saved', done: true, current: false },
      { id: 2, name: 'Document Inspection', desc: 'Verifying Driving License & GSTIN', done: false, current: true },
      { id: 3, name: 'Telemetry Deployment', desc: 'Mounting BIKO Smart Tracker', done: false, current: false },
      { id: 4, name: 'Onboarding Activation', desc: 'Ready for booking orders', done: false, current: false }
    ];

    return (
      <div className="pending-wrapper animate-slide-up">
        <header className="pending-header glass-card">
          <div className="badge badge-warning text-gold live-blink">ACCOUNT PENDING APPROVAL</div>
          <h1>Verify Fleet Partner Credentials</h1>
          <p className="subtitle">Your BIKO Host account is currently undergoing commercial security audits to prevent platform fraud.</p>
        </header>

        <div className="pending-grid">
          {/* Progress Tracker Stepper */}
          <div className="stepper-card glass-card">
            <h3>Onboarding Lifecycle Status</h3>
            <div className="stepper-bar">
              {steps.map((s, idx) => (
                <div key={s.id} className={`step-row ${s.done ? 'done' : ''} ${s.current ? 'current' : ''}`}>
                  <div className="step-badge">
                    {s.done ? <CheckCircle className="badge-check-icon" /> : <span>{s.id}</span>}
                  </div>
                  <div className="step-info">
                    <h4>{s.name}</h4>
                    <p>{s.desc}</p>
                  </div>
                  {idx < steps.length - 1 && <div className="step-connector"></div>}
                </div>
              ))}
            </div>
          </div>

          {/* Audit telemetry panel */}
          <div className="audit-panel glass-card">
            <div className="panel-header">
              <FileSearch className="audit-icon text-cyan" />
              <h3>Futuristic Security Audit Console</h3>
            </div>
            
            <div className="audit-telemetry">
              <div className="audit-line">
                <span className="dot pulse-blue"></span>
                <span className="text">Auditing Government ID: <span className="text-secondary">{profile.id_proof}</span></span>
              </div>
              <div className="audit-line">
                <span className="dot pulse-blue"></span>
                <span className="text">Verifying License: <span className="text-secondary">{profile.driving_license}</span></span>
              </div>
              <div className="audit-line">
                <span className="dot pulse-gold"></span>
                <span className="text">Scheduling GPS Telemetry installation: <span className="text-warning">Awaiting Onsite Team</span></span>
              </div>
              <div className="audit-line">
                <span className="dot"></span>
                <span className="text-muted">Final activation pending supervisor signature</span>
              </div>
            </div>

            <div className="audit-box-footer">
              <p>BIKO enforces 100% document audits to maintain passenger trust and prevent vehicle theft.</p>
            </div>


          </div>
        </div>

        <style>{`
          .pending-wrapper {
            display: flex;
            flex-direction: column;
            gap: 30px;
            max-width: 900px;
            margin: 40px auto;
          }

          .pending-header {
            padding: 40px;
            border-radius: 24px;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 16px;
          }

          .pending-header h1 {
            font-family: var(--font-display);
            font-size: 32px;
            font-weight: 800;
            color: #fff;
          }

          .pending-header .subtitle {
            font-size: 14px;
            color: var(--text-secondary);
            max-width: 580px;
            line-height: 1.6;
          }

          .pending-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }

          .stepper-card, .audit-panel {
            padding: 30px;
            border-radius: 20px;
          }

          .stepper-card h3, .audit-panel h3 {
            font-family: var(--font-display);
            font-size: 16px;
            color: #fff;
            margin-bottom: 24px;
            font-weight: 700;
          }

          .stepper-bar {
            display: flex;
            flex-direction: column;
            gap: 24px;
          }

          .step-row {
            display: flex;
            align-items: center;
            gap: 16px;
            position: relative;
          }

          .step-badge {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid var(--glass-border);
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 13px;
            color: var(--text-muted);
            z-index: 2;
            flex-shrink: 0;
          }

          .step-row.done .step-badge {
            background: rgba(16, 185, 129, 0.08);
            border-color: var(--color-success);
            color: var(--color-success);
          }

          .step-row.current .step-badge {
            background: rgba(0, 242, 254, 0.08);
            border-color: var(--color-primary);
            color: var(--color-primary);
            animation: pulseGlow 2s infinite;
          }

          .badge-check-icon {
            width: 18px;
            height: 18px;
          }

          .step-info h4 {
            font-size: 14px;
            font-weight: 600;
            color: var(--text-secondary);
          }

          .step-row.done .step-info h4, .step-row.current .step-info h4 {
            color: #fff;
          }

          .step-info p {
            font-size: 12px;
            color: var(--text-muted);
          }

          .step-connector {
            position: absolute;
            top: 32px;
            left: 15px;
            width: 2px;
            height: 24px;
            background: var(--glass-border);
            z-index: 1;
          }

          .step-row.done .step-connector {
            background: var(--color-success);
          }

          /* Audit logs */
          .panel-header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 24px;
          }

          .audit-icon {
            width: 20px;
            height: 20px;
          }

          .audit-telemetry {
            display: flex;
            flex-direction: column;
            gap: 16px;
            background: rgba(0, 0, 0, 0.25);
            border: 1px solid var(--glass-border);
            padding: 20px;
            border-radius: 14px;
            font-family: monospace;
            font-size: 12px;
            margin-bottom: 20px;
          }

          .audit-line {
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .audit-line .dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--text-muted);
            flex-shrink: 0;
          }

          .pulse-blue {
            background: var(--color-primary) !important;
            box-shadow: 0 0 8px var(--color-primary);
            animation: fadeIn 1s infinite alternate;
          }

          .pulse-gold {
            background: var(--color-warning) !important;
            box-shadow: 0 0 8px var(--color-warning);
            animation: fadeIn 1s infinite alternate;
          }

          .audit-line .text {
            color: var(--text-secondary);
          }

          .audit-box-footer {
            font-size: 11px;
            color: var(--text-muted);
            line-height: 1.4;
          }

          .text-gold { color: var(--color-warning) !important; }
          .live-blink {
            animation: fadeIn 1.5s infinite alternate;
          }
        `}</style>
      </div>
    );
  }

  // ==========================================
  // APPROVED PARTNER DASHBOARD (Full Access)
  // ==========================================
  
  // Math for SVG Chart dimensions
  const maxVal = Math.max(...monthly_chart.map((c: any) => c.earnings)) || 1;
  const chartHeight = 120;
  const chartWidth = 500;
  
  const points = monthly_chart.map((c: any, index: number) => {
    const x = (index / (monthly_chart.length - 1)) * chartWidth;
    const y = chartHeight - (c.earnings / maxVal) * (chartHeight - 20);
    return { x, y, label: c.month, val: c.earnings };
  });

  const svgPath = points.reduce((path: string, p: any, index: number) => {
    return path + `${index === 0 ? 'M' : 'L'} ${p.x} ${p.y}`;
  }, '');

  const svgArea = points.reduce((path: string, p: any, index: number) => {
    if (index === 0) {
      return `M ${p.x} ${chartHeight} L ${p.x} ${p.y}`;
    }
    if (index === points.length - 1) {
      return path + ` L ${p.x} ${p.y} L ${p.x} ${chartHeight} Z`;
    }
    return path + ` L ${p.x} ${p.y}`;
  }, '');

  return (
    <div className="dash-wrapper animate-slide-up">
      {/* Header */}
      <header className="dash-header">
        <div>
          <h1 className="page-title">Operations Cockpit</h1>
          <p className="page-subtitle">Real-time telemetry and yield accounting for <strong>{profile.business_name}</strong>.</p>
        </div>
        <div className="header-telemetry">
          <div className="telemetry-chip">
            <span className="dot pulse-blue"></span>
            <span className="label">GPS LINK: ACTIVE</span>
          </div>
          <div className="telemetry-chip">
            <span className="dot pulse-green"></span>
            <span className="label">SECURE NODE: ONLINE</span>
          </div>
        </div>
      </header>

      {/* Analytics Cards Grid */}
      <section className="analytics-grid">
        {/* Fleet Size */}
        <div onClick={() => onNavigate('fleet')} className="stat-card glass-card clickable">
          <div className="stat-icon-box blue-icon">
            <Car className="stat-icon" />
          </div>
          <div className="stat-content">
            <p className="stat-label">Active Fleet Size</p>
            <h2 className="stat-value">{fleet_size} Vehicles</h2>
            <p className="stat-sub">Listed in public map</p>
          </div>
        </div>

        {/* Active Rentals */}
        <div onClick={() => onNavigate('rentals')} className="stat-card glass-card clickable">
          <div className="stat-icon-box purple-icon">
            <Activity className="stat-icon" />
          </div>
          <div className="stat-content">
            <p className="stat-label">Active Rentals</p>
            <h2 className="stat-value">{active_rentals} booked</h2>
            <p className="stat-sub">Commuters on rides</p>
          </div>
        </div>

        {/* Earnings */}
        <div onClick={() => onNavigate('payouts')} className="stat-card glass-card clickable">
          <div className="stat-icon-box green-icon">
            <Wallet className="stat-icon" />
          </div>
          <div className="stat-content">
            <p className="stat-label">Net Host Revenue</p>
            <h2 className="stat-value text-green">₹{parseFloat(earnings.net).toFixed(2)}</h2>
            <p className="stat-sub">85% split accrued</p>
          </div>
        </div>
      </section>

      {/* SVG Booking Chart & Telemetry Stats */}
      <div className="charts-content">
        {/* SVG Yield Chart */}
        <div className="chart-card glass-card">
          <div className="chart-header">
            <h3>Net Revenue Yield (Monthly)</h3>
            <span className="badge badge-primary">LIVE STATS</span>
          </div>

          <div className="chart-wrapper">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="svg-chart">
              {/* Grid Lines */}
              <line x1="0" y1="20" x2={chartWidth} y2="20" className="chart-grid-line" />
              <line x1="0" y1="70" x2={chartWidth} y2="70" className="chart-grid-line" />
              <line x1="0" y1="120" x2={chartWidth} y2="120" className="chart-grid-line" />

              {/* Area Under Curve */}
              <path d={svgArea} className="chart-area" />

              {/* Curve Line */}
              <path d={svgPath} className="chart-line" />

              {/* Data Points */}
              {points.map((p: any, idx: number) => (
                <g key={idx} className="chart-point-group">
                  <circle cx={p.x} cy={p.y} r="5" className="chart-circle" />
                  <circle cx={p.x} cy={p.y} r="10" className="chart-circle-pulse" />
                  <text x={p.x} y={p.y - 12} className="chart-val-text">{`₹${Math.round(p.val)}`}</text>
                </g>
              ))}
            </svg>
            
            {/* X Axis Labels */}
            <div className="chart-x-labels">
              {points.map((p: any, idx: number) => (
                <span key={idx} style={{ left: `${(idx / (points.length - 1)) * 92}%` }} className="x-label">
                  {p.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Telemetry Docks status card */}
        <div className="docks-card glass-card">
          <h3>Dock Status Overview</h3>
          <div className="dock-row">
            <MapPin className="dock-icon" />
            <div className="dock-info">
              <span className="dock-name">Indiranagar Central Hub</span>
              <span className="dock-status text-green">Online • 4 Active Docks</span>
            </div>
          </div>
          <div className="dock-row">
            <Cpu className="dock-icon text-cyan" />
            <div className="dock-info">
              <span className="dock-name">BIKO Core Telemetry</span>
              <span className="dock-status text-cyan">Healthy • 100% telemetry uptime</span>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .dash-wrapper {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .dash-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .page-title {
          font-family: var(--font-display);
          font-size: 28px;
          font-weight: 800;
          color: #fff;
        }

        .page-subtitle {
          font-size: 14px;
          color: var(--text-secondary);
        }

        .page-subtitle strong {
          color: var(--color-primary);
        }

        /* Stats Cards */
        .analytics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 20px;
        }

        .stat-card {
          padding: 24px;
          display: flex;
          align-items: center;
          gap: 20px;
          border-radius: 18px;
        }

        .stat-card.clickable {
          cursor: pointer;
        }

        .stat-card.clickable:hover {
          transform: translateY(-3px);
          border-color: rgba(255, 255, 255, 0.15);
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

        .blue-icon {
          background: rgba(0, 242, 254, 0.08);
          border: 1px solid rgba(0, 242, 254, 0.15);
          color: var(--color-primary);
        }

        .purple-icon {
          background: rgba(220, 38, 38, 0.08);
          border: 1px solid rgba(280, 95, 60, 0.15);
          color: var(--color-accent);
        }

        .green-icon {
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
          font-size: 12px;
          color: var(--text-secondary);
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.05em;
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

        .text-green { color: var(--color-success) !important; }

        /* Charts Section */
        .charts-content {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 24px;
        }

        .chart-card, .docks-card {
          padding: 24px;
          border-radius: 20px;
        }

        .chart-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 24px;
        }

        .chart-header h3, .docks-card h3 {
          font-family: var(--font-display);
          font-size: 15px;
          font-weight: 700;
          color: #fff;
        }

        .chart-wrapper {
          position: relative;
          padding-bottom: 24px;
        }

        .svg-chart {
          width: 100%;
          overflow: visible;
        }

        .chart-grid-line {
          stroke: rgba(255, 255, 255, 0.03);
          stroke-width: 1;
        }

        .chart-line {
          fill: none;
          stroke: var(--color-primary);
          stroke-width: 3;
          stroke-linecap: round;
        }

        .chart-area {
          fill: url(#gradient-area);
          opacity: 0.06;
          fill: var(--color-primary);
        }

        .chart-circle {
          fill: var(--bg-deep);
          stroke: var(--color-primary);
          stroke-width: 2;
          cursor: pointer;
        }

        .chart-circle-pulse {
          fill: var(--color-primary);
          opacity: 0.15;
          transform-origin: center;
          animation: pulseGlow 2s infinite;
        }

        .chart-val-text {
          fill: #fff;
          font-size: 10px;
          font-weight: 700;
          text-anchor: middle;
        }

        .chart-x-labels {
          display: flex;
          justify-content: space-between;
          position: relative;
          margin-top: 12px;
          height: 20px;
        }

        .chart-x-labels .x-label {
          position: absolute;
          font-size: 11px;
          color: var(--text-muted);
          transform: translateX(-50%);
          font-weight: 500;
        }

        /* Docks Card list */
        .docks-card {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .dock-row {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 14px;
          border-radius: 12px;
          background: rgba(0, 0, 0, 0.15);
          border: 1px solid var(--glass-border);
        }

        .dock-icon {
          width: 22px;
          height: 22px;
          color: var(--color-primary);
          flex-shrink: 0;
        }

        .dock-info {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .dock-name {
          font-size: 13px;
          font-weight: 600;
          color: #fff;
        }

        .dock-status {
          font-size: 11px;
        }

        @media (max-width: 900px) {
          .charts-content {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
