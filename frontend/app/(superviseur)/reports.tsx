import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { adminAPI, paymentsAPI } from '../../src/services/api';

const SUPERVISEUR_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(superviseur)/dashboard' },
  { label: 'Rapports', icon: 'stats-chart', route: '/(superviseur)/reports' },
  { label: 'Messages', icon: 'chatbubbles', route: '/(superviseur)/messages' },
  { label: 'Mon Profil', icon: 'person', route: '/(superviseur)/profile' },
];

export default function ReportsScreen() {
  const [stats, setStats] = useState({
    total_users: 0,
    total_clients: 0,
    total_gps: 0,
    total_annonces: 0,
    active_annonces: 0,
    total_payments: 0,
    total_revenue: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const response = await adminAPI.getStats();
      setStats(response.data);
    } catch (error) {
      console.log('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={SUPERVISEUR_MENU} />
        <Text style={styles.headerTitle}>Rapports</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadData} />}
      >
        {/* Users Report */}
        <View style={styles.reportSection}>
          <Text style={styles.sectionTitle}>Utilisateurs</Text>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>Total utilisateurs</Text>
            <Text style={styles.reportValue}>{stats.total_users}</Text>
          </View>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>Clients</Text>
            <Text style={styles.reportValue}>{stats.total_clients}</Text>
          </View>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>GP France</Text>
            <Text style={styles.reportValue}>{stats.total_gps}</Text>
          </View>
        </View>

        {/* Annonces Report */}
        <View style={styles.reportSection}>
          <Text style={styles.sectionTitle}>Annonces</Text>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>Total annonces</Text>
            <Text style={styles.reportValue}>{stats.total_annonces}</Text>
          </View>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>Annonces actives</Text>
            <Text style={[styles.reportValue, { color: '#27AE60' }]}>{stats.active_annonces}</Text>
          </View>
        </View>

        {/* Payments Report */}
        <View style={styles.reportSection}>
          <Text style={styles.sectionTitle}>Paiements</Text>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>Nombre de paiements</Text>
            <Text style={styles.reportValue}>{stats.total_payments}</Text>
          </View>
          <View style={styles.reportRow}>
            <Text style={styles.reportLabel}>Revenus totaux</Text>
            <Text style={[styles.reportValue, { color: '#27AE60' }]}>{stats.total_revenue}\u20ac</Text>
          </View>
        </View>

        <View style={styles.noteCard}>
          <Ionicons name="information-circle" size={20} color="#3498DB" />
          <Text style={styles.noteText}>
            Les donn\u00e9es sont mises \u00e0 jour en temps r\u00e9el. Tirez vers le bas pour actualiser.
          </Text>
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
  reportSection: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: 10,
  },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  reportLabel: {
    fontSize: 14,
    color: '#666',
  },
  reportValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },
  noteText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 13,
    color: '#1E3A5F',
  },
});
