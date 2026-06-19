import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  StatusBar,
  PanResponder,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, SHADOWS } from '../utils/theme';

// Active Timer Component for precise countdown ticks
const ActiveRentalTimer = ({ endTime, onExpire }: { endTime: string; onExpire: () => void }) => {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = new Date(endTime).getTime() - new Date().getTime();
      if (difference <= 0) {
        onExpire();
        return 'Ride Expired';
      }

      const hrs = Math.floor(difference / (1000 * 60 * 60));
      const mins = Math.floor((difference / 1000 / 60) % 60);
      const secs = Math.floor((difference / 1000) % 60);

      const formattedHrs = hrs.toString().padStart(2, '0');
      const formattedMins = mins.toString().padStart(2, '0');
      const formattedSecs = secs.toString().padStart(2, '0');

      return `${formattedHrs}:${formattedMins}:${formattedSecs}`;
    };

    // Set initial
    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [endTime]);

  return <Text style={styles.timerDigits}>{timeLeft}</Text>;
};

// Interactive Swipe Button
const SwipeButton = ({ onSwipeComplete, title }: { onSwipeComplete: () => void; title: string }) => {
  const [swiped, setSwiped] = useState(false);
  const pan = useState(() => new Animated.ValueXY())[0];

  const panResponder = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (e, gestureState) => {
        // Only allow moving to the right, up to a maximum width
        if (gestureState.dx > 0 && gestureState.dx < 200) {
          pan.setValue({ x: gestureState.dx, y: 0 });
        }
      },
      onPanResponderRelease: (e, gestureState) => {
        if (gestureState.dx >= 150) {
          // Success!
          Animated.timing(pan, {
            toValue: { x: 200, y: 0 },
            duration: 150,
            useNativeDriver: false,
          }).start(() => {
            setSwiped(true);
            onSwipeComplete();
          });
        } else {
          // Reset
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        }
      },
    })
  )[0];

  return (
    <View style={styles.swipeContainer}>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.swipeHandle,
          { transform: [{ translateX: pan.x }] },
        ]}
      >
        <Text style={styles.swipeHandleText}>➔</Text>
      </Animated.View>
      <Text style={styles.swipeText}>{swiped ? 'RIDE UNLOCKED' : title}</Text>
    </View>
  );
};

