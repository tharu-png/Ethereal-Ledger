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

const CATEGORIES = [
  { id: 'ent', name: 'Entertainment', description: 'Digital Streaming & Recreation', icon: 'movie', percentage: 42, color: '#FFD700' },
  { id: 'work', name: 'Work', description: 'Professional Tools & Logistics', icon: 'work', percentage: 18, color: '#00BFFF' },
  { id: 'soft', name: 'Software', description: 'SaaS & Development Licenses', icon: 'developer-board', percentage: 24, color: '#32CD32' },
  { id: 'util', name: 'Utility', description: 'Core Infrastructure & Power', icon: 'bolt', percentage: 10, color: '#FF4500' },
  { id: 'life', name: 'Life', description: 'Wellness, Health & Vitality', icon: 'favorite', percentage: 6, color: '#9370DB' },
];

export default function CategoriesScreen({ navigation }) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <MaterialIcons name="shield" size={20} color="#1a1c1c" />
          <Text style={styles.title}>Ethereal Ledger</Text>
        </View>
        <View style={styles.headerRight}>
          <MaterialIcons name="search" size={20} color="#777" />
          <MaterialIcons name="more-vert" size={20} color="#777" />
        </View>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionLabel}>
            <Text style={styles.labelText}>Management</Text>
            <View style={styles.labelLine} />
          </View>
          <Text style={styles.sectionTitle}>Pulse Categories</Text>
          <Text style={styles.sectionDesc}>
            Refine your ledger's archival structure. These categories dictate
            the algorithmic sorting of your financial footprint.
          </Text>
        </View>

        {/* Category List */}
        {CATEGORIES.map((cat) => (
          <TouchableOpacity key={cat.id} style={styles.categoryCard}>
            <View style={styles.categoryLeft}>
              <View style={styles.categoryIcon}>
                <MaterialIcons name={cat.icon} size={20} color="#1a1c1c" />
              </View>
              <View>
                <Text style={styles.categoryName}>{cat.name}</Text>
                <Text style={styles.categoryDesc}>{cat.description}</Text>
              </View>
            </View>
            <View style={styles.categoryRight}>
              <Text style={styles.percentage}>{cat.percentage}%</Text>
              <View style={styles.percentBar}>
                <View
                  style={[styles.percentFill, { width: `${cat.percentage}%`, backgroundColor: cat.color || '#000' }]}
                />
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {/* Add Button */}
        <TouchableOpacity style={styles.addBtn}>
          <MaterialIcons name="add-circle" size={20} color="#FFBF00" />
          <Text style={styles.addText}>Add Category</Text>
        </TouchableOpacity>

        <Text style={styles.limitNote}>
          You have reached 5/10 active category slots for your current tier.
        </Text>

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
  headerRight: {
    flexDirection: 'row',
    gap: 16,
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
  sectionHeader: {
    marginBottom: 28,
  },
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  labelText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFBF00',
    letterSpacing: 2,
    marginRight: 8,
  },
  labelLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#c6c6c620',
  },
  sectionTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1a1c1c',
    letterSpacing: -1,
    marginBottom: 8,
  },
  sectionDesc: {
    fontSize: 13,
    color: '#777',
    lineHeight: 18,
  },
  categoryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  categoryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIcon: {
    width: 44,
    height: 44,
    backgroundColor: '#f3f3f3',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  categoryName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1a1c1c',
  },
  categoryDesc: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  categoryRight: {
    alignItems: 'flex-end',
  },
  percentage: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1a1c1c',
    letterSpacing: -1,
  },
  percentBar: {
    width: 60,
    height: 3,
    backgroundColor: '#f3f3f3',
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  percentFill: {
    height: '100%',
    backgroundColor: '#000',
  },
  addBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 10,
    paddingVertical: 16,
    gap: 10,
    marginTop: 20,
  },
  addText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 2,
  },
  limitNote: {
    fontSize: 12,
    color: '#777',
    textAlign: 'center',
    marginTop: 20,
  },
  bottomPadding: {
    height: 120,
  },
});
