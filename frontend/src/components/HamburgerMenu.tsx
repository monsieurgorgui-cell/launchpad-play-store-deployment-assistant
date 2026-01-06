import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

interface MenuItem {
  label: string;
  icon: string;
  route: string;
}

interface HamburgerMenuProps {
  menuItems: MenuItem[];
}

export const HamburgerMenu = ({ menuItems }: HamburgerMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const slideAnim = React.useRef(new Animated.Value(-width * 0.75)).current;
  const { user, logout } = useAuth();
  const router = useRouter();

  const openMenu = () => {
    setIsOpen(true);
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(slideAnim, {
      toValue: -width * 0.75,
      duration: 300,
      useNativeDriver: true,
    }).start(() => setIsOpen(false));
  };

  const handleNavigation = (route: string) => {
    closeMenu();
    router.push(route as any);
  };

  const handleLogout = async () => {
    closeMenu();
    await logout();
    router.replace('/');
  };

  return (
    <>
      <TouchableOpacity onPress={openMenu} style={styles.menuButton}>
        <Ionicons name="menu" size={28} color="#1E3A5F" />
      </TouchableOpacity>

      <Modal visible={isOpen} transparent animationType="none">
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.overlayTouch} onPress={closeMenu} />
          <Animated.View
            style={[styles.menu, { transform: [{ translateX: slideAnim }] }]}
          >
            <View style={styles.header}>
              <View style={styles.userInfo}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {user?.prenom?.[0]}{user?.nom?.[0]}
                  </Text>
                </View>
                <View>
                  <Text style={styles.userName}>{user?.prenom} {user?.nom}</Text>
                  <Text style={styles.userRole}>
                    {user?.role === 'admin' ? 'Administrateur' :
                     user?.role === 'superviseur' ? 'Superviseur' :
                     user?.role === 'gpfrance' ? 'GP France' : 'Client'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={closeMenu}>
                <Ionicons name="close" size={28} color="#1E3A5F" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.menuItems}>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.menuItem}
                  onPress={() => handleNavigation(item.route)}
                >
                  <Ionicons name={item.icon as any} size={24} color="#1E3A5F" />
                  <Text style={styles.menuItemText}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={24} color="#E74C3C" />
              <Text style={styles.logoutText}>Déconnexion</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  menuButton: {
    padding: 8,
  },
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  overlayTouch: {
    flex: 1,
  },
  menu: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: width * 0.75,
    backgroundColor: '#FFFFFF',
    paddingTop: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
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
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A5F',
  },
  userRole: {
    fontSize: 12,
    color: '#27AE60',
  },
  menuItems: {
    flex: 1,
    paddingTop: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  menuItemText: {
    marginLeft: 15,
    fontSize: 16,
    color: '#1E3A5F',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  logoutText: {
    marginLeft: 15,
    fontSize: 16,
    color: '#E74C3C',
  },
});
