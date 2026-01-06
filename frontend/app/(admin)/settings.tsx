import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HamburgerMenu } from '../../src/components/HamburgerMenu';
import { adminAPI } from '../../src/services/api';

const ADMIN_MENU = [
  { label: 'Tableau de bord', icon: 'grid', route: '/(admin)/dashboard' },
  { label: 'Utilisateurs', icon: 'people', route: '/(admin)/users' },
  { label: 'Annonces', icon: 'list', route: '/(admin)/annonces' },
  { label: 'Paiements', icon: 'card', route: '/(admin)/payments' },
  { label: 'Signalements', icon: 'flag', route: '/(admin)/signalements' },
  { label: 'Promotions', icon: 'megaphone', route: '/(admin)/promotions' },
  { label: 'Param\u00e8tres', icon: 'settings', route: '/(admin)/settings' },
];

export default function SettingsScreen() {
  const [settings, setSettings] = useState({
    wave_api_key: '',
    orange_money_api_key: '',
    stripe_api_key: '',
    payment_amount: 10,
    free_annonces_count: 3,
    annonces_per_payment: 17,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const response = await adminAPI.getSettings();
      setSettings({
        wave_api_key: response.data.wave_api_key || '',
        orange_money_api_key: response.data.orange_money_api_key || '',
        stripe_api_key: response.data.stripe_api_key || '',
        payment_amount: response.data.payment_amount || 10,
        free_annonces_count: response.data.free_annonces_count || 3,
        annonces_per_payment: response.data.annonces_per_payment || 17,
      });
    } catch (error) {
      console.log('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await adminAPI.updateSettings(settings);
      Alert.alert('Succ\u00e8s', 'Param\u00e8tres sauvegard\u00e9s');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder les param\u00e8tres');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1E3A5F" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <HamburgerMenu menuItems={ADMIN_MENU} />
        <Text style={styles.headerTitle}>Param\u00e8tres</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.content}>
        {/* Payment Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Configuration des paiements</Text>
          
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Montant du paiement (\u20ac)</Text>
            <TextInput
              style={styles.input}
              value={String(settings.payment_amount)}
              onChangeText={(text) => setSettings({ ...settings, payment_amount: Number(text) || 0 })}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Annonces gratuites (nouveau compte)</Text>
            <TextInput
              style={styles.input}
              value={String(settings.free_annonces_count)}
              onChangeText={(text) => setSettings({ ...settings, free_annonces_count: Number(text) || 0 })}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Annonces par paiement</Text>
            <TextInput
              style={styles.input}
              value={String(settings.annonces_per_payment)}
              onChangeText={(text) => setSettings({ ...settings, annonces_per_payment: Number(text) || 0 })}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* API Keys */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cl\u00e9s API (Production)</Text>
          <View style={styles.testBadge}>
            <Ionicons name="flask" size={16} color="#F39C12" />
            <Text style={styles.testBadgeText}>Mode test actif - Paiements simul\u00e9s</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Wave API Key</Text>
            <TextInput
              style={styles.input}
              value={settings.wave_api_key}
              onChangeText={(text) => setSettings({ ...settings, wave_api_key: text })}
              placeholder="Entrez la cl\u00e9 API Wave"
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Orange Money API Key</Text>
            <TextInput
              style={styles.input}
              value={settings.orange_money_api_key}
              onChangeText={(text) => setSettings({ ...settings, orange_money_api_key: text })}
              placeholder="Entrez la cl\u00e9 API Orange Money"
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Stripe API Key</Text>
            <TextInput
              style={styles.input}
              value={settings.stripe_api_key}
              onChangeText={(text) => setSettings({ ...settings, stripe_api_key: text })}
              placeholder="Entrez la cl\u00e9 API Stripe"
              secureTextEntry
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.saveButtonText}>Sauvegarder</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 50 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  section: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginBottom: 15,
  },
  testBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 15,
  },
  testBadgeText: {
    marginLeft: 8,
    color: '#F39C12',
    fontSize: 12,
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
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
  saveButton: {
    backgroundColor: '#27AE60',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
