import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import { Platform } from 'react-native';

// Task names for background processing
const LOCATION_TASK_NAME = 'background-location-task';
const BACKGROUND_FETCH_TASK = 'background-fetch-task';

// Location update intervals (in milliseconds)
const COARSE_UPDATE_INTERVAL = 20 * 60 * 1000; // 20 minutes
const GPS_BURST_DURATION = 30 * 1000; // 30 seconds
const MIN_DISTANCE_FOR_UPDATE = 100; // 100 meters
const HYSTERESIS_THRESHOLD = 250; // 250 meters

// Location accuracy thresholds
const COARSE_ACCURACY = 1000; // 1km for coarse updates
const HIGH_ACCURACY = 50; // 50m for GPS bursts

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  isHighAccuracy: boolean;
}

export interface LocationServiceConfig {
  enableBackgroundUpdates: boolean;
  enableGPSBursts: boolean;
  coarseUpdateInterval: number;
  gpsBurstDuration: number;
}

export class LocationService {
  private static instance: LocationService;
  private currentLocation: LocationData | null = null;
  private lastUpdateTime: number = 0;
  private isGPSBurstActive: boolean = false;
  private locationSubscription: Location.LocationSubscription | null = null;
  private backgroundTaskRegistered: boolean = false;
  private config: LocationServiceConfig;

  private constructor() {
    this.config = {
      enableBackgroundUpdates: true,
      enableGPSBursts: true,
      coarseUpdateInterval: COARSE_UPDATE_INTERVAL,
      gpsBurstDuration: GPS_BURST_DURATION,
    };
  }

