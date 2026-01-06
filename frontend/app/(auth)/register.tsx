import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { ALL_COUNTRIES } from '../../src/constants/countries';

export default function RegisterScreen() {
  const [userType, setUserType] = useState<'client' | 'gpfrance' | null>(null);
  const [formData, setFormData] = useState({
    prenom: '',
    nom: '',
    nom_commercial: '',
    email: '',
    password: '',
    confirmPassword: '',
    telephone: '',
    pays_residence: 'Sénégal',
    adresse: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const { register } = useAuth();
  const router = useRouter();

  const validateForm = () => {
    if (!formData.prenom) {
      Alert.alert('Erreur', 'Le prénom est obligatoire');
      return false;
    }
    if (!formData.nom) {
      Alert.alert('Erreur', 'Le nom est obligatoire');
      return false;
    }
    if (!formData.email || !formData.email.includes('@')) {
      Alert.alert('Erreur', 'Email invalide');
      return false;
    }
    if (formData.password.length < 8) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 8 caractères');
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return false;
    }
    if (!formData.telephone) {
      Alert.alert('Erreur', 'Le numéro de téléphone est obligatoire');
      return false;
    }
    if (!formData.adresse) {
      Alert.alert('Erreur', "L'adresse est obligatoire");
      return false;
    }
    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await register({
        email: formData.email,
        password: formData.password,
        prenom: formData.prenom,
        nom: formData.nom,
        telephone: formData.telephone,
        pays_residence: formData.pays_residence,
        adresse: formData.adresse,
        role: userType,
        nom_commercial: userType === 'gpfrance' ? formData.nom_commercial : null,
      });

      // Show warning message for GP France
      if (userType === 'gpfrance') {
        Alert.alert(
          'Attention - GP France',
          "Soyez prudent et vérifiez bien le contenu des colis avant le transport. L'application n'est pas tenue responsable des dommages ou pertes de colis. Pour toute aide, contactez: polytekit@gmail.com",
          [{ text: 'Compris', onPress: () => router.replace('/(gpfrance)/dashboard') }]
        );
      } else {
        router.replace('/(client)/annonces');
      }
    } catch (error: any) {
      Alert.alert(
        'Erreur',
        error.response?.data?.detail || "Une erreur s'est produite"
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!userType) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#1E3A5F" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Inscription</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.typeSelection}>
          <Text style={styles.typeTitle}>Je suis :</Text>

          <TouchableOpacity
            style={styles.typeCard}
            onPress={() => setUserType('client')}
          >
            <Ionicons name="person" size={40} color="#1E3A5F" />
            <Text style={styles.typeCardTitle}>Client</Text>
            <Text style={styles.typeCardDesc}>
              Je cherche des GP pour envoyer mes colis
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.typeCard}
            onPress={() => setUserType('gpfrance')}
          >
            <Ionicons name="airplane" size={40} color="#27AE60" />
            <Text style={styles.typeCardTitle}>GP France</Text>
            <Text style={styles.typeCardDesc}>
              Je propose de transporter des colis
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setUserType(null)} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1E3A5F" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Inscription {userType === 'gpfrance' ? 'GP France' : 'Client'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Prénom *</Text>
            <TextInput
              style={styles.input}
              placeholder={userType === 'gpfrance' ? 'Khadija' : 'Mouhamed'}
              placeholderTextColor="#AAA"
              value={formData.prenom}
              onChangeText={(text) => setFormData({ ...formData, prenom: text })}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Nom *</Text>
            <TextInput
              style={styles.input}
              placeholder={userType === 'gpfrance' ? 'SECK' : 'GUEYE'}
              placeholderTextColor="#AAA"
              value={formData.nom}
              onChangeText={(text) => setFormData({ ...formData, nom: text })}
            />
          </View>

          {userType === 'gpfrance' && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Nom commercial (facultatif)</Text>
              <TextInput
                style={styles.input}
                placeholder="XELCOM GP"
                placeholderTextColor="#AAA"
                value={formData.nom_commercial}
                onChangeText={(text) =>
                  setFormData({ ...formData, nom_commercial: text })
                }
              />
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>E-mail *</Text>
            <TextInput
              style={styles.input}
              placeholder="email@gmail.com"
              placeholderTextColor="#AAA"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Mot de passe * (8 caractères min)</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="********"
                placeholderTextColor="#AAA"
                value={formData.password}
                onChangeText={(text) => setFormData({ ...formData, password: text })}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={24}
                  color="#666"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Confirmer mot de passe *</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="********"
                placeholderTextColor="#AAA"
                value={formData.confirmPassword}
                onChangeText={(text) =>
                  setFormData({ ...formData, confirmPassword: text })
                }
                secureTextEntry={!showConfirmPassword}
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={24}
                  color="#666"
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Numéro téléphone *</Text>
            <TextInput
              style={styles.input}
              placeholder="+221772184767"
              placeholderTextColor="#AAA"
              value={formData.telephone}
              onChangeText={(text) => setFormData({ ...formData, telephone: text })}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Pays de résidence *</Text>
            <TouchableOpacity
              style={styles.selectInput}
              onPress={() => setShowCountryPicker(true)}
            >
              <Text style={styles.selectText}>{formData.pays_residence}</Text>
              <Ionicons name="chevron-down" size={24} color="#666" />
            </TouchableOpacity>
          </View>

          {showCountryPicker && (
            <View style={styles.pickerContainer}>
              <ScrollView style={styles.pickerScroll}>
                {ALL_COUNTRIES.map((country) => (
                  <TouchableOpacity
                    key={country}
                    style={styles.pickerItem}
                    onPress={() => {
                      setFormData({ ...formData, pays_residence: country });
                      setShowCountryPicker(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        formData.pays_residence === country &&
                          styles.pickerItemSelected,
                      ]}
                    >
                      {country}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Adresse *</Text>
            <TextInput
              style={styles.input}
              placeholder="Villa 77 Rue 6 Medina"
              placeholderTextColor="#AAA"
              value={formData.adresse}
              onChangeText={(text) => setFormData({ ...formData, adresse: text })}
            />
          </View>

          <View style={styles.buttonsContainer}>
            <TouchableOpacity
              style={styles.backButtonOutline}
              onPress={() => setUserType(null)}
            >
              <Text style={styles.backButtonText}>Retour</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.submitButton}
              onPress={handleRegister}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitButtonText}>Valider</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={{ height: 50 }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  typeSelection: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  typeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1E3A5F',
    textAlign: 'center',
    marginBottom: 30,
  },
  typeCard: {
    backgroundColor: '#FFF',
    borderRadius: 15,
    padding: 25,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  typeCardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E3A5F',
    marginTop: 10,
  },
  typeCardDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
    textAlign: 'center',
  },
  form: {
    flex: 1,
    padding: 20,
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
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  eyeButton: {
    paddingHorizontal: 15,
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
    marginTop: -10,
    marginBottom: 15,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  pickerScroll: {
    maxHeight: 200,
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
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  backButtonOutline: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  backButtonText: {
    color: '#1E3A5F',
    fontSize: 16,
    fontWeight: 'bold',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#27AE60',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
    marginLeft: 10,
  },
  submitButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
