import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COR } from '../../api';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: COR }}>
      <Tabs.Screen name="index" options={{ title: 'Início',
        tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="agenda" options={{ title: 'Agenda',
        tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" color={color} size={size} /> }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil',
        tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={color} size={size} /> }} />
    </Tabs>
  );
}