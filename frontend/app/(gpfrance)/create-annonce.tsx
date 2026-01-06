import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { annoncesAPI } from '../../src/services/api';
import { ALL_COUNTRIES, COUNTRIES_EUROPE, CITIES, PRICE_OPTIONS } from '../../src/constants/countries';

export default function CreateAnnonceScreen() {
  const [formData, setFormData] = useState({
    prix_kg: 10,
    date_depart: '',
    pays_depart: 'France',
    ville_depart: 'Paris',
    adresse_depart: 'Paris',
    date_arrivee: '',
    pays_arrivee: 'S\u00e9n\u00e9gal',
    ville_arrivee: 'Dakar',
    adresse_arrivee: 'Dakar',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPricePicker, setShowPricePicker] = useState(false);
  const [showDepartCountry, setShowDepartCountry] = useState(false);
  const [showDepartCity, setShowDepartCity] = useState(false);
  const [showArrivalCountry, setShowArrivalCountry] = useState(false);
  const [showArrivalCity, setShowArrivalCity] = useState(false);

  const { user, refreshUser } = useAuth();
  const router = useRouter();

  const getArrivalCountries = () => {
    if (formData.pays_depart === 'S\u00e9n\u00e9gal') {
      return COUNTRIES_EUROPE;
    }
    return ['S\u00e9n\u00e9gal'];
  };

  const handleDepartCountryChange = (country: string) => {
    const newArrival = country === 'S\u00e9n\u00e9gal' ? 'France' : 'S\u00e9n\u00e9gal';
    const defaultDepartCity = CITIES[country]?.[0] || '';
    const defaultArrivalCity = CITIES[newArrival]?.[0] || '';
    
    setFormData({
      ...formData,
      pays_depart: country,
      ville_depart: defaultDepartCity,
      adresse_depart: defaultDepartCity,
      pays_arrivee: newArrival,
      ville_arrivee: defaultArrivalCity,
      adresse_arrivee: defaultArrivalCity,
    });
    setShowDepartCountry(false);
  };

  const validateForm = () => {
    if (!formData.date_depart) {
      Alert.alert('Erreur', 'La date de d\u00e9part est obligatoire');
      return false;
    }
    if (!formData.date_arrivee) {
      Alert.alert('Erreur', 'La date d\'arriv\u00e9e est obligatoire');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const response = await annoncesAPI.create(formData);
      await refreshUser();
      Alert.alert(
        'Succ\u00e8s',
        `Annonce cr\u00e9\u00e9e ! Il vous reste ${response.data.annonces_remaining} annonces.`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } catch (error: any) {
      if (error.response?.status === 402) {
        Alert.alert(
          'Paiement requis',
          'Vous devez effectuer un paiement pour publier plus d\'annonces.',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Payer', onPress: () => router.push('/(gpfrance)/payments') },
          ]
        );
      } else {
        Alert.alert('Erreur', error.response?.data?.detail || 'Impossible de cr\u00e9er l\'annonce');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getFlag = (country: string) => {
    if (country === 'S\u00e9n\u00e9gal') return '\ud83c\uddf8\ud83c\uddf3';
    if (country === 'France') return '\ud83c\uddeb\ud83c\uddf7';
    return '\ud83c\udf0d';
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1E3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nouvelle Annonce</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        {/* D\u00e9part Section */}
        <View style={styles.sectionHeader}>
          <Ionicons name="airplane" size={24} color="#1E3A5F" style={{ transform: [{ rotate: '45deg' }] }} />
          <Text style={styles.sectionTitle}>D\u00e9part</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Prix par KG (\u20ac)</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowPricePicker(!showPricePicker)}
          >
            <Text style={styles.selectText}>{formData.prix_kg}\u20ac</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
          {showPricePicker && (
            <View style={styles.pickerContainer}>
              {PRICE_OPTIONS.map((price) => (
                <TouchableOpacity
                  key={price}
                  style={styles.pickerItem}
                  onPress={() => {
                    setFormData({ ...formData, prix_kg: price });
                    setShowPricePicker(false);
                  }}
                >
                  <Text style={[styles.pickerItemText, formData.prix_kg === price && styles.pickerItemSelected]}>
                    {price}\u20ac
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Date de d\u00e9part *</Text>
          <TextInput
            style={styles.input}
            placeholder="AAAA-MM-JJ"
            value={formData.date_depart}
            onChangeText={(text) => setFormData({ ...formData, date_depart: text })}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Pays de d\u00e9part</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowDepartCountry(!showDepartCountry)}
          >
            <Text style={styles.selectText}>{getFlag(formData.pays_depart)} {formData.pays_depart}</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
          {showDepartCountry && (
            <View style={styles.pickerContainer}>
              <ScrollView style={{ maxHeight: 200 }}>
                {ALL_COUNTRIES.map((country) => (
                  <TouchableOpacity
                    key={country}
                    style={styles.pickerItem}
                    onPress={() => handleDepartCountryChange(country)}
                  >
                    <Text style={[styles.pickerItemText, formData.pays_depart === country && styles.pickerItemSelected]}>
                      {getFlag(country)} {country}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Ville de d\u00e9part</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowDepartCity(!showDepartCity)}
          >
            <Text style={styles.selectText}>{formData.ville_depart}</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
          {showDepartCity && (
            <View style={styles.pickerContainer}>
              <ScrollView style={{ maxHeight: 200 }}>
                {(CITIES[formData.pays_depart] || []).map((city) => (
                  <TouchableOpacity
                    key={city}
                    style={styles.pickerItem}
                    onPress={() => {
                      setFormData({ ...formData, ville_depart: city, adresse_depart: city });
                      setShowDepartCity(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, formData.ville_depart === city && styles.pickerItemSelected]}>
                      {city}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Adresse de d\u00e9part</Text>
          <TextInput
            style={styles.input}
            placeholder="Adresse compl\u00e8te"
            value={formData.adresse_depart}
            onChangeText={(text) => setFormData({ ...formData, adresse_depart: text })}
          />
        </View>

        {/* Arriv\u00e9e Section */}
        <View style={[styles.sectionHeader, { marginTop: 20 }]}>
          <Ionicons name="airplane" size={24} color="#27AE60" />
          <Text style={[styles.sectionTitle, { color: '#27AE60' }]}>Arriv\u00e9e</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Date d'arriv\u00e9e *</Text>
          <TextInput
            style={styles.input}
            placeholder="AAAA-MM-JJ"
            value={formData.date_arrivee}
            onChangeText={(text) => setFormData({ ...formData, date_arrivee: text })}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Pays d'arriv\u00e9e</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowArrivalCountry(!showArrivalCountry)}
          >
            <Text style={styles.selectText}>{getFlag(formData.pays_arrivee)} {formData.pays_arrivee}</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
          {showArrivalCountry && (
            <View style={styles.pickerContainer}>
              <ScrollView style={{ maxHeight: 200 }}>
                {getArrivalCountries().map((country) => (
                  <TouchableOpacity
                    key={country}
                    style={styles.pickerItem}
                    onPress={() => {
                      const defaultCity = CITIES[country]?.[0] || '';
                      setFormData({
                        ...formData,
                        pays_arrivee: country,
                        ville_arrivee: defaultCity,
                        adresse_arrivee: defaultCity,
                      });
                      setShowArrivalCountry(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, formData.pays_arrivee === country && styles.pickerItemSelected]}>
                      {getFlag(country)} {country}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Ville d'arriv\u00e9e</Text>
          <TouchableOpacity
            style={styles.selectInput}
            onPress={() => setShowArrivalCity(!showArrivalCity)}
          >
            <Text style={styles.selectText}>{formData.ville_arrivee}</Text>
            <Ionicons name="chevron-down" size={20} color="#666" />
          </TouchableOpacity>
          {showArrivalCity && (
            <View style={styles.pickerContainer}>
              <ScrollView style={{ maxHeight: 200 }}>
                {(CITIES[formData.pays_arrivee] || []).map((city) => (
                  <TouchableOpacity
                    key={city}
                    style={styles.pickerItem}
                    onPress={() => {
                      setFormData({ ...formData, ville_arrivee: city, adresse_arrivee: city });
                      setShowArrivalCity(false);
                    }}
                  >
                    <Text style={[styles.pickerItemText, formData.ville_arrivee === city && styles.pickerItemSelected]}>
                      {city}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Adresse d'arriv\u00e9e</Text>
          <TextInput
            style={styles.input}
            placeholder="Adresse compl\u00e8te"
            value={formData.adresse_arrivee}
            onChangeText={(text) => setFormData({ ...formData, adresse_arrivee: text })}
          />
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>Publier l'annonce</Text>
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
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  form: {
    flex: 1,
    padding: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginLeft: 10,
  },
  inputContainer: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectText: {
    fontSize: 16,
    color: '#333',
  },
  pickerContainer: {
    backgroundColor: '#FFF',
    borderRadius: 10,
    marginTop: 5,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    overflow: 'hidden',
  },
  pickerItem: {
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  pickerItemText: {
    fontSize: 16,
    color: '#333',
  },
  pickerItemSelected: {
    color: '#27AE60',
    fontWeight: 'bold',
  },
  submitButton: {
    backgroundColor: '#27AE60',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
