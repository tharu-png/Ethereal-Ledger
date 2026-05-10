import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  TextInput,
  Modal,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getDashboard } from '../api/dashboard';
import { updateUser, createUser } from '../api/users';
import { sendTestPushNotification } from '../services/pushNotifications';
import { supabase } from '../services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function VaultScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [emailDigests, setEmailDigests] = useState(false);
  const [message, setMessage] = useState(null);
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
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAvatar, setEditAvatar] = useState('person');
  const [saving, setSaving] = useState(false);

  const avatarOptions = ['person', 'face', 'mood', 'tag-faces', 'emoji-people', 'account-circle'];

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showMessage('Permission to access gallery denied');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled && result.assets && result.assets[0]) {
      const imageUri = result.assets[0].uri;
      const base64 = result.assets[0].base64;
      setEditAvatar(`data:image/jpeg;base64,${base64}`);
    }
  };

  const loadUserData = async () => {
    if (!userId || userId === 'temp-user-id') return;
    try {
      const data = await getDashboard(userId);
      setUser(data.user || { name: 'User', email: 'user@example.com' });
    } catch (error) {
      console.error('Failed to load user:', error);
      setUser({ name: 'User', email: 'user@example.com' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserData();
  }, [userId]);

  const showMessage = (msg) => {
    setMessage(msg);
    setTimeout(() => setMessage(null), 3000);
  };

  const handleSignOut = async () => {
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();

      // Clear AsyncStorage
      await AsyncStorage.multiRemove(['onboardingComplete', 'selectedPlan']);

      // Show success message
      showMessage('Successfully signed out');

      // Navigate to onboarding (this will trigger App.js to show onboarding)
      // The app will automatically detect the auth state change and show onboarding
    } catch (error) {
      console.error('Sign out error:', error);
      showMessage('Failed to sign out');
    }
  };

  const openEditModal = () => {
    setEditName(user?.name || '');
    setEditEmail(user?.email || '');
    setEditAvatar(user?.avatar || 'person');
    setEditModalVisible(true);
  };

  const closeEditModal = () => {
    setEditModalVisible(false);
    setEditName('');
    setEditEmail('');
    setEditAvatar('person');
  };

  const saveProfile = async () => {
    if (!editName.trim() || !editEmail.trim()) {
      showMessage('Please enter name and email');
      return;
    }
    setSaving(true);
    try {
      const userData = { name: editName, email: editEmail, avatar: editAvatar };
      try {
        await updateUser(userId, userData);
      } catch (err) {
        if (err.response?.status === 404) {
          await createUser({ id: userId, ...userData });
        } else {
          throw err;
        }
      }
      setUser({ ...user, ...userData });
      showMessage('Profile saved successfully');
      closeEditModal();
    } catch (error) {
      console.error('Save error:', error);
      showMessage('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const menuItems = [
    { icon: 'dashboard', label: 'Dashboard', action: () => { setMenuVisible(false); navigation.navigate('Dashboard'); } },
    { icon: 'insights', label: 'Pulse Analytics', action: () => { setMenuVisible(false); navigation.navigate('Pulse'); } },
    { icon: 'add-circle', label: 'New Subscription', action: () => { setMenuVisible(false); navigation.navigate('Entry'); } },
    { icon: 'calendar-today', label: 'Calendar', action: () => { setMenuVisible(false); navigation.navigate('Calendar'); } },
    { icon: 'inventory-2', label: 'My Vault', action: () => { setMenuVisible(false); } },
    { icon: 'settings', label: 'Settings', action: () => { setMenuVisible(false); } },
  ];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setMenuVisible(!menuVisible)}>
          <MaterialIcons name="menu" size={24} color="#1a1c1c" />
        </TouchableOpacity>
        <Text style={styles.title}>Ethereal Ledger</Text>
        <View style={{ width: 24 }} />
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

      {loading && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#000" />
        </View>
      )}

      {!loading && (

        <>
          <ScrollView style={styles.content}>
            {/* Message Toast */}
            {message && (
              <View style={styles.messageCard}>
                <MaterialIcons name="info" size={18} color="#795900" />
                <Text style={styles.messageText}>{message}</Text>
              </View>
            )}

            {/* Profile Hero */}
            <View style={styles.profile}>
              <View style={styles.profileLeft}>
                <View style={styles.profileImage}>
                  {user?.avatar && user.avatar.startsWith('data:image') ? (
                    <Image source={{ uri: user.avatar }} style={styles.profilePhoto} />
                  ) : (
                    <MaterialIcons name={user?.avatar || 'person'} size={40} color="#777" />
                  )}
                </View>
                <TouchableOpacity
                  style={styles.editBtn}
                  onPress={openEditModal}
                >
                  <MaterialIcons name="edit" size={14} color="#fff" />
                </TouchableOpacity>
              </View>

              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{user?.name || 'User'}</Text>
                <Text style={styles.profileEmail}>{user?.email || 'user@example.com'}</Text>
                <View style={styles.badges}>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Pro Member</Text>
                  </View>
                  <View style={[styles.badge, styles.badgeEncrypted]}>
                    <Text style={styles.badgeTextEncrypted}>Encrypted</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Subscription Plan */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Subscription Plan</Text>
                  <Text style={styles.sectionSubtitle}>
                    Your current archive tier and billing details.
                  </Text>
                </View>
                <MaterialIcons name="verified" size={24} color="#FFBF00" />
              </View>

              <View style={styles.planCard}>
                <View style={styles.planInfo}>
                  <Text style={styles.planLabel}>Active Tier</Text>
                  <Text style={styles.planValue}>Ethereal Sovereign</Text>
                </View>
                <View style={styles.planDivider} />
                <View style={styles.planInfo}>
                  <Text style={styles.planLabel}>Renews On</Text>
                  <Text style={styles.planValue}>Oct 12, 2024</Text>
                </View>
                <TouchableOpacity style={styles.upgradeBtn}>
                  <Text style={styles.upgradeText}>Upgrade Plan</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Security */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Account Security</Text>
              {['Passkeys', '2FA Recovery', 'Session Log'].map((item) => (
                <TouchableOpacity key={item} style={styles.securityItem}>
                  <Text style={styles.securityText}>{item}</Text>
                  <MaterialIcons name="chevron-right" size={20} color="#777" />
                </TouchableOpacity>
              ))}
              <View style={styles.securityFooter}>
                <TouchableOpacity style={styles.resetKey}>
                  <Text style={styles.resetText}>Reset Master Key</Text>
                  <MaterialIcons name="key" size={16} color="#000" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Notifications */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notification Preferences</Text>

              <View style={styles.toggleCard}>
                <View style={styles.toggleLeft}>
                  <View style={styles.toggleIcon}>
                    <MaterialIcons name="notifications" size={20} color="#1a1c1c" />
                  </View>
                  <View>
                    <Text style={styles.toggleTitle}>Push Notifications</Text>
                    <Text style={styles.toggleSubtitle}>
                      Real-time alerts for vault activity
                    </Text>
                  </View>
                </View>
                <Switch
                  value={notifications}
                  onValueChange={setNotifications}
                  trackColor={{ false: '#e2e2e2', true: '#000' }}
                  thumbColor="#fff"
                />
              </View>

              <View style={styles.toggleCard}>
                <View style={styles.toggleLeft}>
                  <View style={styles.toggleIcon}>
                    <MaterialIcons name="mail" size={20} color="#1a1c1c" />
                  </View>
                  <View>
                    <Text style={styles.toggleTitle}>Email Digests</Text>
                    <Text style={styles.toggleSubtitle}>
                      Weekly summaries of your ledger
                    </Text>
                  </View>
                </View>
                <Switch
                  value={emailDigests}
                  onValueChange={setEmailDigests}
                  trackColor={{ false: '#e2e2e2', true: '#000' }}
                  thumbColor="#fff"
                />
              </View>
            </View>

            {/* Test Notification */}
            <View style={styles.testZone}>
              <View>
                <Text style={styles.testTitle}>Test Notifications</Text>
                <Text style={styles.testSubtitle}>
                  Send a test push notification to verify it's working.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.testBtn}
                onPress={async () => {
                  try {
                    const success = await sendTestPushNotification();
                    if (success) {
                      showMessage('Test push notification sent! Check your device.');
                    }
                  } catch (error) {
                    showMessage(error.message || 'Failed to send test notification');
                  }
                }}
              >
                <MaterialIcons name="notifications-active" size={18} color="#1a1c1c" />
                <Text style={styles.testBtnText}>Test Push</Text>
              </TouchableOpacity>
            </View>

            {/* Sign Out */}
            <View style={styles.dangerZone}>
              <View>
                <Text style={styles.dangerTitle}>End Current Session</Text>
                <Text style={styles.dangerSubtitle}>
                  Securely sign out of the Ethereal Ledger on this device.
                </Text>
              </View>
              <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
                <MaterialIcons name="logout" size={18} color="#1a1c1c" />
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.bottomPadding} />
          </ScrollView>

          {/* Edit Profile Modal */}
          <Modal
            animationType="fade"
            transparent={true}
            visible={editModalVisible}
            onRequestClose={closeEditModal}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Edit Profile</Text>
                  <TouchableOpacity onPress={closeEditModal}>
                    <MaterialIcons name="close" size={24} color="#1a1c1c" />
                  </TouchableOpacity>
                </View>

                {/* Avatar Selection */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Profile Picture</Text>

                  {/* Custom Image Upload */}
                  {editAvatar && editAvatar.startsWith('data:image') ? (
                    <View style={styles.customImageContainer}>
                      <Image source={{ uri: editAvatar }} style={styles.customImage} />
                      <TouchableOpacity style={styles.changeImageBtn} onPress={pickImage}>
                        <Text style={styles.changeImageText}>Change Photo</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
                      <MaterialIcons name="cloud-upload" size={28} color="#1a1c1c" />
                      <Text style={styles.uploadText}>Upload Photo</Text>
                    </TouchableOpacity>
                  )}

                  <Text style={styles.orText}>— or choose icon —</Text>

                  <View style={styles.avatarGrid}>
                    {avatarOptions.map((avatar) => (
                      <TouchableOpacity
                        key={avatar}
                        style={[
                          styles.avatarOption,
                          editAvatar === avatar && styles.avatarOptionSelected,
                        ]}
                        onPress={() => setEditAvatar(avatar)}
                      >
                        <MaterialIcons
                          name={avatar}
                          size={28}
                          color={editAvatar === avatar ? '#fff' : '#1a1c1c'}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Name</Text>
                  <TextInput
                    style={styles.formInput}
                    value={editName}
                    onChangeText={setEditName}
                    placeholder="Enter your name"
                    placeholderTextColor="#999"
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Email</Text>
                  <TextInput
                    style={styles.formInput}
                    value={editEmail}
                    onChangeText={setEditEmail}
                    placeholder="Enter your email"
                    placeholderTextColor="#999"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={closeEditModal}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
                    onPress={saveProfile}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.saveBtnText}>Save</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        </>
      )}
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
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 32,
  },
  profileLeft: {
    position: 'relative',
    marginRight: 20,
  },
  profileImage: {
    width: 100,
    height: 120,
    backgroundColor: '#e8e8e8',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBtn: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    backgroundColor: '#000',
    padding: 8,
    borderRadius: 8,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 36,
    fontWeight: '900',
    color: '#1a1c1c',
    letterSpacing: -1,
  },
  profileEmail: {
    fontSize: 14,
    color: '#777',
    marginTop: 4,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  badge: {
    backgroundColor: '#e2e2e2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeEncrypted: {
    backgroundColor: '#5c4300',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1a1c1c',
    letterSpacing: 1,
  },
  badgeTextEncrypted: {
    color: '#ffdfa0',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1c1c',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#777',
  },
  planCard: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
  },
  planInfo: {
    flex: 1,
    minWidth: 100,
  },
  planLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#777',
    letterSpacing: 2,
    marginBottom: 4,
  },
  planValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  planDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#c6c6c620',
  },
  upgradeBtn: {
    backgroundColor: '#000',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  upgradeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  card: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 24,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1c1c',
    marginBottom: 16,
  },
  securityItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  securityText: {
    fontSize: 14,
    color: '#777',
  },
  securityFooter: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#c6c6c620',
  },
  resetKey: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resetText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#000',
    letterSpacing: 2,
  },
  toggleCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#e2e2e2',
    borderRadius: 8,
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
  dangerZone: {
    backgroundColor: '#ffdad620',
    borderRadius: 12,
    padding: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 16,
    borderWidth: 1,
    borderColor: '#ba1a1a10',
  },
  dangerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  dangerSubtitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 4,
    maxWidth: 200,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  testZone: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  testTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1a1c1c',
    marginBottom: 4,
  },
  testSubtitle: {
    fontSize: 12,
    color: '#777',
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  testBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  bottomPadding: {
    height: 120,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffdfa020',
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  messageText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#795900',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1c1c',
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#777',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  formInput: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1a1c1c',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#f3f3f3',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  saveBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: '#000',
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  avatarOption: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f3f3f3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarOptionSelected: {
    backgroundColor: '#000',
  },
  profilePhoto: {
    width: 100,
    height: 120,
    borderRadius: 12,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 20,
    gap: 10,
    marginBottom: 16,
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1c1c',
  },
  orText: {
    textAlign: 'center',
    fontSize: 13,
    color: '#999',
    marginBottom: 16,
  },
  customImageContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  customImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 12,
  },
  changeImageBtn: {
    backgroundColor: '#000',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  changeImageText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
});
