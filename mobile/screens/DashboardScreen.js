import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getDashboard } from '../api/dashboard';
import { getUser } from '../api/users';
import { Image } from 'react-native';
import { supabase } from '../services/supabase';

export default function DashboardScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [userId, setUserId] = useState('temp-user-id');

  // Get current user ID
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
      }
    };

    getCurrentUser();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUserId(session.user.id);
      } else {
        setUserId('temp-user-id');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadData = async () => {
    try {
      setError(null);
      const result = await getDashboard(userId);
      setData(result);

      // Load user for avatar
      try {
        const userData = await getUser(userId);
        setUser(userData);
      } catch (e) {
        // User may not exist yet
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError('Could not connect to server. Make sure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Only load once we have a real userId (not the placeholder)
    if (userId && userId !== 'temp-user-id') {
      loadData();
    }
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const formatCurrency = (amount) => {
    return `$${amount.toFixed(2)}`;
  };

  const menuItems = [
    { icon: 'dashboard', label: 'Dashboard', action: () => { setMenuVisible(false); } },
    { icon: 'insights', label: 'Pulse Analytics', action: () => { setMenuVisible(false); navigation.navigate('Pulse'); } },
    { icon: 'add-circle', label: 'New Subscription', action: () => { setMenuVisible(false); navigation.navigate('Entry'); } },
    { icon: 'calendar-today', label: 'Calendar', action: () => { setMenuVisible(false); navigation.navigate('Calendar'); } },
    { icon: 'inventory-2', label: 'My Vault', action: () => { setMenuVisible(false); navigation.navigate('Vault'); } },
    { icon: 'settings', label: 'Settings', action: () => { setMenuVisible(false); navigation.navigate('Vault'); } },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setMenuVisible(!menuVisible)}>
          <MaterialIcons name="menu" size={24} color="#1a1c1c" />
        </TouchableOpacity>
        <Text style={styles.title}>Ethereal Ledger</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Vault')} style={styles.profileAvatarContainer}>
          {user?.avatar && user.avatar.startsWith('data:image') ? (
            <Image source={{ uri: user.avatar }} style={styles.profileAvatarImage} />
          ) : (
            <View style={styles.avatar}>
              <MaterialIcons name={user?.avatar || 'person'} size={24} color="#777" />
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Sidebar */}
      {menuVisible && (
        <>
          <TouchableOpacity style={styles.sidebarOverlay} onPress={() => setMenuVisible(false)} />
          <View style={styles.sidebar}>
            <View style={styles.sidebarHeader}>
              <Text style={styles.sidebarTitle}>Menu</Text>
              <TouchableOpacity onPress={() => setMenuVisible(false)}>
                <MaterialIcons name="close" size={24} color="#1a1c1c" />
              </TouchableOpacity>
            </View>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.sidebarItem, index === menuItems.length - 1 && styles.sidebarItemLast]}
                onPress={item.action}
              >
                <MaterialIcons name={item.icon} size={22} color="#1a1c1c" />
                <Text style={styles.sidebarItemText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Privacy Badge */}
        <View style={styles.privacyBadge}>
          <MaterialIcons name="verified-user" size={14} color="#777" />
          <Text style={styles.privacyText}>LOCAL STORAGE ONLY</Text>
        </View>

        {/* Loading State */}
        {loading && (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        )}

        {/* Error State */}
        {error && (
          <View style={styles.errorCard}>
            <MaterialIcons name="error-outline" size={24} color="#ba1a1a" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadData}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Total Burn */}
        {!loading && !error && (
          <View style={styles.burnSection}>
            <Text style={styles.burnLabel}>Total Monthly Burn</Text>
            <View style={styles.burnAmount}>
              <Text style={styles.burnValue} adjustsFontSizeToFit numberOfLines={1}>
                {data ? formatCurrency(data.totalMonthlyBurn) : '$0.00'}
              </Text>
              <Text style={styles.burnCurrency}>USD</Text>
            </View>
          </View>
        )}

        {/* Upcoming Renewals */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Upcoming Timeline</Text>
            <Text style={styles.sectionSubtitle}>
              Sequential renewals for the next 30 days.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.calendarIconBtn}
            onPress={() => navigation.navigate('Calendar')}
          >
            <MaterialIcons name="calendar-month" size={28} color="#1a1c1c" />
          </TouchableOpacity>
        </View>

        {/* Empty State */}
        {!loading && !error && data && data.upcomingRenewals?.length === 0 && (
          <View style={styles.emptyCard}>
            <MaterialIcons name="calendar-today" size={40} color="#c6c6c6" />
            <Text style={styles.emptyTitle}>No Upcoming Renewals</Text>
            <Text style={styles.emptyText}>
              Add your first subscription to track renewals
            </Text>
            <TouchableOpacity
              style={styles.addSubBtn}
              onPress={() => navigation.navigate('Entry')}
            >
              <Text style={styles.addSubText}>Add Subscription</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Renewal Cards */}
        {data?.upcomingRenewals?.map((renewal, index) => (
          <TouchableOpacity
            key={renewal.id}
            style={styles.renewalCard}
            onPress={() => navigation.navigate('SubscriptionDetail', { id: renewal.id })}
          >
            <View style={[
              styles.categoryIndicator,
              { backgroundColor: renewal.category?.color || '#c6c6c6' },
              (renewal.category?.id === 'uncategorized' || !renewal.categoryId) && { opacity: 0.3 }
            ]} />
            <View style={[
              styles.renewalContent,
              (renewal.category?.id === 'uncategorized' || !renewal.categoryId) && { opacity: 0.6 }
            ]}>
              <View style={styles.renewalLeft}>
                <View style={[styles.iconContainer, { backgroundColor: (renewal.category?.color || '#1a1c1c') + '15' }]}>
                  <MaterialIcons
                    name={renewal.category?.icon || renewal.icon || 'subscriptions'}
                    size={22}
                    color={renewal.category?.color || '#1a1c1c'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.renewalName} numberOfLines={1}>{renewal.name}</Text>
                  <View style={styles.renewalMeta}>
                    <Text style={styles.renewalPrice} numberOfLines={1}>
                      ${renewal.amount}
                      <Text style={styles.renewalPeriod}>/{renewal.billingCycle === 'yearly' ? 'yr' : 'mo'}</Text>
                    </Text>
                    {renewal.isUrgent && (
                      <View style={styles.urgentMark}>
                        <MaterialIcons name="priority-high" size={10} color="#FFD710" />
                        <Text style={styles.urgentMarkText}>URGENT</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
              <View style={styles.renewalRight}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.renewalTime,
                    renewal.isUrgent && styles.urgentTime,
                  ]}
                >
                  {renewal.isUrgent
                    ? `Renews in ${renewal.daysUntilRenewal} d`
                    : `In ${renewal.daysUntilRenewal} d`}
                </Text>
                <Text style={styles.renewalDate}>{renewal.formattedDate}</Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {/* Stats Grid */}
        {!loading && !error && data && (
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <MaterialIcons name="analytics" size={28} color="#1a1c1c" />
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>Pulse Trend</Text>
                <Text style={styles.statValue}>
                  {data?.pulseTrend?.percentage > 0 ? '+' : ''}
                  {data?.pulseTrend?.percentage || 0}%
                  <Text style={styles.statSub}> vs last mo</Text>
                </Text>
              </View>
            </View>

            <View style={[styles.statCard, styles.statCardOutlined]}>
              <MaterialIcons name="inventory-2" size={28} color="#1a1c1c" />
              <View style={styles.statContent}>
                <Text style={styles.statLabel}>Active Subscriptions</Text>
                <Text style={styles.statValue}>
                  {data?.activeSubscriptionsCount || 0} Units
                </Text>
              </View>
            </View>
          </View>

        )}

        {/* Category Breakdown */}
        {!loading && !error && data && data.categoryDistribution?.length > 0 && (
          <View style={styles.catSection}>
            <Text style={styles.catTitle}>Spend by Category</Text>
            {data.categoryDistribution.map((cat, i) => (
              <View key={cat.id || i} style={styles.catRow}>
                <View style={styles.catIconWrap}>
                  <MaterialIcons
                    name={cat.icon || 'folder'}
                    size={18}
                    color="#1a1c1c"
                  />
                </View>
                <View style={styles.catInfo}>
                  <View style={styles.catLabelRow}>
                    <Text style={styles.catName} numberOfLines={1}>{cat.name}</Text>
                    <Text style={styles.catAmt}>
                      ${cat.monthlyTotal?.toFixed(2)}/mo
                    </Text>
                  </View>
                  <View style={styles.catBarBg}>
                    <View
                      style={[
                        styles.catBarFill,
                        {
                          width: `${cat.percentage || 0}%`,
                          backgroundColor: cat.color || '#aaa',
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.catPct}>{cat.percentage}%</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Empty categories hint */}
        {!loading && !error && data && (!data.categoryDistribution || data.categoryDistribution.length === 0) && (
          <View style={styles.catSection}>
            <Text style={styles.catTitle}>Spend by Category</Text>
            <View style={styles.catEmpty}>
              <MaterialIcons name="category" size={32} color="#c6c6c6" />
              <Text style={styles.catEmptyText}>No category data yet</Text>
            </View>
          </View>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#ffffffee',
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1a1c1c',
    letterSpacing: -0.5,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e2e2e2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileAvatarContainer: {
    width: 36,
    height: 36,
  },
  profileAvatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  privacyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#f3f3f3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 16,
    marginBottom: 32,
  },
  privacyText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    marginLeft: 6,
    letterSpacing: 1,
  },
  burnSection: {
    marginBottom: 48,
  },
  burnLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    marginBottom: 8,
  },
  burnAmount: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  burnValue: {
    fontSize: 56,
    fontWeight: '900',
    color: '#000',
    letterSpacing: -2,
  },
  burnCurrency: {
    fontSize: 20,
    fontWeight: '700',
    color: '#c6c6c6',
    marginLeft: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1a1c1c',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#777',
  },
  calendarIconBtn: {
    padding: 8,
    backgroundColor: '#f3f3f3',
    borderRadius: 10,
  },
  renewalCard: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  categoryIndicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
  },
  renewalContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingLeft: 24,
  },
  catTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 8,
  },
  catTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#777',
    marginLeft: 4,
    textTransform: 'uppercase',
  },
  renewalLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    backgroundColor: '#f3f3f3',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  renewalName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  renewalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  urgentTag: {
    backgroundColor: '#5c4300',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  urgentTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#ffdfa0',
    letterSpacing: 0.5,
  },
  renewalPrice: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  renewalPeriod: {
    fontWeight: '400',
    color: '#777',
  },
  urgentMark: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fffbeb',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
    borderWidth: 0.5,
    borderColor: '#fef3c7',
  },
  urgentMarkText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#b45309',
    marginLeft: 2,
    letterSpacing: 0.5,
  },
  renewalRight: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  renewalTime: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 1,
  },
  urgentTime: {
    color: '#795900',
  },
  renewalDate: {
    fontSize: 12,
    color: '#777',
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 20,
    aspectRatio: 1,
    justifyContent: 'space-between',
  },
  statCardOutlined: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e8e8e8',
  },
  statContent: {
    marginTop: 'auto',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1a1c1c',
  },
  statSub: {
    fontSize: 13,
    fontWeight: '400',
    color: '#777',
  },
  bottomPadding: {
    height: 120,
  },
  centered: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorCard: {
    backgroundColor: '#ffdad6',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  errorText: {
    fontSize: 14,
    color: '#ba1a1a',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: '#ba1a1a',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  emptyCard: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
    marginTop: 16,
  },
  emptyText: {
    fontSize: 13,
    color: '#777',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  addSubBtn: {
    backgroundColor: '#000',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  addSubText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
  sidebarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 100,
  },
  sidebar: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 280,
    height: '100%',
    backgroundColor: '#ffffff',
    zIndex: 101,
    paddingTop: 60,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  sidebarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f3f3',
  },
  sidebarTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1c1c',
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f3f3',
    gap: 16,
  },
  sidebarItemLast: {
    borderBottomWidth: 0,
  },
  sidebarItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1c1c',
  },
  // Category section
  catSection: {
    marginTop: 32,
    marginBottom: 8,
  },
  catTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1a1c1c',
    marginBottom: 16,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  catIconWrap: {
    width: 40,
    height: 40,
    backgroundColor: '#e2e2e2',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  catInfo: {
    flex: 1,
  },
  catLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  catAmt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
  },
  catBarBg: {
    height: 4,
    backgroundColor: '#e2e2e2',
    borderRadius: 2,
    overflow: 'hidden',
  },
  catBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  catPct: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 1,
    marginTop: 4,
  },
  catEmpty: {
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
  },
  catEmptyText: {
    fontSize: 13,
    color: '#777',
    marginTop: 8,
  },
});

