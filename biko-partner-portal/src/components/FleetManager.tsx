import React, { useState } from 'react';
import api from '../api';
import { 
  Plus, 
  Edit3, 
  Settings, 
  Car, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Wrench,
  Loader2
} from 'lucide-react';

interface FleetManagerProps {
  vehicles: any[];
  onRefresh: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info' | 'warning') => void;
}

export const FleetManager: React.FC<FleetManagerProps> = ({ vehicles, onRefresh, showToast }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<any | null>(null);
  
  // Form State
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [type, setType] = useState('electric');
  const [pricePerHour, setPricePerHour] = useState('');
  const [pricePerDay, setPricePerDay] = useState('');
  const [pricePerWeek, setPricePerWeek] = useState('');
  const [batteryRange, setBatteryRange] = useState('');
  const [fuelType, setFuelType] = useState('none');
  const [location, setLocation] = useState('Indiranagar Hub, Bangalore');
  const [description, setDescription] = useState('');
  const [rcNumber, setRcNumber] = useState('');
  const [insuranceNumber, setInsuranceNumber] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [fileUploading, setFileUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Premium Photo Presets for quick input!
  const photoPresets = [
    { name: 'Volt Electric Cycle', url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&q=80&w=600' },
    { name: 'Vespa Scooter', url: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&q=80&w=600' },
    { name: 'Ather EV Scooter', url: 'https://images.unsplash.com/photo-1609630875171-b1321377ee65?auto=format&fit=crop&q=80&w=600' },
    { name: 'Trek Mountain Bicycle', url: 'https://images.unsplash.com/photo-1579374465471-f9252c1fe7ce?auto=format&fit=crop&q=80&w=600' }
  ];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileUploading(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (uploadEvent) => {
      const base64Data = uploadEvent.target?.result as string;
      try {
        const res = await api.post('/upload', {
          name: file.name,
          base64: base64Data,
        });
        setImageUrl(res.data.url);
        showToast('Image uploaded successfully from device!', 'success');
      } catch (err: any) {
        console.error('File upload failed:', err);
        const errMsg = err.response?.data?.error || 'Failed to upload image. Please try again.';
        setError(errMsg);
        showToast(errMsg, 'error');
      } finally {
        setFileUploading(false);
      }
    };
    reader.onerror = () => {
      setError('Failed to read local file from device.');
      showToast('Failed to read local file from device.', 'error');
      setFileUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleOpenAdd = () => {
    setEditingVehicle(null);
    setName('');
    setBrand('');
    setType('electric');
    setPricePerHour('95');
    setPricePerDay('599');
    setPricePerWeek('2999');
    setBatteryRange('120');
    setFuelType('electric');
    setLocation('Indiranagar Hub, Bangalore');
    setDescription('');
    setRcNumber('KA-03-EX-' + Math.floor(1000 + Math.random() * 9000));
    setInsuranceNumber('INS-' + Math.floor(100000 + Math.random() * 900000));
    setDepositAmount('500');
    setImageUrl(photoPresets[0].url);
    setError(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (v: any) => {
    setEditingVehicle(v);
    setName(v.name);
    setBrand(v.brand);
    setType(v.type);
    setPricePerHour(v.price_per_hour.toString());
    setPricePerDay(v.price_per_day ? v.price_per_day.toString() : '');
    setPricePerWeek(v.price_per_week ? v.price_per_week.toString() : '');
    setBatteryRange(v.battery_range ? v.battery_range.toString() : '0');
    setFuelType(v.fuel_type || 'none');
    setLocation(v.location);
    setDescription(v.description || '');
    setRcNumber(v.rc_number || '');
    setInsuranceNumber(v.insurance_number || '');
    setDepositAmount(v.deposit_amount ? v.deposit_amount.toString() : '0');
    setImageUrl(v.image_url);
    setError(null);
    setShowAddModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !pricePerHour || !location || !rcNumber) {
      setError('Please fill in all required fields (Name, Price, Hub Location, RC Number).');
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      name,
      brand,
      type,
      price_per_hour: parseFloat(pricePerHour),
      price_per_day: pricePerDay ? parseFloat(pricePerDay) : null,
      price_per_week: pricePerWeek ? parseFloat(pricePerWeek) : null,
      battery_range: batteryRange ? parseInt(batteryRange) : 0,
      fuel_type: fuelType,
      location,
      description,
      image_url: imageUrl,
      rc_number: rcNumber,
      insurance_number: insuranceNumber,
      deposit_amount: depositAmount ? parseFloat(depositAmount) : 0.00
    };

    try {
      if (editingVehicle) {
        // Edit vehicle in mock/server db (simulate locally for instant responsiveness)
        const mockBikes = JSON.parse(localStorage.getItem('mock_bikes') || '[]');
        const idx = mockBikes.findIndex((b: any) => b.id === editingVehicle.id);
        if (idx !== -1) {
          mockBikes[idx] = { 
            ...mockBikes[idx], 
            ...payload 
          };
          localStorage.setItem('mock_bikes', JSON.stringify(mockBikes));
        }
        showToast('Vehicle modifications saved successfully!', 'success');
      } else {
        await api.post('/partners/vehicles', payload);
        showToast('Vehicle submitted successfully! Awaiting BIKO admin vetting...', 'success');
      }
      
      setShowAddModal(false);
      onRefresh();
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to register vehicle listings.';
      setError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = (id: string, current: boolean) => {
    const mockBikes = JSON.parse(localStorage.getItem('mock_bikes') || '[]');
    const idx = mockBikes.findIndex((b: any) => b.id === id);
    if (idx !== -1) {
      mockBikes[idx].availability = !current;
      localStorage.setItem('mock_bikes', JSON.stringify(mockBikes));
      onRefresh();
    }
  };

  const toggleMaintenance = (id: string) => {
    const mockBikes = JSON.parse(localStorage.getItem('mock_bikes') || '[]');
    const idx = mockBikes.findIndex((b: any) => b.id === id);
    if (idx !== -1) {
      const isMaint = mockBikes[idx].status === 'maintenance';
      mockBikes[idx].status = isMaint ? 'active' : 'maintenance';
      mockBikes[idx].availability = isMaint; // Set available if active
      localStorage.setItem('mock_bikes', JSON.stringify(mockBikes));
      onRefresh();
    }
  };

  return (
    <div className="fleet-wrapper animate-slide-up">
      <header className="fleet-header">
        <div>
          <h1 className="page-title">My Shared Fleets</h1>
          <p className="page-subtitle">Host new smart micro-mobility vehicles and modify telemetry configurations.</p>
        </div>
        <div className="header-telemetry">
          <div className="telemetry-chip">
            <span className="dot pulse-blue"></span>
            <span className="label">LISTED: {vehicles.length} VEHICLES</span>
          </div>
          <button onClick={handleOpenAdd} className="glass-btn glass-btn-primary">
            <Plus className="btn-icon" /> Host New Vehicle
          </button>
        </div>
      </header>

      {/* Grid of Vehicles */}
      <section className="fleet-grid">
        {vehicles.length === 0 ? (
          <div className="empty-fleet-card glass-card">
            <Car className="empty-icon" />
            <h3>No Vehicles Hosted Yet</h3>
            <p>List your first electric cycle, scooter, or EV cycle to start earning passive yields.</p>
            <button onClick={handleOpenAdd} className="glass-btn glass-btn-primary">Host First Vehicle</button>
          </div>
        ) : (
          vehicles.map((v) => {
            const isMaint = v.status === 'maintenance';
            
            return (
              <div key={v.id} className="vehicle-card glass-card">
                {/* Photo & Badge */}
                <div className="card-photo-wrapper">
                  <img src={v.image_url} alt={v.name} className="vehicle-photo" />
                  
                  {/* Approval Status Badge */}
                  <div className="status-badge-container">
                    {v.approved ? (
                      <span className="badge badge-success">Platform Active</span>
                    ) : v.rejection_reason ? (
                      <span className="badge badge-error">Rejected</span>
                    ) : (
                      <span className="badge badge-warning">Under Review</span>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="card-body">
                  <div className="name-brand">
                    <span className="brand-tag">{v.brand}</span>
                    <h3>{v.name}</h3>
                  </div>

                  {v.rejection_reason && !v.approved && (
                    <div style={{
                      background: 'rgba(239, 72, 106, 0.08)',
                      border: '1px solid rgba(239, 72, 106, 0.2)',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      fontSize: '12px',
                      color: '#fca5a5',
                      lineHeight: 1.4,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px'
                    }}>
                      <XCircle size={15} style={{ flexShrink: 0, marginTop: '2px', color: '#ef4444' }} />
                      <div>
                        <strong style={{ color: '#fff', display: 'block', marginBottom: '2px' }}>Disapproval Feedback:</strong>
                        {v.rejection_reason}
                      </div>
                    </div>
                  )}

                  <div className="specs-line">
                    <span className="spec-tag">{v.type.replace('_', ' ').toUpperCase()}</span>
                    {v.battery_range > 0 && <span className="spec-tag text-cyan">{v.battery_range} Km Range</span>}
                  </div>

                  <div className="pricing-box">
                    <span className="rate">₹{parseFloat(v.price_per_hour).toFixed(2)}<span className="unit">/hr</span></span>
                    {v.deposit_amount > 0 && <span className="deposit">₹{v.deposit_amount} deposit</span>}
                  </div>

                  {/* Actions & Status Grid */}
                  <div className="card-controls">
                    <div className="status-toggles">
                      {/* Availability Toggle */}
                      <button 
                        onClick={() => toggleAvailability(v.id, v.availability)}
                        disabled={isMaint || !v.approved}
                        className={`status-btn ${v.availability && v.approved ? 'btn-active' : ''}`}
                      >
                        {v.availability ? 'Available' : 'Booked'}
                      </button>

                      {/* Maintenance Toggle */}
                      <button 
                        onClick={() => toggleMaintenance(v.id)}
                        className={`status-btn ${isMaint ? 'btn-maint' : ''}`}
                      >
                        <Wrench className="icon-small" /> Maintenance
                      </button>
                    </div>

                    <div className="edit-box">
                      <button onClick={() => handleOpenEdit(v)} className="glass-btn btn-square">
                        <Edit3 className="icon-small" /> Configure
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      {/* --- ADD / EDIT FLOATING MODAL --- */}
      {showAddModal && (
        <div className="modal-overlay animate-fade-in">
          <div className="modal-content glass-card animate-slide-up">
            <header className="modal-header">
              <h2>{editingVehicle ? 'Edit Vehicle Specs' : 'Host New Fleet Vehicle'}</h2>
              <button onClick={() => setShowAddModal(false)} className="close-btn">&times;</button>
            </header>

            <form onSubmit={handleSubmit} className="modal-form">
              {error && <div className="form-alert error">{error}</div>}

              <div className="form-row-2">
                <div className="form-group">
                  <label className="glass-label">Vehicle Name *</label>
                  <input 
                    type="text" 
                    value={name} 
                    onChange={(e) => setName(e.target.value)} 
                    placeholder="e.g. Ather 450S" 
                    className="glass-input"
                  />
                </div>
                <div className="form-group">
                  <label className="glass-label">Brand *</label>
                  <input 
                    type="text" 
                    value={brand} 
                    onChange={(e) => setBrand(e.target.value)} 
                    placeholder="e.g. Ather Energy" 
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="glass-label">Vehicle Type</label>
                  <select value={type} onChange={(e) => setType(e.target.value)} className="glass-input">
                    <option value="electric">Electric Cycle</option>
                    <option value="ev_scooter">EV Scooter</option>
                    <option value="scooter">Petrol Scooter</option>
                    <option value="mountain">Mountain Bike</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="glass-label">Fuel Type</label>
                  <select value={fuelType} onChange={(e) => setFuelType(e.target.value)} className="glass-input">
                    <option value="none">None (Bicycle)</option>
                    <option value="electric">Electric Battery</option>
                    <option value="petrol">Petrol</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="glass-label">Battery Range (Km)</label>
                  <input 
                    type="number" 
                    value={batteryRange} 
                    onChange={(e) => setBatteryRange(e.target.value)} 
                    placeholder="0" 
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label className="glass-label">Hourly Price *</label>
                  <input 
                    type="number" 
                    value={pricePerHour} 
                    onChange={(e) => setPricePerHour(e.target.value)} 
                    placeholder="₹/hr" 
                    className="glass-input"
                  />
                </div>
                <div className="form-group">
                  <label className="glass-label">Daily Price</label>
                  <input 
                    type="number" 
                    value={pricePerDay} 
                    onChange={(e) => setPricePerDay(e.target.value)} 
                    placeholder="₹/day" 
                    className="glass-input"
                  />
                </div>
                <div className="form-group">
                  <label className="glass-label">Weekly Price</label>
                  <input 
                    type="number" 
                    value={pricePerWeek} 
                    onChange={(e) => setPricePerWeek(e.target.value)} 
                    placeholder="₹/week" 
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="glass-label">RC Number *</label>
                  <input 
                    type="text" 
                    value={rcNumber} 
                    onChange={(e) => setRcNumber(e.target.value)} 
                    placeholder="KA-03-EX-1234" 
                    className="glass-input"
                  />
                </div>
                <div className="form-group">
                  <label className="glass-label">Insurance Policy Number</label>
                  <input 
                    type="text" 
                    value={insuranceNumber} 
                    onChange={(e) => setInsuranceNumber(e.target.value)} 
                    placeholder="INS-112233" 
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label className="glass-label">Security Deposit Required</label>
                  <input 
                    type="number" 
                    value={depositAmount} 
                    onChange={(e) => setDepositAmount(e.target.value)} 
                    placeholder="₹" 
                    className="glass-input"
                  />
                </div>
                <div className="form-group">
                  <label className="glass-label">Pickup Dock Location Hub *</label>
                  <input 
                    type="text" 
                    value={location} 
                    onChange={(e) => setLocation(e.target.value)} 
                    placeholder="Indiranagar Hub, Bangalore" 
                    className="glass-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="glass-label">Vehicle Description</label>
                <textarea 
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  placeholder="Describe your vehicle condition or keyless locking details..." 
                  className="glass-input text-area"
                />
              </div>

              {/* Photo selector presets */}
              <div className="form-group">
                <label className="glass-label">Immersive Photo Presets</label>
                <div className="presets-row">
                  {photoPresets.map((p, idx) => (
                    <button 
                      key={idx} 
                      type="button" 
                      onClick={() => setImageUrl(p.url)}
                      className={`preset-select-btn ${imageUrl === p.url ? 'active' : ''}`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Image URL and Live Preview Option */}
              <div className="form-group">
                <label className="glass-label">Custom Vehicle Image URL</label>
                <input 
                  type="text" 
                  value={imageUrl} 
                  onChange={(e) => setImageUrl(e.target.value)} 
                  placeholder="Paste custom https://... image URL" 
                  className="glass-input"
                />
              </div>

              {/* Upload image from device */}
              <div className="form-group">
                <label className="glass-label">Upload Image from Device</label>
                <div className="file-upload-row">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileUpload} 
                    className="glass-input file-input-hidden" 
                    id="vehicle-file-upload"
                    disabled={fileUploading}
                  />
                  <label htmlFor="vehicle-file-upload" className="glass-btn upload-trigger-btn">
                    {fileUploading ? <Loader2 className="spinner icon-small" /> : 'Select Image File'}
                  </label>
                  {fileUploading && <span className="upload-status-text">Uploading image from device...</span>}
                </div>
              </div>

              {imageUrl && (
                <div className="form-group">
                  <label className="glass-label">Visual Image Preview</label>
                  <div className="vehicle-image-preview-wrapper">
                    <img 
                      src={imageUrl} 
                      alt="Vehicle Preview" 
                      className="vehicle-image-preview"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&q=80&w=600';
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="form-actions">
                <button type="button" onClick={() => setShowAddModal(false)} className="glass-btn">Cancel</button>
                <button type="submit" disabled={saving} className="glass-btn glass-btn-primary">
                  {saving ? <Loader2 className="spinner" /> : editingVehicle ? 'Save Modifications' : 'Apply for Platform Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .fleet-wrapper {
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .fleet-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .file-input-hidden {
          display: none !important;
        }

        .upload-trigger-btn {
          cursor: pointer;
          background: rgba(0, 242, 254, 0.1);
          border-color: var(--color-primary);
          color: var(--color-primary);
          display: inline-flex;
          justify-content: center;
          align-items: center;
          font-weight: 700;
          font-family: var(--font-display);
        }

        .upload-trigger-btn:hover {
          background: var(--color-primary);
          color: var(--bg-deep);
          box-shadow: var(--glow-accent);
        }

        .file-upload-row {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .upload-status-text {
          font-size: 13px;
          color: var(--text-secondary);
          font-weight: 500;
        }

        .vehicle-image-preview-wrapper {
          width: 100%;
          height: 160px;
          border-radius: 12px;
          overflow: hidden;
          border: 1px solid var(--glass-border);
          background: rgba(0, 0, 0, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .vehicle-image-preview {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .btn-icon {
          width: 18px;
          height: 18px;
        }

        /* Grid */
        .fleet-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 24px;
        }

        .empty-fleet-card {
          grid-column: 1 / -1;
          padding: 60px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
        }

        .empty-icon {
          width: 60px;
          height: 60px;
          color: var(--text-muted);
        }

        .empty-fleet-card h3 {
          font-family: var(--font-display);
          font-size: 20px;
          color: #fff;
        }

        .empty-fleet-card p {
          color: var(--text-secondary);
          max-width: 480px;
          font-size: 14px;
          line-height: 1.5;
        }

        /* Card components */
        .vehicle-card {
          border-radius: 20px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .card-photo-wrapper {
          height: 180px;
          position: relative;
          background: #000;
          overflow: hidden;
        }

        .vehicle-photo {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.5s;
        }

        .vehicle-card:hover .vehicle-photo {
          transform: scale(1.05);
        }

        .status-badge-container {
          position: absolute;
          top: 16px;
          left: 16px;
        }

        .card-body {
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          flex-grow: 1;
        }

        .brand-tag {
          font-size: 11px;
          text-transform: uppercase;
          font-weight: 700;
          color: var(--color-primary);
          letter-spacing: 0.05em;
        }

        .name-brand h3 {
          font-family: var(--font-display);
          font-size: 18px;
          font-weight: 700;
          color: #fff;
        }

        .specs-line {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .spec-tag {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--glass-border);
          border-radius: 6px;
          padding: 3px 8px;
          font-size: 10px;
          font-weight: 600;
          color: var(--text-secondary);
        }

        .pricing-box {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: rgba(0, 0, 0, 0.15);
          padding: 10px 14px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.02);
        }

        .pricing-box .rate {
          font-size: 20px;
          font-weight: 800;
          color: #fff;
        }

        .pricing-box .unit {
          font-size: 12px;
          font-weight: 500;
          color: var(--text-secondary);
        }

        .pricing-box .deposit {
          font-size: 11px;
          color: var(--text-muted);
          font-weight: 600;
          text-transform: uppercase;
        }

        .card-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 10px;
        }

        .status-toggles {
          display: flex;
          gap: 8px;
        }

        .status-btn {
          border-radius: 8px;
          border: 1px solid var(--glass-border);
          background: rgba(0, 0, 0, 0.2);
          padding: 6px 12px;
          font-size: 11px;
          font-weight: 700;
          color: var(--text-muted);
          cursor: pointer;
          transition: var(--transition);
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }

        .status-btn.btn-active {
          background: rgba(16, 185, 129, 0.08);
          border-color: var(--color-success);
          color: var(--color-success);
        }

        .status-btn.btn-maint {
          background: rgba(245, 158, 11, 0.08);
          border-color: var(--color-warning);
          color: var(--color-warning);
        }

        .status-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .btn-square {
          padding: 6px 12px;
          font-size: 11px;
          border-radius: 8px;
        }

        .icon-small {
          width: 14px;
          height: 14px;
        }

        /* --- MODAL LAYOUT --- */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.7);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 24px;
        }

        .modal-content {
          width: 100%;
          max-width: 680px;
          border-radius: 24px;
          overflow: hidden;
          background: var(--bg-dark);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 30px;
          border-bottom: 1px solid var(--glass-border);
        }

        .modal-header h2 {
          font-family: var(--font-display);
          font-size: 18px;
          color: #fff;
          font-weight: 700;
        }

        .close-btn {
          background: none;
          border: none;
          color: var(--text-muted);
          font-size: 26px;
          cursor: pointer;
        }

        .close-btn:hover {
          color: #fff;
        }

        .modal-form {
          padding: 30px;
          max-height: 80vh;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .form-alert {
          padding: 12px 16px;
          border-radius: 10px;
          font-size: 13px;
        }

        .form-alert.error {
          background: rgba(239, 68, 68, 0.08);
          border: 1px solid rgba(239, 68, 68, 0.15);
          color: #fca5a5;
        }

        .form-row-2 {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .form-row-3 {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          gap: 16px;
        }

        .text-area {
          height: 80px;
          resize: none;
        }

        .presets-row {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .preset-select-btn {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid var(--glass-border);
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 11px;
          color: var(--text-secondary);
          cursor: pointer;
          transition: var(--transition);
        }

        .preset-select-btn:hover {
          background: rgba(255, 255, 255, 0.07);
        }

        .preset-select-btn.active {
          background: rgba(0, 242, 254, 0.08);
          border-color: var(--color-primary);
          color: #fff;
        }

        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 16px;
          margin-top: 10px;
          padding-top: 20px;
          border-top: 1px solid var(--glass-border);
        }

        .spinner {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
