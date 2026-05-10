import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { createSubscription } from '../api/subscriptions';
import { syncSubscriptionToSupabase } from '../services/supabase';
import { supabase } from '../services/supabase';
const CATEGORIES = [
  { id: 'ent', name: 'Entertainment', icon: 'movie' },
  { id: 'work', name: 'Work', icon: 'work' },
  { id: 'soft', name: 'Software', icon: 'developer-board' },
  { id: 'util', name: 'Utility', icon: 'bolt' },
  { id: 'life', name: 'Life', icon: 'favorite' },
];

export default function EntryScreen({ navigation }) {
  const [userId, setUserId] = useState('temp-user-id');

  // Get current user ID
  React.useEffect(() => {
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
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [category, setCategory] = useState('ent');
  const [notifications, setNotifications] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!name || !amount) {
      setError('Please enter service name and amount');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const newSubscription = await createSubscription({
        userId: userId,
        name,
        amount: parseFloat(amount),
        billingCycle,
        categoryId: category,
        status: 'active',
        notificationSettings: {
          enabled: notifications,
          daysBefore: 3,
        },
        nextBillingDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        startDate: new Date().toISOString(),
      });

      // Sync to Supabase
      try {
        await syncSubscriptionToSupabase(newSubscription);
      } catch (supabaseError) {
        console.log('Supabase sync failed (non-critical):', supabaseError);
      }

      setSuccess(true);
      setTimeout(() => {
        navigation.navigate('Dashboard');
      }, 1000);
    } catch (err) {
      console.error('Failed to create:', err);
      setError(err.message || 'Failed to create subscription. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="close" size={24} color="#1a1c1c" />
        </TouchableOpacity>
        <Text style={styles.title}>New Entry</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Error Message */}
        {error && (
          <View style={styles.errorCard}>
            <MaterialIcons name="error-outline" size={20} color="#ba1a1a" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {/* Success Message */}
        {success && (
          <View style={styles.successCard}>
            <MaterialIcons name="check-circle" size={20} color="#2e7d32" />
            <Text style={styles.successText}>Subscription added successfully!</Text>
          </View>
        )}

        {/* Service Name */}
        <View style={styles.section}>
          <Text style={styles.label}>Service Identity</Text>
          <TextInput
            style={styles.nameInput}
            placeholder="Service Name"
            placeholderTextColor="#dadada"
            value={name}
            onChangeText={setName}
          />
        </View>

        {/* Amount & Frequency */}
        <View style={styles.row}>
          <View style={[styles.section, styles.half]}>
            <Text style={styles.label}>Amount</Text>
            <View style={styles.amountInput}>
              <Text style={styles.dollar}>$</Text>
              <TextInput
                style={styles.amountField}
                placeholder="0.00"
                placeholderTextColor="#dadada"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>
          </View>

          <View style={[styles.section, styles.half]}>
            <Text style={styles.label}>Billing Cycle</Text>
            <View style={styles.cycleButtons}>
              <TouchableOpacity
                style={[
                  styles.cycleButton,
                  billingCycle === 'monthly' && styles.cycleActive,
                ]}
                onPress={() => setBillingCycle('monthly')}
              >
                <Text
                  style={[
                    styles.cycleText,
                    billingCycle === 'monthly' && styles.cycleTextActive,
                  ]}
                >
                  Monthly
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.cycleButton,
                  billingCycle === 'yearly' && styles.cycleActive,
                ]}
                onPress={() => setBillingCycle('yearly')}
              >
                <Text
                  style={[
                    styles.cycleText,
                    billingCycle === 'yearly' && styles.cycleTextActive,
                  ]}
                >
                  Yearly
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Categories */}
        <View style={styles.section}>
          <Text style={styles.label}>Classification</Text>
          <View style={styles.categoryRow}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  category === cat.id && styles.categoryActive,
                ]}
                onPress={() => setCategory(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === cat.id && styles.categoryTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.categoryChip}>
              <MaterialIcons name="add" size={18} color="#777" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Notifications Toggle */}
        <View style={styles.toggleCard}>
          <View style={styles.toggleLeft}>
            <View style={styles.toggleIcon}>
              <MaterialIcons name="notifications-active" size={20} color="#795900" />
            </View>
            <View>
              <Text style={styles.toggleTitle}>3-day-prior alert</Text>
              <Text style={styles.toggleSubtitle}>
                Receive a reminder before the charge hits
              </Text>
            </View>
          </View>
          <Switch
            value={notifications}
            onValueChange={setNotifications}
            trackColor={{ false: '#e2e2e2', true: '#795900' }}
            thumbColor="#ffffff"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submit, loading && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={loading || !name || !amount}
        >
          <MaterialIcons name="security" size={20} color="#fff" />
          <Text style={styles.submitText}>Secure Entry</Text>
        </TouchableOpacity>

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
  section: {
    marginBottom: 28,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
  },
  half: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  nameInput: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1a1c1c',
    borderBottomWidth: 1,
    borderBottomColor: '#c6c6c6',
    paddingVertical: 12,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#c6c6c6',
  },
  dollar: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1c1c',
    marginRight: 4,
  },
  amountField: {
    flex: 1,
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1c1c',
    paddingVertical: 12,
  },
  cycleButtons: {
    flexDirection: 'row',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 4,
    height: 56,
  },
  cycleButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  cycleActive: {
    backgroundColor: '#ffffff',
  },
  cycleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#777',
  },
  cycleTextActive: {
    color: '#000',
    fontWeight: '700',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f3f3f3',
    borderRadius: 20,
  },
  categoryActive: {
    backgroundColor: '#000',
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#777',
  },
  categoryTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  toggleCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 20,
    marginTop: 8,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#ffdfa020',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  toggleSubtitle: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  submit: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 16,
    paddingVertical: 18,
    marginTop: 40,
    gap: 10,
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  bottomPadding: {
    height: 40,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffdad6',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#ba1a1a',
    fontWeight: '600',
  },
  successCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  successText: {
    flex: 1,
    fontSize: 13,
    color: '#2e7d32',
    fontWeight: '600',
  },
});
