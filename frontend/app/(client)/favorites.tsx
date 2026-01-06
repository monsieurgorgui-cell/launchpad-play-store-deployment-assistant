import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { favoritesAPI } from '../../src/services/api';

interface Favorite {
  id: string;
  prenom: string;
  nom: string;
  nom_commercial?: string;
  telephone: string;
}

const CLIENT_MENU = [
  { label: 'Annonces', icon: 'list', route: '/(client)/annonces' },
  { label: 'Favoris', icon: 'heart', route: '/(client)/favorites' },
  { label: 'Messages', icon: 'chatbubbles', route: '/(client)/messages' },
  { label: 'Notifications', icon: 'notifications', route: '/(client)/notifications' },
  { label: 'Mon Profil', icon: 'person', route: '/(client)/profile' },
];

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const loadFavorites = useCallback(async () => {
    try {
      const response = await favoritesAPI.getAll();
      setFavorites(response.data.favorites);
    } catch (error) {
      console.log('Error loading favorites:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFavorites();
  }, []);

  const handleRemoveFavorite = async (gpId: string) => {
    try {
      await favoritesAPI.remove(gpId);
      setFavorites(favorites.filter((f) => f.id !== gpId));
    } catch (error) {
      console.log('Error removing favorite:', error);
    }
  };

  const renderFavorite = ({ item }: { item: Favorite }) => (
    <View style={styles.favoriteCard}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {item.prenom[0]}{item.nom[0]}
        </Text>
      </View>
      <View style={styles.favoriteInfo}>
        <Text style={styles.favoriteName}>
          {item.prenom} {item.nom}
        </Text>
        {item.nom_commercial && (
          <Text style={styles.favoriteCommercial}>{item.nom_commercial}</Text>
        )}
        <Text style={styles.favoritePhone}>{item.telephone}</Text>
      </View>
      <View style={styles.favoriteActions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => router.push({ pathname: '/(client)/conversation', params: { userId: item.id } })}
        >
          <Ionicons name="chatbubble" size={20} color="#1E3A5F" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleRemoveFavorite(item.id)}
        >
          <Ionicons name="heart-dislike" size={20} color="#E74C3C" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={CLIENT_MENU} />
        <Text style={styles.headerTitle}>Mes Favoris</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={favorites}
        renderItem={renderFavorite}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadFavorites} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-outline" size={60} color="#CCC" />
            <Text style={styles.emptyText}>Aucun favori</Text>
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
  favoriteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1E3A5F',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  favoriteInfo: {
    flex: 1,
  },
  favoriteName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  favoriteCommercial: {
    fontSize: 13,
    color: '#27AE60',
  },
  favoritePhone: {
    fontSize: 13,
    color: '#666',
  },
  favoriteActions: {
    flexDirection: 'row',
  },
  actionBtn: {
    padding: 10,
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
