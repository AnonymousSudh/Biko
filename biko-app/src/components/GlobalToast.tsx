import React, { useEffect, useRef } from 'react';
import {
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StatusBar,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { COLORS, SHADOWS } from '../utils/theme';

const { width } = Dimensions.get('window');

export const GlobalToast = () => {
  const { toast, hideToast } = useApp();
  const slideAnim = useRef(new Animated.Value(-120)).current; // Start hidden above the screen

  useEffect(() => {
    if (toast) {
      // Slide Down
      Animated.spring(slideAnim, {
        toValue: Platform.OS === 'ios' ? 20 : 35, // Position below status bar
        useNativeDriver: true,
        bounciness: 8,
        speed: 12,
      }).start();

      // Auto dismiss after 3.5 seconds
      const timer = setTimeout(() => {
        dismissToast();
      }, 3500);

      return () => clearTimeout(timer);
    }
  }, [toast]);

  const dismissToast = () => {
    // Slide Up
    Animated.timing(slideAnim, {
      toValue: -120,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      hideToast();
    });
  };

  if (!toast) return null;

  // Determine Toast Type styles
  let typeColor = COLORS.primary;
  let emoji = '🔔';
  if (toast.type === 'success') {
    typeColor = COLORS.success;
    emoji = '✅';
  } else if (toast.type === 'error') {
    typeColor = COLORS.error;
    emoji = '❌';
  } else if (toast.type === 'warning') {
    typeColor = COLORS.warning;
    emoji = '⚠️';
  } else if (toast.type === 'info') {
    typeColor = '#3B82F6';
    emoji = 'ℹ️';
  }

  return (
    <Animated.View
      style={[
        styles.toastContainer,
        {
          transform: [{ translateY: slideAnim }],
          borderLeftColor: typeColor,
        },
        SHADOWS.medium,
      ]}
    >
      <TouchableOpacity activeOpacity={0.9} onPress={dismissToast} style={styles.toastContent}>
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={styles.message} numberOfLines={2}>
          {toast.message}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderLeftWidth: 5,
    zIndex: 9999,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 20,
    marginRight: 12,
  },
  message: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
});
