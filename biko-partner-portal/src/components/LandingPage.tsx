import React, { useState } from 'react';
import { 
  Shield, 
  Users, 
  TrendingUp, 
  MapPin, 
  HelpCircle, 
  ChevronDown, 
  UserCheck, 
  FileSpreadsheet, 
  CheckSquare, 
  Coins, 
  ArrowRight,
  Zap
} from 'lucide-react';

interface LandingPageProps {
  onStartRegister: () => void;
  onStartLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onStartRegister, onStartLogin }) => {
  // Yield Calculator State
  const [vehicleType, setVehicleType] = useState<'electric' | 'ev_scooter' | 'scooter'>('electric');
  const [fleetSize, setFleetSize] = useState<number>(5);
  const [hoursPerDay, setHoursPerDay] = useState<number>(4);

  // FAQ State
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Interactive Yield Math
  const rates = {
    electric: 95.00,
    ev_scooter: 120.00,
    scooter: 80.00
  };

  const selectedRate = rates[vehicleType];
  const dailyGross = selectedRate * fleetSize * hoursPerDay;
  const monthlyGross = dailyGross * 30;
  const annualGross = monthlyGross * 12;

  // Platform Splits
  const commissionPercentage = 0.15;
  const monthlyCommission = monthlyGross * commissionPercentage;
  const monthlyNet = monthlyGross - monthlyCommission;
  const annualNet = annualGross - (annualGross * commissionPercentage);

  const faqs = [
    {
      q: 'How does the BIKO Partner Program work?',
      a: 'As a BIKO partner, you host your private or business micro-mobility vehicles (electric cycles, scooters, EV cycles) on our platform. Customer bookings are routed directly via our app, and you split 85% of all rental fees paid, paid directly into your wallet!'
    },
    {
      q: 'What is required to list a vehicle?',
      a: 'Vehicles must have active registration (RC certificate for motor scooters), commercial insurance, and must be fitted with BIKO\'s smart telemetry GPS tracker (supplied and installed by our onboarding crew during document check).'
    },
    {
      q: 'How are platform payments settled?',
      a: 'Renters pay instantly via UPI, credit/debit card, or net banking on the app. Net revenues are immediately posted to your Partner Wallet upon ride completion. You can withdraw your balance at any time using instant IMPS bank transfer.'
    },
    {
      q: 'What happens if a vehicle is damaged or stolen?',
      a: 'All verified rides are covered by our commercial insurance partners. BIKO also collects security deposits from customers to cover minor scratches or damages during use, making your hosting risk-free.'
    }
  ];

  return (
    <div className="landing-wrapper animate-fade-in">
      {/* Immersive Header / Navbar */}
      <nav className="glass-nav glass-card">
        <div className="nav-logo">
          <div className="logo-badge"><Zap className="logo-icon" /></div>
          <h2>BIKO <span>PARTNER</span></h2>
        </div>
        <div className="nav-actions">
          <button onClick={onStartLogin} className="glass-btn">Partner Sign In</button>
          <button onClick={onStartRegister} className="glass-btn glass-btn-primary">Become a Host</button>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero-section">
        <div className="hero-content">
          <div className="hero-badge badge badge-primary">BIKO CROWD-SOURCED FLEETS</div>
          <h1>Monetize Your Fleet, <br />Empower <span>Green Cities</span></h1>
          <p className="hero-desc">
            Host electric cycles, scooters, and vehicles on BIKO\'s smart digital grid. 
            Earn stable monthly yields while driving zero-emission mobility in your neighborhood.
          </p>
          <div className="hero-buttons">
            <button onClick={onStartRegister} className="glass-btn glass-btn-primary hero-main-btn">
              Apply Now <ArrowRight className="btn-arrow" />
            </button>
            <a href="#calculator" className="glass-btn hero-sec-btn">Calculate Your Yields</a>
          </div>
        </div>
        
        {/* Floating Telemetry Stats Widget */}
        <div className="hero-visual">
          <div className="visual-card glass-card animate-float">
            <div className="live-pulse"></div>
            <div className="visual-header">
              <TrendingUp className="visual-icon text-cyan" />
              <h3>Platform Telemetry</h3>
            </div>
            <div className="visual-body">
              <div className="visual-stat">
                <span className="label">Total Shared Vehicles</span>
                <span className="value">4,821 +</span>
              </div>
              <div className="visual-stat">
                <span className="label">Monthly Customer Rides</span>
                <span className="value">124k +</span>
              </div>
              <div className="visual-stat">
                <span className="label">Active Partner Payouts</span>
                <span className="value text-green">₹1.8 Cr+</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Key Advantages */}
      <section className="features-section">
        <h2 className="section-title">Why Host with BIKO?</h2>
        <div className="features-grid">
          <div className="feature-card glass-card">
            <Shield className="feature-icon text-cyan" />
            <h3>Complete Asset Protection</h3>
            <p>Integrated GPS tracking, commercial insurance, and client deposit shields safeguard your vehicle.</p>
          </div>
          <div className="feature-card glass-card">
            <Coins className="feature-icon text-green" />
            <h3>85% Revenue Split</h3>
            <p>Industry-leading payout split. Keep 85% of all ride rents, with an operations fee of only 15%.</p>
          </div>
          <div className="feature-card glass-card">
            <Users className="feature-icon text-purple" />
            <h3>Passive Client Influx</h3>
            <p>Tap into BIKO\'s massive commuter base instantly. We route booking orders directly to your local docks.</p>
          </div>
        </div>
      </section>

      {/* Yield Calculator */}
      <section id="calculator" className="calculator-section scroll-mt">
        <div className="glass-card calculator-card">
          <div className="calc-header">
            <h2>Interactive <span>Yield Calculator</span></h2>
            <p>Adjust the inputs below to calculate your estimated net revenue splits.</p>
          </div>

          <div className="calc-grid">
            {/* Input Side */}
            <div className="calc-inputs">
              <div className="input-group">
                <label className="glass-label">Select Vehicle Type</label>
                <div className="type-toggle-grid">
                  <button 
                    onClick={() => setVehicleType('electric')} 
                    className={`toggle-btn ${vehicleType === 'electric' ? 'active' : ''}`}
                  >
                    Electric Cycle (₹95/hr)
                  </button>
                  <button 
                    onClick={() => setVehicleType('ev_scooter')} 
                    className={`toggle-btn ${vehicleType === 'ev_scooter' ? 'active' : ''}`}
                  >
                    Ather EV Scooter (₹120/hr)
                  </button>
                  <button 
                    onClick={() => setVehicleType('scooter')} 
                    className={`toggle-btn ${vehicleType === 'scooter' ? 'active' : ''}`}
                  >
                    Vespa Scooter (₹80/hr)
                  </button>
                </div>
              </div>

              <div className="input-group">
                <div className="slider-header">
                  <label className="glass-label">Fleet Size</label>
                  <span className="slider-val">{fleetSize} Vehicles</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="30" 
                  value={fleetSize} 
                  onChange={(e) => setFleetSize(parseInt(e.target.value))}
                  className="glass-slider"
                />
              </div>

              <div className="input-group">
                <div className="slider-header">
                  <label className="glass-label">Daily Booking Hours</label>
                  <span className="slider-val">{hoursPerDay} Hrs/Day</span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="12" 
                  value={hoursPerDay} 
                  onChange={(e) => setHoursPerDay(parseInt(e.target.value))}
                  className="glass-slider"
                />
              </div>
            </div>

            {/* Results Side */}
            <div className="calc-results glass-card">
              <div className="results-group">
                <h4>BIKO Monthly Split Ledger</h4>
                <div className="result-line">
                  <span className="label">Monthly Gross Bookings</span>
                  <span className="val font-large">₹{monthlyGross.toLocaleString()}</span>
                </div>
                <div className="result-line text-error">
                  <span className="label">BIKO Platform Fee (15%)</span>
                  <span className="val">-₹{monthlyCommission.toLocaleString()}</span>
                </div>
                <div className="divider"></div>
                <div className="result-line text-success bold">
                  <span className="label">Estimated Net Monthly Payout</span>
                  <span className="val font-xlarge">₹{monthlyNet.toLocaleString()}</span>
                </div>
              </div>

              <div className="results-group annual-box">
                <span className="annual-label">Estimated Net Annual Revenue</span>
                <h2 className="annual-value text-cyan">₹{annualNet.toLocaleString()}</h2>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Onboarding Steps Stepper */}
      <section className="stepper-section">
        <h2 className="section-title">4-Step Partner Lifecycle</h2>
        <div className="stepper-grid">
          <div className="step-card glass-card">
            <div className="step-num">1</div>
            <div className="step-icon-wrapper"><UserCheck /></div>
            <h3>Registration</h3>
            <p>Fill out the profile application with business docs, driving license, and ID proof.</p>
          </div>

          <div className="step-card glass-card">
            <div className="step-num">2</div>
            <div className="step-icon-wrapper"><FileSpreadsheet /></div>
            <h3>Admin Audits</h3>
            <p>BIKO Operations reviews documents and installs the telemetry GPS trackers.</p>
          </div>

          <div className="step-card glass-card">
            <div className="step-num">3</div>
            <div className="step-icon-wrapper"><CheckSquare /></div>
            <h3>List Fleets</h3>
            <p>Publish approved vehicles, set custom pricing variables, and toggle availability.</p>
          </div>

          <div className="step-card glass-card">
            <div className="step-num">4</div>
            <div className="step-icon-wrapper"><Coins /></div>
            <h3>Instant Payouts</h3>
            <p>Earn 85% splits posted to your wallet, and withdraw instantly to your bank account.</p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="faq-section">
        <h2 className="section-title">Partner Program FAQ</h2>
        <div className="faq-list">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              onClick={() => setActiveFaq(activeFaq === index ? null : index)}
              className="faq-item glass-card"
            >
              <div className="faq-header">
                <h3>{faq.q}</h3>
                <ChevronDown className={`faq-chevron ${activeFaq === index ? 'rotate' : ''}`} />
              </div>
              {activeFaq === index && (
                <div className="faq-body animate-slide-up">
                  <p>{faq.a}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p>© 2026 BIKO Technologies Private Limited. All Rights Reserved.</p>
      </footer>

      {/* Embedded CSS specific to landing page layout */}
      <style>{`
        .landing-wrapper {
          display: flex;
          flex-direction: column;
          gap: 70px;
          padding: 24px;
          max-width: 1300px;
          margin: 0 auto;
        }

        .scroll-mt {
          scroll-margin-top: 100px;
        }

        /* Nav */
        .glass-nav {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 30px;
          border-radius: 20px;
          position: sticky;
          top: 24px;
          z-index: 100;
        }

        .nav-logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .logo-badge {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: var(--color-primary);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .logo-icon {
          width: 20px;
          height: 20px;
          color: var(--bg-deep);
        }

        .nav-logo h2 {
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 800;
          color: #fff;
          letter-spacing: 0.05em;
        }

        .nav-logo span {
          color: var(--color-primary);
          font-weight: 500;
        }

        .nav-actions {
          display: flex;
          gap: 16px;
        }

        /* Hero */
        .hero-section {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          gap: 40px;
          align-items: center;
          padding: 40px 0;
        }

        .hero-content {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 20px;
        }

        .hero-badge {
          font-size: 11px;
        }

        .hero-content h1 {
          font-family: var(--font-display);
          font-size: 52px;
          line-height: 1.15;
          font-weight: 800;
          color: #fff;
          letter-spacing: -0.02em;
        }

        .hero-content h1 span {
          background: linear-gradient(90deg, var(--color-primary), var(--color-accent));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .hero-desc {
          font-size: 16px;
          color: var(--text-secondary);
          max-width: 580px;
          line-height: 1.6;
        }

        .hero-buttons {
          display: flex;
          gap: 16px;
          margin-top: 10px;
        }

        .hero-main-btn {
          height: 50px;
          padding: 0 28px;
          font-size: 15px;
        }

        .btn-arrow {
          width: 18px;
          height: 18px;
          transition: var(--transition);
        }

        .hero-main-btn:hover .btn-arrow {
          transform: translateX(4px);
        }

        .hero-sec-btn {
          height: 50px;
          padding: 0 24px;
        }

        .hero-visual {
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .visual-card {
          width: 100%;
          max-width: 380px;
          padding: 30px;
          border-radius: 24px;
          position: relative;
        }

        .live-pulse {
          position: absolute;
          top: 30px;
          right: 30px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--color-success);
          box-shadow: 0 0 10px var(--color-success);
        }

        .visual-header {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 24px;
        }

        .visual-header h3 {
          font-family: var(--font-display);
          font-size: 16px;
          color: #fff;
        }

        .visual-icon {
          width: 24px;
          height: 24px;
        }

        .visual-body {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .visual-stat {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .visual-stat .label {
          font-size: 11px;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .visual-stat .value {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 700;
          color: #fff;
        }

        .text-cyan { color: var(--color-primary) !important; }
        .text-green { color: var(--color-success) !important; }
        .text-purple { color: var(--color-accent) !important; }

        .animate-float {
          animation: float 4s ease-in-out infinite;
        }

        /* Features Section */
        .section-title {
          font-family: var(--font-display);
          font-size: 32px;
          font-weight: 700;
          text-align: center;
          color: #fff;
          margin-bottom: 40px;
        }

        .features-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 24px;
        }

        .feature-card {
          padding: 35px;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 16px;
        }

        .feature-icon {
          width: 32px;
          height: 32px;
        }

        .feature-card h3 {
          font-family: var(--font-display);
          font-size: 18px;
          color: #fff;
        }

        .feature-card p {
          font-size: 14px;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        /* Yield Calculator Layout */
        .calculator-card {
          padding: 40px;
          border-radius: 24px;
        }

        .calc-header {
          text-align: center;
          margin-bottom: 40px;
        }

        .calc-header h2 {
          font-family: var(--font-display);
          font-size: 28px;
          color: #fff;
        }

        .calc-header span {
          color: var(--color-primary);
        }

        .calc-header p {
          font-size: 14px;
          color: var(--text-secondary);
          margin-top: 6px;
        }

        .calc-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
        }

        .calc-inputs {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .type-toggle-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 12px;
        }

        .toggle-btn {
          background: rgba(0, 0, 0, 0.2);
          border: 1px solid var(--glass-border);
          border-radius: 12px;
          padding: 14px;
          color: var(--text-secondary);
          font-family: var(--font-sans);
          font-size: 14px;
          cursor: pointer;
          transition: var(--transition);
          text-align: left;
          font-weight: 500;
        }

        .toggle-btn:hover {
          background: rgba(255, 255, 255, 0.04);
        }

        .toggle-btn.active {
          background: rgba(0, 242, 254, 0.08);
          border-color: var(--color-primary);
          color: #fff;
          box-shadow: 0 0 10px rgba(0, 242, 254, 0.15);
        }

        .slider-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .slider-val {
          font-family: var(--font-display);
          font-weight: 600;
          font-size: 14px;
          color: var(--color-primary);
        }

        .glass-slider {
          -webkit-appearance: none;
          width: 100%;
          height: 6px;
          border-radius: 5px;
          background: rgba(255, 255, 255, 0.1);
          outline: none;
        }

        .glass-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: var(--color-primary);
          cursor: pointer;
          box-shadow: 0 0 8px var(--color-primary);
          transition: transform 0.1s;
        }

        .glass-slider::-webkit-slider-thumb:hover {
          transform: scale(1.2);
        }

        .calc-results {
          padding: 30px;
          border-radius: 20px;
          background: rgba(0, 0, 0, 0.35);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 30px;
        }

        .results-group h4 {
          font-family: var(--font-display);
          font-size: 14px;
          color: var(--text-secondary);
          margin-bottom: 20px;
        }

        .result-line {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 14px;
          font-size: 14px;
        }

        .result-line.bold {
          font-weight: 700;
        }

        .result-line .label {
          color: var(--text-secondary);
        }

        .result-line.text-error .val { color: var(--color-error); }
        .result-line.text-success .val { color: var(--color-success); }

        .font-large {
          font-size: 18px;
          font-weight: 700;
          color: #fff;
        }

        .font-xlarge {
          font-size: 24px;
          font-weight: 800;
        }

        .divider {
          height: 1px;
          background: var(--glass-border);
          margin: 16px 0;
        }

        .annual-box {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--glass-border);
          padding: 20px;
          border-radius: 14px;
          text-align: center;
        }

        .annual-label {
          font-size: 12px;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
          display: block;
          margin-bottom: 4px;
        }

        .annual-value {
          font-family: var(--font-display);
          font-size: 32px;
          font-weight: 800;
        }

        /* Stepper Lifecycle Layout */
        .stepper-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 20px;
        }

        .step-card {
          padding: 30px;
          border-radius: 20px;
          text-align: center;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .step-num {
          position: absolute;
          top: 16px;
          left: 16px;
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--glass-border);
          font-family: var(--font-display);
          font-size: 12px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
        }

        .step-icon-wrapper {
          width: 50px;
          height: 50px;
          border-radius: 12px;
          background: rgba(0, 242, 254, 0.06);
          border: 1px solid rgba(0, 242, 254, 0.1);
          color: var(--color-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-top: 10px;
        }

        .step-card h3 {
          font-family: var(--font-display);
          font-size: 16px;
          color: #fff;
          font-weight: 700;
        }

        .step-card p {
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.4;
        }

        /* FAQ Section styling */
        .faq-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
          max-width: 800px;
          margin: 0 auto;
          width: 100%;
        }

        .faq-item {
          padding: 20px;
          border-radius: 14px;
          cursor: pointer;
          transition: var(--transition);
        }

        .faq-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .faq-header h3 {
          font-size: 15px;
          color: #fff;
          font-weight: 500;
        }

        .faq-chevron {
          width: 20px;
          height: 20px;
          color: var(--text-secondary);
          transition: transform 0.3s;
        }

        .faq-chevron.rotate {
          transform: rotate(180deg);
        }

        .faq-body {
          margin-top: 14px;
          padding-top: 14px;
          border-top: 1px solid var(--glass-border);
        }

        .faq-body p {
          font-size: 14px;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        /* Footer styling */
        .landing-footer {
          border-top: 1px solid var(--glass-border);
          padding-top: 30px;
          text-align: center;
          color: var(--text-muted);
          font-size: 13px;
        }

        @media (max-width: 900px) {
          .hero-section {
            grid-template-columns: 1fr;
          }
          .hero-visual {
            display: none;
          }
          .calc-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
