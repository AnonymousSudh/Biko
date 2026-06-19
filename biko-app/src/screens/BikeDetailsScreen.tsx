import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, SHADOWS } from '../utils/theme';

export const BikeDetailsScreen = ({ route, navigation }: any) => {
  const { bikeId } = route.params;
  const { bikes, createBooking, payBooking, showToast } = useApp();
  const insets = useSafeAreaInsets();

  const bike = bikes.find((b) => b.id === bikeId);

  // States
  const [durationMode, setDurationMode] = useState<'hours' | 'days'>('hours');
  const [durationHours, setDurationHours] = useState(6); // default 6 hours
  const [durationDays, setDurationDays] = useState(1); // default 1 day
  const [startOffsetMinutes, setStartOffsetMinutes] = useState(0); // 0 = now
  const [bookingLoading, setBookingLoading] = useState(false);
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [activeBooking, setActiveBooking] = useState<any>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);

  if (!bike) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>Bike details not found!</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const durationOptions = [1, 2, 3, 6, 12, 24];
  const startOptions = [
    { label: 'Now', val: 0 },
    { label: 'In 15m', val: 15 },
    { label: 'In 30m', val: 30 },
    { label: 'In 1h', val: 60 },
  ];

  const priceVal = parseFloat(bike.price_per_hour);
  const priceDayVal = bike.price_per_day ? parseFloat(bike.price_per_day) : priceVal * 24;

  const totalCost = durationMode === 'hours' 
    ? durationHours * priceVal 
    : durationDays * priceDayVal;

  const handleBookNow = async () => {
    if (!bike.availability) {
      showToast('This bike is currently rented out by another rider.', 'warning');
      return;
    }

    setBookingLoading(true);
    const start = new Date();
    start.setMinutes(start.getMinutes() + startOffsetMinutes);
    
    const end = new Date(start.getTime());
    if (durationMode === 'hours') {
      end.setHours(end.getHours() + durationHours);
    } else {
      end.setDate(end.getDate() + durationDays);
    }

    const result = await createBooking(bike.id, start.toISOString(), end.toISOString());
    setBookingLoading(false);

    if (result.success) {
      setActiveBooking(result.booking);
      setPaymentModalVisible(true);
    } else {
      showToast(result.error, 'error');
    }
  };

  const handleProcessPayment = async () => {
    if (!activeBooking) return;
    setPaymentLoading(true);
    
    const result = await payBooking(activeBooking.id);
    setPaymentLoading(false);
    
    if (result.success) {
      setPaymentModalVisible(false);
      showToast('Payment confirmed! Your smart rental has started.', 'success');
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'MainTabs', state: { routes: [{ name: 'Bookings' }] } }],
        });
      }, 1500);
    } else {
      showToast(result.error, 'error');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Header Hero Image */}
        <View style={styles.imageContainer}>
          <Image source={{ uri: bike.image_url }} style={styles.heroImage} />
          <LinearGradient
            colors={['rgba(11, 15, 25, 0.6)', 'transparent', '#0B0F19']}
            style={styles.heroGradient}
          />
          <TouchableOpacity 
            style={[styles.circleBackBtn, { top: Math.max(insets.top, 16) }]} 
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1, marginRight: SIZES.md }}>
              <View style={styles.typeBadgeContainer}>
                <Text style={styles.typeBadge}>{bike.type.toUpperCase()}</Text>
              </View>
              <Text style={styles.name}>{bike.name}</Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.priceText}>₹{priceVal.toFixed(2)}</Text>
              <Text style={styles.priceLabel}>/ hour</Text>
            </View>
          </View>

          {/* Location details */}
          <View style={styles.infoRow}>
            <View style={styles.infoChip}>
              <Text style={styles.infoChipEmoji}>📍</Text>
              <Text style={styles.infoChipText}>{bike.location}</Text>
            </View>
            <View style={styles.infoChip}>
              <Text style={styles.infoChipEmoji}>🛡️</Text>
              <Text style={styles.infoChipText}>Helmet Included</Text>
            </View>
          </View>

          {/* Description */}
          <Text style={styles.sectionTitle}>Bike Details</Text>
          <Text style={styles.description}>{bike.description}</Text>

          {/* Specifications Grid */}
          <Text style={styles.sectionTitle}>Specifications</Text>
          <View style={styles.specsGrid}>
            <View style={styles.specCard}>
              <LinearGradient
                colors={[COLORS.surface, 'rgba(30, 41, 59, 0.4)']}
                style={styles.specCardGradient}
              >
                <View style={styles.specEmojiContainer}>
                  <Text style={styles.specEmoji}>🔋</Text>
                </View>
                <Text style={styles.specLabel}>Range</Text>
                <Text style={styles.specValue}>{bike.type === 'electric' ? '45 miles' : 'Infinite'}</Text>
              </LinearGradient>
            </View>
            <View style={styles.specCard}>
              <LinearGradient
                colors={[COLORS.surface, 'rgba(30, 41, 59, 0.4)']}
                style={styles.specCardGradient}
              >
                <View style={styles.specEmojiContainer}>
                  <Text style={styles.specEmoji}>⚙️</Text>
                </View>
                <Text style={styles.specLabel}>Gears</Text>
                <Text style={styles.specValue}>{bike.type === 'electric' ? 'Smart Hub' : '21 Speed'}</Text>
              </LinearGradient>
            </View>
            <View style={styles.specCard}>
              <LinearGradient
                colors={[COLORS.surface, 'rgba(30, 41, 59, 0.4)']}
                style={styles.specCardGradient}
              >
                <View style={styles.specEmojiContainer}>
                  <Text style={styles.specEmoji}>⚖️</Text>
                </View>
                <Text style={styles.specLabel}>Weight</Text>
                <Text style={styles.specValue}>{bike.type === 'electric' ? '24 lbs' : '15 lbs'}</Text>
              </LinearGradient>
            </View>
          </View>

          {/* Booking Controller Card */}
          <View style={styles.bookingCard}>
            <Text style={styles.cardHeaderTitle}>Plan Your Ride</Text>

            {/* Selector Type Tabs (Hours vs Days) */}
            <View style={styles.modeTabsRow}>
              <TouchableOpacity
                style={[styles.modeTab, durationMode === 'hours' && styles.modeTabActive]}
                onPress={() => {
                  setDurationMode('hours');
                  setDurationHours(6);
                }}
                activeOpacity={0.9}
              >
                {durationMode === 'hours' ? (
                  <LinearGradient
                    colors={[COLORS.primary, '#76c900']}
                    style={styles.modeTabActiveGradient}
                  >
                    <Text style={styles.modeTabTextActive}>🕒 Hourly Booking</Text>
                  </LinearGradient>
                ) : (
                  <Text style={styles.modeTabText}>🕒 Hourly Booking</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeTab, durationMode === 'days' && styles.modeTabActive]}
                onPress={() => {
                  setDurationMode('days');
                  setDurationDays(1);
                }}
                activeOpacity={0.9}
              >
                {durationMode === 'days' ? (
                  <LinearGradient
                    colors={[COLORS.primary, '#76c900']}
                    style={styles.modeTabActiveGradient}
                  >
                    <Text style={styles.modeTabTextActive}>📅 Daily Packages</Text>
                  </LinearGradient>
                ) : (
                  <Text style={styles.modeTabText}>📅 Daily Packages</Text>
                )}
              </TouchableOpacity>
            </View>

            {/* Select Duration */}
            <Text style={styles.fieldLabel}>
              {durationMode === 'hours' ? 'Rental Duration' : 'Rental Duration'}
            </Text>
            
            <View style={styles.optionsRow}>
              {durationMode === 'hours' ? (
                [6, 12, 24].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.optionButton,
                      durationHours === opt && styles.optionButtonActive,
                    ]}
                    onPress={() => setDurationHours(opt)}
                    activeOpacity={0.8}
                  >
                    {durationHours === opt ? (
                      <LinearGradient
                        colors={[COLORS.primary, '#76c900']}
                        style={styles.optionButtonGradient}
                      >
                        <Text style={styles.optionTextActive}>{opt} Hours</Text>
                      </LinearGradient>
                    ) : (
                      <Text style={styles.optionText}>{opt} Hours</Text>
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                [1, 2, 3, 5, 7].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.optionButton,
                      durationDays === opt && styles.optionButtonActive,
                    ]}
                    onPress={() => setDurationDays(opt)}
                    activeOpacity={0.8}
                  >
                    {durationDays === opt ? (
                      <LinearGradient
                        colors={[COLORS.primary, '#76c900']}
                        style={styles.optionButtonGradient}
                      >
                        <Text style={styles.optionTextActive}>
                          {opt} {opt === 1 ? 'Day' : 'Days'}
                        </Text>
                      </LinearGradient>
                    ) : (
                      <Text style={styles.optionText}>
                        {opt} {opt === 1 ? 'Day' : 'Days'}
                      </Text>
                    )}
                  </TouchableOpacity>
                ))
              )}
            </View>

            {/* Start Time Option */}
            <Text style={styles.fieldLabel}>Start Riding</Text>
            <View style={styles.optionsRow}>
              {startOptions.map((opt) => (
                <TouchableOpacity
                  key={opt.val}
                  style={[
                    styles.optionButton,
                    startOffsetMinutes === opt.val && styles.optionButtonActive,
                  ]}
                  onPress={() => setStartOffsetMinutes(opt.val)}
                  activeOpacity={0.8}
                >
                  {startOffsetMinutes === opt.val ? (
                    <LinearGradient
                      colors={[COLORS.primary, '#76c900']}
                      style={styles.optionButtonGradient}
                    >
                      <Text style={styles.optionTextActive}>{opt.label}</Text>
                    </LinearGradient>
                  ) : (
                    <Text style={styles.optionText}>{opt.label}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            {/* Price breakdown */}
            <View style={styles.breakdownContainer}>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>
                  {durationMode === 'hours' 
                    ? `Hourly Rate (${durationHours} hours)` 
                    : `Daily Rate (${durationDays} ${durationDays === 1 ? 'day' : 'days'})`}
                </Text>
                <Text style={styles.breakdownVal}>
                  {durationMode === 'hours'
                    ? `₹${priceVal.toFixed(2)} x ${durationHours}`
                    : `₹${priceDayVal.toFixed(2)} x ${durationDays}`}
                </Text>
              </View>
              <View style={styles.breakdownRow}>
                <Text style={styles.breakdownLabel}>Refundable Security Deposit</Text>
                <Text style={styles.breakdownVal}>₹{parseFloat(bike.deposit_amount || '0').toFixed(2)}</Text>
              </View>
              <View style={styles.breakdownSeparator} />
              <View style={[styles.breakdownRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Charge</Text>
                <Text style={styles.totalValue}>₹{(totalCost + parseFloat(bike.deposit_amount || '0')).toFixed(2)}</Text>
              </View>
            </View>

            {/* Book Now trigger */}
            <TouchableOpacity
              style={[
                styles.actionBtn,
                !bike.availability && styles.actionBtnDisabled,
                bike.availability && SHADOWS.glow,
              ]}
              onPress={handleBookNow}
              disabled={bookingLoading || !bike.availability}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={bike.availability ? [COLORS.primary, '#76c900'] : ['#475569', '#334155']}
                style={styles.gradientAction}
              >
                {bookingLoading ? (
                  <ActivityIndicator color={COLORS.primaryDark} />
                ) : (
                  <Text style={[styles.actionBtnText, { color: bike.availability ? COLORS.primaryDark : COLORS.white }]}>
                    {bike.availability ? 'Unlock Ride Now' : 'Currently Rented Out'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
          
        </View>
      </ScrollView>

      {/* Mock Razorpay Checkout Modal */}
      <Modal
        visible={paymentModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setPaymentModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.paymentSheet}>
            
            {/* Sheet Header */}
            <View style={styles.paymentHeader}>
              <Text style={styles.paymentLogo}>BIKO PAY</Text>
              <TouchableOpacity 
                onPress={() => setPaymentModalVisible(false)}
                style={styles.closeModalBtn}
                activeOpacity={0.7}
              >
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Sheet Body */}
            <View style={styles.paymentBody}>
              <Text style={styles.merchantText}>BIKO Smart Transport Pvt Ltd</Text>
              <Text style={styles.amountDisplay}>₹{totalCost.toFixed(2)}</Text>
              
              <View style={styles.bookingDetailsBox}>
                <Text style={styles.detailTitle}>Rental Summary</Text>
                <View style={styles.summaryBullet}>
                  <Text style={styles.bulletLabel}>Vehicle</Text>
                  <Text style={styles.bulletVal}>{bike.name}</Text>
                </View>
                <View style={styles.summaryBullet}>
                  <Text style={styles.bulletLabel}>Duration</Text>
                  <Text style={styles.bulletVal}>
                    {durationMode === 'hours' ? `${durationHours} Hrs` : `${durationDays} ${durationDays === 1 ? 'Day' : 'Days'}`}
                  </Text>
                </View>
                <View style={styles.summaryBullet}>
                  <Text style={styles.bulletLabel}>Location</Text>
                  <Text style={styles.bulletVal}>{bike.location}</Text>
                </View>
              </View>

              <Text style={styles.paymentMethodsLabel}>Select Secure Method</Text>
              
              {/* Payment Methods */}
              <View style={styles.methodBox}>
                <View style={styles.methodIconContainer}>
                  <Text style={styles.methodEmoji}>💳</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.methodTitle}>Credit/Debit Cards</Text>
                  <Text style={styles.methodSub}>Visa, Mastercard, RuPay</Text>
                </View>
                <View style={styles.checkCircleActive}>
                  <View style={styles.checkCircleInner} />
                </View>
              </View>

              {/* Secure payment action */}
              <TouchableOpacity
                style={[styles.payNowBtn, SHADOWS.glow]}
                onPress={handleProcessPayment}
                disabled={paymentLoading}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[COLORS.primary, '#76c900']}
                  style={styles.payNowGradient}
                >
                  {paymentLoading ? (
                    <ActivityIndicator color={COLORS.primaryDark} />
                  ) : (
                    <Text style={styles.payNowBtnText}>Pay Securely ₹{totalCost.toFixed(2)}</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <Text style={styles.pciLabel}>🔒 256-bit SSL Secure Payment Gateway</Text>
            </View>

          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 60,
  },
  imageContainer: {
    width: '100%',
    height: 290,
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  circleBackBtn: {
    position: 'absolute',
    left: SIZES.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(30, 41, 59, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backArrow: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '800',
    marginTop: -2,
  },
  body: {
    padding: SIZES.lg,
    marginTop: -30,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: 'rgba(51, 65, 85, 0.5)',
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SIZES.md,
  },
  typeBadgeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(137, 233, 0, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(137, 233, 0, 0.3)',
    marginBottom: 8,
  },
  typeBadge: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  name: {
    color: COLORS.text,
    fontSize: 26,
    fontWeight: '800',
  },
  priceContainer: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(137, 233, 0, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(137, 233, 0, 0.15)',
  },
  priceText: {
    color: COLORS.primary,
    fontSize: 22,
    fontWeight: '800',
  },
  priceLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SIZES.lg,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  infoChipEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  infoChipText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: SIZES.sm,
    marginTop: SIZES.sm,
  },
  description: {
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: SIZES.lg,
  },
  specsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SIZES.lg,
  },
  specCard: {
    width: '31%',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  specCardGradient: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  specEmojiContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  specEmoji: {
    fontSize: 18,
  },
  specLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  specValue: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  bookingCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: SIZES.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SIZES.xl,
    ...SHADOWS.medium,
  },
  cardHeaderTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: SIZES.md,
  },
  modeTabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    borderRadius: 16,
    padding: 4,
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modeTab: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    overflow: 'hidden',
  },
  modeTabActive: {
    // handled by LinearGradient child
  },
  modeTabActiveGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  modeTabText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  modeTabTextActive: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  fieldLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 8,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: SIZES.md,
  },
  optionButton: {
    flex: 1,
    height: 40,
    backgroundColor: 'rgba(15, 23, 42, 0.3)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  optionButtonActive: {
    borderColor: COLORS.primary,
  },
  optionButtonGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  optionTextActive: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: '800',
  },
  breakdownContainer: {
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    borderRadius: 18,
    padding: SIZES.md,
    marginTop: SIZES.md,
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  breakdownLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
    fontWeight: '500',
  },
  breakdownVal: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  breakdownSeparator: {
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 1,
    marginVertical: 10,
  },
  totalRow: {
    marginBottom: 0,
  },
  totalLabel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  totalValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
  },
  actionBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    marginTop: SIZES.sm,
  },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  gradientAction: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.xl,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: SIZES.md,
  },
  backBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.lg,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backBtnText: {
    color: COLORS.primaryDark,
    fontSize: 14,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 15, 0.85)',
    justifyContent: 'flex-end',
  },
  paymentSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: SIZES.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    ...SHADOWS.medium,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SIZES.md,
    marginBottom: SIZES.md,
  },
  paymentLogo: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  closeModalBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '800',
  },
  paymentBody: {
    alignItems: 'center',
    width: '100%',
  },
  merchantText: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountDisplay: {
    color: COLORS.text,
    fontSize: 36,
    fontWeight: '900',
    marginBottom: SIZES.lg,
  },
  bookingDetailsBox: {
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    borderRadius: 20,
    padding: SIZES.md,
    marginBottom: SIZES.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  summaryBullet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  bulletLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  bulletVal: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '700',
  },
  paymentMethodsLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '700',
    alignSelf: 'flex-start',
    marginBottom: SIZES.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  methodBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    padding: SIZES.md,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    marginBottom: SIZES.xl,
  },
  methodIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(137, 233, 0, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodEmoji: {
    fontSize: 20,
  },
  methodTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '800',
  },
  methodSub: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  checkCircleActive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
  payNowBtn: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: SIZES.md,
  },
  payNowGradient: {
    width: '100%',
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payNowBtnText: {
    color: COLORS.primaryDark,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  pciLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: SIZES.sm,
    fontWeight: '500',
  },
});
