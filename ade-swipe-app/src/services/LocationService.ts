// locationService.expo.ts — Brain-Friendly Refactor
// Focus: Reduce cognitive load, clearer variable names, early returns, simpler conditions

import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, Linking, Platform, AppState, AppStateStatus } from 'react-native';
import { updateUserLocation } from '@/api/endpoints';

/** Task names */
export const LOCATION_TASK_NAME = 'background-location-task';
export const BACKGROUND_FETCH_TASK = 'background-fetch-task';

/** Storage keys */
const KEY_LAST_FIX = '@loc:lastFix';
const KEY_LAST_ETA = '@loc:lastEta';
const KEY_LAST_BURST_AT = '@loc:lastBurstAt';
const KEY_LAST_BACKEND_UPDATE = '@loc:lastBackendUpdate';

/** Types */
export type TravelMode = 'walk' | 'bike' | 'transit' | 'car';
export type LatLng = { latitude: number; longitude: number };
export interface LocationData extends LatLng { 
  accuracy: number; 
  timestamp: number; 
  isHighAccuracy: boolean;
}

export interface LocationServiceConfig {
  enableBackgroundUpdates: boolean;
  coarseDistanceInterval: number;
  coarseTimeIntervalMs: number;
  gpsBurstTimeoutMs: number;
  cooldownMs: number;
  hysteresisMeters: number;
  mode: TravelMode;
  etaMinMinutes: number;
  etaPercent: number;
  significantChangesOnly: boolean;
}

/** Mode thresholds */
export const THRESHOLDS: Record<TravelMode, { dist: number; etaMin: number; etaPct: number; cooldownMs: number }> = {
  walk:   { dist: 220,  etaMin: 2, etaPct: 0.20, cooldownMs: 120_000 },
  bike:   { dist: 420,  etaMin: 3, etaPct: 0.25, cooldownMs: 120_000 },
  transit:{ dist: 520,  etaMin: 5, etaPct: 0.25, cooldownMs: 180_000 },
  car:    { dist: 1000, etaMin: 5, etaPct: 0.30, cooldownMs: 180_000 },
};

/** Accuracy targets */
const HIGH_ACCURACY_TARGET_M = Platform.select({
  ios: __DEV__ ? 100 : 50,
  android: 50,
});

/** Internal singleton reference used by tasks */
let _singleton: LocationService | null = null;

/** Top-level TaskManager handlers */
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  console.log('[TASK] Location task started');
  if (error) { 
    console.warn('[TASK] Location error', error); 
    return; 
  }
  
  const svc = _singleton ?? LocationService.getInstance();
  try {
    const { locations } = (data ?? {}) as { locations?: Location.LocationObject[] };
    const hasLocations = locations && locations.length > 0;
    if (hasLocations) {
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
    await svc.triggerGpsBurst();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('[TASK] Background fetch error', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

/** Utility: Haversine distance in meters */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const EARTH_RADIUS_M = 6371e3;
  const lat1Rad = a.latitude * Math.PI / 180;
  const lat2Rad = b.latitude * Math.PI / 180;
  const deltaLatRad = (b.latitude - a.latitude) * Math.PI / 180;
  const deltaLngRad = (b.longitude - a.longitude) * Math.PI / 180;
  
  const a_calc = Math.sin(deltaLatRad/2)**2 + Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(deltaLngRad/2)**2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a_calc), Math.sqrt(1 - a_calc));
}

/** Check if ETA change is significant */
function isEtaChangeSignificant(oldMinutes: number, newMinutes: number, percentThreshold: number, absoluteThreshold: number): boolean {
  const absoluteChange = Math.abs(newMinutes - oldMinutes);
  const relativeChange = oldMinutes > 0 ? absoluteChange / oldMinutes : 1;
  
  const absoluteThresholdMet = absoluteChange >= absoluteThreshold;
  const relativeThresholdMet = relativeChange >= percentThreshold;
  
  return absoluteThresholdMet || relativeThresholdMet;
}

/** Pluggable ETA provider */
export type EtaProvider = (origin: LatLng) => Promise<number>; // minutes

