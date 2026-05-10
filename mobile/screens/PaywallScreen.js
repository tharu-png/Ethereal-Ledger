import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { supabase } from '../services/supabase';

const { width } = Dimensions.get('window');

const plans = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    period: 'forever',
    description: 'Get started with basic tracking',
    features: [
      'Up to 5 subscriptions',
      'Basic renewal reminders',
      'Monthly spending summary',
    ],
    color: '#666',
    popular: false,
  },
  {
    id: 'premium_monthly',
    name: 'Premium',
    price: '$4.99',
    period: '/month',
    description: 'Unlock full potential',
    features: [
      'Unlimited subscriptions',
      'Smart renewal notifications',
      'Advanced analytics & insights',
      'Category breakdown',
      'Export data',
      'Priority support',
    ],
    color: '#4ECDC4',
    popular: true,
  },
  {
    id: 'premium_yearly',
    name: 'Premium Yearly',
    price: '$39.99',
    period: '/year',
    description: 'Best value - Save 33%',
    features: [
      'Everything in Premium',
      'Save $20 per year',
      'Early access to new features',
      'Lifetime price guarantee',
    ],
    color: '#FF6B6B',
    popular: false,
  },
];

export default function PaywallScreen({ onComplete, user }) {
  const [selectedPlan, setSelectedPlan] = useState('premium_monthly');
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    setLoading(true);
    
    try {
      // Store selected plan in user profile
      await supabase
        .from('users')
        .update({
          subscription_tier: selectedPlan,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user?.id || 'temp-user-id');

      onComplete(selectedPlan);
    } catch (error) {
      console.error('Error saving plan:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderPlan = (plan) => {
    const isSelected = selectedPlan === plan.id;
    
    return (
      <TouchableOpacity
        key={plan.id}
        style={[
          styles.planCard,
          isSelected && { borderColor: plan.color, borderWidth: 2 },
          plan.popular && styles.popularCard,
        ]}
        onPress={() => setSelectedPlan(plan.id)}
        activeOpacity={0.8}
      >
        {plan.popular && (
          <View style={[styles.popularBadge, { backgroundColor: plan.color }]}>
            <Text style={styles.popularText}>MOST POPULAR</Text>
          </View>
        )}
        
        <View style={styles.planHeader}>
          <View style={styles.planTitleRow}>
            <Text style={styles.planName}>{plan.name}</Text>
            {isSelected && (
              <MaterialIcons name="check-circle" size={24} color={plan.color} />
            )}
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.price}>{plan.price}</Text>
            <Text style={styles.period}>{plan.period}</Text>
          </View>
          <Text style={styles.description}>{plan.description}</Text>
        </View>

        <View style={styles.featuresList}>
          {plan.features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <MaterialIcons 
                name="check" 
                size={16} 
                color={plan.color} 
                style={styles.featureIcon}
              />
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Choose Your Plan</Text>
        <Text style={styles.subtitle}>
          Unlock premium features to save more money
        </Text>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {plans.map(renderPlan)}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueButton, { backgroundColor: '#1a1c1c' }]}
          onPress={handleContinue}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.continueText}>
                {selectedPlan === 'free' ? 'Continue Free' : 'Start Free Trial'}
              </Text>
              <MaterialIcons name="arrow-forward" size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.terms}>
          By continuing, you agree to our Terms of Service and Privacy Policy.
          {selectedPlan !== 'free' && '\nFree trial for 7 days, cancel anytime.'}
        </Text>

        <TouchableOpacity 
          style={styles.restoreButton}
          onPress={() => {}}
        >
          <Text style={styles.restoreText}>Restore Purchases</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1a1c1c',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    lineHeight: 22,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    gap: 16,
  },
  planCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    marginBottom: 16,
  },
  popularCard: {
    backgroundColor: '#fff',
    borderColor: '#4ECDC4',
    borderWidth: 2,
  },
  popularBadge: {
    position: 'absolute',
    top: -12,
    right: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  popularText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  planHeader: {
    marginBottom: 16,
  },
  planTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 4,
  },
  price: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1a1c1c',
  },
  period: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
    marginLeft: 2,
  },
  description: {
    fontSize: 14,
    color: '#666',
  },
  featuresList: {
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIcon: {
    marginRight: 8,
  },
  featureText: {
    fontSize: 14,
    color: '#1a1c1c',
    flex: 1,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  continueText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  terms: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  restoreButton: {
    alignSelf: 'center',
  },
  restoreText: {
    fontSize: 14,
    color: '#666',
    textDecorationLine: 'underline',
  },
});
