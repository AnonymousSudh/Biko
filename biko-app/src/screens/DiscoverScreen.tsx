import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { COLORS, SIZES, SHADOWS } from '../utils/theme';

export const DiscoverScreen = ({ navigation }: any) => {
  const { bikes, fetchBikes, bikesLoading, user } = useApp();
  const [search, setSearch] = useState('');
  const [pincodeFilter, setPincodeFilter] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBikes(selectedCategory === 'all' ? undefined : selectedCategory, pincodeFilter);
    setRefreshing(false);
  };

  const categories = [
    { id: 'all', name: 'All Bikes' },
    { id: 'electric', name: '⚡ Electric' },
    { id: 'mountain', name: '⛰️ Mountain' },
    { id: 'cruiser', name: '🚲 Cruiser' },
    { id: 'road', name: '🏎️ Road' },
  ];

  useEffect(() => {
    const defaultPincode = user?.pincode || '';
    setPincodeFilter(defaultPincode);
    fetchBikes(undefined, defaultPincode);
  }, [user]);

  const handleCategoryPress = (category: string) => {
    setSelectedCategory(category);
    fetchBikes(category === 'all' ? undefined : category, pincodeFilter);
  };

  const handlePincodeChange = (text: string) => {
    setPincodeFilter(text);
    if (text.length === 0) {
      fetchBikes(selectedCategory === 'all' ? undefined : selectedCategory, '');
    } else if (text.length === 6) {
      fetchBikes(selectedCategory === 'all' ? undefined : selectedCategory, text);
    }
  };

  const filteredBikes = bikes.filter((bike) =>
    bike.name.toLowerCase().includes(search.toLowerCase()) ||
    bike.location.toLowerCase().includes(search.toLowerCase())
  );

  const renderBikeCard = ({ item }: any) => (
    <TouchableOpacity
      style={[styles.card, SHADOWS.medium]}
      activeOpacity={0.88}
      onPress={() => navigation.navigate('BikeDetails', { bikeId: item.id })}
    >
      <Image source={{ uri: item.image_url }} style={styles.cardImage} />
      
      {/* Availability Badge */}
      <View
        style={[
          styles.badge,
          { backgroundColor: item.availability ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)' },
          { borderColor: item.availability ? COLORS.success : COLORS.error },
        ]}
      >
        <Text style={[styles.badgeText, { color: item.availability ? COLORS.success : COLORS.error }]}>
          {item.availability ? 'Available' : 'Rented Out'}
        </Text>
      </View>

      <View style={styles.cardContent}>
        <Text style={styles.bikeType}>{item.type.toUpperCase()}</Text>
        <Text style={styles.bikeName}>{item.name}</Text>
        
        <View style={styles.locationContainer}>
          <Text style={styles.locationIcon}>📍</Text>
          <Text style={styles.locationText}>{item.location}</Text>
        </View>

        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceVal}>₹{parseFloat(item.price_per_hour).toFixed(2)}</Text>
            <Text style={styles.priceUnit}>per hour</Text>
          </View>
          <View style={[styles.bookBtn, SHADOWS.glow]}>
            <Text style={styles.bookBtnText}>Ride →</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      
      {/* Upper Brand Section */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Find Your Ride</Text>
          <Text style={styles.subtext}>Modern eco-friendly rentals</Text>
        </View>
        <View style={styles.headerLogo}>
          <Text style={styles.headerLogoText}>B</Text>
        </View>
      </View>

      {/* Search & Pincode Bar */}
      <View style={styles.searchRowContainer}>
        <View style={styles.searchBarCol}>
          <View style={styles.searchBar}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search bikes..."
              placeholderTextColor={COLORS.textMuted}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>
        <View style={styles.pincodeBarCol}>
          <View style={styles.pincodeBar}>
            <Text style={styles.searchIcon}>📍</Text>
            <TextInput
              style={styles.pincodeInput}
              placeholder="Pincode"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="number-pad"
              value={pincodeFilter}
              onChangeText={handlePincodeChange}
            />
          </View>
        </View>
      </View>

      {/* Categories Row */}
      <View style={{ marginBottom: SIZES.md }}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.categoriesList}
          renderItem={({ item }) => {
            const isSelected = selectedCategory === item.id;
            return (
              <TouchableOpacity
                style={[
                  styles.categoryTab,
                  isSelected && styles.categoryTabActive,
                ]}
                onPress={() => handleCategoryPress(item.id)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    isSelected && styles.categoryTextActive,
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Bikes Grid */}
      {bikesLoading && !refreshing ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Fetching available rentals...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredBikes}
          keyExtractor={(item) => item.id}
          renderItem={renderBikeCard}
          contentContainerStyle={[
            styles.listContainer,
            filteredBikes.length === 0 && { flexGrow: 1, justifyContent: 'center' }
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.centered}>
              <Text style={styles.emptyIcon}>🚴‍♂️</Text>
              <Text style={styles.emptyText}>No bikes found in this category.</Text>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
              progressBackgroundColor={COLORS.surfaceLight}
            />
          }
        />
      )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SIZES.lg,
    paddingTop: SIZES.md,
    marginBottom: SIZES.md,
  },
  welcomeText: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '800',
  },
  subtext: {
    color: COLORS.textMuted,
    fontSize: 13,
  },
  headerLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLogoText: {
    color: COLORS.white,
    fontSize: 20,
    fontWeight: '900',
  },
  searchRowContainer: {
    flexDirection: 'row',
    paddingHorizontal: SIZES.lg,
    marginBottom: SIZES.md,
    gap: SIZES.sm,
  },
  searchBarCol: {
    flex: 3,
  },
  pincodeBarCol: {
    flex: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pincodeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingHorizontal: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: SIZES.sm,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  pincodeInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    paddingVertical: 12,
  },
  categoriesList: {
    paddingHorizontal: SIZES.lg,
  },
  categoryTab: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SIZES.md,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: SIZES.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryTabActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryText: {
    color: COLORS.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: COLORS.white,
  },
  listContainer: {
    paddingHorizontal: SIZES.lg,
    paddingBottom: 110,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: SIZES.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
  },
  cardImage: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  badge: {
    position: 'absolute',
    top: SIZES.md,
    right: SIZES.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardContent: {
    padding: SIZES.md,
  },
  bikeType: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  bikeName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SIZES.md,
  },
  locationIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  locationText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SIZES.md,
  },
  priceVal: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '800',
  },
  priceUnit: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: -2,
  },
  bookBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SIZES.lg,
    paddingVertical: 10,
    borderRadius: 12,
  },
  bookBtnText: {
    color: COLORS.white,
    fontSize: 14,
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
    color: COLORS.textMuted,
    fontSize: 15,
    fontWeight: '600',
  },
});