export class LocationService {
  private static _instance: LocationService | null = null;
  static getInstance() { 
    if (!this._instance) this._instance = new LocationService(); 
    return this._instance; 
  }

  private current: LocationData | null = null;
  private lastBackendUpdate: Date | undefined = undefined;
  private lastBurstAt = 0;
  private isBurstActive = false;
  private etaProvider: EtaProvider | null = null;
  private locationChangeCb: ((loc: LocationData) => void) | null = null;
  private failedBackendUpdates: Array<{ data: LocationData; timestamp: number; retryCount: number }> = [];
  private maxRetries = 3;
  private retryDelayMs = 5000; // 5 seconds
  private fgWatchSub: Location.LocationSubscription | null = null;
  private staticUserInterval: ReturnType<typeof setInterval> | null = null;
  private lastBackendUpdateTimestamp = 0;
  private appStateSubscription: ReturnType<typeof AppState.addEventListener> | null = null;

  public config: LocationServiceConfig = {
    enableBackgroundUpdates: true,
    coarseDistanceInterval: 500,
    coarseTimeIntervalMs: 60_000,
    gpsBurstTimeoutMs: 30_000,
    cooldownMs: THRESHOLDS.walk.cooldownMs,
    hysteresisMeters: 200,
    mode: 'walk',
    etaMinMinutes: THRESHOLDS.walk.etaMin,
    etaPercent: THRESHOLDS.walk.etaPct,
    significantChangesOnly: false,
  };

  private readonly STATIC_USER_UPDATE_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

  private constructor() {
    _singleton = this;
    // DISABLED: LocationService completely disabled - not setting up AppState listener
    // this.setupAppStateListener();
    console.log('[LocationService] DISABLED - Constructor called but service inactive');
  }

  /** Public API */
  public onLocationChange(cb: (location: LocationData) => void) { 
    this.locationChangeCb = cb; 
  }
  
  public setTravelMode(mode: TravelMode) {
    this.config.mode = mode;
    this.config.cooldownMs = THRESHOLDS[mode].cooldownMs;
    this.config.etaMinMinutes = THRESHOLDS[mode].etaMin;
    this.config.etaPercent = THRESHOLDS[mode].etaPct;
  }
  
  public setEtaProvider(provider: EtaProvider) { 
    this.etaProvider = provider; 
  }

  /** Setup AppState listener for foreground/background transitions */
  private setupAppStateListener() {
    this.appStateSubscription = AppState.addEventListener('change', this.handleAppStateChange.bind(this));
    console.log('[APPSTATE] AppState listener registered');
  }

  /** Handle AppState changes */
  private handleAppStateChange(nextAppState: AppStateStatus) {
    console.log(`[APPSTATE] App state changed to: ${nextAppState}`);
    
    if (nextAppState === 'active') {
      // App came to foreground
      this.handleAppForeground();
    } else if (nextAppState === 'background' || nextAppState === 'inactive') {
      // App went to background
      this.handleAppBackground();
    }
  }