export const BookingsScreen = () => {
  const { bookings, fetchUserBookings, bookingsLoading, payBooking, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [refreshing, setRefreshing] = useState(false);
  const [checkoutBooking, setCheckoutBooking] = useState<any>(null);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [revealedOTPs, setRevealedOTPs] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    fetchUserBookings();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUserBookings();
    setRefreshing(false);
  };

  const isBookingActive = (item: any) => {
    const now = new Date();
    const end = new Date(item.end_time);
    return item.payment_status === 'paid' && item.status === 'active' && end > now;
  };

  const isBookingReadyForPickup = (item: any) => {
    const now = new Date();
    const end = new Date(item.end_time);
    return item.payment_status === 'paid' && item.status === 'pending' && end > now;
  };

  const handleSwipeComplete = (bookingId: string) => {
    setRevealedOTPs((prev) => ({ ...prev, [bookingId]: true }));
  };

  const activeRentals = bookings.filter((b) => isBookingActive(b) || isBookingReadyForPickup(b));
  const historyRentals = bookings.filter((b) => !isBookingActive(b) && !isBookingReadyForPickup(b));

  const handlePaymentClick = (booking: any) => {
    setCheckoutBooking(booking);
  };

  const handleProcessCheckout = async () => {
    if (!checkoutBooking) return;
    setPaymentLoading(true);
    const result = await payBooking(checkoutBooking.id);
    setPaymentLoading(false);
    
    if (result.success) {
      setCheckoutBooking(null);
      showToast('Payment Successful. Your ride is confirmed!', 'success');
      fetchUserBookings();
    } else {
      showToast(result.error, 'error');
    }
  };

  const renderBookingCard = ({ item }: any) => {
    const start = new Date(item.start_time);
    const end = new Date(item.end_time);
    const isActive = isBookingActive(item);
    const isReady = isBookingReadyForPickup(item);
    const isPending = item.payment_status === 'pending';

    const formattedDate = start.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const formattedTimeRange = `${start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    return (
      <View style={[styles.card, (isActive || isReady) && styles.activeCard, SHADOWS.medium]}>
        
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.bikeName}>{item.bike_name}</Text>
            <Text style={styles.dateLabel}>{formattedDate} • {formattedTimeRange}</Text>
          </View>
          
          {/* Status badge */}
          <View
            style={[
              styles.statusBadge,
              isActive && styles.badgeActive,
              isReady && styles.badgeReady,
              isPending && styles.badgePending,
              item.payment_status === 'paid' && !isActive && !isReady && styles.badgeCompleted,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isActive && styles.textActive,
                isReady && styles.textReady,
                isPending && styles.textPending,
                item.payment_status === 'paid' && !isActive && !isReady && styles.textCompleted,
              ]}
            >
              {isActive ? 'ACTIVE RIDE 🚴' : isReady ? 'READY TO PICKUP 🚲' : isPending ? 'PENDING PAY ⚠️' : 'COMPLETED ✅'}
            </Text>
          </View>
        </View>

        {/* Card Body */}
        {isActive ? (
          <View style={styles.activeBody}>
            <Text style={styles.timerLabel}>REMAINING TIME</Text>
            <ActiveRentalTimer endTime={item.end_time} onExpire={fetchUserBookings} />
            
            {/* Control Panel */}
            <View style={styles.controlPanel}>
              <TouchableOpacity
                style={styles.controlBtn}
                onPress={() => showToast('Smart lock engaged. Billing is running.', 'info')}
              >
                <Text style={styles.controlIcon}>🔒</Text>
                <Text style={styles.controlText}>Lock</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.controlBtn}
                onPress={() => showToast('Smart lock disengaged. Safe travels!', 'success')}
              >
                <Text style={styles.controlIcon}>🔓</Text>
                <Text style={styles.controlText}>Unlock</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.controlBtn, styles.endRideBtn]}
                onPress={() =>
                  Alert.alert(
                    'End Ride',
                    'Are you sure you want to end your ride? Please lock the vehicle at any designated station first.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'End Now',
                        onPress: () => {
                          showToast('Ride Ended. Thank you for riding green with BIKO!', 'success');
                          fetchUserBookings();
                        },
                      },
                    ]
                  )
                }
              >
                <Text style={styles.controlIcon}>🛑</Text>
                <Text style={[styles.controlText, { color: COLORS.error }]}>End Ride</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : isReady ? (
          <View style={styles.pickupBody}>
            {!revealedOTPs[item.id] ? (
              <View style={styles.swipeWrapper}>
                <SwipeButton 
                  title="Swipe to Start Ride" 
                  onSwipeComplete={() => handleSwipeComplete(item.id)} 
                />
                <Text style={styles.swipeSub}>Arrived at the partner hub? Swipe above to start physical check-in.</Text>
              </View>
            ) : (
              <View style={styles.otpContainer}>
                <Text style={styles.otpLabel}>🔑 PASS THIS OTP TO FLEET PARTNER</Text>
                <View style={styles.otpDigitsContainer}>
                  {(item.verification_otp || '9982').split('').map((char: string, index: number) => (
                    <View key={index} style={styles.otpDigitBox}>
                      <Text style={styles.otpDigitText}>{char}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.otpSub}>Verifying your physical check-in... Once the partner enters this code, your ride starts!</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.historyBody}>
            <View style={styles.historyDetailRow}>
              <Text style={styles.historyLabel}>Billing Rate</Text>
              <Text style={styles.historyVal}>₹{parseFloat(item.price_per_hour).toFixed(2)}/hr</Text>
            </View>
            <View style={styles.historyDetailRow}>
              <Text style={styles.historyLabel}>Total Paid</Text>
              <Text style={styles.historyVal}>₹{parseFloat(item.total_price).toFixed(2)}</Text>
            </View>
            {isPending && (
              <TouchableOpacity
                style={[styles.payBookingBtn, SHADOWS.glow]}
                onPress={() => handlePaymentClick(item)}
              >
                <Text style={styles.payBookingBtnText}>Complete Payment →</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Rentals</Text>
        <Text style={styles.sub}>Track your active trips and billing</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabsRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.tabActive]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
            Active Rides ({activeRentals.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
            History ({historyRentals.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bookings List */}
      {bookingsLoading && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Syncing rental schedules...</Text>
        </View>
      ) : (activeTab === 'active' ? activeRentals : historyRentals).length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>{activeTab === 'active' ? '⚡' : '📜'}</Text>
          <Text style={styles.emptyText}>
            {activeTab === 'active' ? 'No active rides right now.' : 'Your history is clean.'}
          </Text>
          {activeTab === 'active' && (
            <Text style={styles.emptySub}>Book a bike from the Discover Tab to start riding.</Text>
          )}
        </View>
      ) : (
        <FlatList
          data={activeTab === 'active' ? activeRentals : historyRentals}
          keyExtractor={(item) => item.id}
          renderItem={renderBookingCard}
          contentContainerStyle={styles.listContainer}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Pending Payment Checkout Sheet Modal */}
      <Modal
        visible={!!checkoutBooking}
        transparent
        animationType="slide"
        onRequestClose={() => setCheckoutBooking(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.paymentSheet}>
            
            {/* Sheet Header */}
            <View style={styles.paymentHeader}>
              <Text style={styles.paymentLogo}>BIKO PAY</Text>
              <TouchableOpacity onPress={() => setCheckoutBooking(null)}>
                <Text style={styles.closeModalText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Sheet Body */}
            {checkoutBooking && (
              <View style={styles.paymentBody}>
                <Text style={styles.merchantText}>BIKO Smart Transport Pvt Ltd</Text>
                <Text style={styles.amountDisplay}>
                  ₹{parseFloat(checkoutBooking.total_price).toFixed(2)}
                </Text>
                
                <View style={styles.bookingDetailsBox}>
                  <Text style={styles.detailTitle}>Rental Summary</Text>
                  <View style={styles.summaryBullet}>
                    <Text style={styles.bulletLabel}>Vehicle</Text>
                    <Text style={styles.summaryValueText}>{checkoutBooking.bike_name}</Text>
                  </View>
                  <View style={styles.summaryBullet}>
                    <Text style={styles.bulletLabel}>Billing Duration</Text>
                    <Text style={styles.summaryValueText}>Hours Selected</Text>
                  </View>
                </View>

                {/* Secure payment action */}
                <TouchableOpacity
                  style={[styles.payNowBtn, SHADOWS.glow]}
                  onPress={handleProcessCheckout}
                  disabled={paymentLoading}
                >
                  {paymentLoading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.payNowBtnText}>
                      Pay Securely ₹{parseFloat(checkoutBooking.total_price).toFixed(2)}
                    </Text>
                  )}
                </TouchableOpacity>

                <Text style={styles.pciLabel}>🔒 256-bit SSL Secure Payment Gateway</Text>
              </View>
            )}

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
  header: {
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.md,
    marginBottom: SIZES.md,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  sub: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SIZES.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
  },
  tabActive: {
    borderBottomWidth: 3,
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  listContainer: {
    paddingHorizontal: SIZES.lg,
    paddingBottom: 110,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: SIZES.md,
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeCard: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SIZES.sm,
  },
  bikeName: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },
  dateLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: COLORS.primary,
  },
  badgePending: {
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: COLORS.warning,
  },
  badgeCompleted: {
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
    borderColor: COLORS.border,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  textActive: {
    color: COLORS.primary,
  },
  textPending: {
    color: COLORS.warning,
  },
  textCompleted: {
    color: COLORS.textMuted,
  },
  activeBody: {
    paddingTop: SIZES.md,
    alignItems: 'center',
  },
  timerLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  timerDigits: {
    color: COLORS.primary,
    fontSize: 34,
    fontWeight: '900',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 2,
    marginBottom: SIZES.md,
  },
  controlPanel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 14,
    padding: SIZES.xs,
  },
  controlBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  endRideBtn: {
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
  },
  controlIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  controlText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: '600',
  },
  historyBody: {
    paddingTop: SIZES.md,
  },
  historyDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  historyLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  historyVal: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  payBookingBtn: {
    backgroundColor: COLORS.warning,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: SIZES.sm,
  },
  payBookingBtnText: {
    color: COLORS.background,
    fontSize: 13,
    fontWeight: '700',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SIZES.xl,
  },
  loadingText: {
    color: COLORS.textMuted,
    fontSize: 14,
    marginTop: SIZES.md,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: SIZES.md,
  },
  emptyText: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    color: COLORS.textMuted,
    fontSize: 13,
    textAlign: 'center',
  },
  // Modal Style
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  paymentSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SIZES.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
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
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeModalText: {
    color: COLORS.textMuted,
    fontSize: 16,
    fontWeight: '800',
    paddingHorizontal: 8,
  },
  paymentBody: {
    alignItems: 'center',
  },
  merchantText: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  amountDisplay: {
    color: COLORS.text,
    fontSize: 32,
    fontWeight: '800',
    marginBottom: SIZES.lg,
  },
  bookingDetailsBox: {
    width: '100%',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 16,
    padding: SIZES.md,
    marginBottom: SIZES.lg,
  },
  detailTitle: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  summaryBullet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  bulletLabel: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  summaryValueText: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: '600',
  },
  payNowBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: SIZES.md,
  },
  payNowBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  pciLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginBottom: SIZES.sm,
  },
  badgeReady: {
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderColor: '#3b82f6',
  },
  textReady: {
    color: '#3b82f6',
  },
  pickupBody: {
    paddingTop: SIZES.md,
    alignItems: 'center',
    width: '100%',
  },
  swipeWrapper: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: SIZES.sm,
  },
  swipeContainer: {
    width: '100%',
    height: 54,
    backgroundColor: COLORS.surfaceLight,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  swipeHandle: {
    position: 'absolute',
    left: 4,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  swipeHandleText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  swipeText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  swipeSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
    fontWeight: '500',
  },
  otpContainer: {
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: SIZES.md,
    width: '100%',
    alignItems: 'center',
  },
  otpLabel: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: SIZES.md,
  },
  otpDigitsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SIZES.md,
  },
  otpDigitBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.glow,
  },
  otpDigitText: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  otpSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 15,
    fontWeight: '500',
  },
});
