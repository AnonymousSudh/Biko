import React, { useState, useRef } from 'react';
import api from '../api';
import { 
  User, 
  Mail, 
  Phone, 
  Building, 
  MapPin, 
  FileText, 
  Camera, 
  Loader2,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

interface PartnerProfileProps {
  user: any;
  onProfileUpdate: (updatedUser: any) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const PartnerProfile: React.FC<PartnerProfileProps> = ({ user, onProfileUpdate, showToast }) => {
  const partnerData = user.partner || {};
  
  // Form states
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || '');
  const [businessName, setBusinessName] = useState(partnerData.business_name || '');
  const [address, setAddress] = useState(partnerData.address || '');
  const [gstNumber, setGstNumber] = useState(partnerData.gst_number || '');
  const [drivingLicense, setDrivingLicense] = useState(partnerData.driving_license || '');
  const [idProof, setIdProof] = useState(partnerData.id_proof || '');
  const [pincode, setPincode] = useState(partnerData.pincode || '');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle image selection and upload
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'error');
      return;
    }

    setUploading(true);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async (uploadEvent) => {
      const base64Data = uploadEvent.target?.result as string;
      try {
        const res = await api.post('/upload', { base64: base64Data });
        setAvatarUrl(res.data.url);
        showToast('Profile image uploaded successfully!', 'success');
      } catch (err: any) {
        console.error('Avatar upload failed:', err);
        const errMsg = err.response?.data?.error || 'Failed to upload profile photo.';
        showToast(errMsg, 'error');
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      showToast('Error reading image file.', 'error');
      setUploading(false);
    };
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Handle profile form save
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Name is required.', 'error');
      return;
    }
    if (!businessName.trim()) {
      showToast('Business Name is required.', 'error');
      return;
    }
    if (!pincode.trim()) {
      showToast('Pincode is required.', 'error');
      return;
    }

    setSaving(true);

    try {
      const res = await api.put('/partners/profile', {
        name,
        phone,
        avatar_url: avatarUrl,
        business_name: businessName,
        address,
        gst_number: gstNumber,
        driving_license: drivingLicense,
        id_proof: idProof,
        pincode
      });

      // Update parent session user state
      onProfileUpdate(res.data.user);
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      console.error('Profile update failed:', err);
      const errMsg = err.response?.data?.error || 'Failed to save profile changes.';
      showToast(errMsg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-container animate-slide-up">
      {/* Header */}
      <header className="profile-header">
        <div>
          <h1 className="page-title">Host Profile Settings</h1>
          <p className="page-subtitle">Manage your personal details, business documents, and verify telemetry configuration.</p>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="profile-grid">
        {/* Left Column: Avatar & Account Status */}
        <div className="profile-left-col">
          <div className="avatar-card glass-card">
            <div className="avatar-preview-container">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="avatar-image-preview" />
              ) : (
                <div className="avatar-placeholder-preview">
                  <span>{name ? name[0].toUpperCase() : 'B'}</span>
                </div>
              )}
              <button 
                type="button" 
                onClick={triggerFileInput} 
                className="avatar-edit-badge"
                disabled={uploading}
              >
                {uploading ? <Loader2 className="spinner" /> : <Camera size={16} />}
              </button>
            </div>
            
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
              accept="image/*" 
              className="hidden-file-input"
              style={{ display: 'none' }}
            />

            <h3>{name || 'Fleet Host'}</h3>
            <p className="partner-email-text">{user.email}</p>

            <div className="divider" />

            <div className="status-indicator-box">
              {partnerData.status === 'approved' ? (
                <div className="status-badge approved">
                  <ShieldCheck className="icon-small" />
                  <span>Verified Host</span>
                </div>
              ) : (
                <div className="status-badge pending">
                  <AlertCircle className="icon-small" />
                  <span>Audit Pending</span>
                </div>
              )}
              <p className="status-desc">
                {partnerData.status === 'approved' 
                  ? 'Your account has passed all commercial telemetry check audits.' 
                  : 'Your credentials are under security evaluation. Telmetry is set to offline.'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Form Settings */}
        <div className="profile-right-col glass-card">
          <div className="settings-section">
            <h3 className="section-title-bar"><User size={18} className="text-primary" /> Personal Credentials</h3>
            
            <div className="form-row">
              <div className="form-group flex-1">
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

              <div className="form-group flex-1">
                <label className="glass-label">Contact Phone</label>
                <div className="input-with-icon">
                  <Phone className="input-icon" />
                  <input 
                    type="tel" 
                    value={phone} 
                    onChange={(e) => setPhone(e.target.value)} 
                    placeholder="e.g. +91 9876543210" 
                    className="glass-input has-icon"
                  />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="glass-label">Registered Email (Read-Only)</label>
              <div className="input-with-icon">
                <Mail className="input-icon" />
                <input 
                  type="email" 
                  value={user.email} 
                  className="glass-input has-icon disabled-input" 
                  disabled 
                  readOnly 
                />
              </div>
            </div>
          </div>

          <div className="settings-section">
            <h3 className="section-title-bar"><Building size={18} className="text-primary" /> Hosting details & Location</h3>
            
            <div className="form-row">
              <div className="form-group flex-1">
                <label className="glass-label">Name / Business Name *</label>
                <input 
                  type="text" 
                  value={businessName} 
                  onChange={(e) => setBusinessName(e.target.value)} 
                  placeholder="e.g. GreenFleet Rentals" 
                  className="glass-input"
                  required
                />
              </div>

              <div className="form-group flex-1">
                <label className="glass-label">Location Pincode *</label>
                <input 
                  type="text" 
                  value={pincode} 
                  onChange={(e) => setPincode(e.target.value)} 
                  placeholder="e.g. 560038" 
                  className="glass-input"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="glass-label">Hosting Address (Pickup Location Hub)</label>
              <div className="input-with-icon">
                <MapPin className="input-icon" />
                <input 
                  type="text" 
                  value={address} 
                  onChange={(e) => setAddress(e.target.value)} 
                  placeholder="e.g. Indiranagar Central Hub, Bangalore" 
                  className="glass-input has-icon"
                />
              </div>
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
          </div>

          <div className="settings-section">
            <h3 className="section-title-bar"><FileText size={18} className="text-primary" /> Licensing Documents</h3>
            
            <div className="form-row">
              <div className="form-group flex-1">
                <label className="glass-label">Government ID (Aadhar / PAN)</label>
                <input 
                  type="text" 
                  value={idProof} 
                  onChange={(e) => setIdProof(e.target.value)} 
                  placeholder="e.g. Aadhar-123456789012" 
                  className="glass-input"
                />
              </div>

              <div className="form-group flex-1">
                <label className="glass-label">Driving License Number</label>
                <input 
                  type="text" 
                  value={drivingLicense} 
                  onChange={(e) => setDrivingLicense(e.target.value)} 
                  placeholder="e.g. DL-123456789012" 
                  className="glass-input"
                />
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="submit" 
              className="glass-btn glass-btn-primary save-profile-btn"
              disabled={saving || uploading}
            >
              {saving ? <Loader2 className="spinner icon-small" /> : 'Save Profile Changes'}
            </button>
          </div>
        </div>
      </form>

      <style>{`
        .profile-container {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .profile-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .profile-grid {
          display: grid;
          grid-template-columns: 280px 1fr;
          gap: 24px;
          align-items: start;
        }

        .profile-left-col {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .avatar-card {
          padding: 30px 20px;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .avatar-preview-container {
          position: relative;
          width: 110px;
          height: 110px;
          margin-bottom: 16px;
        }

        .avatar-image-preview {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
          border: 2px solid var(--color-primary);
          box-shadow: 0 0 15px var(--color-primary-glow);
        }

        .avatar-placeholder-preview {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: linear-gradient(135deg, rgba(137, 233, 0, 0.1), rgba(137, 233, 0, 0.02));
          border: 1px dashed var(--color-primary);
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .avatar-placeholder-preview span {
          font-size: 36px;
          font-weight: 800;
          color: var(--color-primary);
          text-shadow: 0 0 10px var(--color-primary-glow);
        }

        .avatar-edit-badge {
          position: absolute;
          bottom: 0;
          right: 0;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #89E900;
          border: 2px solid #141b2d;
          color: #000;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.2s ease;
        }

        .avatar-edit-badge:hover {
          transform: scale(1.1);
        }

        .avatar-card h3 {
          font-size: 16px;
          font-weight: 700;
          color: #fff;
          margin-bottom: 4px;
        }

        .partner-email-text {
          font-size: 12px;
          color: var(--text-secondary);
          word-break: break-all;
        }

        .status-indicator-box {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          width: 100%;
        }

        .status-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .status-badge.approved {
          background: rgba(137, 233, 0, 0.08);
          border: 1px solid var(--color-primary);
          color: var(--color-primary);
        }

        .status-badge.pending {
          background: rgba(245, 158, 11, 0.08);
          border: 1px solid #f59e0b;
          color: #f59e0b;
        }

        .status-desc {
          font-size: 11px;
          color: var(--text-muted);
          line-height: 1.4;
          padding: 0 10px;
        }

        .profile-right-col {
          padding: 30px;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          gap: 30px;
        }

        .settings-section {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }

        .section-title-bar {
          font-size: 14px;
          font-weight: 700;
          color: #fff;
          display: flex;
          align-items: center;
          gap: 8px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.05);
          padding-bottom: 10px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        .text-primary {
          color: var(--color-primary);
        }

        .form-row {
          display: flex;
          gap: 20px;
        }

        .flex-1 {
          flex: 1;
        }

        .disabled-input {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .form-actions {
          display: flex;
          justify-content: flex-end;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
          padding-top: 24px;
          margin-top: 10px;
        }

        .save-profile-btn {
          min-width: 180px;
          justify-content: center;
        }

        @media (max-width: 768px) {
          .profile-grid {
            grid-template-columns: 1fr;
          }
          
          .form-row {
            flex-direction: column;
            gap: 20px;
          }
        }
      `}</style>
    </div>
  );
};
