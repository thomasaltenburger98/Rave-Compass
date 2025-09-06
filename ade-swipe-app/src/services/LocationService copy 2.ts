// locationService.expo.ts — Hybrid Background Location (Expo)
// Implements: top-level TaskManager tasks, background location via startLocationUpdatesAsync,
// event-driven GPS bursts (distance / ETA thresholds), hysteresis/cooldown, mode thresholds,
// minimal persistence, unified permissions, and clean public API.

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Linking, Platform } from 'react-native';

/** Task names */
export const LOCATION_TASK_NAME = 'background-location-task';
export const BACKGROUND_FETCH_TASK = 'background-fetch-task';

/** Storage keys */
const KEY_LAST_FIX = '@loc:lastFix';
const KEY_LAST_ETA = '@loc:lastEta';
const KEY_LAST_BURST_AT = '@loc:lastBurstAt';

/** Types */
export type TravelMode = 'walk' | 'bike' | 'transit' | 'car';
export type LatLng = { latitude: number; longitude: number };
export interface LocationData extends LatLng { accuracy: number; timestamp: number; isHighAccuracy: boolean }
export interface LocationServiceConfig {
  enableBackgroundUpdates: boolean;
  coarseDistanceInterval: number; // meters
  coarseTimeIntervalMs: number;    // milliseconds (soft)
  gpsBurstTimeoutMs: number;       // 15–30 s
  cooldownMs: number;              // anti ping-pong
  hysteresisMeters: number;        // additional meters before retrigger allowed
  mode: TravelMode;
  etaMinMinutes: number;           // absolute ETA delta threshold
  etaPercent: number;              // relative ETA delta threshold
  significantChangesOnly: boolean; // iOS: extremely low power option
}

/** Mode thresholds (can be remote-configured) */
export const THRESHOLDS: Record<TravelMode, { dist: number; etaMin: number; etaPct: number; cooldownMs: number }>
  = {
    walk:   { dist: 220,  etaMin: 2, etaPct: 0.20, cooldownMs: 120_000 },
    bike:   { dist: 420,  etaMin: 3, etaPct: 0.25, cooldownMs: 120_000 },
    transit:{ dist: 520,  etaMin: 5, etaPct: 0.25, cooldownMs: 180_000 },
    car:    { dist: 1000, etaMin: 5, etaPct: 0.30, cooldownMs: 180_000 },
  };

/** Accuracy targets */
const HIGH_ACCURACY_TARGET_M = Platform.select({
    ios: __DEV__ ? 100 : 50,  // Simulator: 100m, Device: 50m
    android: 50,
  });

/** Internal singleton reference used by tasks */
let _singleton: LocationService | null = null;

/** Top-level TaskManager handlers (REQUIRED for Expo background tasks) */
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  console.log('[TASK] Location task started');
  if (error) { console.warn('[TASK] Location error', error); return; }
  const svc = _singleton ?? LocationService.getInstance();
  try {
    const { locations } = (data ?? {}) as { locations?: Location.LocationObject[] };
    if (locations && locations.length > 0) {
      await svc._handleBgLocation(locations[0]);
    }
  } catch (e) {
    console.warn('[TASK] Location handler failed', e);
  }
});

TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  console.log('[TASK] Background fetch task started');
  const svc = _singleton ?? LocationService.getInstance();
  try {
    
    // here: manually check if location is stale: 
    //   if location is the same: increase check interval (skip burst)
    //   if location is different (more than set distanceMeter): burst
    await svc.triggerGpsBurst();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (e) {
    console.warn('[TASK] Background fetch error', e);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/** Utility: Haversine in meters */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371e3; // m
  const φ1 = a.latitude * Math.PI / 180;
  const φ2 = b.latitude * Math.PI / 180;
  const Δφ = (b.latitude - a.latitude) * Math.PI / 180;
  const Δλ = (b.longitude - a.longitude) * Math.PI / 180;
  const s = Math.sin(Δφ/2)**2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2)**2;
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

/** ETA helpers */
function etaDeltaSignificant(oldMin: number, nowMin: number, pct: number, minAbs: number) {
  const abs = Math.abs(nowMin - oldMin);
  const rel = oldMin > 0 ? abs / oldMin : 1;
  return abs >= minAbs || rel >= pct;
}

/** Pluggable ETA provider */
export type EtaProvider = (origin: LatLng) => Promise<number>; // minutes

export class LocationService {
  private static _instance: LocationService | null = null;
  static getInstance() { if (!this._instance) this._instance = new LocationService(); return this._instance; }

  private current: LocationData | null = null;
  private lastEtaMin = 0;
  private lastBurstAt = 0;
  private isBurstActive = false;
  private etaProvider: EtaProvider | null = null;
  private locationChangeCb: ((loc: LocationData) => void) | null = null;

  public config: LocationServiceConfig = {
    enableBackgroundUpdates: true,
    coarseDistanceInterval: 200,
    coarseTimeIntervalMs: 60_000, // soft tick; OS may batch
    gpsBurstTimeoutMs: 30_000,
    cooldownMs: THRESHOLDS.walk.cooldownMs,
    hysteresisMeters: 200,
    mode: 'walk',
    etaMinMinutes: THRESHOLDS.walk.etaMin,
    etaPercent: THRESHOLDS.walk.etaPct,
    significantChangesOnly: false,
  };

  private constructor() {
    _singleton = this; // expose to TaskManager
  }

  /** Public API */
  public onLocationChange(cb: (location: LocationData) => void) { this.locationChangeCb = cb; }
  public setTravelMode(mode: TravelMode) {
    this.config.mode = mode;
    this.config.cooldownMs = THRESHOLDS[mode].cooldownMs;
    this.config.etaMinMinutes = THRESHOLDS[mode].etaMin;
    this.config.etaPercent = THRESHOLDS[mode].etaPct;
  }
  public setEtaProvider(provider: EtaProvider) { this.etaProvider = provider; }

  /** Initialization */
  // Ersetzen Sie die Permission-Logic in initialize() mit:

public async initialize(): Promise<boolean> {
    try {
      console.log(`[INIT] Starting LocationService initialization...`);
      
      // 1. Foreground Permission zuerst
      const fg = await Location.requestForegroundPermissionsAsync();
      if (fg.status !== 'granted') { 
        console.warn('[INIT] Foreground permission denied'); 
        return false; 
      }
      console.log(`[INIT] Foreground permission granted`);
  
      // 2. Android: Spezielle Background-Permission Behandlung
      if (Platform.OS === 'android') {
        await this.requestAndroidBackgroundPermission();
      } else {
        // iOS: Standard Background Permission
        const bg = await Location.requestBackgroundPermissionsAsync();
        if (bg.status !== 'granted') { 
          console.warn('[INIT] iOS Background permission denied — running foreground only'); 
          this.config.enableBackgroundUpdates = false; 
        } else {
          console.log(`[INIT] iOS Background permission granted`);
        }
      }
  
      await this.restoreState();
      console.log(`[INIT] State restored from persistence`);
      
      await this.registerBackgroundTasks();
      console.log(`[INIT] Background tasks registered`);
  
      await this.startBackgroundLocation();
      await this.startForegroundCoarseWatch();
  
      console.log(`[INIT] LocationService initialization completed successfully`);
      return true;
    } catch (e) {
      console.error('[INIT] LocationService initialization failed:', e);
      return false;
    }
  }
  
  /** Android-spezifische Background-Permission Anfrage */
  private async requestAndroidBackgroundPermission(): Promise<void> {
    try {
      console.log('[ANDROID-PERMISSION] Requesting Android background location...');
      
      // Prüfe aktuelle Background-Permission
      const currentBg = await Location.getBackgroundPermissionsAsync();
      console.log('[ANDROID-PERMISSION] Current background status:', currentBg.status);
      
      if (currentBg.status === 'granted') {
        console.log('[ANDROID-PERMISSION] Background permission already granted');
        return;
      }
  
      // Android 10+: Background Permission nach Foreground Permission
      if (Platform.Version as number >= 29) {
        console.log('[ANDROID-PERMISSION] Android 10+ detected - requesting background permission...');
        
        // Erkläre dem User warum Background-Location benötigt wird
        await this.showBackgroundPermissionRationale();
        
        // Fordere Background Permission an
        const bg = await Location.requestBackgroundPermissionsAsync();
        console.log('[ANDROID-PERMISSION] Background permission result:', bg.status);
        
        if (bg.status !== 'granted') {
          console.warn('[ANDROID-PERMISSION] Background permission denied');
          
          // Biete an, zu den Einstellungen zu gehen
          if (bg.canAskAgain === false) {
            console.log('[ANDROID-PERMISSION] Cannot ask again - directing to settings');
            await this.promptSettingsForBackgroundLocation();
          }
          
          this.config.enableBackgroundUpdates = false;
        } else {
          console.log('[ANDROID-PERMISSION] Android background permission granted!');
        }
      } else {
        // Android < 10: Background ist mit Foreground Permission einbegriffen
        console.log('[ANDROID-PERMISSION] Android < 10 - background included with foreground');
      }
      
    } catch (error) {
      console.error('[ANDROID-PERMISSION] Background permission request failed:', error);
      this.config.enableBackgroundUpdates = false;
    }
  }
  
  /** Zeige Rationale für Background-Permission */
  private async showBackgroundPermissionRationale(): Promise<void> {
    return new Promise((resolve) => {
      // Hier könnten Sie einen Alert oder Modal zeigen
      // Für jetzt nur Console-Log
      console.log(`
  [ANDROID-PERMISSION] ==========================================
  Background-Standort benötigt für:
  - ETA-Updates auch wenn App im Hintergrund ist  
  - Automatische Benachrichtigungen bei Verspätungen
  - Batterie-optimierte Standorterfassung
  ==========================================
      `);
      
      // In einer echten App würden Sie hier einen Dialog zeigen:
      
      Alert.alert(
        "Hintergrund-Standort erlauben",
        "Diese App benötigt Zugriff auf den Standort im Hintergrund für automatische ETA-Updates und Benachrichtigungen.",
        [
          { text: "Abbrechen", onPress: () => resolve() },
          { text: "Erlauben", onPress: () => resolve() }
        ]
      );
      
      
      setTimeout(resolve, 1000); // Simuliere User-Interaction
    });
  }
  
  /** Leite zu Einstellungen weiter für Background-Permission */
  private async promptSettingsForBackgroundLocation(): Promise<void> {
    console.log(`
  [ANDROID-PERMISSION] ==========================================
  Background-Standort in Einstellungen aktivieren:
  1. App-Einstellungen öffnen
  2. Berechtigungen → Standort  
  3. "Jederzeit" oder "Immer erlauben" wählen
  ==========================================
    `);
    
    // In einer echten App:
    
    Alert.alert(
      "Einstellungen öffnen",
      "Bitte aktivieren Sie 'Immer erlauben' für den Standort in den App-Einstellungen.",
      [
        { text: "Abbrechen" },
        { text: "Einstellungen", onPress: () => Linking.openSettings() }
      ]
    );
    
  }
  
  /** Hilfsmethode: Prüfe ob Background-Permission verfügbar ist */
  public async hasBackgroundLocationPermission(): Promise<boolean> {
    try {
      const bg = await Location.getBackgroundPermissionsAsync();
      return bg.status === 'granted';
    } catch {
      return false;
    }
  }
  
  /** Public API: Re-request Background Permission (für Settings-Rückkehr) */
  public async recheckBackgroundPermission(): Promise<boolean> {
    if (Platform.OS === 'android') {
      const hasPermission = await this.hasBackgroundLocationPermission();
      if (hasPermission && !this.config.enableBackgroundUpdates) {
        console.log('[RECHECK] Background permission now available - enabling background updates');
        this.config.enableBackgroundUpdates = true;
        await this.startBackgroundLocation();
      }
      return hasPermission;
    }
    return this.config.enableBackgroundUpdates;
  }

  /** Start background location with Expo TaskManager */
  private async startBackgroundLocation() {
    if (!this.config.enableBackgroundUpdates) {
      console.log(`[BACKGROUND] Background updates disabled, skipping`);
      return;
    }

    console.log(`[BACKGROUND] Starting background location monitoring with:`, {
      accuracy: this.config.significantChangesOnly ? 'Lowest' : 'Balanced',
      distanceInterval: `${this.config.coarseDistanceInterval}m`,
      timeInterval: `${this.config.coarseTimeIntervalMs}ms`,
      powerStrategy: this.config.significantChangesOnly ? 'Ultra-Low Power (iOS SLC)' : 'Low Power (Coarse + GPS Bursts)',
    });

    const options: Location.LocationTaskOptions = {
      accuracy: Location.Accuracy.Balanced,
      distanceInterval: this.config.coarseDistanceInterval, // meters
   //   timeInterval: this.config.coarseTimeIntervalMs,       // ms (soft) only android
      pausesUpdatesAutomatically: true,
      showsBackgroundLocationIndicator: false,
      foregroundService: Platform.select({
        android: {
          notificationTitle: 'Standort aktiv',
          notificationBody: 'ETA-Updates im Hintergrund',
        },
        default: undefined,
      }),
    };

    const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (!started) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, options);
    } else {
      // Update options by stopping/restarting (Expo doesn’t support live reconfig)
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, options);
    }
  }

  /** Foreground responsiveness (optional) */
  private fgWatchSub: Location.LocationSubscription | null = null;
  private async startForegroundCoarseWatch() {
    if (this.fgWatchSub) {
      console.log(`[FOREGROUND] Foreground watch already active, skipping`);
      return;
    }
    
    console.log(`[FOREGROUND] Starting foreground coarse location watch:`, {
      accuracy: 'Balanced',
      distanceInterval: `${this.config.coarseDistanceInterval}m`,
      timeInterval: `${this.config.coarseTimeIntervalMs}ms`,
    });
    
    this.fgWatchSub = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.Balanced, distanceInterval: this.config.coarseDistanceInterval, timeInterval: this.config.coarseTimeIntervalMs },
      (loc) => this.handleIncomingLocation(loc, 'coarse-fg')
    );
    
    console.log(`[FOREGROUND] Foreground location watch started`);
  }

  /** Background task entry — called from TaskManager */
  public async _handleBgLocation(loc: Location.LocationObject) {
    console.log('handleBgLocation');
    await this.handleIncomingLocation(loc, 'bg');
  }

  /** Shared location pipeline */
  private async handleIncomingLocation(loc: Location.LocationObject, source: 'bg'|'coarse-fg'|'burst') {
    const data: LocationData = {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy ?? 9999,
      timestamp: loc.timestamp ?? Date.now(),
      isHighAccuracy: (loc.coords.accuracy ?? 9999) <= (HIGH_ACCURACY_TARGET_M ?? 9999),
    };

    console.log(`[LOCATION] ${source.toUpperCase()} update received:`, {
      lat: data.latitude.toFixed(6),
      lng: data.longitude.toFixed(6),
      accuracy: `${data.accuracy}m`,
      isHighAccuracy: data.isHighAccuracy,
      locationType: data.isHighAccuracy ? 'GPS (High-Accuracy)' : 'Coarse (Low-Power)',
      timestamp: new Date(data.timestamp).toLocaleTimeString(),
      source: source,
    });

    const significant = this.isSignificant(data);
    if (!significant) {
      console.log(`[LOCATION] Update ignored - not significant (distance/cooldown threshold not met)`);
      return;
    }

    this.current = data;
    await this.persistState();

    console.log(`[LOCATION] ${data.isHighAccuracy ? 'GPS (HIGH-ACCURACY)' : 'COARSE (LOW-POWER)'} location accepted:`, {
      lat: data.latitude.toFixed(6),
      lng: data.longitude.toFixed(6),
      accuracy: `${data.accuracy}m`,
      source: source,
      locationType: data.isHighAccuracy ? 'GPS (High-Accuracy)' : 'Coarse (Low-Power)',
      powerMode: data.isHighAccuracy ? 'High Power (GPS Active)' : 'Low Power (Coarse Only)',
    });

    // Notify app layer
    this.locationChangeCb?.(data);

    // Event-driven GPS burst if we’re on a coarse fix and candidate thresholds hit
    if (!data.isHighAccuracy && this.shouldBurst(data)) {
        // maybe remove this: because OS will trigger burst anyway if distance is met
      console.log(`[LOCATION] 🔋 Coarse location detected - triggering GPS burst for ETA calculation (accuracy: ${data.accuracy}m)`);
      await this.triggerGpsBurst();
    } else if (this.etaProvider && data.isHighAccuracy) {
      // Update ETA when we already got a precise point
      console.log(`[LOCATION] 🎯 GPS location received - updating ETA with high-accuracy data...`);
      const eta = await this.safeGetEta({ latitude: data.latitude, longitude: data.longitude });
      this.lastEtaMin = eta;
      await AsyncStorage.setItem(KEY_LAST_ETA, String(eta));
      console.log(`[LOCATION] ✅ ETA updated: ${eta} minutes (using GPS data)`);
    } else if (data.isHighAccuracy) {
      console.log(`[LOCATION] 🎯 GPS location received but no ETA provider configured`);
    } else {
      console.log(`[LOCATION] 🔋 Coarse location accepted - no GPS burst needed (within thresholds)`);
    }
  }

  /** Significance check: distance & cooldown */
  private isSignificant(next: LocationData): boolean {
    if (!this.current) {
      console.log(`[SIGNIFICANCE] First location, accepting`);
      return true;
    }
    
    const dist = distanceMeters(this.current, next);
    console.log(`[SIGNIFICANCE] Distance check: ${dist.toFixed(0)}m vs ${this.config.coarseDistanceInterval}m threshold`);

    // At least min movement OR at least hysteresis if recently updated
    if (dist < this.config.coarseDistanceInterval) {
      console.log(`[SIGNIFICANCE] Distance too small (${dist.toFixed(0)}m < ${this.config.coarseDistanceInterval}m)`);
      return false;
    }

    // Cooldown from last accepted fix (not only bursts)
    const since = Date.now() - (this.current?.timestamp ?? 0);
    if (since < 60_000) {
      console.log(`[SIGNIFICANCE] Cooldown active (${Math.round(since/1000)}s < 60s)`);
      return false;
    }

    console.log(`[SIGNIFICANCE] Location change is significant (distance: ${dist.toFixed(0)}m, time: ${Math.round(since/1000)}s)`);
    return true;
  }

  /** Decide if we should start a GPS burst based on distance & ETA deltas and cooldown */
  private shouldBurst(candidate: LocationData): boolean {
    console.log('[BURST-CHECK] Checking if we should burst');
    if (this.isBurstActive) {
      console.log(`[BURST-CHECK] GPS burst already active, skipping`);
      return false;
    }

    // Global burst cooldown
    const timeSinceLastBurst = Date.now() - this.lastBurstAt;
    console.log('[BURST-CHECK] Time since last burst:', timeSinceLastBurst);
    console.log('[BURST-CHECK] Cooldown threshold:', this.config.cooldownMs);
    if (timeSinceLastBurst < this.config.cooldownMs) {
      console.log(`[BURST-CHECK] Burst cooldown active (${Math.round(timeSinceLastBurst/1000)}s < ${Math.round(this.config.cooldownMs/1000)}s)`);
      return false;
    }

    // Distance since last precise/coarse fix
    const prev: LatLng | null = this.current ? { latitude: this.current.latitude, longitude: this.current.longitude } : null;
    const moved = prev ? distanceMeters(prev, candidate) : Infinity;

    const mode = this.config.mode;
    const distTrigger = THRESHOLDS[mode].dist;
    const distOk = moved >= distTrigger + this.config.hysteresisMeters * 0; // hysteresis optional here

    // Rough ETA heuristic BEFORE burst (use last known ETA; we can’t compute accurate ETA without routing)
    const etaRel = THRESHOLDS[mode].etaPct;
    const etaAbs = THRESHOLDS[mode].etaMin;
    const etaChanged = etaDeltaSignificant(this.lastEtaMin, this.lastEtaMin /* placeholder */, etaRel, etaAbs);

    const shouldBurst = distOk || etaChanged;
    console.log(`[BURST-CHECK] Should burst: ${shouldBurst} (distance: ${distOk}, ETA: ${etaChanged})`);
    
    return shouldBurst;
  }

  /** Trigger one GPS burst and compute ETA */
  public async triggerGpsBurst() {
    if (this.isBurstActive) {
      console.log(`[GPS-BURST] Already active, skipping`);
      return;
    }
    
    console.log(`[GPS-BURST] 🚀 Starting high-accuracy GPS burst (GPS chip activated for precise location)...`);
    this.isBurstActive = true;
    this.lastBurstAt = Date.now();
    await AsyncStorage.setItem(KEY_LAST_BURST_AT, String(this.lastBurstAt));

    try {
      console.log(`[GPS-BURST] 📡 GPS chip active - requesting high-accuracy position...`);
      const precise = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      console.log(`[GPS-BURST] 🎯 GPS position acquired successfully:`, {
        lat: precise.coords.latitude.toFixed(6),
        lng: precise.coords.longitude.toFixed(6),
        accuracy: `${precise.coords.accuracy}m`,
        locationType: 'GPS (High-Accuracy)',
        powerMode: 'High Power (GPS Active)',
      });

      // Pipe through handler as high-accuracy fix
      await this.handleIncomingLocation(precise, 'burst');

    } catch (e) {
      console.warn('[GPS-BURST] GPS burst failed:', e);
    } finally {
      this.isBurstActive = false;
      console.log(`[GPS-BURST] 🔋 GPS burst completed - returning to low-power coarse monitoring`);
    }
  }

  /** Background fetch fallback: request one coarse fix */
  public async requestCoarseFix(): Promise<LocationData | null> {
    console.log('requestCoarseFix');
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await this.handleIncomingLocation(loc, 'coarse-fg');
      return this.current;
    } catch (e) {
      console.warn('requestCoarseFix failed', e);
      return null;
    }
  }

  /** Public API: Request a location update (alias for requestCoarseFix) */
  public async requestLocationUpdate(): Promise<LocationData | null> {
    return this.requestCoarseFix();
  }

  /** Background fetch registration */
  private async ensureBackgroundFetch() {
    const status = await BackgroundFetch.getStatusAsync();
    if (status === BackgroundFetch.BackgroundFetchStatus.Restricted || status === BackgroundFetch.BackgroundFetchStatus.Denied) {
      console.warn('BackgroundFetch not available');
      return;
    }
    try {
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 60, // iOS min 15 min
        stopOnTerminate: false,
        startOnBoot: true,
      });
    } catch (e) {
      console.warn('registerTaskAsync error', e);
    }
  }

  /** Persistence */
  private async persistState() {
    try {
      if (this.current) {
        await AsyncStorage.setItem(KEY_LAST_FIX, JSON.stringify(this.current));
      }
    } catch {}
  }
  private async restoreState() {
    try {
      const fix = await AsyncStorage.getItem(KEY_LAST_FIX);
      if (fix) this.current = JSON.parse(fix);
      const eta = await AsyncStorage.getItem(KEY_LAST_ETA);
      if (eta) this.lastEtaMin = Number(eta) || 0;
      const burstAt = await AsyncStorage.getItem(KEY_LAST_BURST_AT);
      if (burstAt) this.lastBurstAt = Number(burstAt) || 0;
    } catch {}
  }

  /** Provide ETA provider (e.g., call your backend/Maps API) */
  private async safeGetEta(origin: LatLng): Promise<number> {
    try {
      if (!this.etaProvider) return this.lastEtaMin; // no change
      const eta = await this.etaProvider(origin);
      return isFinite(eta) ? eta : this.lastEtaMin;
    } catch { return this.lastEtaMin; }
  }

  /** Public accessor */
  public getCurrent(): LocationData | null { return this.current; }

  /** Update config live (restart background location if needed) */
  public async updateConfig(next: Partial<LocationServiceConfig>) {
    this.config = { ...this.config, ...next };
    await this.startBackgroundLocation();
  }

  /** Cleanup */
  public async cleanup() {
    try {
      if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      }
      if (this.fgWatchSub) { this.fgWatchSub.remove(); this.fgWatchSub = null; }
      try { await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK); } catch {}
    } finally {
      // keep persisted state
    }
  }

  /** Background task registration (defineTask is top-level; here we ensure BF registered) */
  private async registerBackgroundTasks() {
    // No-op for Location task; already defined at top-level. Just ensure BF is ready.
    await this.ensureBackgroundFetch();
  }
}

// Export singleton
export const locationService = LocationService.getInstance();
