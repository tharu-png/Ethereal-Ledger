import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Switch,
  Linking,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { getSubscription, updateSubscription, updateSubscriptionStatus } from '../api/subscriptions';

const CATEGORIES = [
  { id: 'ent', name: 'Entertainment', icon: 'movie' },
  { id: 'work', name: 'Work', icon: 'work' },
  { id: 'soft', name: 'Software', icon: 'developer-board' },
  { id: 'util', name: 'Utility', icon: 'bolt' },
];

const BILLING_CYCLES = ['monthly', 'yearly'];

export default function SubscriptionDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [subscription, setSubscription] = useState(null);
  const [message, setMessage] = useState(null);
  const [messageType, setMessageType] = useState('success');

  // Edit modal state
  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editBillingCycle, setEditBillingCycle] = useState('monthly');
  const [editCategory, setEditCategory] = useState('ent');
  const [editNotifications, setEditNotifications] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSubscription();
  }, [id]);

  const loadSubscription = async () => {
    try {
      const data = await getSubscription(id);
      setSubscription(data);
    } catch (error) {
      console.error('Failed to load:', error);
    }
  };

  const showMessage = (msg, type = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => setMessage(null), 2500);
  };

  const handleStatusChange = async (status) => {
    try {
      await updateSubscriptionStatus(id, status);
      showMessage(
        status === 'cancelled'
          ? 'Subscription cancelled'
          : status === 'paused'
            ? 'Subscription paused'
            : 'Subscription resumed'
      );
      loadSubscription();
    } catch (error) {
      showMessage('Failed to update status', 'error');
      console.error('Failed to update:', error);
    }
  };

  const handleCancelAction = async () => {
    await handleStatusChange('cancelled');
    
    if (!subscription?.name) return;
    
    const nameStr = subscription.name.toLowerCase();
    let url = `https://www.google.com/search?q=cancel+${encodeURIComponent(subscription.name)}+subscription`;
    
    if (nameStr.includes('netflix')) url = 'https://www.netflix.com/cancelplan';
    else if (nameStr.includes('spotify')) url = 'https://www.spotify.com/account/cancel/';
    else if (nameStr.includes('amazon') || nameStr.includes('prime')) url = 'https://www.amazon.com/mc/manage';
    else if (nameStr.includes('hulu')) url = 'https://secure.hulu.com/account/cancel';
    else if (nameStr.includes('disney')) url = 'https://www.disneyplus.com/account/cancel';
    else if (nameStr.includes('apple')) url = 'https://finance-app.itunes.apple.com/account/subscriptions';
    
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        showMessage('Cannot open cancellation website', 'error');
      }
    } catch (err) {
      console.error(err);
      showMessage('Error opening website', 'error');
    }
  };

  const openEdit = () => {
    if (!subscription) return;
    setEditName(subscription.name || '');
    setEditAmount(String(subscription.amount || ''));
    setEditBillingCycle(subscription.billingCycle || 'monthly');
    setEditCategory(subscription.categoryId || 'ent');
    setEditNotifications(subscription.notificationSettings?.enabled ?? true);
    setEditVisible(true);
  };

  const saveEdit = async () => {
    if (!editName.trim() || !editAmount) {
      showMessage('Please fill in all required fields', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateSubscription(id, {
        name: editName.trim(),
        amount: parseFloat(editAmount),
        billingCycle: editBillingCycle,
        categoryId: editCategory,
        notificationSettings: {
          enabled: editNotifications,
          daysBefore: subscription.notificationSettings?.daysBefore ?? 3,
        },
        updatedAt: new Date().toISOString(),
      });
      showMessage('Subscription updated successfully');
      setEditVisible(false);
      loadSubscription();
    } catch (error) {
      showMessage('Failed to save changes', 'error');
      console.error('Failed to update:', error);
    } finally {
      setSaving(false);
    }
  };

  // Compute days until renewal dynamically
  const daysUntilRenewal = (() => {
    if (!subscription?.nextBillingDate) return null;
    const renewal = new Date(subscription.nextBillingDate);
    const now = new Date();
    return Math.ceil((renewal - now) / (1000 * 60 * 60 * 24));
  })();

  const yearlyCost = subscription
    ? subscription.billingCycle === 'yearly'
      ? subscription.amount
      : subscription.amount * 12
    : 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color="#1a1c1c" />
        </TouchableOpacity>
        <Text style={styles.title}>Ethereal Ledger</Text>
        <MaterialIcons name="shield" size={24} color="#1a1c1c" />
      </View>

      <ScrollView style={styles.content}>
        {subscription && (
          <>
            {/* Brand Header */}
            <View style={styles.brand}>
              <View style={styles.brandLeft}>
                <View style={styles.brandIcon}>
                  <MaterialIcons
                    name={subscription.icon || 'movie'}
                    size={28}
                    color="#fff"
                  />
                </View>
                <View>
                  <Text style={styles.brandName}>{subscription.name}</Text>
                  <Text style={styles.planName}>{subscription.planName}</Text>
                </View>
              </View>
              <View style={styles.cost}>
                <Text style={styles.costLabel}>Monthly Cost</Text>
                <Text style={styles.costValue}>
                  ${subscription.amount}
                  <Text style={styles.costPeriod}>/mo</Text>
                </Text>
              </View>
            </View>

            {/* Info Grid */}
            <View style={styles.grid}>
              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Next Billing Date</Text>
                <Text style={styles.infoValue}>
                  {subscription.nextBillingDate
                    ? new Date(subscription.nextBillingDate).toLocaleDateString(
                      'en-US',
                      { month: 'long', day: 'numeric', year: 'numeric' }
                    )
                    : 'Not set'}
                </Text>
                {daysUntilRenewal !== null && (
                  <View style={styles.upcomingBadge}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.upcomingText}>
                      {daysUntilRenewal <= 0
                        ? 'Due today or overdue'
                        : `Upcoming in ${daysUntilRenewal} day${daysUntilRenewal !== 1 ? 's' : ''}`}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Service Status</Text>
                <View style={styles.statusRow}>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>
                      {subscription.status.toUpperCase()}
                    </Text>
                  </View>
                  <MaterialIcons name="verified" size={16} color="#c6c6c6" />
                </View>
              </View>

              {/* Annual Cost Card */}
              <View style={[styles.infoCard, styles.annualCard]}>
                <Text style={styles.annualLabel}>The True Cost (Annual)</Text>
                <View style={styles.annualRow}>
                  <Text style={styles.annualValue}>
                    ${yearlyCost.toFixed(2)}
                  </Text>
                  <Text style={styles.annualNote}>
                    drained from your wealth per year
                  </Text>
                </View>
                <View style={styles.warningRow}>
                  <MaterialIcons
                    name="warning"
                    size={18}
                    color="#ffdfa0"
                  />
                  <Text style={styles.warningText}>
                    This subscription consumes roughly{' '}
                    <Text style={styles.warningHighlight}>
                      {(yearlyCost / 250).toFixed(1)} days
                    </Text>{' '}
                    of your average working labor annually.
                  </Text>
                </View>
              </View>
            </View>

            {/* Message Toast */}
            {message && (
              <View style={[styles.toast, messageType === 'error' && styles.toastError]}>
                <MaterialIcons
                  name={messageType === 'success' ? 'check-circle' : 'error'}
                  size={18}
                  color={messageType === 'success' ? '#2e7d32' : '#ba1a1a'}
                />
                <Text style={[styles.toastText, messageType === 'error' && styles.toastTextError]}>
                  {message}
                </Text>
              </View>
            )}

            {/* Actions */}
            <View style={styles.actions}>
              <TouchableOpacity style={styles.editBtn} onPress={openEdit}>
                <MaterialIcons name="edit" size={16} color="#fff" />
                <Text style={styles.editText}>Edit Details</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.pauseBtn}
                onPress={() =>
                  handleStatusChange(
                    subscription.status === 'active' ? 'paused' : 'active'
                  )
                }
              >
                <MaterialIcons name="pause-circle" size={16} color="#1a1c1c" />
                <Text style={styles.pauseText}>
                  {subscription.status === 'active'
                    ? 'Pause Tracking'
                    : 'Resume Tracking'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Cancel */}
            <View style={styles.cancelSection}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={handleCancelAction}
              >
                <MaterialIcons name="cancel" size={18} color="#ba1a1a" />
                <Text style={styles.cancelText}>Cancel Subscription</Text>
              </TouchableOpacity>
              <Text style={styles.cancelNote}>
                Cancelling via Ethereal Ledger will trigger our automated
                archival protocols and direct you to the service's cancellation page.
              </Text>
            </View>
          </>
        )}

        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={editVisible}
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Subscription</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <MaterialIcons name="close" size={24} color="#1a1c1c" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Name */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Service Name</Text>
                <TextInput
                  style={styles.formInput}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder="e.g. Netflix"
                  placeholderTextColor="#999"
                />
              </View>

              {/* Amount & Cycle */}
              <View style={styles.formRow}>
                <View style={[styles.formGroup, styles.formHalf]}>
                  <Text style={styles.formLabel}>Amount ($)</Text>
                  <View style={styles.amountInput}>
                    <Text style={styles.dollar}>$</Text>
                    <TextInput
                      style={styles.amountField}
                      value={editAmount}
                      onChangeText={setEditAmount}
                      placeholder="0.00"
                      placeholderTextColor="#999"
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>

                <View style={[styles.formGroup, styles.formHalf]}>
                  <Text style={styles.formLabel}>Billing Cycle</Text>
                  <View style={styles.cycleButtons}>
                    {BILLING_CYCLES.map((cycle) => (
                      <TouchableOpacity
                        key={cycle}
                        style={[
                          styles.cycleButton,
                          editBillingCycle === cycle && styles.cycleActive,
                        ]}
                        onPress={() => setEditBillingCycle(cycle)}
                      >
                        <Text
                          style={[
                            styles.cycleText,
                            editBillingCycle === cycle && styles.cycleTextActive,
                          ]}
                        >
                          {cycle.charAt(0).toUpperCase() + cycle.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              {/* Category */}
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Category</Text>
                <View style={styles.categoryRow}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.categoryChip,
                        editCategory === cat.id && styles.categoryActive,
                      ]}
                      onPress={() => setEditCategory(cat.id)}
                    >
                      <Text
                        style={[
                          styles.categoryText,
                          editCategory === cat.id && styles.categoryTextActive,
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Notifications */}
              <View style={styles.toggleCard}>
                <View style={styles.toggleLeft}>
                  <MaterialIcons name="notifications-active" size={20} color="#795900" />
                  <Text style={styles.toggleLabel}>3-day-prior alert</Text>
                </View>
                <Switch
                  value={editNotifications}
                  onValueChange={setEditNotifications}
                  trackColor={{ false: '#e2e2e2', true: '#795900' }}
                  thumbColor="#fff"
                />
              </View>

              {/* Save / Cancel */}
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setEditVisible(false)}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, saving && styles.modalSaveBtnDisabled]}
                  onPress={saveEdit}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalSaveText}>Save Changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  brand: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 32,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIcon: {
    width: 64,
    height: 64,
    backgroundColor: '#000',
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  brandName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1a1c1c',
    letterSpacing: -0.5,
  },
  planName: {
    fontSize: 14,
    color: '#777',
    marginTop: 4,
  },
  cost: {
    alignItems: 'flex-end',
  },
  costLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    marginBottom: 4,
  },
  costValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#000',
  },
  costPeriod: {
    fontSize: 16,
    fontWeight: '700',
    color: '#777',
  },
  grid: {
    gap: 12,
    marginBottom: 32,
  },
  infoCard: {
    backgroundColor: '#f3f3f3',
    borderRadius: 24,
    padding: 24,
    minHeight: 120,
    justifyContent: 'space-between',
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
  },
  infoValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  upcomingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  pulseDot: {
    width: 8,
    height: 8,
    backgroundColor: '#795900',
    borderRadius: 4,
    marginRight: 8,
  },
  upcomingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#795900',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    backgroundColor: '#e2e2e2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1a1c1c',
    letterSpacing: 0.5,
  },
  annualCard: {
    backgroundColor: '#000',
  },
  annualLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ffffff60',
    letterSpacing: 2,
  },
  annualRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    flexWrap: 'wrap',
  },
  annualValue: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: -2,
  },
  annualNote: {
    fontSize: 16,
    color: '#ffffff60',
    fontStyle: 'italic',
  },
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#ffffff10',
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#ffffff80',
    lineHeight: 18,
  },
  warningHighlight: {
    color: '#ffdfa0',
    fontWeight: '700',
  },
  actions: {
    gap: 12,
    marginBottom: 32,
  },
  editBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 24,
    paddingVertical: 16,
    gap: 8,
  },
  editText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  pauseBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e8e8e8',
    borderRadius: 24,
    paddingVertical: 16,
    gap: 8,
  },
  pauseText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1c1c',
    letterSpacing: 0.5,
  },
  cancelSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ba1a1a',
    letterSpacing: 1,
    borderBottomWidth: 2,
    borderBottomColor: '#ba1a1a20',
  },
  cancelNote: {
    fontSize: 11,
    color: '#777',
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 280,
    lineHeight: 16,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#d4edda',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
    gap: 10,
  },
  toastError: {
    backgroundColor: '#ffdad6',
  },
  toastText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#2e7d32',
  },
  toastTextError: {
    color: '#ba1a1a',
  },
  bottomPadding: {
    height: 40,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1a1c1c',
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1c1c',
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formHalf: {
    flex: 1,
  },
  amountInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dollar: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
    marginRight: 4,
  },
  amountField: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  cycleButtons: {
    flexDirection: 'row',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 4,
    height: 52,
  },
  cycleButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  cycleActive: {
    backgroundColor: '#fff',
  },
  cycleText: {
    fontSize: 12,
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
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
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
    padding: 16,
    marginBottom: 20,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
    paddingBottom: 8,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 16,
    backgroundColor: '#f3f3f3',
    borderRadius: 16,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#777',
  },
  modalSaveBtn: {
    flex: 2,
    paddingVertical: 16,
    backgroundColor: '#000',
    borderRadius: 16,
    alignItems: 'center',
  },
  modalSaveBtnDisabled: {
    opacity: 0.5,
  },
  modalSaveText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
});
