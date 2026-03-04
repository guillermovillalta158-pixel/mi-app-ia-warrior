import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, ScrollView, ActivityIndicator, TextInput, Alert, Vibration } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function App() {
  // Estados Principales
  const [userProfile, setUserProfile] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [view, setView] = useState('training'); // training | nutrition

  // Estado del Temporizador
  const [seconds, setSeconds] = useState(60);
  const [isActive, setIsActive] = useState(false);
  const timerRef = useRef(null);

  // Estados de Nutrición
  const [meal, setMeal] = useState('');
  const [dietLog, setDietLog] = useState([]);

  // --- 💾 GESTIÓN DE MEMORIA (CARGA INICIAL) ---
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedProfile = await AsyncStorage.getItem('@user_profile');
        const savedDiet = await AsyncStorage.getItem('@diet_log');
        if (savedProfile) {
          setUserProfile(JSON.parse(savedProfile));
          setIsLoggedIn(true);
        }
        if (savedDiet) setDietLog(JSON.parse(savedDiet));
      } catch (e) { console.error("Error cargando datos", e); }
    };
    loadData();
  }, []);

  // Guardar datos automáticamente
  const persistData = async (profile, diet) => {
    try {
      await AsyncStorage.setItem('@user_profile', JSON.stringify(profile));
      await AsyncStorage.setItem('@diet_log', JSON.stringify(diet));
    } catch (e) { console.error("Error guardando datos", e); }
  };

  // --- ⏱️ LÓGICA DEL TEMPORIZADOR ---
  useEffect(() => {
    if (isActive && seconds > 0) {
      timerRef.current = setInterval(() => setSeconds(s => s - 1), 1000);
    } else if (seconds === 0) {
      Vibration.vibrate();
      setIsActive(false);
      Alert.alert("¡Tiempo cumplido!", "Vuelve a tu serie.");
      setSeconds(60);
    }
    return () => clearInterval(timerRef.current);
  }, [isActive, seconds]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => { setIsActive(false); setSeconds(60); };

  // --- 🧠 IA REAL (GEMINI API) ---
  const fetchAIContent = async (sport, level, place) => {
    const API_KEY = "AIzaSyD3H-zoMHsjCCEfUoC2HTRjc6sNUD9fo-s"; 
    const prompt = `Actúa como entrenador personal pro. Usuario: ${sport}, nivel ${level}, entrena en ${place}. Genera una rutina de 3 ejercicios específicos y un consejo motivador corto. Formato estricto: RUTINA: (ejercicios) CONSEJO: (consejo)`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await response.json();
      const text = data.candidates[0].content.parts[0].text;
      const [rutinaPart, consejoPart] = text.split('CONSEJO:');
      return {
        rutina: rutinaPart.replace('RUTINA:', '').trim(),
        consejo: consejoPart ? consejoPart.trim() : "¡A por todas!"
      };
    } catch (e) {
      return { rutina: "Sentadillas 4x12, Flexiones 4x15, Plancha 1 min", consejo: "La disciplina vence al talento." };
    }
  };

  // --- ⚡ ACCIONES ---
  const handleStart = () => { setIsLoading(true); setTimeout(() => { setIsLoggedIn(true); setIsLoading(false); }, 1000); };

  const completeOnboarding = async (formData) => {
    setIsLoading(true);
    const aiData = await fetchAIContent(formData.sport, formData.level, formData.place);
    const profile = { ...formData, level: 1, xp: 0, rank: 'Novato', ...aiData };
    setUserProfile(profile);
    persistData(profile, dietLog);
    setIsLoading(false);
  };

  const addXP = () => {
    let newXP = userProfile.xp + 100;
    let newLevel = userProfile.level;
    let newRank = userProfile.rank;
    if (newXP >= newLevel * 500) {
      newLevel++;
      newRank = newLevel >= 5 ? 'Leyenda' : newLevel >= 2 ? 'Guerrero' : 'Novato';
      Alert.alert("¡NIVEL SUBIDO!", `Eres Nivel ${newLevel}`);
    }
    const updated = { ...userProfile, xp: newXP, level: newLevel, rank: newRank };
    setUserProfile(updated);
    persistData(updated, dietLog);
  };

  const saveMeal = () => {
    if (!meal) return;
    const newDiet = [{ id: Date.now().toString(), text: meal }, ...dietLog];
    setDietLog(newDiet);
    setMeal('');
    persistData(userProfile, newDiet);
  };

  // --- 📱 VISTAS ---

  if (!isLoggedIn) return (
    <View style={styles.centerContainer}>
      <Text style={styles.brand}>WARRIOR AI ⚔️</Text>
      <TouchableOpacity style={styles.googleBtn} onPress={handleStart}>
        <Text style={styles.googleBtnText}>Entrar con Google</Text>
      </TouchableOpacity>
    </View>
  );

  if (!userProfile) {
    if (isLoading) return <View style={styles.centerContainer}><ActivityIndicator size="large" color="#00ff88" /></View>;
    return (
      <View style={styles.container}>
        <Text style={styles.stepHeader}>Paso {step} de 3</Text>
        {step === 1 && (
          <View>
            <Text style={styles.qTitle}>¿Qué disciplina practicas?</Text>
            {['Fútbol', 'Boxeo', 'Calistenia', 'CrossFit', 'Running', 'Gym'].map(s => (
              <TouchableOpacity key={s} style={styles.optionBtn} onPress={() => { setStep(2); setUserProfile({ sport: s }) }}>
                <Text style={styles.optionText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {step === 2 && (
          <View>
            <Text style={styles.qTitle}>¿Cuál es tu nivel?</Text>
            {['Principiante', 'Intermedio', 'Avanzado'].map(l => (
              <TouchableOpacity key={l} style={styles.optionBtn} onPress={() => { setStep(3); setUserProfile({ ...userProfile, level: l }) }}>
                <Text style={styles.optionText}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        {step === 3 && (
          <View>
            <Text style={styles.qTitle}>¿Dónde entrenarás?</Text>
            {['Gimnasio', 'Casa', 'Parque'].map(p => (
              <TouchableOpacity key={p} style={styles.optionBtn} onPress={() => completeOnboarding({ ...userProfile, place: p })}>
                <Text style={styles.optionText}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Selector de pestañas */}
      <View style={styles.tabBar}>
        <TouchableOpacity style={[styles.tab, view === 'training' && styles.activeTab]} onPress={() => setView('training')}>
          <Text style={styles.tabLabel}>Entrenamiento</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, view === 'nutrition' && styles.activeTab]} onPress={() => setView('nutrition')}>
          <Text style={styles.tabLabel}>Nutrición</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {view === 'training' ? (
          <View>
            <View style={styles.statsRow}>
              <View style={styles.badge}><Text style={styles.badgeText}>LVL {userProfile.level}</Text></View>
              <Text style={styles.rankInfo}>{userProfile.rank} | {userProfile.xp} XP</Text>
            </View>

            {/* Temporizador */}
            <View style={styles.timerCard}>
              <Text style={styles.timerTime}>{Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, '0')}</Text>
              <Text style={styles.timerLabel}>Tiempo de descanso</Text>
              <View style={styles.timerControls}>
                <TouchableOpacity onPress={toggleTimer} style={styles.timerBtn}>
                  <Text style={styles.timerBtnText}>{isActive ? "Pausar" : "Iniciar"}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={resetTimer} style={styles.timerBtnAlt}>
                  <Text style={styles.timerBtnText}>Reset</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.aiBox}>
              <Text style={styles.aiTitle}>Sugerencia de IA ⚡</Text>
              <Text style={styles.aiText}>{userProfile.consejo}</Text>
            </View>

            <Text style={styles.secTitle}>Tu Rutina de {userProfile.sport}</Text>
            <View style={styles.routineCard}><Text style={styles.routineText}>{userProfile.rutina}</Text></View>
            
            <TouchableOpacity style={styles.mainBtn} onPress={addXP}>
              <Text style={styles.mainBtnText}>Finalizar Entrenamiento (+100 XP)</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View>
            <Text style={styles.qTitle}>Registro de Comidas 🍎</Text>
            <TextInput 
              style={styles.input} 
              placeholder="¿Qué comiste? Ej: Pollo con ensalada" 
              placeholderTextColor="#666" 
              value={meal} 
              onChangeText={setMeal} 
            />
            <TouchableOpacity style={styles.optionBtn} onPress={saveMeal}>
              <Text style={styles.optionText}>Guardar Manualmente (Gratis)</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.premiumBtn} onPress={() => Alert.alert("Premium", "La dieta con IA requiere suscripción.")}>
              <Text style={styles.premiumBtnText}>✨ Crear Dieta con IA (Premium)</Text>
            </TouchableOpacity>

            <Text style={styles.secTitle}>Historial de hoy</Text>
            {dietLog.map(item => (
              <View key={item.id} style={styles.logItem}><Text style={styles.logText}>• {item.text}</Text></View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', paddingHorizontal: 20 },
  centerContainer: { flex: 1, backgroundColor: '#0a0a0a', justifyContent: 'center', alignItems: 'center', padding: 30 },
  brand: { fontSize: 32, fontWeight: '900', color: '#00ff88', marginBottom: 40, letterSpacing: 2 },
  googleBtn: { backgroundColor: '#fff', paddingVertical: 15, paddingHorizontal: 40, borderRadius: 30 },
  googleBtnText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  stepHeader: { color: '#00ff88', textAlign: 'center', marginTop: 50, fontWeight: 'bold' },
  qTitle: { fontSize: 24, color: '#fff', fontWeight: 'bold', marginVertical: 30, textAlign: 'center' },
  optionBtn: { backgroundColor: '#161616', padding: 20, borderRadius: 15, marginBottom: 12, borderWidth: 1, borderColor: '#333' },
  optionText: { color: '#fff', textAlign: 'center', fontSize: 16, fontWeight: '600' },
  tabBar: { flexDirection: 'row', marginTop: 50, marginBottom: 20 },
  tab: { flex: 1, padding: 15, alignItems: 'center' },
  activeTab: { borderBottomWidth: 3, borderBottomColor: '#00ff88' },
  tabLabel: { color: '#fff', fontWeight: 'bold' },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  badge: { backgroundColor: '#00ff88', padding: 6, borderRadius: 5, marginRight: 10 },
  badgeText: { color: '#000', fontWeight: '900', fontSize: 12 },
  rankInfo: { color: '#888', fontWeight: 'bold' },
  timerCard: { backgroundColor: '#161616', padding: 25, borderRadius: 20, alignItems: 'center', marginBottom: 20 },
  timerTime: { fontSize: 48, color: '#00ff88', fontWeight: 'bold' },
  timerLabel: { color: '#666', marginBottom: 15 },
  timerControls: { flexDirection: 'row' },
  timerBtn: { backgroundColor: '#00ff88', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 10, marginRight: 10 },
  timerBtnAlt: { backgroundColor: '#333', paddingVertical: 8, paddingHorizontal: 20, borderRadius: 10 },
  timerBtnText: { fontWeight: 'bold' },
  aiBox: { backgroundColor: '#111122', padding: 15, borderRadius: 15, borderLeftWidth: 4, borderLeftColor: '#5555ff', marginBottom: 20 },
  aiTitle: { color: '#8888ff', fontWeight: 'bold', fontSize: 12, marginBottom: 4 },
  aiText: { color: '#ccccff', fontStyle: 'italic', fontSize: 14 },
  secTitle: { color: '#fff', fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  routineCard: { backgroundColor: '#161616', padding: 20, borderRadius: 15, marginBottom: 20 },
  routineText: { color: '#eee', lineHeight: 22 },
  mainBtn: { backgroundColor: '#00ff88', padding: 20, borderRadius: 20, alignItems: 'center', marginBottom: 40 },
  mainBtnText: { color: '#000', fontWeight: 'bold', fontSize: 16 },
  input: { backgroundColor: '#161616', color: '#fff', padding: 18, borderRadius: 15, marginBottom: 15, fontSize: 16 },
  premiumBtn: { backgroundColor: '#221133', padding: 18, borderRadius: 15, marginBottom: 30, borderWidth: 1, borderColor: '#663399' },
  premiumBtnText: { color: '#bb88ff', fontWeight: 'bold', textAlign: 'center' },
  logItem: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#222' },
  logText: { color: '#aaa' }
});
