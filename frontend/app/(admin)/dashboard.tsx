import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { adminAPI } from '../../src/services/api';

const ADMIN_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(admin)/dashboard' },
  { label: 'Utilisateurs', icon: 'people', route: '/(admin)/users' },
  { label: 'Annonces', icon: 'list', route: '/(admin)/annonces' },
  { label: 'Paiements', icon: 'card', route: '/(admin)/payments' },
  { label: 'Signalements', icon: 'flag', route: '/(admin)/signalements' },
  { label: 'Promotions', icon: 'megaphone', route: '/(admin)/promotions' },
  { label: 'Param\u00e8tres', icon: 'settings', route: '/(admin)/settings' },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_clients: 0,
    total_gps: 0,
    total_annonces: 0,
    active_annonces: 0,
    total_payments: 0,
    total_revenue: 0,
    total_messages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const { user } = useAuth();
  const router = useRouter();

  const loadStats = useCallback(async () => {
    try {
      const response = await adminAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.log('Error loading stats:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={ADMIN_MENU} />
        <Text style={styles.headerTitle}>Administration</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadStats} />}
      >
        <Text style={styles.welcomeText}>
          Bonjour, {user?.prenom} ! \ud83d\udc51
        </Text>

        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}
            onPress={() => router.push('/(admin)/users')}
          >
            <Ionicons name="people" size={30} color="#3498DB" />
            <Text style={styles.statNumber}>{stats.total_users}</Text>
            <Text style={styles.statLabel}>Utilisateurs</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}
            onPress={() => router.push('/(admin)/users')}
          >
            <Ionicons name="person" size={30} color="#27AE60" />
            <Text style={styles.statNumber}>{stats.total_clients}</Text>
            <Text style={styles.statLabel}>Clients</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}
            onPress={() => router.push('/(admin)/users')}
          >
            <Ionicons name="airplane" size={30} color="#F39C12" />
            <Text style={styles.statNumber}>{stats.total_gps}</Text>
            <Text style={styles.statLabel}>GP France</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#F3E5F5' }]}
            onPress={() => router.push('/(admin)/annonces')}
          >
            <Ionicons name="document-text" size={30} color="#9B59B6" />
            <Text style={styles.statNumber}>{stats.total_annonces}</Text>
            <Text style={styles.statLabel}>Annonces</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#E0F7FA' }]}
            onPress={() => router.push('/(admin)/annonces')}
          >
            <Ionicons name="checkmark-circle" size={30} color="#00BCD4" />
            <Text style={styles.statNumber}>{stats.active_annonces}</Text>
            <Text style={styles.statLabel}>Annonces actives</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { backgroundColor: '#FFEBEE' }]}
            onPress={() => router.push('/(admin)/payments')}
          >
            <Ionicons name="card" size={30} color="#E74C3C" />
            <Text style={styles.statNumber}>{stats.total_revenue}\u20ac</Text>
            <Text style={styles.statLabel}>Revenus</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Actions rapides</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(admin)/users')}
          >
            <Ionicons name="person-add" size={24} color="#1E3A5F" />
            <Text style={styles.actionText}>G\u00e9rer utilisateurs</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(admin)/settings')}
          >
            <Ionicons name="settings" size={24} color="#1E3A5F" />
            <Text style={styles.actionText}>Param\u00e8tres</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(admin)/signalements')}
          >
            <Ionicons name="flag" size={24} color="#E74C3C" />
            <Text style={styles.actionText}>Signalements</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(admin)/promotions')}
          >
            <Ionicons name="megaphone" size={24} color="#27AE60" />
            <Text style={styles.actionText}>Promotions</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 15,
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  content: {
    flex: 1,
    padding: 15,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: '48%',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 15,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginBottom: 15,
  },
  actionText: {
    fontSize: 13,
    color: '#1E3A5F',
    marginTop: 8,
    textAlign: 'center',
  },
});
