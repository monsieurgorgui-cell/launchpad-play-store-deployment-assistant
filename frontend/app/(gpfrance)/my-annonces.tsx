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
import { useRouter } from 'expo-router';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { annoncesAPI } from '../../src/services/api';

interface Annonce {
  id: string;
  prix_kg: number;
  date_depart: string;
  pays_depart: string;
  ville_depart: string;
  date_arrivee: string;
  pays_arrivee: string;
  ville_arrivee: string;
  views_count: number;
  status: string;
}

const GP_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(gpfrance)/dashboard' },
  { label: 'Cr\u00e9er une annonce', icon: 'add-circle', route: '/(gpfrance)/create-annonce' },
  { label: 'Mes annonces', icon: 'list', route: '/(gpfrance)/my-annonces' },
  { label: 'Messages', icon: 'chatbubbles', route: '/(gpfrance)/messages' },
  { label: 'Paiements', icon: 'card', route: '/(gpfrance)/payments' },
  { label: 'Notifications', icon: 'notifications', route: '/(gpfrance)/notifications' },
  { label: 'Mon Profil', icon: 'person', route: '/(gpfrance)/profile' },
];

export default function MyAnnoncesScreen() {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const loadAnnonces = useCallback(async () => {
    try {
      const response = await annoncesAPI.getMine();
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

  const handleDelete = async (id: string) => {
    Alert.alert(
      'Supprimer',
      '\u00cates-vous s\u00fbr de vouloir supprimer cette annonce ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await annoncesAPI.delete(id);
              setAnnonces(annonces.filter((a) => a.id !== id));
              Alert.alert('Succ\u00e8s', 'Annonce supprim\u00e9e');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer l\'annonce');
            }
          },
        },
      ]
    );
  };

  const getFlag = (country: string) => {
    if (country === 'S\u00e9n\u00e9gal') return '\ud83c\uddf8\ud83c\uddf3';
    if (country === 'France') return '\ud83c\uddeb\ud83c\uddf7';
    return '\ud83c\udf0d';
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
        <View style={styles.priceTag}>
          <Text style={styles.priceText}>{item.prix_kg}\u20ac/kg</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + '20' }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status === 'active' ? 'Actif' : item.status === 'pending' ? 'En attente' : 'Annul\u00e9'}
          </Text>
        </View>
      </View>

      <View style={styles.routeContainer}>
        <View style={styles.routePoint}>
          <Text style={styles.routeFlag}>{getFlag(item.pays_depart)}</Text>
          <View>
            <Text style={styles.routeDate}>{item.date_depart}</Text>
            <Text style={styles.routeLocation}>{item.ville_depart}</Text>
          </View>
        </View>
        <Ionicons name="arrow-forward" size={20} color="#27AE60" />
        <View style={styles.routePoint}>
          <Text style={styles.routeFlag}>{getFlag(item.pays_arrivee)}</Text>
          <View>
            <Text style={styles.routeDate}>{item.date_arrivee}</Text>
            <Text style={styles.routeLocation}>{item.ville_arrivee}</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Ionicons name="eye" size={16} color="#666" />
          <Text style={styles.statText}>{item.views_count} vues</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDelete(item.id)}>
          <Ionicons name="trash" size={18} color="#E74C3C" />
          <Text style={styles.deleteBtnText}>Supprimer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={GP_MENU} />
        <Text style={styles.headerTitle}>Mes Annonces</Text>
        <TouchableOpacity onPress={() => router.push('/(gpfrance)/create-annonce')}>
          <Ionicons name="add-circle" size={28} color="#27AE60" />
        </TouchableOpacity>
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
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => router.push('/(gpfrance)/create-annonce')}
            >
              <Text style={styles.createButtonText}>Cr\u00e9er une annonce</Text>
            </TouchableOpacity>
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
    marginBottom: 15,
  },
  annonceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  priceTag: {
    backgroundColor: '#1E3A5F',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
  },
  priceText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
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
  routeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  routeFlag: {
    fontSize: 24,
    marginRight: 10,
  },
  routeDate: {
    fontSize: 12,
    color: '#666',
  },
  routeLocation: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 10,
    marginBottom: 10,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    marginLeft: 5,
    fontSize: 13,
    color: '#666',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  deleteBtn: {
    backgroundColor: '#FFEBEE',
  },
  deleteBtnText: {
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
    marginBottom: 20,
  },
  createButton: {
    backgroundColor: '#27AE60',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  createButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
});
