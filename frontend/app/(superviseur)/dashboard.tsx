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

const SUPERVISEUR_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(superviseur)/dashboard' },
  { label: 'Rapports', icon: 'stats-chart', route: '/(superviseur)/reports' },
  { label: 'Messages', icon: 'chatbubbles', route: '/(superviseur)/messages' },
  { label: 'Mon Profil', icon: 'person', route: '/(superviseur)/profile' },
];

export default function SuperviseurDashboard() {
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
        <HamburgerMenu menuItems={SUPERVISEUR_MENU} />
        <Text style={styles.headerTitle}>Superviseur</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadStats} />}
      >
        <Text style={styles.welcomeText}>
          Bonjour, {user?.prenom} ! \ud83d\udcca
        </Text>

        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="people" size={30} color="#3498DB" />
            <Text style={styles.statNumber}>{stats.total_users}</Text>
            <Text style={styles.statLabel}>Utilisateurs</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="person" size={30} color="#27AE60" />
            <Text style={styles.statNumber}>{stats.total_clients}</Text>
            <Text style={styles.statLabel}>Clients</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#FFF3E0' }]}>
            <Ionicons name="airplane" size={30} color="#F39C12" />
            <Text style={styles.statNumber}>{stats.total_gps}</Text>
            <Text style={styles.statLabel}>GP France</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#F3E5F5' }]}>
            <Ionicons name="document-text" size={30} color="#9B59B6" />
            <Text style={styles.statNumber}>{stats.total_annonces}</Text>
            <Text style={styles.statLabel}>Annonces</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#E0F7FA' }]}>
            <Ionicons name="checkmark-circle" size={30} color="#00BCD4" />
            <Text style={styles.statNumber}>{stats.active_annonces}</Text>
            <Text style={styles.statLabel}>Annonces actives</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: '#FFEBEE' }]}>
            <Ionicons name="card" size={30} color="#E74C3C" />
            <Text style={styles.statNumber}>{stats.total_payments}</Text>
            <Text style={styles.statLabel}>Paiements</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Actions rapides</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(superviseur)/reports')}
          >
            <Ionicons name="stats-chart" size={24} color="#1E3A5F" />
            <Text style={styles.actionText}>Voir les rapports</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(superviseur)/messages')}
          >
            <Ionicons name="chatbubbles" size={24} color="#1E3A5F" />
            <Text style={styles.actionText}>Messages</Text>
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
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  actionText: {
    fontSize: 14,
    color: '#1E3A5F',
    marginTop: 10,
    textAlign: 'center',
  },
});