  public static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  /**
   * Initialize the location service
   */
  public async initialize(): Promise<boolean> {
    try {
      // Request permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.warn('Location permission denied');
        return false;
      }

      // Request background permissions on iOS
      if (Platform.OS === 'ios') {
        const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
        if (backgroundStatus.status !== 'granted') {
          console.warn('Background location permission denied');
          this.config.enableBackgroundUpdates = false;
        }
      }

      // Register background tasks
      if (this.config.enableBackgroundUpdates) {
        await this.registerBackgroundTasks();
      }

      // Start location monitoring
      await this.startLocationMonitoring();

      console.log('LocationService initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize LocationService:', error);
      return false;
    }
  }

  /**
   * Start location monitoring with hybrid strategy
   */
  private async startLocationMonitoring(): Promise<void> {
    try {
      // Start with coarse location updates
      await this.startCoarseLocationUpdates();

      // Set up periodic GPS bursts
      if (this.config.enableGPSBursts) {
        this.scheduleGPSBursts();
      }
    } catch (error) {
      console.error('Failed to start location monitoring:', error);
    }
  }

  /**
   * Start coarse location updates (low power)
   */
  private async startCoarseLocationUpdates(): Promise<void> {
    try {
      const locationOptions: Location.LocationOptions = {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: this.config.coarseUpdateInterval,
        distanceInterval: MIN_DISTANCE_FOR_UPDATE,
      };

      this.locationSubscription = await Location.watchPositionAsync(
        locationOptions,
        this.handleLocationUpdate.bind(this)
      );

      console.log('Started coarse location monitoring');
    } catch (error) {
      console.error('Failed to start coarse location updates:', error);
    }
  }

  /**
   * Handle location updates from both coarse and high-accuracy sources
   */
  private handleLocationUpdate(location: Location.LocationObject): void {
    const locationData: LocationData = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: location.coords.accuracy || 0,
      timestamp: location.timestamp,
      isHighAccuracy: location.coords.accuracy ? location.coords.accuracy <= HIGH_ACCURACY : false,
    };

    // Check if this is a significant location change
    if (this.isSignificantLocationChange(locationData)) {
      this.currentLocation = locationData;
      this.lastUpdateTime = Date.now();
      
      // Emit location change event
      this.onLocationChanged(locationData);
      
      console.log('Significant location change detected:', {
        lat: locationData.latitude,
        lng: locationData.longitude,
        accuracy: locationData.accuracy,
        isHighAccuracy: locationData.isHighAccuracy,
      });
    }
  }

  /**
   * Check if location change is significant enough to trigger update
   */
  private isSignificantLocationChange(newLocation: LocationData): boolean {
    if (!this.currentLocation) return true;

    const distance = this.calculateDistance(
      this.currentLocation.latitude,
      this.currentLocation.longitude,
      newLocation.latitude,
      newLocation.longitude
    );

    // Check distance threshold
    if (distance < MIN_DISTANCE_FOR_UPDATE) return false;

    // Check time threshold (avoid too frequent updates)
    const timeSinceLastUpdate = Date.now() - this.lastUpdateTime;
    if (timeSinceLastUpdate < 60000) return false; // Minimum 1 minute between updates

    return true;
  }

  /**
   * Schedule periodic GPS bursts for high-accuracy updates
   */
  private scheduleGPSBursts(): void {
    setInterval(async () => {
      if (!this.isGPSBurstActive) {
        await this.triggerGPSBurst();
      }
    }, this.config.coarseUpdateInterval);
  }

  /**
   * Trigger a GPS burst for high-accuracy location update
   */
  private async triggerGPSBurst(): Promise<void> {
    if (this.isGPSBurstActive) return;

    try {
      this.isGPSBurstActive = true;
      console.log('Starting GPS burst...');

      // Temporarily switch to high-accuracy mode
      const highAccuracyOptions: Location.LocationOptions = {
        accuracy: Location.Accuracy.High,
        timeInterval: 1000, // 1 second updates during burst
        distanceInterval: 10, // 10 meters
      };

      // Start high-accuracy monitoring
      const burstSubscription = await Location.watchPositionAsync(
        highAccuracyOptions,
        (location) => {
          // Wait for high accuracy
          if (location.coords.accuracy && location.coords.accuracy <= HIGH_ACCURACY) {
            this.handleLocationUpdate(location);
            this.stopGPSBurst(burstSubscription);
          }
        }
      );

      // Auto-stop burst after duration
      setTimeout(() => {
        this.stopGPSBurst(burstSubscription);
      }, this.config.gpsBurstDuration);

    } catch (error) {
      console.error('Failed to trigger GPS burst:', error);
      this.isGPSBurstActive = false;
    }
  }

  /**
   * Stop GPS burst and return to coarse monitoring
   */
  private stopGPSBurst(subscription: Location.LocationSubscription): void {
    subscription.remove();
    this.isGPSBurstActive = false;
    console.log('GPS burst completed');
  }

  /**
   * Register background tasks for location updates
   */
  private async registerBackgroundTasks(): Promise<void> {
    try {
      // Register background location task
      TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
        if (error) {
          console.error('Background location task error:', error);
          return;
        }
        
        if (data) {
          const { locations } = data as { locations: Location.LocationObject[] };
          if (locations && locations.length > 0) {
            this.handleLocationUpdate(locations[0]);
          }
        }
      });

      // Register background fetch task
      TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
        try {
          // Trigger location update in background
          await this.requestLocationUpdate();
          return BackgroundFetch.BackgroundFetchResult.NewData;
        } catch (error) {
          console.error('Background fetch task error:', error);
          return BackgroundFetch.BackgroundFetchResult.Failed;
        }
      });

      // Start background fetch
      await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
        minimumInterval: this.config.coarseUpdateInterval / 1000, // Convert to seconds
        stopOnTerminate: false,
        startOnBoot: true,
      });

      this.backgroundTaskRegistered = true;
      console.log('Background tasks registered successfully');
    } catch (error) {
      console.error('Failed to register background tasks:', error);
    }
  }

  /**
   * Request a single location update
   */
  public async requestLocationUpdate(): Promise<LocationData | null> {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 5000,
        distanceInterval: 10,
      });

      const locationData: LocationData = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy || 0,
        timestamp: location.timestamp,
        isHighAccuracy: location.coords.accuracy ? location.coords.accuracy <= HIGH_ACCURACY : false,
      };

      this.currentLocation = locationData;
      this.lastUpdateTime = Date.now();

      return locationData;
    } catch (error) {
      console.error('Failed to get current location:', error);
      return null;
    }
  }

  /**
   * Get current location
   */
  public getCurrentLocation(): LocationData | null {
    return this.currentLocation;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Event handler for location changes
   */
  private onLocationChanged(location: LocationData): void {
    // This will be replaced with a proper event system
    // For now, we'll use a callback approach
    if (this.locationChangeCallback) {
      this.locationChangeCallback(location);
    }
  }

  // Callback for location changes
  private locationChangeCallback: ((location: LocationData) => void) | null = null;

  /**
   * Set callback for location changes
   */
  public onLocationChange(callback: (location: LocationData) => void): void {
    this.locationChangeCallback = callback;
  }

  /**
   * Update configuration
   */
  public updateConfig(config: Partial<LocationServiceConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Clean up resources
   */
  public async cleanup(): Promise<void> {
    if (this.locationSubscription) {
      this.locationSubscription.remove();
      this.locationSubscription = null;
    }

    if (this.backgroundTaskRegistered) {
      try {
        await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
        this.backgroundTaskRegistered = false;
      } catch (error) {
        console.error('Failed to unregister background fetch task:', error);
      }
    }

    console.log('LocationService cleaned up');
  }
}

// Export singleton instance
export const locationService = LocationService.getInstance();
