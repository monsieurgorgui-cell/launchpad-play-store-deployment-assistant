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
import { paymentsAPI } from '../../src/services/api';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface Payment {
  id: string;
  user_id: string;
  amount: number;
  payment_method: string;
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

export default function AdminPaymentsScreen() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const loadPayments = useCallback(async () => {
    try {
      const response = await paymentsAPI.getAll();
      setPayments(response.data.payments);
      const total = response.data.payments.reduce((acc: number, p: Payment) => acc + p.amount, 0);
      setTotalRevenue(total);
    } catch (error) {
      console.log('Error loading payments:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, []);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, 'dd MMM yyyy HH:mm', { locale: fr });
    } catch {
      return '';
    }
  };

  const getMethodLabel = (method: string) => {
    switch (method) {
      case 'wave':
        return 'Wave';
      case 'orange_money':
        return 'Orange Money';
      case 'stripe':
        return 'Carte bancaire';
      default:
        return method;
    }
  };

  const renderPayment = ({ item }: { item: Payment }) => (
    <View style={styles.paymentCard}>
      <View style={styles.paymentIcon}>
        <Ionicons name="checkmark-circle" size={24} color="#27AE60" />
      </View>
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentAmount}>{item.amount}\u20ac</Text>
        <Text style={styles.paymentMethod}>{getMethodLabel(item.payment_method)}</Text>
        <Text style={styles.paymentDate}>{formatDate(item.created_at)}</Text>
      </View>
      <View style={styles.statusBadge}>
        <Text style={styles.statusText}>Compl\u00e9t\u00e9</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={ADMIN_MENU} />
        <Text style={styles.headerTitle}>Paiements</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Revenue Summary */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Revenus totaux</Text>
        <Text style={styles.summaryValue}>{totalRevenue}\u20ac</Text>
        <Text style={styles.summaryNote}>{payments.length} paiements (MODE TEST)</Text>
      </View>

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
  summaryCard: {
    backgroundColor: '#1E3A5F',
    margin: 15,
    borderRadius: 15,
    padding: 20,
    alignItems: 'center',
  },
  summaryLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
  },
  summaryValue: {
    color: '#FFF',
    fontSize: 42,
    fontWeight: 'bold',
    marginVertical: 5,
  },
  summaryNote: {
    color: '#F39C12',
    fontSize: 12,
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
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
  },
  statusText: {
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
});
