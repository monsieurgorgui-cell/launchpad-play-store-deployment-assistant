import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { adminAPI } from '../../src/services/api';
import { ALL_COUNTRIES } from '../../src/constants/countries';

interface User {
  id: string;
  email: string;
  prenom: string;
  nom: string;
  role: string;
  telephone: string;
  is_active: boolean;
  annonces_count: number;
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

const ROLES = [
  { id: 'admin', label: 'Administrateur' },
  { id: 'superviseur', label: 'Superviseur' },
  { id: 'gpfrance', label: 'GP France' },
  { id: 'client', label: 'Client' },
];

export default function UsersScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    prenom: '',
    nom: '',
    telephone: '',
    pays_residence: 'France',
    adresse: '',
    role: 'client',
    nom_commercial: '',
  });

  const router = useRouter();

  const loadUsers = useCallback(async () => {
    try {
      const response = await adminAPI.getUsers();
      setUsers(response.data.users);
      setFilteredUsers(response.data.users);
    } catch (error) {
      console.log('Error loading users:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (selectedRole) {
      setFilteredUsers(users.filter((u) => u.role === selectedRole));
    } else {
      setFilteredUsers(users);
    }
  }, [selectedRole, users]);

  const handleToggleActive = async (userId: string) => {
    try {
      await adminAPI.toggleUserActive(userId);
      loadUsers();
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de modifier le statut');
    }
  };

  const handleCreateUser = async () => {
    if (!newUser.email || !newUser.password || !newUser.prenom || !newUser.nom) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }

    setIsCreating(true);
    try {
      await adminAPI.createUser(newUser);
      Alert.alert('Succ\u00e8s', 'Utilisateur cr\u00e9\u00e9 avec succ\u00e8s');
      setShowCreateModal(false);
      setNewUser({
        email: '',
        password: '',
        prenom: '',
        nom: '',
        telephone: '',
        pays_residence: 'France',
        adresse: '',
        role: 'client',
        nom_commercial: '',
      });
      loadUsers();
    } catch (error: any) {
      Alert.alert('Erreur', error.response?.data?.detail || 'Impossible de cr\u00e9er l\'utilisateur');
    } finally {
      setIsCreating(false);
    }
  };

  const getRoleLabel = (role: string) => {
    const r = ROLES.find((ro) => ro.id === role);
    return r?.label || role;
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin':
        return '#E74C3C';
      case 'superviseur':
        return '#9B59B6';
      case 'gpfrance':
        return '#27AE60';
      default:
        return '#3498DB';
    }
  };

  const renderUser = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      <View style={styles.userInfo}>
        <View style={[styles.avatar, { backgroundColor: getRoleColor(item.role) }]}>
          <Text style={styles.avatarText}>
            {item.prenom[0]}{item.nom[0]}
          </Text>
        </View>
        <View style={styles.userDetails}>
          <Text style={styles.userName}>{item.prenom} {item.nom}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
          <View style={[styles.roleBadge, { backgroundColor: getRoleColor(item.role) + '20' }]}>
            <Text style={[styles.roleText, { color: getRoleColor(item.role) }]}>
              {getRoleLabel(item.role)}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.userActions}>
        <TouchableOpacity
          style={[styles.statusBtn, item.is_active ? styles.activeBtn : styles.inactiveBtn]}
          onPress={() => handleToggleActive(item.id)}
        >
          <Ionicons
            name={item.is_active ? 'checkmark-circle' : 'close-circle'}
            size={20}
            color={item.is_active ? '#27AE60' : '#E74C3C'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={ADMIN_MENU} />
        <Text style={styles.headerTitle}>Utilisateurs</Text>
        <TouchableOpacity onPress={() => setShowCreateModal(true)}>
          <Ionicons name="add-circle" size={28} color="#27AE60" />
        </TouchableOpacity>
      </View>

      {/* Role Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, !selectedRole && styles.filterChipActive]}
          onPress={() => setSelectedRole('')}
        >
          <Text style={[styles.filterChipText, !selectedRole && styles.filterChipTextActive]}>Tous</Text>
        </TouchableOpacity>
        {ROLES.map((role) => (
          <TouchableOpacity
            key={role.id}
            style={[styles.filterChip, selectedRole === role.id && styles.filterChipActive]}
            onPress={() => setSelectedRole(role.id)}
          >
            <Text style={[styles.filterChipText, selectedRole === role.id && styles.filterChipTextActive]}>
              {role.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <FlatList
        data={filteredUsers}
        renderItem={renderUser}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadUsers} />
        }
      />

      {/* Create User Modal */}
      <Modal visible={showCreateModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cr\u00e9er un utilisateur</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color="#1E3A5F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm}>
              <Text style={styles.inputLabel}>R\u00f4le *</Text>
              <View style={styles.roleSelector}>
                {ROLES.map((role) => (
                  <TouchableOpacity
                    key={role.id}
                    style={[styles.roleOption, newUser.role === role.id && styles.roleOptionSelected]}
                    onPress={() => setNewUser({ ...newUser, role: role.id })}
                  >
                    <Text style={[styles.roleOptionText, newUser.role === role.id && styles.roleOptionTextSelected]}>
                      {role.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Pr\u00e9nom *</Text>
              <TextInput
                style={styles.input}
                value={newUser.prenom}
                onChangeText={(text) => setNewUser({ ...newUser, prenom: text })}
              />

              <Text style={styles.inputLabel}>Nom *</Text>
              <TextInput
                style={styles.input}
                value={newUser.nom}
                onChangeText={(text) => setNewUser({ ...newUser, nom: text })}
              />

              <Text style={styles.inputLabel}>Email *</Text>
              <TextInput
                style={styles.input}
                value={newUser.email}
                onChangeText={(text) => setNewUser({ ...newUser, email: text })}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Mot de passe *</Text>
              <TextInput
                style={styles.input}
                value={newUser.password}
                onChangeText={(text) => setNewUser({ ...newUser, password: text })}
                secureTextEntry
              />

              <Text style={styles.inputLabel}>T\u00e9l\u00e9phone</Text>
              <TextInput
                style={styles.input}
                value={newUser.telephone}
                onChangeText={(text) => setNewUser({ ...newUser, telephone: text })}
                keyboardType="phone-pad"
              />

              <Text style={styles.inputLabel}>Adresse</Text>
              <TextInput
                style={styles.input}
                value={newUser.adresse}
                onChangeText={(text) => setNewUser({ ...newUser, adresse: text })}
              />

              {newUser.role === 'gpfrance' && (
                <>
                  <Text style={styles.inputLabel}>Nom commercial</Text>
                  <TextInput
                    style={styles.input}
                    value={newUser.nom_commercial}
                    onChangeText={(text) => setNewUser({ ...newUser, nom_commercial: text })}
                  />
                </>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.createButton}
              onPress={handleCreateUser}
              disabled={isCreating}
            >
              {isCreating ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.createButtonText}>Cr\u00e9er</Text>
              )}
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
  filterRow: {
    backgroundColor: '#FFF',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 10,
  },
  filterChipActive: {
    backgroundColor: '#1E3A5F',
  },
  filterChipText: {
    fontSize: 13,
    color: '#666',
  },
  filterChipTextActive: {
    color: '#FFF',
  },
  listContent: {
    padding: 15,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  userEmail: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  userActions: {
    flexDirection: 'row',
  },
  statusBtn: {
    padding: 8,
  },
  activeBtn: {},
  inactiveBtn: {},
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
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  modalForm: {
    maxHeight: 400,
  },
  inputLabel: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  roleSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  roleOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 10,
    marginBottom: 10,
  },
  roleOptionSelected: {
    backgroundColor: '#1E3A5F',
  },
  roleOptionText: {
    fontSize: 13,
    color: '#666',
  },
  roleOptionTextSelected: {
    color: '#FFF',
  },
  createButton: {
    backgroundColor: '#27AE60',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 15,
  },
  createButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
