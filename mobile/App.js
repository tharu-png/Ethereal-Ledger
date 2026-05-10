import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MaterialIcons } from '@expo/vector-icons';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { initializePushNotifications, setupNotificationListeners } from './services/pushNotifications';
import { supabase } from './services/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';

import DashboardScreen from './screens/DashboardScreen';
import PulseScreen from './screens/PulseScreen';
import ActivityScreen from './screens/ActivityScreen';
import EntryScreen from './screens/EntryScreen';
import VaultScreen from './screens/VaultScreen';
import SubscriptionDetailScreen from './screens/SubscriptionDetailScreen';
import CategoriesScreen from './screens/CategoriesScreen';
import CalendarScreen from './screens/CalendarScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import PaywallScreen from './screens/PaywallScreen';
import AuthScreen from './screens/AuthScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardMain" component={DashboardScreen} />
      <Stack.Screen name="SubscriptionDetail" component={SubscriptionDetailScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Calendar" component={CalendarScreen} />
    </Stack.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [hasSelectedPlan, setHasSelectedPlan] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);

  useEffect(() => {
    const checkOnboarding = async () => {
      try {
        const onboardingComplete = await AsyncStorage.getItem('onboardingComplete');
        const selectedPlan = await AsyncStorage.getItem('selectedPlan');
        
        console.log('Onboarding complete:', onboardingComplete);
        console.log('Selected plan:', selectedPlan);
        
        if (onboardingComplete === 'true') {
          setHasCompletedOnboarding(true);
        }
        if (selectedPlan) {
          setHasSelectedPlan(true);
          setSelectedPlan(selectedPlan);
        }
      } catch (error) {
        console.error('Error checking onboarding state:', error);
      }
    };

    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);
      setLoading(false);
    };

    checkOnboarding();
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    initializePushNotifications();
    const cleanup = setupNotificationListeners();

    return () => {
      subscription?.unsubscribe();
      cleanup?.();
    };
  }, []);

  const handleOnboardingComplete = async () => {
    console.log('Onboarding completed, saving state and showing paywall');
    try {
      await AsyncStorage.setItem('onboardingComplete', 'true');
      setHasCompletedOnboarding(true);
    } catch (error) {
      console.error('Error saving onboarding state:', error);
      // Still proceed even if AsyncStorage fails
      setHasCompletedOnboarding(true);
    }
  };

  const handlePlanSelected = async (plan) => {
    console.log('Plan selected:', plan);
    try {
      await AsyncStorage.setItem('selectedPlan', plan);
      setHasSelectedPlan(true);
      setSelectedPlan(plan);
    } catch (error) {
      console.error('Error saving plan selection:', error);
      // Still proceed even if AsyncStorage fails
      setHasSelectedPlan(true);
      setSelectedPlan(plan);
    }
  };

  const handleAuthSuccess = async (authUser) => {
    setUser(authUser);
    // Store push token in Supabase
    // This would be done in the push notification service
  };

  // Debug render
  console.log('RENDER: loading=', loading, 'hasCompletedOnboarding=', hasCompletedOnboarding, 'hasSelectedPlan=', hasSelectedPlan, 'user=', user ? 'yes' : 'no');

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#1a1c1c" />
      </View>
    );
  }

  // Show onboarding first
  console.log('CHECK: hasCompletedOnboarding=', hasCompletedOnboarding);
  if (!hasCompletedOnboarding) {
    return (
      <>
        <StatusBar style="dark" />
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      </>
    );
  }

  // Show paywall after onboarding
  console.log('Checking paywall - hasSelectedPlan:', hasSelectedPlan);
  if (!hasSelectedPlan) {
    console.log('Showing PaywallScreen');
    return (
      <>
        <StatusBar style="dark" />
        <PaywallScreen onComplete={handlePlanSelected} user={user} />
      </>
    );
  }

  // Show auth if not logged in
  if (!user) {
    return (
      <>
        <StatusBar style="dark" />
        <AuthScreen onAuthSuccess={handleAuthSuccess} />
      </>
    );
  }

  // Show main app
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: '#000000',
          tabBarInactiveTintColor: '#9ca3af',
          tabBarLabelStyle: styles.tabLabel,
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardStack}
          options={{
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="dashboard" size={24} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Pulse"
          component={PulseScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="insights" size={24} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Entry"
          component={EntryScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <View style={styles.addButton}>
                <MaterialIcons name="add-circle" size={32} color="#000000" />
              </View>
            ),
            tabBarLabel: () => null,
          }}
        />
        <Tab.Screen
          name="Activity"
          component={ActivityScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="notifications" size={24} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Vault"
          component={VaultScreen}
          options={{
            tabBarIcon: ({ color }) => (
              <MaterialIcons name="lock" size={24} color={color} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  tabBar: {
    backgroundColor: '#ffffff',
    borderTopWidth: 0,
    elevation: 0,
    shadowOpacity: 0,
    height: 80,
    paddingBottom: 20,
    paddingTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    position: 'absolute',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowRadius: 20,
    shadowOpacity: 0.04,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  addButton: {
    backgroundColor: '#f3f3f3',
    borderRadius: 12,
    padding: 4,
    marginTop: -10,
  },
});
