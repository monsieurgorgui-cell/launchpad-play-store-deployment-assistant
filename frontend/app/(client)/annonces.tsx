import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Modal,
  ScrollView,
  Linking,
  Alert,
  Share,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { annoncesAPI, favoritesAPI, signalementsAPI } from '../../src/services/api';
import { ALL_COUNTRIES } from '../../src/constants/countries';

const { width } = Dimensions.get('window');
const CARD_COLORS = ['#E8F5E9', '#E3F2FD', '#FFF3E0', '#F3E5F5', '#FFEBEE', '#E0F7FA', '#FFF8E1'];

interface Annonce {
  id: string;
  user_id: string;
  user_prenom: string;
  user_nom: string;
  user_nom_commercial?: string;
  user_telephone: string;
  prix_kg: number;
  date_depart: string;
  pays_depart: string;
  ville_depart: string;
  date_arrivee: string;
  pays_arrivee: string;
  ville_arrivee: string;
  views_count: number;
}

const CLIENT_MENU = [
  { label: 'Annonces', icon: 'list', route: '/(client)/annonces' },
  { label: 'Favoris', icon: 'heart', route: '/(client)/favorites' },
  { label: 'Messages', icon: 'chatbubbles', route: '/(client)/messages' },
  { label: 'Notifications', icon: 'notifications', route: '/(client)/notifications' },
  { label: 'Mon Profil', icon: 'person', route: '/(client)/profile' },
];

