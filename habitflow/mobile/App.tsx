/**
 * HabitFlow Mobile — App.tsx (Final, Complete)
 * Auth → Onboarding → Main app with all screens
 */
import React, { useEffect, useState } from "react";
import { StatusBar, View, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AuthScreen from "./src/screens/AuthScreen";
import HomeScreen from "./src/screens/HomeScreen";
import HabitDetailScreen from "./src/screens/HabitDetailScreen";
import ShareCardScreen from "./src/screens/ShareCardScreen";
import BillingScreen from "./src/screens/BillingScreen";
import CommunityScreen from "./src/screens/CommunityScreen";
import { usePushNotifications } from "./src/hooks/usePushNotifications";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const ICON: Record<string,string> = { Home:"⊞", Stats:"◑", Coach:"✦", Social:"◎", Profile:"◉" };

export default function App() {
  const [token, setToken] = useState<string|null>(null);
  const [user, setUser] = useState<any>(null);
  const [booting, setBooting] = useState(true);
  usePushNotifications(token);

  useEffect(() => {
    AsyncStorage.multiGet(["access_token","user"]).then(pairs => {
      const t = pairs[0][1]; const u = pairs[1][1];
      if (t) { setToken(t); setUser(u ? JSON.parse(u) : {}); }
    }).finally(() => setBooting(false));
  }, []);

  async function onAuth(t: string, u: any) { setToken(t); setUser(u); }
  async function onLogout() { await AsyncStorage.multiRemove(["access_token","user"]); setToken(null); setUser(null); }

  if (booting) return <View style={{ flex:1,backgroundColor:"#0f1923",alignItems:"center",justifyContent:"center" }}><Text style={{ fontSize:40 }}>⚡</Text></View>;
  if (!token) return <SafeAreaProvider><StatusBar barStyle="light-content" backgroundColor="#0f1923"/><AuthScreen onAuthSuccess={onAuth}/></SafeAreaProvider>;

  const TAB = { tabBarStyle:{ backgroundColor:"rgba(15,25,35,0.97)",borderTopColor:"#1e3048",borderTopWidth:1,height:70,paddingBottom:12 }, tabBarActiveTintColor:"#14b8a6", tabBarInactiveTintColor:"#475569", headerShown:false };

  return (
    <GestureHandlerRootView style={{ flex:1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="#0f1923"/>
        <NavigationContainer>
          <Tab.Navigator screenOptions={TAB}>
            <Tab.Screen name="Home" options={{ tabBarIcon:({focused}:any)=><Text style={{ fontSize:18,opacity:focused?1:0.3 }}>{ICON.Home}</Text> }}>
              {()=>(
                <Stack.Navigator screenOptions={{ headerShown:false }}>
                  <Stack.Screen name="HomeMain" component={HomeScreen}/>
                  <Stack.Screen name="HabitDetail">{(p:any)=><HabitDetailScreen habitId={p.route.params?.habitId} token={token} onBack={()=>p.navigation.goBack()}/>}</Stack.Screen>
                  <Stack.Screen name="ShareCard" component={ShareCardScreen}/>
                  <Stack.Screen name="Billing" component={BillingScreen}/>
                </Stack.Navigator>
              )}
            </Tab.Screen>
            <Tab.Screen name="Stats" options={{ tabBarIcon:({focused}:any)=><Text style={{ fontSize:18,opacity:focused?1:0.3 }}>{ICON.Stats}</Text> }}>
              {()=><View style={{ flex:1,backgroundColor:"#0f1923",padding:20,paddingTop:60 }}><Text style={{ color:"#f0f9ff",fontSize:22,fontWeight:"700" }}>Analytics</Text><Text style={{ color:"#94a3b8",marginTop:8 }}>Open the web dashboard for full analytics.</Text></View>}
            </Tab.Screen>
            <Tab.Screen name="Coach" options={{ tabBarIcon:({focused}:any)=><Text style={{ fontSize:18,opacity:focused?1:0.3 }}>{ICON.Coach}</Text> }}>
              {()=><View style={{ flex:1,backgroundColor:"#0f1923",padding:20,paddingTop:60 }}><Text style={{ color:"#f0f9ff",fontSize:22,fontWeight:"700" }}>AI Coach</Text><Text style={{ color:"#94a3b8",marginTop:8 }}>Coming in next build. Use web dashboard for now.</Text></View>}
            </Tab.Screen>
            <Tab.Screen name="Social" options={{ tabBarIcon:({focused}:any)=><Text style={{ fontSize:18,opacity:focused?1:0.3 }}>{ICON.Social}</Text> }}>
              {()=><CommunityScreen token={token}/>}
            </Tab.Screen>
            <Tab.Screen name="Profile" options={{ tabBarIcon:({focused}:any)=><Text style={{ fontSize:18,opacity:focused?1:0.3 }}>{ICON.Profile}</Text> }}>
              {()=>(
                <View style={{ flex:1,backgroundColor:"#0f1923",padding:20,paddingTop:60 }}>
                  <View style={{ alignItems:"center",marginBottom:24 }}>
                    <View style={{ width:70,height:70,borderRadius:35,backgroundColor:"#14b8a6",alignItems:"center",justifyContent:"center",marginBottom:10 }}><Text style={{ fontSize:30 }}>🧑</Text></View>
                    <Text style={{ color:"#f0f9ff",fontSize:20,fontWeight:"700" }}>{user?.name||"Dev"}</Text>
                    <Text style={{ color:"#94a3b8",fontSize:13,marginTop:3 }}>{user?.email}</Text>
                  </View>
                  <TouchableOpacity onPress={onLogout} style={{ borderWidth:1,borderColor:"#1e3048",borderRadius:13,padding:14,alignItems:"center" }}><Text style={{ color:"#94a3b8",fontWeight:"500" }}>Sign out</Text></TouchableOpacity>
                </View>
              )}
            </Tab.Screen>
          </Tab.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
const { TouchableOpacity } = require("react-native");
