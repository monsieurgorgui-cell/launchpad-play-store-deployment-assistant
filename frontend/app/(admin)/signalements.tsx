import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { adminAPI } from '../../src/services/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Signalement {
  id: string;
  reporter_name: string;
  reported_user_id: string;
  reason: string;
  status: string;
  created_at: string;
}

const ADMIN_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(admin)/dashboard' },
  { label: 'Utilisateurs', icon: 'people', route: '/(admin)/users' },
  { label: 'Annonces', icon: 'list', route: '/(admin)/annonces' },
  { label: 'Paiements', icon: 'card', route: '/(admin)/payments' },
  { label: 'Signalements', icon: 'flag', route: '/(admin)/signalements' },
  { label: 'Promotions', icon: 'megaphone', route: '/(admin)/promotions' },
  { label: 'Param\u00e8tres', icon: 'settings', route: '/(admin)/settings' },
];

export default function SignalementsScreen() {
  const [signalements, setSignalements] = useState<Signalement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadSignalements = useCallback(async () => {
    try {
      const response = await adminAPI.getSignalements();
      setSignalements(response.data.signalements);
    } catch (error) {
      console.log('Error loading signalements:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSignalements();
  }, []);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, 'dd MMM yyyy HH:mm', { locale: fr });
    } catch {
      return '';
    }
  };

  const renderSignalement = ({ item }: { item: Signalement }) => (
    <View style={styles.signalementCard}>
      <View style={styles.signalementHeader}>
        <Ionicons name="flag" size={20} color="#E74C3C" />
        <Text style={styles.reporterName}>Signal\u00e9 par: {item.reporter_name}</Text>
      </View>
      <Text style={styles.reason}>{item.reason}</Text>
      <Text style={styles.date}>{formatDate(item.created_at)}</Text>
      <View style={[styles.statusBadge, item.status === 'pending' ? styles.pendingBadge : styles.resolvedBadge]}>
        <Text style={[styles.statusText, item.status === 'pending' ? styles.pendingText : styles.resolvedText]}>
          {item.status === 'pending' ? 'En attente' : 'R\u00e9solu'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={ADMIN_MENU} />
        <Text style={styles.headerTitle}>Signalements</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={signalements}
        renderItem={renderSignalement}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadSignalements} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="flag-outline" size={60} color="#CCC" />
            <Text style={styles.emptyText}>Aucun signalement</Text>
          </View>
        }
      />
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
  listContent: {
    padding: 15,
  },
  signalementCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  signalementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  reporterName: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#1E3A5F',
  },
  reason: {
    fontSize: 14,
    color: '#333',
    marginBottom: 10,
    lineHeight: 20,
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginBottom: 10,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  pendingBadge: {
    backgroundColor: '#FFF3E0',
  },
  resolvedBadge: {
    backgroundColor: '#E8F5E9',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  pendingText: {
    color: '#F39C12',
  },
  resolvedText: {
    color: '#27AE60',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
  },
});