  /** Handle app coming to foreground */
  private async handleAppForeground() {
    console.log('[APPSTATE] App came to foreground');
    
    // Check if we need to send an overdue backend update
    const timeSinceLastBackendUpdate = Date.now() - this.lastBackendUpdateTimestamp;
    const updateIsOverdue = timeSinceLastBackendUpdate >= this.STATIC_USER_UPDATE_INTERVAL_MS;
    
    if (updateIsOverdue && this.lastBackendUpdateTimestamp > 0) {
      const overdueMinutes = Math.round(timeSinceLastBackendUpdate / 60000);
      console.log(`[APPSTATE] Backend update is overdue by ${overdueMinutes} minutes, sending update now`);
      
      try {
        // Get current position and send to backend
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced
        });
        
        const data = this.createLocationData(location);
        await this.updateBackendWithGpsData(data);
        
        console.log(`[APPSTATE] Sent overdue backend update`);
      } catch (error) {
        console.error(`[APPSTATE] Failed to send overdue backend update:`, error);
      }
    }
    
    // Restart the static user interval if it was stopped
    if (!this.staticUserInterval) {
      console.log('[APPSTATE] Restarting static user interval');
      this.startStaticUserInterval();
    }
  }

  /** Handle app going to background */
  private handleAppBackground() {
    console.log('[APPSTATE] App went to background');
    
    // Pause the static user interval to save resources
    // (JavaScript timers don't reliably run in background anyway)
    this.stopStaticUserInterval();
    
    // Persist current state
    this.persistState();
  }

  /** Main initialization - early returns for cleaner flow */
  public async initialize(): Promise<{ background: boolean, foreground: boolean }> {
    // DISABLED: LocationService completely disabled
    console.log('[INIT] LocationService DISABLED - Skipping initialization');
    return { background: false, foreground: false };
    
    /* ORIGINAL CODE - uncomment to re-enable LocationService
    try {
      console.log(`[INIT] Starting LocationService initialization...`);

      const hasForegroundPermission = await Location.getForegroundPermissionsAsync();
      const hasBackgroundPermission = await Location.getBackgroundPermissionsAsync();
      
        //const hasForegroundPermission = await this.requestForegroundPermission();
        console.log(`[INIT] Foreground permission granted: ${hasForegroundPermission}`);
        if (!hasForegroundPermission.granted) {
          return { background: false, foreground: false };
        } else {
          await this.restoreState();
          await this.startForegroundCoarseWatch();
        }

        //await this.requestBackgroundPermission();
      if (hasBackgroundPermission.granted) {
        this.config.enableBackgroundUpdates = true;
        await this.registerBackgroundTasks();
        await this.startBackgroundLocation();
      } else {
        this.config.enableBackgroundUpdates = false;
      }
    

      console.log(`[INIT] LocationService initialization completed successfully`);
      
      // Start static user interval timer
      this.startStaticUserInterval();
      
      return { background: hasBackgroundPermission.granted, foreground: hasForegroundPermission.granted };
    } catch (e) {
      console.error('[INIT] LocationService initialization failed:', e);
      return { background: false, foreground: false };
    }
    */
  }

  /** Request foreground permission - extracted for clarity */
  private async requestForegroundPermission(): Promise<boolean> {
    const fg = await Location.requestForegroundPermissionsAsync();
    const isGranted = fg.status === 'granted';
    
    if (!isGranted) {
      console.warn('[INIT] Foreground permission denied');
      return false;
    }
    
    console.log(`[INIT] Foreground permission granted`);
    return true;
  }

  /** Request background permission based on platform */
  private async requestBackgroundPermission(): Promise<void> {
    const isAndroid = Platform.OS === 'android';
    
    if (isAndroid) {
      await this.handleAndroidBackgroundPermission();
    } else {
      await this.handleIosBackgroundPermission();
    }
  }

  /** Handle iOS background permission - simple case */
  private async handleIosBackgroundPermission(): Promise<void> {
    const bg = await Location.requestBackgroundPermissionsAsync();
    const isGranted = bg.status === 'granted';
    
    if (!isGranted) {
      console.warn('[INIT] iOS Background permission denied — running foreground only');
      this.config.enableBackgroundUpdates = false;
    } else {
      console.log(`[INIT] iOS Background permission granted`);
    }
  }

  /** Handle Android background permission - complex case with early returns */
  private async handleAndroidBackgroundPermission(): Promise<void> {
    try {
      console.log('[ANDROID-PERMISSION] Requesting Android background location...');
      
      const currentBg = await Location.getBackgroundPermissionsAsync();
      console.log('[ANDROID-PERMISSION] Current background status:', currentBg.status);
      
      const alreadyHasPermission = currentBg.status === 'granted';
      if (alreadyHasPermission) {
        console.log('[ANDROID-PERMISSION] Background permission already granted');
        return;
      }

      const isAndroid10Plus = (Platform.Version as number) >= 29;
      if (!isAndroid10Plus) {
        console.log('[ANDROID-PERMISSION] Android < 10 - background included with foreground');
        return;
      }

      // Android 10+ flow
      console.log('[ANDROID-PERMISSION] Android 10+ detected - requesting background permission...');
      await this.showBackgroundPermissionRationale();
      
      const bg = await Location.requestBackgroundPermissionsAsync();
      const backgroundGranted = bg.status === 'granted';
      
      if (backgroundGranted) {
        console.log('[ANDROID-PERMISSION] Android background permission granted!');
        return;
      }

      // Permission denied
      console.warn('[ANDROID-PERMISSION] Background permission denied');
      const cannotAskAgain = bg.canAskAgain === false;
      
      if (cannotAskAgain) {
        console.log('[ANDROID-PERMISSION] Cannot ask again - directing to settings');
        await this.promptSettingsForBackgroundLocation();
      }
      
      this.config.enableBackgroundUpdates = false;
      
    } catch (error) {
      console.error('[ANDROID-PERMISSION] Background permission request failed:', error);
      this.config.enableBackgroundUpdates = false;
    }
  }

  /** Show rationale for background permission */
  private async showBackgroundPermissionRationale(): Promise<void> {
    return new Promise((resolve) => {
      Alert.alert(
        "Allow Background Location",
        "This app requires background location access for automatic ETA updates and notifications.",
        [
          { text: "Cancel", onPress: () => resolve() },
          { text: "Allow", onPress: () => resolve() }
        ]
      );
    });
  }

  /** Prompt user to go to settings */
  private async promptSettingsForBackgroundLocation(): Promise<void> {
    Alert.alert(
      "Open Settings",
      "Please enable 'Always Allow' for location in the app settings.",
      [
        { text: "Cancel" },
        { text: "Settings", onPress: () => Linking.openSettings() }
      ]
    );
  }

  /** Check if background permission is available */
  public async hasBackgroundLocationPermission(): Promise<boolean> {
    try {
      const bg = await Location.getBackgroundPermissionsAsync();
      return bg.status === 'granted';
    } catch {
      return false;
    }
  }

  /** Re-check background permission after settings return */
  public async recheckBackgroundPermission(): Promise<boolean> {
    const isAndroid = Platform.OS === 'android';
    if (!isAndroid) {
      return this.config.enableBackgroundUpdates;
    }

    const hasPermission = await this.hasBackgroundLocationPermission();
    const needsToEnable = hasPermission && !this.config.enableBackgroundUpdates;
    
    if (needsToEnable) {
      console.log('[RECHECK] Background permission now available - enabling background updates');
      this.config.enableBackgroundUpdates = true;
      await this.startBackgroundLocation();
    }
    
    return hasPermission;
  }

  /** Start background location monitoring */
  private async startBackgroundLocation() {
    const backgroundDisabled = !this.config.enableBackgroundUpdates;
    if (backgroundDisabled) {
      console.log(`[BACKGROUND] Background updates disabled, skipping`);
      return;
    }

    console.log(`[BACKGROUND] Starting background location monitoring`);

    const options: Location.LocationTaskOptions = {
      accuracy: Location.Accuracy.Low,
      distanceInterval: this.config.coarseDistanceInterval,
      pausesUpdatesAutomatically: true,
      showsBackgroundLocationIndicator: false,
      foregroundService: Platform.select({
        android: {
          notificationTitle: 'Location active',
          notificationBody: 'ETA updates in background',
        },
        default: undefined,
      }),
    };

    const isAlreadyStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    
    if (isAlreadyStarted) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
    
    await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, options);
  }

  /** Start foreground location watching */
  private async startForegroundCoarseWatch() {
    const alreadyWatching = this.fgWatchSub !== null;
    if (alreadyWatching) {
      console.log(`[FOREGROUND] Foreground watch already active, skipping`);
      return;
    }
    
    console.log(`[FOREGROUND] Starting foreground coarse location watch`);
    
    this.fgWatchSub = await Location.watchPositionAsync(
      { 
        accuracy: Location.Accuracy.Balanced, 
        distanceInterval: this.config.coarseDistanceInterval, 
        timeInterval: this.config.coarseTimeIntervalMs 
      },
      (loc) => this.handleIncomingLocation(loc, 'coarse-fg')
    );
    
    console.log(`[FOREGROUND] Foreground location watch started`);
  }

  /** Start interval for static user updates */
  private startStaticUserInterval() {
    // Clear any existing interval
    if (this.staticUserInterval) {
      clearInterval(this.staticUserInterval);
    }
    
    console.log(`[STATIC-USER] Starting 15-minute backend update interval`);
    
    this.staticUserInterval = setInterval(async () => {
      try {
        console.log(`[STATIC-USER] 15-minute interval triggered`);
        
        // Check if we have a current location
        if (!this.current) {
          console.log(`[STATIC-USER] No current location, requesting new location`);
          const location = await this.requestLocationUpdate();
          if (location) {
            await this.updateBackendWithGpsData(location);
          }
          return;
        }
        
        // Check if we've already updated recently (due to movement)
        const timeSinceLastBackendUpdate = Date.now() - this.lastBackendUpdateTimestamp;
        const recentlyUpdated = timeSinceLastBackendUpdate < this.STATIC_USER_UPDATE_INTERVAL_MS;
        
        if (recentlyUpdated) {
          console.log(`[STATIC-USER] Backend already updated ${Math.round(timeSinceLastBackendUpdate / 1000)}s ago, skipping`);
          return;
        }
        
        // Get current position and send to backend
        console.log(`[STATIC-USER] Getting current position for backend update`);
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced
        });
        
        const data = this.createLocationData(location);
        await this.updateBackendWithGpsData(data);
        
        console.log(`[STATIC-USER] Backend updated with static user location`);
      } catch (error) {
        console.error(`[STATIC-USER] Failed to update backend for static user:`, error);
      }
    }, this.STATIC_USER_UPDATE_INTERVAL_MS);
  }

  /** Stop static user interval */
  private stopStaticUserInterval() {
    if (this.staticUserInterval) {
      clearInterval(this.staticUserInterval);
      this.staticUserInterval = null;
      console.log(`[STATIC-USER] Stopped 15-minute backend update interval`);
    }
  }

  /** Background task entry point */
  public async _handleBgLocation(loc: Location.LocationObject) {
    await this.handleIncomingLocation(loc, 'bg');
  }

  /** Main location processing pipeline */
  private async handleIncomingLocation(loc: Location.LocationObject, source: 'bg'|'coarse-fg'|'burst') {
    const data = this.createLocationData(loc);
    this.logLocationUpdate(data, source);

    const isSignificant = this.isLocationSignificant(data);
    if (!isSignificant) {
      console.log(`[LOCATION] Update ignored - not significant`);
      return;
    }

    await this.processSignificantLocation(data, source);
  }

  /** Create LocationData from raw location */
  private createLocationData(loc: Location.LocationObject): LocationData {
    const accuracy = loc.coords.accuracy ?? 9999;
    const highAccuracyThreshold = HIGH_ACCURACY_TARGET_M ?? 9999;
    
    return {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: accuracy,
      timestamp: loc.timestamp ?? Date.now(),
      isHighAccuracy: accuracy <= highAccuracyThreshold,
    };
  }

  /** Log location update for debugging */
  private logLocationUpdate(data: LocationData, source: string) {
    console.log(`[LOCATION] ${source.toUpperCase()} update received:`, {
      lat: data.latitude.toFixed(6),
      lng: data.longitude.toFixed(6),
      accuracy: `${data.accuracy}m`,
      isHighAccuracy: data.isHighAccuracy,
      timestamp: new Date(data.timestamp).toLocaleTimeString(),
    });
  }

  /** Process location that passed significance test */
  private async processSignificantLocation(data: LocationData, source: string) {
    const shouldBurst = source !== 'burst' && this.shouldStartGpsBurst(data);

    //this.lastAcceptedAt = Date.now();
    await this.persistState();

    console.log(`[LOCATION] Location accepted from ${source}`);
    console.log(`[LOCATION] shouldBurst: ${shouldBurst}`);

    if (source === 'burst') {
        await this.updateBackendWithGpsData(data).then(() => {
          this.locationChangeCb?.(data);
        });
        this.current = data;
        return;
      }
    
      // await this.maybeUpdateEtaFromCoarse(data);
    
      if (shouldBurst) {
        await this.triggerGpsBurst();
      }
  }

  public async forceBackendUpdate() {
    if (this.current) {
      await this.updateBackendWithGpsData(this.current);
    } else {
      const locationData = await this.requestLocationUpdate();
      if (locationData) {
        await this.updateBackendWithGpsData(locationData);
      }
    }
  };

  /** Update ETA using high-accuracy GPS data */
  private async updateBackendWithGpsData(data: LocationData) {
    console.log(`[LOCATION] Updating backend with GPS data...`);
    
    try {
      // For testing, use hardcoded user_id "1"
      const userId = "1";
      
      await updateUserLocation({
        latitude: data.latitude,
        longitude: data.longitude
      });
      
      this.lastBackendUpdate = new Date();
      this.lastBackendUpdateTimestamp = Date.now();
      
      // Persist the timestamp to AsyncStorage
      await this.persistState();
      
      console.log(`[LOCATION] Backend updated with GPS data for user ${userId}:`, {
        lat: data.latitude,
        lng: data.longitude,
        accuracy: data.accuracy,
        timestamp: new Date(data.timestamp).toISOString()
      });
      
      // Process any failed updates in the background
      this.processFailedUpdates();
    } catch (error) {
      console.error(`[LOCATION] Failed to update backend with GPS data:`, error);
      
      // Add to failed updates queue for retry
      this.failedBackendUpdates.push({
        data,
        timestamp: Date.now(),
        retryCount: 0
      });
      
      // Don't throw error to prevent breaking the location service
      // The location update will still be processed locally
    }
  }

  /** Process failed backend updates with retry logic */
  private async processFailedUpdates() {
    if (this.failedBackendUpdates.length === 0) return;
    
    const now = Date.now();
    const updatesToRetry = this.failedBackendUpdates.filter(
      update => now - update.timestamp > this.retryDelayMs && update.retryCount < this.maxRetries
    );
    
    if (updatesToRetry.length === 0) return;
    
    console.log(`[LOCATION] Retrying ${updatesToRetry.length} failed backend updates...`);
    
    for (const update of updatesToRetry) {
      try {
        const userId = "1"; // For testing
        
        await updateUserLocation({
          latitude: update.data.latitude,
          longitude: update.data.longitude
        });
        
        // Remove from failed updates
        this.failedBackendUpdates = this.failedBackendUpdates.filter(u => u !== update);
        console.log(`[LOCATION] Successfully retried backend update for user ${userId}`);
      } catch (error) {
        update.retryCount++;
        console.error(`[LOCATION] Retry ${update.retryCount} failed for backend update:`, error);
        
        // Remove if max retries reached
        if (update.retryCount >= this.maxRetries) {
          this.failedBackendUpdates = this.failedBackendUpdates.filter(u => u !== update);
          console.warn(`[LOCATION] Max retries reached for backend update, giving up`);
        }
      }
    }
  }

  /** Manually trigger retry of failed backend updates */
  public async retryFailedBackendUpdates(): Promise<void> {
    await this.processFailedUpdates();
  }

  /** Get status of failed backend updates */
  public getFailedBackendUpdatesStatus(): { count: number; oldestTimestamp?: number } {
    if (this.failedBackendUpdates.length === 0) {
      return { count: 0 };
    }
    
    const oldestTimestamp = Math.min(...this.failedBackendUpdates.map(u => u.timestamp));
    return {
      count: this.failedBackendUpdates.length,
      oldestTimestamp
    };
  }

  /** Clear old failed updates (older than 1 hour) */
  public clearOldFailedUpdates(): void {
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    const initialCount = this.failedBackendUpdates.length;
    
    this.failedBackendUpdates = this.failedBackendUpdates.filter(
      update => update.timestamp > oneHourAgo
    );
    
    const clearedCount = initialCount - this.failedBackendUpdates.length;
    if (clearedCount > 0) {
      console.log(`[LOCATION] Cleared ${clearedCount} old failed backend updates`);
    }
  }

  /** Test method to manually trigger a backend update (for testing purposes) */
  public async testBackendUpdate(): Promise<void> {
    if (!this.current) {
      console.warn('[LOCATION] No current location available for testing');
      return;
    }
    
    console.log('[LOCATION] Testing backend update with current location...');
    await this.updateBackendWithGpsData(this.current);
  }

  /** Check if location change is significant - early returns */
  private isLocationSignificant(next: LocationData): boolean {
    const isFirstLocation = !this.current;
    if (isFirstLocation) {
      console.log(`[SIGNIFICANCE] First location, accepting`);
      return true;
    }
    
    const distance = distanceMeters(this.current!, next);
    const distanceThreshold = this.config.coarseDistanceInterval;
    const distanceIsTooSmall = distance < distanceThreshold;
    
    if (distanceIsTooSmall) {
      console.log(`[SIGNIFICANCE] Distance too small (${distance.toFixed(0)}m < ${distanceThreshold}m)`);
      return false;
    }

    const timeSinceLastUpdate = Date.now() - (this.current?.timestamp ?? 0);
    const cooldownPeriod = 60_000; // 60 seconds
    const stillInCooldown = timeSinceLastUpdate < cooldownPeriod;
    
    if (stillInCooldown) {
      console.log(`[SIGNIFICANCE] Cooldown active (${Math.round(timeSinceLastUpdate/1000)}s < 60s)`);
      return false;
    }

    console.log(`[SIGNIFICANCE] Location change is significant`);
    return true;
  }

  /** Decide if we should start GPS burst - simplified logic */
  private shouldStartGpsBurst(candidate: LocationData): boolean {
    const burstAlreadyActive = this.isBurstActive;
    if (burstAlreadyActive) {
      console.log(`[BURST-CHECK] GPS burst already active, skipping`);
      return false;
    }

    const timeSinceLastBurst = Date.now() - this.lastBurstAt;
    const burstInCooldown = timeSinceLastBurst < this.config.cooldownMs;
    
    if (burstInCooldown) {
      console.log(`[BURST-CHECK] Burst cooldown active`);
      return false;
    }

    const hasMovedEnough = this.hasMovedEnoughForBurst(candidate);
    console.log(`[BURST-CHECK] Should burst: ${hasMovedEnough}`);
    
    return hasMovedEnough;
  }

  /** Check if movement justifies GPS burst */
  private hasMovedEnoughForBurst(candidate: LocationData): boolean {
    const noPreviousLocation = !this.current;
    if (noPreviousLocation) {
      return true;
    }

    console.log('[BURST-CHECK] Current location:', this.current);
    console.log('[BURST-CHECK] Candidate location:', candidate);
    const distance = distanceMeters(this.current!, candidate);
    const mode = this.config.mode;
    const distanceThreshold = THRESHOLDS[mode].dist;
    
    return distance >= distanceThreshold;
  }

  /** Trigger GPS burst for precise location */
  public async triggerGpsBurst() {
    const burstAlreadyActive = this.isBurstActive;
    if (burstAlreadyActive) {
      console.log(`[GPS-BURST] Already active, skipping`);
      return;
    }
    
    console.log(`[GPS-BURST] Starting high-accuracy GPS burst...`);
    this.isBurstActive = true;
    this.lastBurstAt = Date.now();
    await AsyncStorage.setItem(KEY_LAST_BURST_AT, String(this.lastBurstAt));

    try {
      const precise = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High
      });

      console.log(`[GPS-BURST] GPS position acquired successfully`);
      await this.handleIncomingLocation(precise, 'burst');

    } catch (e) {
      console.warn('[GPS-BURST] GPS burst failed:', e);
    } finally {
      this.isBurstActive = false;
      console.log(`[GPS-BURST] GPS burst completed`);
    }
  }

  /** Register background tasks */
  private async registerBackgroundTasks() {
    await this.ensureBackgroundTask();
  }

  /** Ensure background fetch is registered */
  private async ensureBackgroundTask() {
    const status = await BackgroundTask.getStatusAsync();
    const isRestricted = status === BackgroundTask.BackgroundTaskStatus.Restricted;
    const isDenied = status === BackgroundTask.BackgroundTaskStatus.Restricted;
        
    if (isRestricted || isDenied) {
      console.warn('BackgroundTask not available');
      return;
    }

    try {
      await BackgroundTask.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: 60 * 60,
        //stopOnTerminate: false,
        //startOnBoot: true,
      });
    } catch (e) {
      console.warn('registerTaskAsync error', e);
    }
  }

  /** Persist current state */
  private async persistState() {
    const hasCurrentLocation = this.current !== null;
    if (!hasCurrentLocation) {
      return;
    }

    try {
      // Persist last backend update timestamp
      if (this.lastBackendUpdateTimestamp > 0) {
        await AsyncStorage.setItem(KEY_LAST_BACKEND_UPDATE, String(this.lastBackendUpdateTimestamp));
      }
    } catch {
      // Silent fail for persistence
    }
  }

  /** Restore state from storage */
  private async restoreState() {
    try {
      // Don't restore location data - always get fresh location
      // const fix = await AsyncStorage.getItem(KEY_LAST_FIX);
      // if (fix) this.current = JSON.parse(fix);

      const eta = await AsyncStorage.getItem(KEY_LAST_ETA);
      if (eta) this.lastBackendUpdate = undefined;

      const burstAt = await AsyncStorage.getItem(KEY_LAST_BURST_AT);
      if (burstAt) this.lastBurstAt = Number(burstAt) || 0;

      const backendUpdate = await AsyncStorage.getItem(KEY_LAST_BACKEND_UPDATE);
      if (backendUpdate) this.lastBackendUpdateTimestamp = Number(backendUpdate) || 0;

      console.log('[RESTORE] State restored without cached location data');
      console.log('[RESTORE] Last backend update timestamp:', this.lastBackendUpdateTimestamp ? new Date(this.lastBackendUpdateTimestamp).toISOString() : 'never');
    } catch {
      // Silent fail for restore
    }
  }

  /** Request coarse location fix */
  public async requestCoarseFix(): Promise<LocationData | null> {
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Low
      });

      // For initial location requests, always accept the location
      const data = this.createLocationData(loc);

      // If this is the first location or we want to force an update
      if (!this.current) {
        console.log('[COARSE-FIX] First location, accepting directly');
        this.current = data;
        this.locationChangeCb?.(data);
        await this.persistState();
        return data;
      }

      // Otherwise use normal handling
      await this.handleIncomingLocation(loc, 'coarse-fg');
      return this.current;
    } catch (e) {
      console.warn('requestCoarseFix failed', e);
      return null;
    }
  }

  /** Public API: Request location update */
  public async requestLocationUpdate(): Promise<LocationData | null> {
    return this.requestCoarseFix();
  }

  /** Public getters */
  public getCurrent(): LocationData | null { 
    return this.current; 
  }

  /** Update configuration */
  public async updateConfig(updates: Partial<LocationServiceConfig>) {
    this.config = { ...this.config, ...updates };
    await this.startBackgroundLocation();
  }

  /** Cleanup resources */
  public async cleanup() {
    try {
      const hasLocationTask = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
      if (hasLocationTask) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      }
      
      const hasForegroundWatch = this.fgWatchSub !== null;
      if (hasForegroundWatch) { 
        this.fgWatchSub!.remove(); 
        this.fgWatchSub = null; 
      }
      
      // Stop static user interval
      this.stopStaticUserInterval();
      
      // Remove AppState listener
      if (this.appStateSubscription) {
        this.appStateSubscription.remove();
        this.appStateSubscription = null;
        console.log('[CLEANUP] AppState listener removed');
      }
      
      try { 
        await BackgroundTask.unregisterTaskAsync(BACKGROUND_FETCH_TASK); 
      } catch {
        // Silent fail for cleanup
      }
      
      // Clear old failed updates
      this.clearOldFailedUpdates();
    } catch {
      // Silent fail for cleanup
    }
  }
}

// Export singleton
export const locationService = LocationService.getInstance();