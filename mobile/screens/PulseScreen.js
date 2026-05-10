import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getDashboard, getZombies } from '../api/dashboard';
import { getUser } from '../api/users';
import { supabase } from '../services/supabase';

export default function PulseScreen({ navigation }) {
  const [data, setData] = useState(null);
  const [zombies, setZombies] = useState([]);
  const [user, setUser] = useState(null);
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
    if (!uid) return;
    try {
      const [dashboard, zombieData] = await Promise.all([
        getDashboard(uid),
        getZombies(uid, 60),
      ]);
      setData(dashboard);
      setZombies(zombieData.zombies || []);

      // Load user for avatar
      try {
        const userData = await getUser(uid);
        setUser(userData);
      } catch (e) {
        // User may not exist yet
      }
    } catch (error) {
      console.error('Failed to load:', error);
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
    { icon: 'insights', label: 'Pulse Analytics', action: () => { setMenuVisible(false); } },
    { icon: 'add-circle', label: 'New Subscription', action: () => { setMenuVisible(false); navigation.navigate('Entry'); } },
    { icon: 'calendar-today', label: 'Calendar', action: () => { setMenuVisible(false); navigation.navigate('Calendar'); } },
    { icon: 'inventory-2', label: 'My Vault', action: () => { setMenuVisible(false); navigation.navigate('Vault'); } },
    { icon: 'settings', label: 'Settings', action: () => { setMenuVisible(false); navigation.navigate('Vault'); } },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => setMenuVisible(!menuVisible)}>
            <MaterialIcons name="menu" size={24} color="#1a1c1c" />
          </TouchableOpacity>
          <Text style={styles.title}>Ethereal Ledger</Text>
        </View>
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
        {/* Yearly Commitment */}
        <View style={styles.hero}>
          <View>
            <Text style={styles.heroAmount} adjustsFontSizeToFit numberOfLines={1}>
              ${Math.round(data?.totalYearlyCommitment || 0).toLocaleString()}
            </Text>
            <Text style={styles.heroLabel}>Yearly Commitment</Text>
          </View>
          <View style={styles.heroAccent} />
        </View>

        {/* Stats Grid */}
        <View style={styles.grid}>
          {/* Distribution Chart */}
          <View style={[styles.card, styles.cardLarge]}>
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.cardTitle}>Spend Distribution</Text>
                <Text style={styles.cardSubtitle}>Where your capital flows</Text>
              </View>
              {data?.categoryDistribution?.[0] && (
                <Text style={styles.cardHighlight}>
                  {data.categoryDistribution[0].percentage}% {data.categoryDistribution[0].name}
                </Text>
              )}
            </View>
            <View style={styles.chart}>
              {(data?.categoryDistribution?.length > 0
                ? data.categoryDistribution.slice(0, 5)
                : [{ name: 'No Data', percentage: 0 }]
              ).map((cat, i) => (
                <View key={cat.id || i} style={styles.barContainer}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: cat.percentage > 0 ? `${Math.max(cat.percentage, 10)}%` : '10%',
                        backgroundColor: cat.color || '#e2e2e2',
                      },
                    ]}
                  />
                  <Text style={styles.barLabel}>{cat.name?.substring(0, 6).toUpperCase() || 'N/A'}</Text>
                  <Text style={styles.barPercent}>{cat.percentage}%</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Health Score */}
          <View style={styles.card}>
            <View>
              <Text style={styles.cardTitle}>Pulse Health</Text>
              <Text style={styles.cardSubtitle}>Subscription density</Text>
            </View>
            <View style={styles.healthScore}>
              <Text style={styles.scoreValue}>{data?.healthScore?.score || 0}%</Text>
              <View style={styles.scoreBar}>
                <View
                  style={[
                    styles.scoreFill,
                    { width: `${data?.healthScore?.score || 0}%` },
                  ]}
                />
              </View>
            </View>
            <Text style={styles.scoreNote}>
              {data?.healthScore?.improvementSuggestion ||
                `You have ${zombies.length} "Zombie" account${zombies.length !== 1 ? 's' : ''} active.`}
            </Text>
          </View>
        </View>

        {/* Zombie List */}
        {zombies.length > 0 && (
          <View style={styles.zombieSection}>
            <View style={styles.zombieHeader}>
              <Text style={styles.zombieTitle}>The 'Zombie' List</Text>
              <View style={styles.actionBadge}>
                <Text style={styles.actionText}>Action Required</Text>
              </View>
            </View>

            <View style={styles.zombieCard}>
              {zombies.slice(0, 3).map((zombie, i) => (
                <View
                  key={zombie.id}
                  style={[
                    styles.zombieItem,
                    i < zombies.slice(0, 3).length - 1 && styles.zombieBorder,
                  ]}
                >
                  <View style={styles.zombieLeft}>
                    <View style={[styles.zombieIcon, { backgroundColor: (zombie.category?.color || '#1a1c1c') + '15' }]}>
                      <MaterialIcons
                        name={zombie.category?.icon || zombie.icon || 'subscriptions'}
                        size={18}
                        color={zombie.category?.color || '#1a1c1c'}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.zombieName} numberOfLines={1}>{zombie.name}</Text>
                      <Text style={styles.zombieMeta}>
                        Last used {zombie.daysSinceUsed} days ago • $
                        {zombie.amount}/mo
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity>
                    <Text style={styles.cancelBtn}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              ))}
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  hero: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 40,
  },
  heroAmount: {
    fontSize: 56,
    fontWeight: '900',
    color: '#000',
    letterSpacing: -3,
  },
  heroLabel: {
    fontSize: 16,
    color: '#777',
    marginTop: 4,
  },
  heroAccent: {
    width: 40,
    height: 2,
    backgroundColor: '#795900',
    marginBottom: 20,
  },
  grid: {
    gap: 12,
    marginBottom: 32,
  },
  card: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 24,
  },
  cardLarge: {
    minHeight: 240,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#777',
  },
  cardHighlight: {
    fontSize: 14,
    fontWeight: '700',
    color: '#795900',
  },
  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 120,
    gap: 8,
  },
  barContainer: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    minHeight: 20,
  },
  barLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#777',
    marginTop: 8,
    letterSpacing: 1,
  },
  healthScore: {
    marginTop: 20,
  },
  scoreValue: {
    fontSize: 40,
    fontWeight: '900',
    color: '#1a1c1c',
    letterSpacing: -2,
  },
  scoreBar: {
    height: 4,
    backgroundColor: '#f3f3f3',
    borderRadius: 2,
    marginTop: 8,
  },
  scoreFill: {
    height: '100%',
    backgroundColor: '#000',
    borderRadius: 2,
  },
  scoreNote: {
    fontSize: 12,
    color: '#777',
    marginTop: 16,
    lineHeight: 18,
  },
  zombieSection: {
    marginBottom: 32,
  },
  zombieHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  zombieTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1a1c1c',
    letterSpacing: -0.5,
  },
  actionBadge: {
    backgroundColor: '#795900',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  actionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffdfa0',
    letterSpacing: 0.5,
  },
  zombieCard: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 20,
  },
  zombieItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  zombieBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#e8e8e8',
  },
  zombieLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  zombieIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  zombieName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  zombieMeta: {
    fontSize: 13,
    color: '#777',
    marginTop: 2,
  },
  cancelBtn: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ba1a1a',
    letterSpacing: 0.5,
  },
  barPercent: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    marginTop: 2,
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
