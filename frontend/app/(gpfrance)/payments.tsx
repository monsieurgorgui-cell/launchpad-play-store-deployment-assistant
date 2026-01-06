import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { paymentsAPI } from '../../src/services/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Payment {
  id: string;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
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

const PAYMENT_METHODS = [
  { id: 'wave', name: 'Wave', icon: 'phone-portrait', color: '#00BFFF' },
  { id: 'orange_money', name: 'Orange Money', icon: 'phone-portrait', color: '#FF6600' },
  { id: 'stripe', name: 'Carte bancaire', icon: 'card', color: '#6772E5' },
];

export default function PaymentsScreen() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const { user, refreshUser } = useAuth();
  const router = useRouter();

  const loadPayments = useCallback(async () => {
    try {
      const response = await paymentsAPI.getAll();
      setPayments(response.data.payments);
    } catch (error) {
      console.log('Error loading payments:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, []);

  const handlePayment = async () => {
    if (!selectedMethod) {
      Alert.alert('Erreur', 'Veuillez s\u00e9lectionner un mode de paiement');
      return;
    }

    setIsProcessing(true);
    try {
      const response = await paymentsAPI.create(selectedMethod);
      await refreshUser();
      Alert.alert(
        'Paiement r\u00e9ussi (MODE TEST)',
        `Votre paiement de 10\u20ac a \u00e9t\u00e9 accept\u00e9. Vous avez maintenant ${response.data.annonces_remaining} annonces disponibles.`
      );
      setShowPayModal(false);
      setSelectedMethod('');
      loadPayments();
    } catch (error: any) {
      Alert.alert('Erreur', error.response?.data?.detail || 'Paiement \u00e9chou\u00e9');
    } finally {
      setIsProcessing(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, 'dd MMM yyyy HH:mm', { locale: fr });
    } catch {
      return '';
    }
  };

  const getMethodName = (method: string) => {
    const m = PAYMENT_METHODS.find((pm) => pm.id === method);
    return m?.name || method;
  };

  const renderPayment = ({ item }: { item: Payment }) => (
    <View style={styles.paymentCard}>
      <View style={styles.paymentIcon}>
        <Ionicons name="checkmark-circle" size={24} color="#27AE60" />
      </View>
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentAmount}>{item.amount}\u20ac</Text>
        <Text style={styles.paymentMethod}>{getMethodName(item.payment_method)}</Text>
        <Text style={styles.paymentDate}>{formatDate(item.created_at)}</Text>
      </View>
      <View style={styles.paymentStatus}>
        <Text style={styles.statusSuccess}>Compl\u00e9t\u00e9</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={GP_MENU} />
        <Text style={styles.headerTitle}>Paiements</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Current Balance Card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Annonces disponibles</Text>
        <Text style={styles.balanceValue}>{user?.annonces_remaining || 0}</Text>
        <TouchableOpacity
          style={styles.rechargeButton}
          onPress={() => setShowPayModal(true)}
        >
          <Ionicons name="add-circle" size={20} color="#FFF" />
          <Text style={styles.rechargeText}>Recharger (10\u20ac = 17 annonces)</Text>
        </TouchableOpacity>
      </View>

      {/* Payment History */}
      <Text style={styles.sectionTitle}>Historique des paiements</Text>
      <FlatList
        data={payments}
        renderItem={renderPayment}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadPayments} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={60} color="#CCC" />
            <Text style={styles.emptyText}>Aucun paiement</Text>
          </View>
        }
      />

      {/* Payment Modal */}
      <Modal visible={showPayModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Effectuer un paiement</Text>
              <TouchableOpacity onPress={() => setShowPayModal(false)}>
                <Ionicons name="close" size={24} color="#1E3A5F" />
              </TouchableOpacity>
            </View>

            <View style={styles.testBadge}>
              <Ionicons name="flask" size={18} color="#F39C12" />
              <Text style={styles.testBadgeText}>MODE TEST - Paiement simul\u00e9</Text>
            </View>

            <Text style={styles.modalSubtitle}>Choisissez un mode de paiement</Text>

            {PAYMENT_METHODS.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.methodCard,
                  selectedMethod === method.id && styles.methodCardSelected,
                ]}
                onPress={() => setSelectedMethod(method.id)}
              >
                <View style={[styles.methodIcon, { backgroundColor: method.color + '20' }]}>
                  <Ionicons name={method.icon as any} size={24} color={method.color} />
                </View>
                <Text style={styles.methodName}>{method.name}</Text>
                {selectedMethod === method.id && (
                  <Ionicons name="checkmark-circle" size={24} color="#27AE60" />
                )}
              </TouchableOpacity>
            ))}

            <View style={styles.priceInfo}>
              <Text style={styles.priceLabel}>Montant \u00e0 payer:</Text>
              <Text style={styles.priceValue}>10\u20ac</Text>
            </View>
            <Text style={styles.priceNote}>Vous obtiendrez 17 annonces suppl\u00e9mentaires</Text>

            <TouchableOpacity
              style={[styles.payButton, !selectedMethod && styles.payButtonDisabled]}
              onPress={handlePayment}
              disabled={!selectedMethod || isProcessing}
            >
              {isProcessing ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.payButtonText}>Payer 10\u20ac</Text>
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
  balanceCard: {
    backgroundColor: '#1E3A5F',
    margin: 15,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
  },
  balanceLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  balanceValue: {
    color: '#FFF',
    fontSize: 48,
    fontWeight: 'bold',
    marginVertical: 10,
  },
  rechargeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27AE60',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 10,
  },
  rechargeText: {
    color: '#FFF',
    fontWeight: 'bold',
    marginLeft: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginHorizontal: 15,
    marginBottom: 10,
  },
  listContent: {
    padding: 15,
    paddingTop: 0,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
  },
  paymentIcon: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  paymentMethod: {
    fontSize: 13,
    color: '#666',
  },
  paymentDate: {
    fontSize: 12,
    color: '#999',
  },
  paymentStatus: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
  },
  statusSuccess: {
    color: '#27AE60',
    fontSize: 12,
    fontWeight: '600',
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
  testBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 15,
  },
  testBadgeText: {
    marginLeft: 8,
    color: '#F39C12',
    fontWeight: '600',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  methodCardSelected: {
    borderColor: '#27AE60',
    backgroundColor: '#E8F5E9',
  },
  methodIcon: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  methodName: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  priceInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  priceLabel: {
    fontSize: 16,
    color: '#666',
  },
  priceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  priceNote: {
    fontSize: 12,
    color: '#27AE60',
    textAlign: 'right',
    marginBottom: 15,
  },
  payButton: {
    backgroundColor: '#27AE60',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 10,
  },
  payButtonDisabled: {
    backgroundColor: '#CCC',
  },
  payButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
