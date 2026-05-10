import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getCalendar } from '../api/dashboard';
import { supabase } from '../services/supabase';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarScreen({ navigation }) {
  const [calendar, setCalendar] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [userId, setUserId] = useState(null);
  const now = new Date();
  const [year, month] = [now.getFullYear(), now.getMonth() + 1];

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

  const loadCalendar = async (uid) => {
    if (!uid) return;
    try {
      const result = await getCalendar(uid, year, month);
      setCalendar(result);
    } catch (error) {
      console.error('Failed to load calendar:', error);
    }
  };

  useEffect(() => {
    if (userId) loadCalendar(userId);
  }, [userId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCalendar(userId);
    setRefreshing(false);
  };

  const getDaysInMonth = (y, m) => new Date(y, m, 0).getDate();
  const getFirstDayOfMonth = (y, m) => new Date(y, m - 1, 1).getDay();

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDay }, (_, i) => i);

  const renewalsForDay = (day) => {
    return calendar?.renewals?.filter((r) => r.day === day) || [];
  };

  const totalForDay = (day) => {
    return calendar?.dailyTotals?.[day] || 0;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color="#1a1c1c" />
        </TouchableOpacity>
        <Text style={styles.title}>Renewal Calendar</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Month Header */}
        <View style={styles.monthHeader}>
          <Text style={styles.monthText}>
            {new Date(year, month - 1).toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </Text>
          <View style={styles.forecast}>
            <Text style={styles.forecastLabel}>Monthly Forecast</Text>
            <Text style={styles.forecastValue}>
              ${calendar?.monthlyForecast?.toFixed(2) || '0.00'}
            </Text>
          </View>
        </View>

        {/* Weekday Headers */}
        <View style={styles.weekdays}>
          {DAYS.map((day) => (
            <Text key={day} style={styles.weekdayText}>
              {day}
            </Text>
          ))}
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {blanks.map((i) => (
            <View key={`blank-${i}`} style={styles.dayCell} />
          ))}
          {days.map((day) => {
            const renewals = renewalsForDay(day);
            const hasRenewals = renewals.length > 0;
            const isSelected = selectedDate === day;
            const isToday = day === now.getDate();

            return (
              <TouchableOpacity
                key={day}
                style={[
                  styles.dayCell,
                  hasRenewals && styles.dayWithRenewal,
                  isSelected && styles.daySelected,
                  isToday && styles.dayToday,
                ]}
                onPress={() => setSelectedDate(isSelected ? null : day)}
              >
                <Text
                  style={[
                    styles.dayText,
                    hasRenewals && styles.dayTextRenewal,
                    isSelected && styles.dayTextSelected,
                  ]}
                >
                  {day}
                </Text>
                {hasRenewals && (
                  <View style={styles.renewalDot}>
                    <Text style={styles.renewalCount}>{renewals.length}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Selected Day Renewals */}
        {selectedDate && (
          <View style={styles.selectedSection}>
            <Text style={styles.selectedTitle}>
              Renewals for {new Date(year, month - 1, selectedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </Text>
            <Text style={styles.selectedTotal}>
              Total: ${totalForDay(selectedDate).toFixed(2)}
            </Text>

            {renewalsForDay(selectedDate).map((renewal) => (
              <TouchableOpacity
                key={renewal.id}
                style={styles.renewalItem}
                onPress={() => navigation.navigate('SubscriptionDetail', { id: renewal.id })}
              >
                <View style={styles.renewalIcon}>
                  <MaterialIcons
                    name={renewal.icon || 'subscriptions'}
                    size={20}
                    color="#1a1c1c"
                  />
                </View>
                <View style={styles.renewalInfo}>
                  <Text style={styles.renewalName}>{renewal.name}</Text>
                  <Text style={styles.renewalPlan}>{renewal.planName || 'Standard Plan'}</Text>
                </View>
                <Text style={styles.renewalCost}>${renewal.amount}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#000' }]} />
            <Text style={styles.legendText}>Has Renewals</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#FFBF00' }]} />
            <Text style={styles.legendText}>Selected</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#c6c6c6' }]} />
            <Text style={styles.legendText}>Today</Text>
          </View>
        </View>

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
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  monthText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1a1c1c',
    letterSpacing: -1,
  },
  forecast: {
    alignItems: 'flex-end',
  },
  forecastLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    marginBottom: 4,
  },
  forecastValue: {
    fontSize: 20,
    fontWeight: '900',
    color: '#000',
  },
  weekdays: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 1,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 8,
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  dayWithRenewal: {
    backgroundColor: '#000',
  },
  daySelected: {
    backgroundColor: '#FFBF00',
  },
  dayToday: {
    borderWidth: 2,
    borderColor: '#c6c6c6',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1c1c',
  },
  dayTextRenewal: {
    color: '#fff',
    fontWeight: '700',
  },
  dayTextSelected: {
    color: '#000',
    fontWeight: '800',
  },
  renewalDot: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    backgroundColor: '#FFBF00',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  renewalCount: {
    fontSize: 9,
    fontWeight: '800',
    color: '#000',
  },
  selectedSection: {
    marginTop: 24,
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 20,
  },
  selectedTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
    marginBottom: 4,
  },
  selectedTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#795900',
    marginBottom: 16,
  },
  renewalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
  },
  renewalIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#f3f3f3',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  renewalInfo: {
    flex: 1,
  },
  renewalName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  renewalPlan: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  renewalCost: {
    fontSize: 16,
    fontWeight: '800',
    color: '#000',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 20,
    paddingVertical: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#777',
  },
  bottomPadding: {
    height: 40,
  },
});
