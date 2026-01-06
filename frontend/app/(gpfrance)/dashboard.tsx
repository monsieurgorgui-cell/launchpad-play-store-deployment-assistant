import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { annoncesAPI, notificationsAPI, adminAPI } from '../../src/services/api';

const GP_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(gpfrance)/dashboard' },
  { label: 'Cr\u00e9er une annonce', icon: 'add-circle', route: '/(gpfrance)/create-annonce' },
  { label: 'Mes annonces', icon: 'list', route: '/(gpfrance)/my-annonces' },
  { label: 'Messages', icon: 'chatbubbles', route: '/(gpfrance)/messages' },
  { label: 'Paiements', icon: 'card', route: '/(gpfrance)/payments' },
  { label: 'Notifications', icon: 'notifications', route: '/(gpfrance)/notifications' },
  { label: 'Mon Profil', icon: 'person', route: '/(gpfrance)/profile' },
];

export default function GPDashboard() {
  const [stats, setStats] = useState({
    annonces_count: 0,
    annonces_remaining: 0,
    total_views: 0,
  });
  const [showPromo, setShowPromo] = useState(false);
  const [promos, setPromos] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  const { user, refreshUser } = useAuth();
  const router = useRouter();

  const loadData = useCallback(async () => {
    try {
      await refreshUser();
      
      const annoncesRes = await annoncesAPI.getMine();
      const totalViews = annoncesRes.data.annonces.reduce(
        (acc: number, a: any) => acc + (a.views_count || 0),
        0
      );

      setStats({
        annonces_count: user?.annonces_remaining || 0,
        annonces_remaining: user?.annonces_remaining || 0,
        total_views: totalViews,
      });

      const notifsRes = await notificationsAPI.getAll();
      setUnreadNotifs(notifsRes.data.notifications.filter((n: any) => !n.is_read).length);

      // Load promos
      try {
        const promosRes = await adminAPI.getPromotions();
        setPromos(promosRes.data.promotions);
        if (promosRes.data.promotions.length > 0) {
          setShowPromo(true);
        }
      } catch (e) {
        console.log('No promos');
      }
    } catch (error) {
      console.log('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, refreshUser]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (user) {
      setStats((prev) => ({
        ...prev,
        annonces_remaining: user.annonces_remaining || 0,
      }));
    }
  }, [user]);

  const handleCreateAnnonce = () => {
    if ((user?.annonces_remaining || 0) <= 0) {
      Alert.alert(
        'Annonces \u00e9puis\u00e9es',
        'Vous devez effectuer un paiement pour publier plus d\'annonces.',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Payer', onPress: () => router.push('/(gpfrance)/payments') },
        ]
      );
      return;
    }
    router.push('/(gpfrance)/create-annonce');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={GP_MENU} />
        <Text style={styles.headerTitle}>GP France</Text>
        <TouchableOpacity
          style={styles.notifButton}
          onPress={() => router.push('/(gpfrance)/notifications')}
        >
          <Ionicons name="notifications" size={24} color="#1E3A5F" />
          {unreadNotifs > 0 && (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>{unreadNotifs}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadData} />}
      >
        <Text style={styles.welcomeText}>
          Bonjour, {user?.prenom} ! \ud83d\udc4b
        </Text>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: '#E8F5E9' }]}>
            <Ionicons name="document-text" size={30} color="#27AE60" />
            <Text style={styles.statNumber}>{user?.annonces_remaining || 0}</Text>
            <Text style={styles.statLabel}>Annonces restantes</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#E3F2FD' }]}>
            <Ionicons name="eye" size={30} color="#3498DB" />
            <Text style={styles.statNumber}>{stats.total_views}</Text>
            <Text style={styles.statLabel}>Vues totales</Text>
          </View>
        </View>

        {/* Warning if low annonces */}
        {(user?.annonces_remaining || 0) <= 5 && (user?.annonces_remaining || 0) > 0 && (
          <View style={styles.warningCard}>
            <Ionicons name="warning" size={24} color="#F39C12" />
            <Text style={styles.warningText}>
              Il vous reste {user?.annonces_remaining} annonces. Pensez \u00e0 recharger !
            </Text>
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Actions rapides</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity style={styles.actionCard} onPress={handleCreateAnnonce}>
            <View style={[styles.actionIcon, { backgroundColor: '#27AE6020' }]}>
              <Ionicons name="add-circle" size={30} color="#27AE60" />
            </View>
            <Text style={styles.actionText}>Nouvelle annonce</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(gpfrance)/my-annonces')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#3498DB20' }]}>
              <Ionicons name="list" size={30} color="#3498DB" />
            </View>
            <Text style={styles.actionText}>Mes annonces</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(gpfrance)/messages')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#9B59B620' }]}>
              <Ionicons name="chatbubbles" size={30} color="#9B59B6" />
            </View>
            <Text style={styles.actionText}>Messages</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push('/(gpfrance)/payments')}
          >
            <View style={[styles.actionIcon, { backgroundColor: '#E74C3C20' }]}>
              <Ionicons name="card" size={30} color="#E74C3C" />
            </View>
            <Text style={styles.actionText}>Paiements</Text>
          </TouchableOpacity>
        </View>

        {/* Warning message */}
        <View style={styles.disclaimerCard}>
          <Ionicons name="information-circle" size={24} color="#3498DB" />
          <Text style={styles.disclaimerText}>
            Attention: V\u00e9rifiez bien le contenu des colis avant transport. L'application
            n'est pas responsable des dommages ou pertes. Contact: polytekit@gmail.com
          </Text>
        </View>
      </ScrollView>

      {/* Promo Modal */}
      <Modal visible={showPromo && promos.length > 0} transparent animationType="fade">
        <View style={styles.promoOverlay}>
          <View style={styles.promoCard}>
            <TouchableOpacity
              style={styles.promoClose}
              onPress={() => setShowPromo(false)}
            >
              <Ionicons name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Ionicons name="megaphone" size={40} color="#27AE60" />
            <Text style={styles.promoTitle}>{promos[0]?.title}</Text>
            <Text style={styles.promoMessage}>{promos[0]?.message}</Text>
            <TouchableOpacity
              style={styles.promoButton}
              onPress={() => setShowPromo(false)}
            >
              <Text style={styles.promoButtonText}>Compris !</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  notifButton: {
    position: 'relative',
    padding: 5,
  },
  notifBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#E74C3C',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notifBadgeText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: 'bold',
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
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 10,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  warningText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#E67E22',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 15,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
    marginBottom: 15,
  },
  actionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  actionText: {
    fontSize: 14,
    color: '#1E3A5F',
    fontWeight: '500',
    textAlign: 'center',
  },
  disclaimerCard: {
    flexDirection: 'row',
    backgroundColor: '#E3F2FD',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  disclaimerText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 12,
    color: '#1E3A5F',
    lineHeight: 18,
  },
  promoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  promoCard: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '100%',
  },
  promoClose: {
    position: 'absolute',
    top: 15,
    right: 15,
  },
  promoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 15,
    marginBottom: 10,
    textAlign: 'center',
  },
  promoMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  promoButton: {
    backgroundColor: '#27AE60',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 30,
  },
  promoButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
