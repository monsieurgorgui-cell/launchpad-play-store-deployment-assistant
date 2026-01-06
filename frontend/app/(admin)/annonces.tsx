import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { annoncesAPI, adminAPI } from '../../src/services/api';

interface Annonce {
  id: string;
  user_prenom: string;
  user_nom: string;
  prix_kg: number;
  date_depart: string;
  pays_depart: string;
  ville_depart: string;
  date_arrivee: string;
  pays_arrivee: string;
  ville_arrivee: string;
  status: string;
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

export default function AdminAnnoncesScreen() {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadAnnonces = useCallback(async () => {
    try {
      const response = await annoncesAPI.getAll({ status: undefined } as any);
      setAnnonces(response.data.annonces);
    } catch (error) {
      console.log('Error loading annonces:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnnonces();
  }, []);

  const handleStatusChange = async (annonceId: string, newStatus: string) => {
    try {
      await adminAPI.updateAnnonceStatus(annonceId, newStatus);
      loadAnnonces();
      Alert.alert('Succ\u00e8s', `Annonce ${newStatus === 'active' ? 'valid\u00e9e' : 'annul\u00e9e'}`);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de modifier le statut');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return '#27AE60';
      case 'pending':
        return '#F39C12';
      case 'cancelled':
        return '#E74C3C';
      default:
        return '#666';
    }
  };

  const renderAnnonce = ({ item }: { item: Annonce }) => (
    <View style={styles.annonceCard}>
      <View style={styles.annonceHeader}>
        <Text style={styles.gpName}>{item.user_prenom} {item.user_nom}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status === 'active' ? 'Actif' : item.status === 'pending' ? 'En attente' : 'Annul\u00e9'}
          </Text>
        </View>
      </View>

      <View style={styles.routeRow}>
        <Text style={styles.routeText}>
          {item.pays_depart} \u2192 {item.pays_arrivee}
        </Text>
        <Text style={styles.priceText}>{item.prix_kg}\u20ac/kg</Text>
      </View>

      <View style={styles.dateRow}>
        <Text style={styles.dateText}>D\u00e9part: {item.date_depart}</Text>
        <Text style={styles.dateText}>Arriv\u00e9e: {item.date_arrivee}</Text>
      </View>

      <View style={styles.actionsRow}>
        {item.status !== 'active' && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.validateBtn]}
            onPress={() => handleStatusChange(item.id, 'active')}
          >
            <Ionicons name="checkmark" size={18} color="#27AE60" />
            <Text style={styles.validateText}>Valider</Text>
          </TouchableOpacity>
        )}
        {item.status !== 'cancelled' && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.cancelBtn]}
            onPress={() => handleStatusChange(item.id, 'cancelled')}
          >
            <Ionicons name="close" size={18} color="#E74C3C" />
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={ADMIN_MENU} />
        <Text style={styles.headerTitle}>Annonces</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={annonces}
        renderItem={renderAnnonce}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadAnnonces} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={60} color="#CCC" />
            <Text style={styles.emptyText}>Aucune annonce</Text>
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
  annonceCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  annonceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  gpName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  routeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  routeText: {
    fontSize: 14,
    color: '#333',
  },
  priceText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#27AE60',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  dateText: {
    fontSize: 12,
    color: '#666',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 10,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 10,
  },
  validateBtn: {
    backgroundColor: '#E8F5E9',
  },
  validateText: {
    marginLeft: 5,
    color: '#27AE60',
    fontWeight: '500',
  },
  cancelBtn: {
    backgroundColor: '#FFEBEE',
  },
  cancelText: {
    marginLeft: 5,
    color: '#E74C3C',
    fontWeight: '500',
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
