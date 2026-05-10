import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getDashboard } from '../api/dashboard';
import { getUser } from '../api/users';
import { supabase } from '../services/supabase';

export default function ActivityScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [userId, setUserId] = useState(null);

  // Get current user ID from Supabase Auth
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) setUserId(session.user.id);
    };
    getCurrentUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadData = async (uid) => {
    if (!uid) { setLoading(false); return; }
    try {
      const result = await getDashboard(uid);
      setData(result);

      // Load user for avatar
      try {
        const userData = await getUser(uid);
        setUser(userData);
      } catch (e) {
        // User may not exist yet
      }
    } catch (err) {
      console.error('Failed to load activity:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) loadData(userId);
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData(userId);
    setRefreshing(false);
  };

  const menuItems = [
    { icon: 'dashboard', label: 'Dashboard', action: () => { setMenuVisible(false); navigation.navigate('Dashboard'); } },
    { icon: 'insights', label: 'Pulse Analytics', action: () => { setMenuVisible(false); navigation.navigate('Pulse'); } },
    { icon: 'add-circle', label: 'New Subscription', action: () => { setMenuVisible(false); navigation.navigate('Entry'); } },
    { icon: 'calendar-today', label: 'Calendar', action: () => { setMenuVisible(false); navigation.navigate('Calendar'); } },
    { icon: 'inventory-2', label: 'My Vault', action: () => { setMenuVisible(false); navigation.navigate('Vault'); } },
    { icon: 'settings', label: 'Settings', action: () => { setMenuVisible(false); navigation.navigate('Vault'); } },
  ];

  const activities = data?.upcomingRenewals?.slice(0, 5).map((item, index) => ({
    id: item.id,
    type: 'renewal',
    title: `${item.name} renewal`,
    subtitle: `Due in ${item.daysUntilRenewal} days`,
    date: new Date(item.nextBillingDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    icon: item.icon || 'event',
    amount: `$${item.amount}`,
    isUrgent: item.isUrgent,
  })) || [];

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
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.headerSection}>
          <Text style={styles.headerTitle}>Recent Activity</Text>
          <Text style={styles.headerSubtitle}>Upcoming renewals and events</Text>
        </View>

        {loading && (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#000" />
          </View>
        )}

        {!loading && activities.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialIcons name="event-busy" size={48} color="#c6c6c6" />
            <Text style={styles.emptyTitle}>No Recent Activity</Text>
            <Text style={styles.emptyText}>Add subscriptions to see upcoming renewals</Text>
          </View>
        )}

        {!loading && activities.map((activity, index) => (
          <TouchableOpacity
            key={activity.id}
            style={[styles.activityCard, index === activities.length - 1 && styles.activityCardLast]}
            onPress={() => navigation.navigate('SubscriptionDetail', { id: activity.id })}
          >
            <View style={styles.activityIcon}>
              <MaterialIcons name={activity.icon} size={20} color="#1a1c1c" />
            </View>
            <View style={styles.activityInfo}>
              <Text style={styles.activityTitle}>{activity.title}</Text>
              <Text style={styles.activitySubtitle}>{activity.subtitle}</Text>
            </View>
            <View style={styles.activityRight}>
              <Text style={styles.activityAmount}>{activity.amount}</Text>
              {activity.isUrgent && (
                <View style={styles.urgentDot} />
              )}
              <Text style={styles.activityDate}>{activity.date}</Text>
            </View>
          </TouchableOpacity>
        ))}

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
  },
  title: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1a1c1c',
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
  headerSection: {
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1c1c',
    letterSpacing: -1,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#777',
    marginTop: 4,
  },
  centered: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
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
    marginTop: 8,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  activityCardLast: {
    marginBottom: 0,
  },
  activityIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#f3f3f3',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  activitySubtitle: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  activityRight: {
    alignItems: 'flex-end',
  },
  activityAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
  },
  activityDate: {
    fontSize: 11,
    color: '#777',
    marginTop: 2,
  },
  urgentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#b45309',
    position: 'absolute',
    top: -2,
    right: -8,
  },
  bottomPadding: {
    height: 120,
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
});