export default function AnnoncesScreen() {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [filteredAnnonces, setFilteredAnnonces] = useState<Annonce[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    pays_depart: '',
    pays_arrivee: '',
    date_depart: '',
  });
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportUserId, setReportUserId] = useState('');
  const [reportReason, setReportReason] = useState('');

  const { user } = useAuth();
  const router = useRouter();

  const loadAnnonces = useCallback(async () => {
    try {
      const response = await annoncesAPI.getAll();
      setAnnonces(response.data.annonces);
      setFilteredAnnonces(response.data.annonces);
    } catch (error) {
      console.log('Error loading annonces:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadFavorites = useCallback(async () => {
    try {
      const response = await favoritesAPI.getAll();
      setFavorites(response.data.favorites.map((f: any) => f.id));
    } catch (error) {
      console.log('Error loading favorites:', error);
    }
  }, []);

  useEffect(() => {
    loadAnnonces();
    loadFavorites();
  }, []);

  const applyFilters = () => {
    let result = [...annonces];
    if (filters.pays_depart) {
      result = result.filter((a) => a.pays_depart === filters.pays_depart);
    }
    if (filters.pays_arrivee) {
      result = result.filter((a) => a.pays_arrivee === filters.pays_arrivee);
    }
    if (filters.date_depart) {
      result = result.filter((a) => a.date_depart >= filters.date_depart);
    }
    setFilteredAnnonces(result);
    setShowFilters(false);
  };

  const resetFilters = () => {
    setFilters({ pays_depart: '', pays_arrivee: '', date_depart: '' });
    setFilteredAnnonces(annonces);
    setShowFilters(false);
  };

  const toggleFavorite = async (gpId: string) => {
    try {
      if (favorites.includes(gpId)) {
        await favoritesAPI.remove(gpId);
        setFavorites(favorites.filter((id) => id !== gpId));
      } else {
        await favoritesAPI.add(gpId);
        setFavorites([...favorites, gpId]);
      }
    } catch (error) {
      console.log('Error toggling favorite:', error);
    }
  };

  const handleWhatsApp = (phone: string) => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    Linking.openURL(`whatsapp://send?phone=${cleanPhone}`);
  };

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const handleShare = async (annonce: Annonce) => {
    try {
      await Share.share({
        message: `GP France-Sénégal: ${annonce.pays_depart} \u2192 ${annonce.pays_arrivee}\nDépart: ${annonce.date_depart}\nPrix: ${annonce.prix_kg}\u20ac/kg\nContact: ${annonce.user_prenom} ${annonce.user_nom} - ${annonce.user_telephone}`,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  const handleMessage = (userId: string) => {
    router.push({ pathname: '/(client)/conversation', params: { userId } });
  };

  const handleReport = async () => {
    if (!reportReason.trim()) {
      Alert.alert('Erreur', 'Veuillez indiquer la raison du signalement');
      return;
    }
    try {
      await signalementsAPI.create(reportUserId, reportReason);
      Alert.alert('Succès', 'Signalement envoyé');
      setShowReportModal(false);
      setReportReason('');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'envoyer le signalement');
    }
  };

  const getFlag = (country: string) => {
    if (country === 'Sénégal') return '\ud83c\uddf8\ud83c\uddf3';
    if (country === 'France') return '\ud83c\uddeb\ud83c\uddf7';
    if (country === 'Belgique') return '\ud83c\udde7\ud83c\uddea';
    if (country === 'Allemagne') return '\ud83c\udde9\ud83c\uddea';
    if (country === 'Espagne') return '\ud83c\uddea\ud83c\uddf8';
    if (country === 'Italie') return '\ud83c\uddee\ud83c\uddf9';
    if (country === 'Royaume-Uni') return '\ud83c\uddec\ud83c\udde7';
    if (country === 'Pays-Bas') return '\ud83c\uddf3\ud83c\uddf1';
    if (country === 'Suisse') return '\ud83c\udde8\ud83c\udded';
    if (country === 'Portugal') return '\ud83c\uddf5\ud83c\uddf9';
    return '\ud83c\udf0d';
  };

  const renderAnnonce = ({ item, index }: { item: Annonce; index: number }) => (
    <View style={[styles.annonceCard, { backgroundColor: CARD_COLORS[index % CARD_COLORS.length] }]}>
      <View style={styles.annonceHeader}>
        <View style={styles.priceTag}>
          <Text style={styles.priceText}>{item.prix_kg}\u20ac/kg</Text>
        </View>
        <TouchableOpacity onPress={() => toggleFavorite(item.user_id)}>
          <Ionicons
            name={favorites.includes(item.user_id) ? 'heart' : 'heart-outline'}
            size={24}
            color={favorites.includes(item.user_id) ? '#E74C3C' : '#666'}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.routeContainer}>
        <View style={styles.routePoint}>
          <Ionicons name="airplane-outline" size={20} color="#1E3A5F" style={{ transform: [{ rotate: '45deg' }] }} />
          <Text style={styles.routeFlag}>{getFlag(item.pays_depart)}</Text>
          <View>
            <Text style={styles.routeDate}>{item.date_depart}</Text>
            <Text style={styles.routeLocation}>{item.ville_depart}, {item.pays_depart}</Text>
          </View>
        </View>
        <Ionicons name="arrow-forward" size={20} color="#27AE60" style={styles.arrowIcon} />
        <View style={styles.routePoint}>
          <Ionicons name="airplane" size={20} color="#27AE60" style={{ transform: [{ rotate: '45deg' }] }} />
          <Text style={styles.routeFlag}>{getFlag(item.pays_arrivee)}</Text>
          <View>
            <Text style={styles.routeDate}>{item.date_arrivee}</Text>
            <Text style={styles.routeLocation}>{item.ville_arrivee}, {item.pays_arrivee}</Text>
          </View>
        </View>
      </View>

      <View style={styles.gpInfo}>
        <Text style={styles.gpName}>
          {item.user_prenom} {item.user_nom}
          {item.user_nom_commercial && ` (${item.user_nom_commercial})`}
        </Text>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={styles.actionButton} onPress={() => handleWhatsApp(item.user_telephone)}>
          <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => handleMessage(item.user_id)}>
          <Ionicons name="chatbubble" size={20} color="#1E3A5F" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => handleCall(item.user_telephone)}>
          <Ionicons name="call" size={20} color="#27AE60" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => handleShare(item)}>
          <Ionicons name="share-social" size={20} color="#3498DB" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            setReportUserId(item.user_id);
            setShowReportModal(true);
          }}
        >
          <Ionicons name="flag" size={20} color="#E74C3C" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={CLIENT_MENU} />
        <Text style={styles.headerTitle}>Annonces GP</Text>
        <TouchableOpacity onPress={() => setShowFilters(true)}>
          <Ionicons name="filter" size={24} color="#1E3A5F" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredAnnonces}
        renderItem={renderAnnonce}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadAnnonces} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="airplane-outline" size={60} color="#CCC" />
            <Text style={styles.emptyText}>Aucune annonce disponible</Text>
          </View>
        }
      />

      {/* Filter Modal */}
      <Modal visible={showFilters} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filtrer les annonces</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={24} color="#1E3A5F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.filterForm}>
              <Text style={styles.filterLabel}>Pays de départ</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipContainer}>
                <TouchableOpacity
                  style={[styles.chip, !filters.pays_depart && styles.chipSelected]}
                  onPress={() => setFilters({ ...filters, pays_depart: '' })}
                >
                  <Text style={[styles.chipText, !filters.pays_depart && styles.chipTextSelected]}>Tous</Text>
                </TouchableOpacity>
                {ALL_COUNTRIES.map((country) => (
                  <TouchableOpacity
                    key={country}
                    style={[styles.chip, filters.pays_depart === country && styles.chipSelected]}
                    onPress={() => setFilters({ ...filters, pays_depart: country })}
                  >
                    <Text style={[styles.chipText, filters.pays_depart === country && styles.chipTextSelected]}>
                      {getFlag(country)} {country}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.filterLabel}>Pays d'arrivée</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipContainer}>
                <TouchableOpacity
                  style={[styles.chip, !filters.pays_arrivee && styles.chipSelected]}
                  onPress={() => setFilters({ ...filters, pays_arrivee: '' })}
                >
                  <Text style={[styles.chipText, !filters.pays_arrivee && styles.chipTextSelected]}>Tous</Text>
                </TouchableOpacity>
                {ALL_COUNTRIES.map((country) => (
                  <TouchableOpacity
                    key={country}
                    style={[styles.chip, filters.pays_arrivee === country && styles.chipSelected]}
                    onPress={() => setFilters({ ...filters, pays_arrivee: country })}
                  >
                    <Text style={[styles.chipText, filters.pays_arrivee === country && styles.chipTextSelected]}>
                      {getFlag(country)} {country}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.filterLabel}>Date de départ (\u00e0 partir de)</Text>
              <TextInput
                style={styles.filterInput}
                placeholder="AAAA-MM-JJ"
                value={filters.date_depart}
                onChangeText={(text) => setFilters({ ...filters, date_depart: text })}
              />
            </ScrollView>

            <View style={styles.filterButtons}>
              <TouchableOpacity style={styles.resetButton} onPress={resetFilters}>
                <Text style={styles.resetButtonText}>Réinitialiser</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={applyFilters}>
                <Text style={styles.applyButtonText}>Appliquer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Report Modal */}
      <Modal visible={showReportModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Signaler un utilisateur</Text>
            <TextInput
              style={[styles.filterInput, { height: 100, textAlignVertical: 'top' }]}
              placeholder="Raison du signalement..."
              value={reportReason}
              onChangeText={setReportReason}
              multiline
            />
            <View style={styles.filterButtons}>
              <TouchableOpacity
                style={styles.resetButton}
                onPress={() => setShowReportModal(false)}
              >
                <Text style={styles.resetButtonText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.applyButton} onPress={handleReport}>
                <Text style={styles.applyButtonText}>Envoyer</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          L'application n'est pas responsable des dommages ou pertes de colis.
          Contact: polytekit@gmail.com
        </Text>
      </View>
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
    padding: 10,
  },
  annonceCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  annonceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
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
  routeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  routePoint: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  routeFlag: {
    fontSize: 20,
    marginHorizontal: 5,
  },
  routeDate: {
    fontSize: 12,
    color: '#666',
  },
  routeLocation: {
    fontSize: 13,
    color: '#333',
    fontWeight: '500',
  },
  arrowIcon: {
    marginHorizontal: 5,
  },
  gpInfo: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    paddingTop: 8,
    marginBottom: 8,
  },
  gpName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E3A5F',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 20,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  filterForm: {
    maxHeight: 400,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
    marginTop: 15,
  },
  chipContainer: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 10,
  },
  chipSelected: {
    backgroundColor: '#1E3A5F',
  },
  chipText: {
    fontSize: 13,
    color: '#333',
  },
  chipTextSelected: {
    color: '#FFF',
  },
  filterInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filterButtons: {
    flexDirection: 'row',
    marginTop: 20,
  },
  resetButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    borderRadius: 10,
    marginRight: 10,
  },
  resetButtonText: {
    color: '#666',
    fontWeight: 'bold',
  },
  applyButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#27AE60',
    borderRadius: 10,
  },
  applyButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  disclaimer: {
    backgroundColor: '#FFF',
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  disclaimerText: {
    fontSize: 10,
    color: '#999',
    textAlign: 'center',
  },
});
