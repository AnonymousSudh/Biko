import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, SHADOWS } from '../utils/theme';
import { api } from '../utils/api';

export const ProfileScreen = () => {
  const {
    user,
    logout,
    bikes,
    bookings,
    adminBookings,
    adminAddBike,
    adminEditBike,
    adminDeleteBike,
    adminFetchAllBookings,
    refreshAll,
    showToast,
    updateProfile,
  } = useApp();

  const [isAdminMode, setIsAdminMode] = useState(false);
  const [adminTab, setAdminTab] = useState<'inventory' | 'bookings'>('inventory');

  // Edit Profile States
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editPincode, setEditPincode] = useState('');

  // Profile Image States & Presets
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  const avatarPresets = [
    { name: 'Eco Cyclist', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
    { name: 'Adventure Rider', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
    { name: 'Eco Cruiser', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
    { name: 'Speed Racer', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
    { name: 'City Cyclist', url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&auto=format&fit=crop&q=80' },
    { name: 'Urban Explorer', url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80' },
  ];

  const handleSimulateUpload = async () => {
    setAvatarLoading(true);
    try {
      const mockBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADIAAAAyCAYAAAAeP4ixAAAACXBIWXMAAAsTAAALEwEAmpwYAAACf0lEQVR4nO2az2sTQRTHP7NJ09LEKpb+AS0qKkL/gB4VvdVDEfTgoXqp4kEP9eJFPYpQvHjx5sGbqAdP9aAeFUXwDyiieCgoWPEPaeto0yS78dBsspvdZDNJdpeZfeB92Zmd+cx73zcz7ywkk0lKpVKG1AEPgEvAJWDG2n8CrgHjwIR/fgT8sLbvA7+BReAnMO//3/fvZ0WklEr0M11P2yPgtLVPW+t22q9Y/4K17lqP+Z72tP2Fte7a7zC0l8k57Z8Cvdb3Z/vctW6m/XW/e1d7L5NLQ/sgcBz4BawBv6x9h+F3mUBr6FwLp4GL/H1p/6h0Bf333333333333333/9nvyhD+58/7R6U0cI7/X1rR+2WwFngL1K3t+X+WEX8DjwG71vcC2IxhW4B1oGp9r4ANsAn0gL6wHqf9C8A1h/Y1hzX0W/vHhF0A2g7t5f92nUoDzwHbwCPgnbXvg32HYW0/x9BuOfRjQ7/p0E9b+/tAf1iP0/75yD4C7gAP3R2FpYFLwBawAawCm8AmsAmsApuI30f8j8A1YNuD2P5u2h4Bp+kX8Ww7y1g4/e3vpu2xfc4T6Gf7nI8x4D4R9wD4eEwEnA8y4DyQyPkeSOx8DyR+vgcSP98DSZDvgSTo47XvP2x/R9xDwMfj3e8w/M/P7HffSgPPgOfAPeAR8NDaf+zfZfhb5kXpPHCevy/tH/U34G4ZfB+Auwl3E+4m3E24m3A34W7C3YS7CXcT7ibcTVmXUsqQKuAxcNPa/wAuWus/WNuXrfVL4DfwG5jzv+/6/Z8VsV/yP3/ePyr9B9j+e/4Hw74AAAAASUVORK5CYII=';
      const response = await api.post('/upload', {
        name: 'avatar.png',
        base64: mockBase64,
      });

      if (response.data && response.data.url) {
        let finalUrl = response.data.url;
        if (Platform.OS === 'android' && finalUrl.includes('localhost')) {
          finalUrl = finalUrl.replace('localhost', '10.0.2.2');
        }
        setSelectedAvatarUrl(finalUrl);
        showToast('Photo uploaded successfully from simulated device!', 'success');
      } else {
        showToast('Upload returned empty response.', 'error');
      }
    } catch (err: any) {
      console.error('Simulated upload error:', err);
      showToast('Failed to upload simulated photo.', 'error');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleSaveAvatar = async () => {
    if (!user) return;
    setAvatarLoading(true);
    const result = await updateProfile(
      user.name,
      user.phone || '',
      user.city || '',
      user.pincode || '',
      selectedAvatarUrl
    );
    setAvatarLoading(false);
    if (result.success) {
      setAvatarModalVisible(false);
      showToast('Profile photo updated successfully!', 'success');
      refreshAll();
    } else {
      showToast(result.error || 'Failed to save profile photo.', 'error');
    }
  };

  // Deploy/Edit Bike Modal States
  const [formModalVisible, setFormModalVisible] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [editingBike, setEditingBike] = useState<any>(null); // null means adding

  // Terms & Guidelines Modal States
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [safetyModalVisible, setSafetyModalVisible] = useState(false);

  // Bike Form Fields
  const [bikeName, setBikeName] = useState('');
  const [bikeType, setBikeType] = useState('electric');
  const [bikePrice, setBikePrice] = useState('');
  const [bikeDesc, setBikeDesc] = useState('');
  const [bikeLoc, setBikeLoc] = useState('');
  const [bikeImg, setBikeImg] = useState('');

  useEffect(() => {
    if (user && user.role === 'admin') {
      adminFetchAllBookings();
    }
  }, [user]);

  // Open Edit Profile Form
  const openEditProfile = () => {
    if (user) {
      setEditName(user.name);
      setEditPhone(user.phone || '');
      setEditCity(user.city || '');
      setEditPincode(user.pincode || '');
      setEditModalVisible(true);
    }
  };

  // Handle Edit Profile Save
  const handleUpdateProfile = async () => {
    if (!editName.trim() || !editPhone.trim() || !editCity.trim() || !editPincode.trim()) {
      showToast('All profile fields are required.', 'warning');
      return;
    }
    if (editPincode.length !== 6 || isNaN(Number(editPincode))) {
      showToast('Pincode must be 6 digits.', 'warning');
      return;
    }

    setEditLoading(true);
    const result = await updateProfile(editName, editPhone, editCity, editPincode);
    setEditLoading(false);

    if (result.success) {
      setEditModalVisible(false);
      showToast('Profile updated successfully!', 'success');
      refreshAll();
    } else {
      showToast(result.error || 'Failed to update profile.', 'error');
    }
  };

  // Open deploy/edit bike catalog modal
  const openFormModal = (bikeToEdit?: any) => {
    if (bikeToEdit) {
      setEditingBike(bikeToEdit);
      setBikeName(bikeToEdit.name);
      setBikeType(bikeToEdit.type);
      setBikePrice(bikeToEdit.price_per_hour.toString());
      setBikeDesc(bikeToEdit.description || '');
      setBikeLoc(bikeToEdit.location || '');
      setBikeImg(bikeToEdit.image_url || '');
    } else {
      setEditingBike(null);
      setBikeName('');
      setBikeType('electric');
      setBikePrice('');
      setBikeDesc('');
      setBikeLoc('');
      setBikeImg('');
    }
    setFormModalVisible(true);
  };

  // Save new or modified bike Catalog
  const handleSaveBike = async () => {
    if (!bikeName || !bikePrice) {
      showToast('Bike Name and Hourly Rate are required.', 'warning');
      return;
    }

    setFormLoading(true);
    const payload = {
      name: bikeName,
      type: bikeType,
      price_per_hour: parseFloat(bikePrice),
      description: bikeDesc,
      location: bikeLoc,
      image_url: bikeImg,
    };

    let result;
    if (editingBike) {
      result = await adminEditBike(editingBike.id, payload);
    } else {
      result = await adminAddBike(payload);
    }

    setFormLoading(false);

    if (result.success) {
      setFormModalVisible(false);
      showToast(`Bike ${editingBike ? 'updated' : 'added'} successfully!`, 'success');
      refreshAll();
    } else {
      showToast(result.error, 'error');
    }
  };

  // Delete bike Catalog
  const handleDeleteBike = (id: string, name: string) => {
    Alert.alert(
      'Confirm Delete',
      `Are you sure you want to permanently remove ${name} from the BIKO catalog?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const result = await adminDeleteBike(id);
            if (result.success) {
              showToast('Bike removed successfully.', 'success');
              refreshAll();
            } else {
              showToast(result.error, 'error');
            }
          },
        },
      ]
    );
  };

  // Logout Trigger
  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to leave BIKO?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', onPress: logout },
    ]);
  };

  // User stats calculations
  const totalRides = bookings.filter((b) => b.payment_status === 'paid').length;
  const co2Saved = (totalRides * 1.4).toFixed(1); // 1.4kg CO2 saved per average ride
  const hoursRidden = bookings.reduce((acc, curr) => {
    if (curr.payment_status !== 'paid') return acc;
    const start = new Date(curr.start_time).getTime();
    const end = new Date(curr.end_time).getTime();
    return acc + Math.ceil((end - start) / (1000 * 60 * 60));
  }, 0);

  // Admin stats calculations
  const totalBikesInSystem = bikes.length;
  const totalBookingsInSystem = adminBookings.length;
  const grossRevenue = adminBookings
    .filter((b) => b.payment_status === 'paid')
    .reduce((acc, curr) => acc + parseFloat(curr.total_price), 0)
    .toFixed(2);

  // Initials formatting helper
  const getInitials = (nameStr: string) => {
    if (!nameStr) return 'BK';
    return nameStr
      .split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* PROFILE HERO HEADER */}
        {user && (
          <LinearGradient
            colors={['#1e293b', '#0b0f19']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.profileHeroCard, SHADOWS.medium]}
          >
            <View style={styles.avatarContainer}>
              <View style={{ position: 'relative' }}>
                <View style={styles.avatarBorder}>
                  <View style={styles.avatarBg}>
                    {user.avatar_url ? (
                      <Image source={{ uri: user.avatar_url }} style={styles.avatarImage} />
                    ) : (
                      <Text style={styles.avatarText}>{getInitials(user.name)}</Text>
                    )}
                  </View>
                </View>
                <TouchableOpacity 
                  style={[styles.avatarEditBadge, SHADOWS.glow]}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSelectedAvatarUrl(user.avatar_url || '');
                    setAvatarModalVisible(true);
                  }}
                >
                  <Text style={styles.avatarEditBadgeText}>📸</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.badgeRow}>
                <Text style={styles.verifiedBadge}>✓ VERIFIED</Text>
              </View>
            </View>

            <Text style={styles.userName}>{user.name}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>

            {/* Profile specifications grid */}
            <View style={styles.userDetailsGrid}>
              <View style={styles.detailBubble}>
                <Text style={styles.bubbleEmoji}>📞</Text>
                <Text style={styles.bubbleLabel}>{user.phone || 'No phone added'}</Text>
              </View>
              <View style={styles.detailBubble}>
                <Text style={styles.bubbleEmoji}>📍</Text>
                <Text style={styles.bubbleLabel}>
                  {user.city ? `${user.city} (${user.pincode || '—'})` : 'No location info'}
                </Text>
              </View>
            </View>

            <TouchableOpacity style={styles.editProfileBtn} onPress={openEditProfile}>
              <Text style={styles.editProfileBtnText}>✏️ Edit Profile Details</Text>
            </TouchableOpacity>
          </LinearGradient>
        )}

        {/* ADMIN DASHBOARD TOGGLE */}
        {user && user.role === 'admin' && (
          <TouchableOpacity
            style={[styles.adminToggleCard, SHADOWS.glow]}
            onPress={() => setIsAdminMode(!isAdminMode)}
          >
            <LinearGradient
              colors={[COLORS.primary, COLORS.primaryDark]}
              style={styles.adminGradientToggle}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.adminToggleIcon}>{isAdminMode ? '📱' : '⚙️'}</Text>
              <Text style={styles.adminToggleText}>
                {isAdminMode ? 'Switch to Rider Account' : 'Access Operations Console'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ================= USER RIDER VIEW ================= */}
        {!isAdminMode && (
          <View style={styles.sectionContainer}>
            {/* Statistics */}
            <Text style={styles.sectionHeader}>Eco-Impact Analytics</Text>
            <View style={styles.statsRow}>
              <View style={[styles.statBox, SHADOWS.light]}>
                <Text style={styles.statIcon}>🚴</Text>
                <Text style={styles.statVal}>{totalRides}</Text>
                <Text style={styles.statLabel}>Rides Done</Text>
              </View>
              <View style={[styles.statBox, SHADOWS.light]}>
                <Text style={styles.statIcon}>🌲</Text>
                <Text style={styles.statVal}>{co2Saved} kg</Text>
                <Text style={styles.statLabel}>CO₂ Saved</Text>
              </View>
              <View style={[styles.statBox, SHADOWS.light]}>
                <Text style={styles.statIcon}>⏱️</Text>
                <Text style={styles.statVal}>{hoursRidden} hrs</Text>
                <Text style={styles.statLabel}>Time Ridden</Text>
              </View>
            </View>

            <View style={styles.milestoneCard}>
              <Text style={styles.milestoneIcon}>🌲</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.milestoneTitle}>BIKO Green Warrior</Text>
                <Text style={styles.milestoneSub}>
                  By commuting with emission-free BIKO vehicles, you've saved equivalent to growing {Math.ceil(totalRides / 2)} sapling trees this year!
                </Text>
              </View>
            </View>

            {/* Menu List Options */}
            <Text style={styles.sectionHeader}>Account & Legal Settings</Text>
            <View style={styles.menuBox}>
              <TouchableOpacity style={styles.menuItem} onPress={() => setTermsModalVisible(true)}>
                <Text style={styles.menuItemIcon}>📄</Text>
                <Text style={styles.menuItemText}>Terms & Conditions</Text>
                <Text style={styles.menuArrow}>➔</Text>
              </TouchableOpacity>
              <View style={styles.menuSeparator} />
              
              <TouchableOpacity style={styles.menuItem} onPress={() => setPrivacyModalVisible(true)}>
                <Text style={styles.menuItemIcon}>🔒</Text>
                <Text style={styles.menuItemText}>Privacy Policy Statement</Text>
                <Text style={styles.menuArrow}>➔</Text>
              </TouchableOpacity>
              <View style={styles.menuSeparator} />
              
              <TouchableOpacity style={styles.menuItem} onPress={() => setSafetyModalVisible(true)}>
                <Text style={styles.menuItemIcon}>🛡️</Text>
                <Text style={styles.menuItemText}>Rider Safety Guidelines</Text>
                <Text style={styles.menuArrow}>➔</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={[styles.logoutBtn, SHADOWS.light]} onPress={handleLogout}>
              <Text style={styles.logoutBtnText}>🚪 Log Out Account</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ================= ADMIN VIEW PANEL ================= */}
        {isAdminMode && user?.role === 'admin' && (
          <View style={styles.adminContainer}>
            <Text style={styles.sectionHeader}>Business Operations Control</Text>

            {/* Quick Metrics */}
            <View style={styles.adminMetricsRow}>
              <View style={[styles.metricBox, SHADOWS.light]}>
                <Text style={styles.metricVal}>{totalBikesInSystem}</Text>
                <Text style={styles.metricLabel}>Total Vehicles</Text>
              </View>
              <View style={[styles.metricBox, SHADOWS.light]}>
                <Text style={styles.metricVal}>{totalBookingsInSystem}</Text>
                <Text style={styles.metricLabel}>All Bookings</Text>
              </View>
              <View style={[styles.metricBox, styles.metricBoxHighlight, SHADOWS.glow]}>
                <Text style={[styles.metricVal, { color: COLORS.primary }]}>₹{grossRevenue}</Text>
                <Text style={styles.metricLabel}>Gross Revenue</Text>
              </View>
            </View>

            {/* Admin Tabs */}
            <View style={styles.adminTabsRow}>
              <TouchableOpacity
                style={[styles.adminTab, adminTab === 'inventory' && styles.adminTabActive]}
                onPress={() => setAdminTab('inventory')}
              >
                <Text style={[styles.adminTabText, adminTab === 'inventory' && styles.adminTabTextActive]}>
                  Catalog Setup
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.adminTab, adminTab === 'bookings' && styles.adminTabActive]}
                onPress={() => setAdminTab('bookings')}
              >
                <Text style={[styles.adminTabText, adminTab === 'bookings' && styles.adminTabTextActive]}>
                  Bookings Log
                </Text>
              </TouchableOpacity>
            </View>

            {/* TAB CONTENT: INVENTORY CATALOG */}
            {adminTab === 'inventory' && (
              <View>
                <TouchableOpacity
                  style={[styles.addNewBikeBtn, SHADOWS.glow]}
                  onPress={() => openFormModal()}
                >
                  <Text style={styles.addNewBikeBtnText}>+ Deploy New Vehicle</Text>
                </TouchableOpacity>

                {bikes.map((item) => (
                  <View key={item.id} style={styles.adminBikeItem}>
                    <Image source={{ uri: item.image_url }} style={styles.adminBikeImg} />
                    <View style={{ flex: 1, marginLeft: SIZES.md }}>
                      <Text style={styles.adminBikeName}>{item.name}</Text>
                      <Text style={styles.adminBikeSub}>
                        {item.type.toUpperCase()} • ₹{parseFloat(item.price_per_hour).toFixed(2)}/hr
                      </Text>
                      <Text style={styles.adminBikeSub}>📍 {item.location}</Text>
                    </View>
                    <View style={styles.adminActionsColumn}>
                      <TouchableOpacity
                        style={styles.adminActionIconBtn}
                        onPress={() => openFormModal(item)}
                      >
                        <Text style={styles.actionIconEmoji}>✏️</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.adminActionIconBtn, { backgroundColor: 'rgba(239, 68, 68, 0.1)' }]}
                        onPress={() => handleDeleteBike(item.id, item.name)}
                      >
                        <Text style={[styles.actionIconEmoji, { color: COLORS.error }]}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* TAB CONTENT: SYSTEM BOOKINGS LOG */}
            {adminTab === 'bookings' && (
              <View>
                {adminBookings.map((item) => {
                  const isPaid = item.payment_status === 'paid';
                  return (
                    <View key={item.id} style={styles.adminBookingCard}>
                      <View style={styles.bookingRow}>
                        <View>
                          <Text style={styles.adminBookBike}>{item.bike_name}</Text>
                          <Text style={styles.adminBookUser}>
                            Rider: {item.user_name} ({item.user_email})
                          </Text>
                        </View>
                        <View style={[styles.adminPayBadge, isPaid ? styles.payPaid : styles.payPending]}>
                          <Text style={[styles.adminPayText, isPaid ? styles.payTextPaid : styles.payTextPending]}>
                            {item.payment_status.toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.bookingDivider} />
                      <View style={styles.bookingRow}>
                        <Text style={styles.adminBookTime}>
                          {new Date(item.start_time).toLocaleDateString()} • {new Date(item.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                        <Text style={styles.adminBookCost}>₹{parseFloat(item.total_price).toFixed(2)}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}

      </ScrollView>

      {/* EDIT PROFILE MODAL */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardFormView}
          >
            <ScrollView style={styles.formSheet} keyboardShouldPersistTaps="handled">
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>Edit Profile Settings</Text>
                <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                  <Text style={styles.closeFormText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formBody}>
                <Text style={styles.formLabel}>Full Name</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Enter your name"
                  placeholderTextColor={COLORS.textMuted}
                  value={editName}
                  onChangeText={setEditName}
                />

                <Text style={styles.formLabel}>Mobile Number</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="10-digit number"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="phone-pad"
                  maxLength={15}
                  value={editPhone}
                  onChangeText={setEditPhone}
                />

                <Text style={styles.formLabel}>Current City</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="City name"
                  placeholderTextColor={COLORS.textMuted}
                  value={editCity}
                  onChangeText={setEditCity}
                />

                <Text style={styles.formLabel}>Local Pincode</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="6-digit pincode"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={editPincode}
                  onChangeText={setEditPincode}
                />

                <TouchableOpacity
                  style={[styles.submitFormBtn, SHADOWS.glow]}
                  onPress={handleUpdateProfile}
                  disabled={editLoading}
                >
                  {editLoading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.submitFormBtnText}>Save Profile Info</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* DEPLOY/EDIT BIKE CATALOG MODAL */}
      <Modal
        visible={formModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFormModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.keyboardFormView}
          >
            <ScrollView style={styles.formSheet} keyboardShouldPersistTaps="handled">
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>
                  {editingBike ? 'Edit Vehicle specifications' : 'Deploy New Vehicle'}
                </Text>
                <TouchableOpacity onPress={() => setFormModalVisible(false)}>
                  <Text style={styles.closeFormText}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formBody}>
                <Text style={styles.formLabel}>Vehicle Name</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. Ather 450X"
                  placeholderTextColor={COLORS.textMuted}
                  value={bikeName}
                  onChangeText={setBikeName}
                />

                <Text style={styles.formLabel}>Vehicle Type</Text>
                <View style={styles.typeSelectorRow}>
                  {['electric', 'scooter', 'ev_scooter', 'mountain'].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.typeOptionBtn,
                        bikeType === type && styles.typeOptionBtnActive,
                      ]}
                      onPress={() => setBikeType(type)}
                    >
                      <Text style={[styles.typeOptionText, bikeType === type && styles.typeOptionTextActive]}>
                        {type.replace('_', ' ')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.formLabel}>Hourly Rental Rate (₹)</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Hourly Rate"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="decimal-pad"
                  value={bikePrice}
                  onChangeText={setBikePrice}
                />

                <Text style={styles.formLabel}>Hub Station Location</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="e.g. Indiranagar Metro Hub"
                  placeholderTextColor={COLORS.textMuted}
                  value={bikeLoc}
                  onChangeText={setBikeLoc}
                />

                <Text style={styles.formLabel}>Vehicle Details Description</Text>
                <TextInput
                  style={[styles.formInput, styles.multilineInput]}
                  placeholder="Details..."
                  placeholderTextColor={COLORS.textMuted}
                  multiline
                  numberOfLines={4}
                  value={bikeDesc}
                  onChangeText={setBikeDesc}
                />

                <Text style={styles.formLabel}>Cover Image URL</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Image URL"
                  placeholderTextColor={COLORS.textMuted}
                  value={bikeImg}
                  onChangeText={setBikeImg}
                />

                <TouchableOpacity
                  style={[styles.submitFormBtn, SHADOWS.glow]}
                  onPress={handleSaveBike}
                  disabled={formLoading}
                >
                  {formLoading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.submitFormBtnText}>
                      {editingBike ? 'Save Specifications' : 'Deploy Vehicle'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* TERMS & CONDITIONS MODAL */}
      <Modal
        visible={termsModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTermsModalVisible(false)}
      >
        <View style={styles.modalOverlayBg}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>📜 Terms & Conditions</Text>
              <TouchableOpacity onPress={() => setTermsModalVisible(false)}>
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dialogScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.dialogSecHeader}>1. Rider Eligibility</Text>
              <Text style={styles.dialogBodyText}>
                All riders utilizing the BIKO platform must be at least 18 years of age and hold a valid government-issued ID card or driving license suitable for the class of vehicle reserved.
              </Text>
              <Text style={styles.dialogSecHeader}>2. Safe Usage & Helmets</Text>
              <Text style={styles.dialogBodyText}>
                Helmet usage is strictly mandatory for all motorized scooters and e-bikes. BIKO provides one sanitized safety helmet inside the cargo lockbox or at the hub during vehicle check-in. Riders assume full safety responsibility.
              </Text>
              <Text style={styles.dialogSecHeader}>3. Hub & Parking Rules</Text>
              <Text style={styles.dialogBodyText}>
                BIKO is a dock-to-dock network. Vehicles must be returned to designated BIKO Hubs and locked securely. Leaving a bike parked in non-authorized zones may result in geofence towing penalty fees.
              </Text>
              <Text style={styles.dialogSecHeader}>4. Damages & Liabilities</Text>
              <Text style={styles.dialogBodyText}>
                Riders must inspect the vehicle before swiping "Start Ride". Any pre-existing structural damage should be logged immediately. Riders will be held financially responsible for any crashes or equipment damages during active bookings.
              </Text>
            </ScrollView>
            <TouchableOpacity style={styles.dialogCloseBtn} onPress={() => setTermsModalVisible(false)}>
              <Text style={styles.dialogCloseText}>I Understand</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PRIVACY POLICY MODAL */}
      <Modal
        visible={privacyModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPrivacyModalVisible(false)}
      >
        <View style={styles.modalOverlayBg}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>🔒 Privacy Policy Statement</Text>
              <TouchableOpacity onPress={() => setPrivacyModalVisible(false)}>
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dialogScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.dialogSecHeader}>1. Data We Gather</Text>
              <Text style={styles.dialogBodyText}>
                To enable customized vehicle availability, BIKO gathers location credentials, local zipcodes, contact numbers, and basic profile inputs.
              </Text>
              <Text style={styles.dialogSecHeader}>2. Real-Time Telemetry Tracking</Text>
              <Text style={styles.dialogBodyText}>
                Each vehicle is equipped with GPS telemetry modules to track dispatch routes, battery ranges, and speed alerts. We only track active ride routes for security, navigation, and anti-theft operations.
              </Text>
              <Text style={styles.dialogSecHeader}>3. Secure Financial Tokens</Text>
              <Text style={styles.dialogBodyText}>
                All UPI and Card payments are handled securely by PCI-compliant merchant gateways. BIKO never logs nor retains your actual credit card details or bank passwords.
              </Text>
            </ScrollView>
            <TouchableOpacity style={styles.dialogCloseBtn} onPress={() => setPrivacyModalVisible(false)}>
              <Text style={styles.dialogCloseText}>Accept</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SAFETY GUIDELINES MODAL */}
      <Modal
        visible={safetyModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSafetyModalVisible(false)}
      >
        <View style={styles.modalOverlayBg}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>🛡️ Rider Safety Guidelines</Text>
              <TouchableOpacity onPress={() => setSafetyModalVisible(false)}>
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.dialogScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.dialogSecHeader}>1. Pre-Ride Checklist</Text>
              <Text style={styles.dialogBodyText}>
                - Check brakes functionality by pulling handles.{"\n"}
                - Audit tire pressure levels visually.{"\n"}
                - Test battery charge range percentage.{"\n"}
                - Strap helmet securely.
              </Text>
              <Text style={styles.dialogSecHeader}>2. Safe Driving Behavior</Text>
              <Text style={styles.dialogBodyText}>
                - Never ride double on single-rider smart cycles.{"\n"}
                - Obey local traffic signals and speed controls.{"\n"}
                - Avoid mobile phone usage while driving.{"\n"}
                - Signal turns in advance using handles.
              </Text>
              <Text style={styles.dialogSecHeader}>3. Emergency Contact</Text>
              <Text style={styles.dialogBodyText}>
                In case of a vehicle breakdown, puncture, or physical emergency, tap the support icon or dial BIKO roadside operations instantly at support@biko.com.
              </Text>
            </ScrollView>
            <TouchableOpacity style={styles.dialogCloseBtn} onPress={() => setSafetyModalVisible(false)}>
              <Text style={styles.dialogCloseText}>Acknowledge</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* SELECT PROFILE IMAGE MODAL */}
      <Modal
        visible={avatarModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAvatarModalVisible(false)}
      >
        <View style={styles.modalOverlayBg}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogHeader}>
              <Text style={styles.dialogTitle}>📸 Update Profile Photo</Text>
              <TouchableOpacity onPress={() => setAvatarModalVisible(false)}>
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* CURRENT SELECTED OR PREVIEW IMAGE */}
              <View style={{ alignItems: 'center', marginVertical: SIZES.md }}>
                <View style={styles.avatarBorder}>
                  <View style={styles.avatarBg}>
                    {selectedAvatarUrl ? (
                      <Image source={{ uri: selectedAvatarUrl }} style={styles.avatarImage} />
                    ) : (
                      <Text style={styles.avatarText}>{user ? getInitials(user.name) : 'BK'}</Text>
                    )}
                  </View>
                </View>
                {selectedAvatarUrl ? (
                  <TouchableOpacity style={{ marginTop: 8 }} onPress={() => setSelectedAvatarUrl('')}>
                    <Text style={{ color: COLORS.error, fontSize: 12, fontWeight: '700' }}>Remove Photo</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* PRESETS HEADER */}
              <Text style={styles.modalSubHeader}>Choose a Preset Avatar</Text>
              <View style={styles.presetsGrid}>
                {avatarPresets.map((preset, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.presetItem,
                      selectedAvatarUrl === preset.url && styles.presetItemActive,
                    ]}
                    onPress={() => setSelectedAvatarUrl(preset.url)}
                  >
                    <Image source={{ uri: preset.url }} style={styles.presetImage} />
                    <Text style={styles.presetName} numberOfLines={1}>{preset.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* UPLOAD & CUSTOM INPUT OPTION */}
              <Text style={styles.modalSubHeader}>Or Upload / Set Custom Link</Text>
              <View style={styles.uploadOptionsRow}>
                <TouchableOpacity
                  style={[styles.uploadOptionBtn, SHADOWS.light]}
                  onPress={handleSimulateUpload}
                  disabled={avatarLoading}
                >
                  {avatarLoading ? (
                    <ActivityIndicator size="small" color={COLORS.primary} />
                  ) : (
                    <>
                      <Text style={styles.optionEmoji}>📤</Text>
                      <Text style={styles.optionBtnText}>Simulate Upload</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.uploadOptionBtn, SHADOWS.light]}
                  onPress={() => setShowCustomInput(!showCustomInput)}
                >
                  <Text style={styles.optionEmoji}>🔗</Text>
                  <Text style={styles.optionBtnText}>Custom Link</Text>
                </TouchableOpacity>
              </View>

              {showCustomInput && (
                <View style={styles.customInputContainer}>
                  <TextInput
                    style={styles.customTextInput}
                    placeholder="Paste public image link URL..."
                    placeholderTextColor={COLORS.textMuted}
                    value={customUrl}
                    onChangeText={(text) => {
                      setCustomUrl(text);
                      setSelectedAvatarUrl(text);
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              )}
            </ScrollView>

            <TouchableOpacity 
              style={[styles.dialogCloseBtn, { backgroundColor: COLORS.primary }]} 
              onPress={handleSaveAvatar}
              disabled={avatarLoading}
            >
              <Text style={styles.dialogCloseText}>Save Profile Picture</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SIZES.lg,
    paddingBottom: 110,
  },
  profileHeroCard: {
    borderRadius: 24,
    paddingVertical: SIZES.xl,
    paddingHorizontal: SIZES.lg,
    alignItems: 'center',
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: SIZES.md,
  },
  avatarBorder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: COLORS.primary,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: '900',
  },
  badgeRow: {
    position: 'absolute',
    bottom: -6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.background,
  },
  verifiedBadge: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  userName: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  userEmail: {
    color: COLORS.textMuted,
    fontSize: 13,
    marginBottom: SIZES.md,
  },
  userDetailsGrid: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: SIZES.md,
  },
  detailBubble: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  bubbleEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  bubbleLabel: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  editProfileBtn: {
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: 10,
    paddingHorizontal: SIZES.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SIZES.xs,
  },
  editProfileBtnText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  adminToggleCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: SIZES.lg,
  },
  adminGradientToggle: {
    paddingVertical: 14,
    paddingHorizontal: SIZES.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminToggleIcon: {
    fontSize: 16,
    marginRight: SIZES.sm,
  },
  adminToggleText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  sectionContainer: {
    marginTop: SIZES.sm,
  },
  sectionHeader: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: SIZES.md,
    marginTop: SIZES.xs,
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: SIZES.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  statVal: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  milestoneCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.15)',
    borderRadius: 16,
    padding: SIZES.md,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.xl,
  },
  milestoneIcon: {
    fontSize: 26,
    marginRight: SIZES.md,
  },
  milestoneTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  milestoneSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
    fontWeight: '500',
  },
  menuBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SIZES.md,
    marginBottom: SIZES.xl,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  menuItemIcon: {
    fontSize: 16,
    marginRight: 12,
  },
  menuItemText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  menuArrow: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  menuSeparator: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.15)',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: SIZES.xxl,
  },
  logoutBtnText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: '700',
  },
  // Admin Operations Panel
  adminContainer: {
    marginTop: SIZES.xs,
  },
  adminMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.lg,
  },
  metricBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: SIZES.sm,
    alignItems: 'center',
    width: '31%',
  },
  metricBoxHighlight: {
    borderColor: COLORS.primary,
  },
  metricVal: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  metricLabel: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  adminTabsRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  adminTabActive: {
    backgroundColor: COLORS.surfaceLight,
  },
  adminTabText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  adminTabTextActive: {
    color: COLORS.primary,
  },
  addNewBikeBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: SIZES.md,
  },
  addNewBikeBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  adminBikeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SIZES.md,
    marginBottom: SIZES.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adminBikeImg: {
    width: 60,
    height: 60,
    borderRadius: 10,
    resizeMode: 'cover',
  },
  adminBikeName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
  },
  adminBikeSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  adminActionsColumn: {
    flexDirection: 'row',
  },
  adminActionIconBtn: {
    backgroundColor: COLORS.surfaceLight,
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  actionIconEmoji: {
    fontSize: 14,
  },
  adminBookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SIZES.md,
    marginBottom: SIZES.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  bookingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adminBookBike: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
  },
  adminBookUser: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  adminPayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  payPaid: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: COLORS.primary,
  },
  payPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: COLORS.warning,
  },
  adminPayText: {
    fontSize: 9,
    fontWeight: '800',
  },
  payTextPaid: {
    color: COLORS.primary,
  },
  payTextPending: {
    color: COLORS.warning,
  },
  bookingDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SIZES.sm,
  },
  adminBookTime: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  adminBookCost: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  // Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  keyboardFormView: {
    maxHeight: '85%',
    width: '100%',
  },
  formSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SIZES.lg,
  },
  formHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SIZES.md,
    marginBottom: SIZES.md,
  },
  formTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
  },
  closeFormText: {
    color: COLORS.textMuted,
    fontSize: 16,
    fontWeight: '800',
    paddingHorizontal: 8,
  },
  formBody: {
    paddingBottom: SIZES.xxl,
  },
  formLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
    marginTop: SIZES.sm,
    letterSpacing: 0.5,
  },
  formInput: {
    backgroundColor: COLORS.surfaceLight,
    color: COLORS.text,
    borderRadius: 12,
    paddingHorizontal: SIZES.md,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SIZES.sm,
  },
  multilineInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  typeSelectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.sm,
  },
  typeOptionBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeOptionBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  typeOptionText: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  typeOptionTextActive: {
    color: COLORS.white,
  },
  submitFormBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: SIZES.md,
  },
  submitFormBtnText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  // Overlay Dialog Styles
  modalOverlayBg: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.lg,
  },
  dialogCard: {
    width: '100%',
    maxHeight: '75%',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SIZES.lg,
    ...SHADOWS.medium,
  },
  dialogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SIZES.md,
    marginBottom: SIZES.md,
  },
  dialogTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '800',
  },
  closeModalText: {
    color: COLORS.textMuted,
    fontSize: 15,
    fontWeight: '800',
    paddingHorizontal: 6,
  },
  dialogScroll: {
    marginVertical: SIZES.sm,
  },
  dialogSecHeader: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
    marginTop: SIZES.md,
  },
  dialogBodyText: {
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  dialogCloseBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: SIZES.md,
  },
  dialogCloseText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    resizeMode: 'cover',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  avatarEditBadgeText: {
    fontSize: 12,
  },
  modalSubHeader: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: SIZES.sm,
    marginTop: SIZES.sm,
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
    marginBottom: SIZES.md,
  },
  presetItem: {
    width: '30%',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: SIZES.xs,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  presetItemActive: {
    borderColor: COLORS.primary,
  },
  presetImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginBottom: 4,
  },
  presetName: {
    color: COLORS.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  uploadOptionsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    marginBottom: SIZES.md,
  },
  uploadOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optionEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  optionBtnText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: '700',
  },
  customInputContainer: {
    width: '100%',
    marginBottom: SIZES.md,
  },
  customTextInput: {
    backgroundColor: COLORS.surfaceLight,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: SIZES.md,
    paddingVertical: 10,
    fontSize: 14,
  },
});
