import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GlassTabBar } from '../components/GlassTabBar';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ApplicationDetailScreen } from '../screens/applications/ApplicationDetailScreen';
import { ApplicationFormScreen } from '../screens/applications/ApplicationFormScreen';
import { ApplicationsScreen } from '../screens/applications/ApplicationsScreen';
import { BiometricLockScreen } from '../screens/auth/BiometricLockScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { SearchScreen } from '../screens/home/SearchScreen';
import { ExamFormScreen } from '../screens/exams/ExamFormScreen';
import { ExamsScreen } from '../screens/exams/ExamsScreen';
import { InterviewFormScreen } from '../screens/interviews/InterviewFormScreen';
import { InterviewsScreen } from '../screens/interviews/InterviewsScreen';
import { NoteFormScreen } from '../screens/notes/NoteFormScreen';
import { NotesScreen } from '../screens/notes/NotesScreen';
import { OpportunitiesScreen } from '../screens/opportunities/OpportunitiesScreen';
import { OpportunityDetailScreen } from '../screens/opportunities/OpportunityDetailScreen';
import { OpportunityFormScreen } from '../screens/opportunities/OpportunityFormScreen';
import { ReminderDetailScreen } from '../screens/reminders/ReminderDetailScreen';
import { ReminderFormScreen } from '../screens/reminders/ReminderFormScreen';
import { RemindersScreen } from '../screens/reminders/RemindersScreen';
import { ProfileScreen } from '../screens/settings/ProfileScreen';
import { VaultFormScreen } from '../screens/vault/VaultFormScreen';
import { VaultScreen } from '../screens/vault/VaultScreen';
import { WatchFormScreen } from '../screens/watchlist/WatchFormScreen';
import { WatchlistScreen } from '../screens/watchlist/WatchlistScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ tabBarLabel: 'Home' }} />
      <Tab.Screen
        name="OpportunitiesTab"
        component={OpportunitiesScreen}
        options={{ tabBarLabel: 'Opportunities' }}
      />
      <Tab.Screen
        name="ApplicationsTab"
        component={ApplicationsScreen}
        options={{ tabBarLabel: 'Applications' }}
      />
      <Tab.Screen
        name="RemindersTab"
        component={RemindersScreen}
        options={{ tabBarLabel: 'Reminders' }}
      />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="OpportunityDetail" component={OpportunityDetailScreen} />
      <Stack.Screen
        name="OpportunityForm"
        component={OpportunityFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="ApplicationDetail" component={ApplicationDetailScreen} />
      <Stack.Screen
        name="ApplicationForm"
        component={ApplicationFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="ReminderDetail" component={ReminderDetailScreen} />
      <Stack.Screen
        name="ReminderForm"
        component={ReminderFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Watchlist" component={WatchlistScreen} />
      <Stack.Screen
        name="WatchForm"
        component={WatchFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Interviews" component={InterviewsScreen} />
      <Stack.Screen
        name="InterviewForm"
        component={InterviewFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Notes" component={NotesScreen} />
      <Stack.Screen
        name="NoteForm"
        component={NoteFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Exams" component={ExamsScreen} />
      <Stack.Screen
        name="ExamForm"
        component={ExamFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Search" component={SearchScreen} options={{ animation: 'fade' }} />
      <Stack.Screen name="Vault" component={VaultScreen} />
      <Stack.Screen
        name="VaultForm"
        component={VaultFormScreen}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen name="Profile" component={ProfileScreen} />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  const { isAuthenticated, isRestoring, isBiometricLocked } = useAuth();
  const { theme } = useTheme();

  useEffect(() => {
    if (!isRestoring) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isRestoring]);

  const navTheme = {
    ...(theme.isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.isDark ? DarkTheme.colors : DefaultTheme.colors),
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.textPrimary,
      border: theme.colors.border,
      primary: theme.colors.accent,
    },
  };

  if (isRestoring) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.background,
        }}
      >
        <ActivityIndicator size="large" color={theme.colors.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      {!isAuthenticated ? (
        <AuthStack />
      ) : isBiometricLocked ? (
        <BiometricLockScreen />
      ) : (
        <AppStack />
      )}
    </NavigationContainer>
  );
}

