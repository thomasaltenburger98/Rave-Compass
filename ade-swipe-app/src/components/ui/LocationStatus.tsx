import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocationStore, useCurrentLocation, useLocationStatus, useLocationConfig, useLocationLoading, useLocationUpdating, useLocationError, useLocationEnabled, useLocationPermission, useBackgroundPermission } from '@/state/useLocationStore';
import { locationService } from '@/services/LocationService';
import { colors } from '@/theme/tokens';

export const LocationStatus: React.FC = () => {
  const currentLocation = useCurrentLocation();
  const isInitialized = useLocationStatus();
  const config = useLocationConfig();
  const isLoading = useLocationLoading();
  const isUpdating = useLocationUpdating();
  const error = useLocationError();
  const isLocationEnabled = useLocationEnabled();
  const hasLocationPermission = useLocationPermission();
  const hasBackgroundPermission = useBackgroundPermission();
  const { requestLocationUpdate, updateConfig } = useLocationStore();
  
  // Backend status tracking
  const [backendStatus, setBackendStatus] = useState<{ count: number; oldestTimestamp?: number }>({ count: 0 });
  const [lastBackendUpdate, setLastBackendUpdate] = useState<Date | null>(null);

  // Update backend status periodically
  useEffect(() => {
    const updateBackendStatus = () => {
      const status = locationService.getFailedBackendUpdatesStatus();
      setBackendStatus(status);
    };

    // Update immediately
    updateBackendStatus();

    // Update every 5 seconds
    const interval = setInterval(updateBackendStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleRefreshLocation = async () => {
    await requestLocationUpdate();
  };

  const handleRetryFailedUpdates = async () => {
    try {
      await locationService.retryFailedBackendUpdates();
      // Update status after retry
      const status = locationService.getFailedBackendUpdatesStatus();
      setBackendStatus(status);
    } catch (error) {
      console.error('Failed to retry backend updates:', error);
    }
  };

  const handleTestBackendUpdate = async () => {
    try {
      await locationService.testBackendUpdate();
      // Update status after test
      const status = locationService.getFailedBackendUpdatesStatus();
      setBackendStatus(status);
    } catch (error) {
      console.error('Failed to test backend update:', error);
    }
  };

  const toggleBackgroundUpdates = () => {
    updateConfig({ enableBackgroundUpdates: !config.enableBackgroundUpdates });
  };

  const toggleGPSBursts = () => {
    updateConfig({ enableGPSBursts: !config.enableGPSBursts });
  };

  const getStatusColor = () => {
    if (error) return '#FF6B6B';
    if (isInitialized && isLocationEnabled) return '#4CAF50';
    if (isLoading) return '#FFA726';
    return '#9E9E9E';
  };

  const getStatusText = () => {
    if (error) return 'Error';
    if (isInitialized && isLocationEnabled) return 'Active';
    if (isLoading) return 'Initializing';
    return 'Inactive';
  };

  const getLocationText = () => {
    if (!currentLocation) return 'No location data';
    
    const accuracy = currentLocation.accuracy > 1000 
      ? `${(currentLocation.accuracy / 1000).toFixed(1)}km`
      : `${Math.round(currentLocation.accuracy)}m`;
    
    return `${currentLocation.latitude.toFixed(4)}, ${currentLocation.longitude.toFixed(4)} (±${accuracy})`;
  };

  const getLastUpdateText = () => {
    if (!currentLocation) return '';
    
    const now = Date.now();
    const diff = now - currentLocation.timestamp;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ${minutes % 60}m ago`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="location" size={20} color={getStatusColor()} />
          <Text style={styles.title}>Location Service</Text>
        </View>
        <View style={styles.statusContainer}>
          <View style={[styles.statusIndicator, { backgroundColor: getStatusColor() }]} />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>
      </View>

      {/* Location Data */}
      {currentLocation && (
        <View style={styles.locationData}>
          <Text style={styles.locationLabel}>Current Location:</Text>
          <Text style={styles.locationText}>{getLocationText()}</Text>
          <Text style={styles.timestampText}>{getLastUpdateText()}</Text>
          {currentLocation.isHighAccuracy && (
            <View style={styles.accuracyBadge}>
              <Ionicons name="checkmark-circle" size={12} color="#4CAF50" />
              <Text style={styles.accuracyText}>High Accuracy</Text>
            </View>
          )}
        </View>
      )}

      {/* Error Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="warning" size={16} color="#FF6B6B" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Configuration */}
      <View style={styles.configContainer}>
        <Text style={styles.configLabel}>Configuration:</Text>
        
        <View style={styles.configRow}>
          <TouchableOpacity 
            style={styles.configToggle} 
            onPress={toggleBackgroundUpdates}
            disabled={isLoading}
          >
            <Ionicons 
              name={config.enableBackgroundUpdates ? "checkmark-circle" : "ellipse-outline"} 
              size={20} 
              color={config.enableBackgroundUpdates ? "#4CAF50" : "#9E9E9E"} 
            />
            <Text style={styles.configText}>Background Updates</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.configRow}>
          <TouchableOpacity 
            style={styles.configToggle} 
            onPress={toggleGPSBursts}
            disabled={isLoading}
          >
            <Ionicons 
              name={config.enableGPSBursts ? "checkmark-circle" : "ellipse-outline"} 
              size={20} 
              color={config.enableGPSBursts ? "#4CAF50" : "#9E9E9E"} 
            />
            <Text style={styles.configText}>GPS Bursts</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.configRow}>
          <Text style={styles.configText}>
            Update Interval: {Math.round(config.coarseUpdateInterval / 60000)}min
          </Text>
        </View>

        <View style={styles.configRow}>
          <Text style={styles.configText}>
            GPS Burst Duration: {Math.round(config.gpsBurstDuration / 1000)}s
          </Text>
        </View>
      </View>

      {/* Backend Status */}
      <View style={styles.sectionContainer}>
        <Text style={styles.sectionTitle}>Backend Status</Text>
        
        <View style={styles.configRow}>
          <Text style={styles.configText}>
            Failed Updates: {backendStatus.count}
          </Text>
        </View>
        
        {backendStatus.count > 0 && (
          <View style={styles.configRow}>
            <TouchableOpacity 
              style={styles.retryButton} 
              onPress={handleRetryFailedUpdates}
            >
              <Ionicons name="refresh" size={16} color="white" />
              <Text style={styles.retryButtonText}>Retry Failed Updates</Text>
            </TouchableOpacity>
          </View>
        )}
        
        <View style={styles.configRow}>
          <TouchableOpacity 
            style={styles.testButton} 
            onPress={handleTestBackendUpdate}
          >
            <Ionicons name="send" size={16} color="white" />
            <Text style={styles.testButtonText}>Test Backend Update</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.configRow}>
          <Text style={styles.configText}>
            User ID: 1 (Testing)
          </Text>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity 
          style={[styles.actionButton, isUpdating && styles.actionButtonDisabled]} 
          onPress={handleRefreshLocation}
          disabled={isUpdating}
        >
          <Ionicons name="refresh" size={16} color="white" />
          <Text style={styles.actionButtonText}>
            {isUpdating ? 'Updating...' : 'Refresh Location'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    padding: 16,
    margin: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    color: 'white',
    fontSize: 18,
    fontFamily: 'SpaceGrotesk_700Bold',
    marginLeft: 8,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    textTransform: 'uppercase',
  },
  locationData: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 8,
  },
  locationLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginBottom: 4,
  },
  locationText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginBottom: 4,
  },
  timestampText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginBottom: 8,
  },
  accuracyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  accuracyText: {
    color: '#4CAF50',
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginLeft: 4,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#FF6B6B',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginLeft: 8,
  },
  configContainer: {
    marginBottom: 16,
  },
  configLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    marginBottom: 12,
  },
  configRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  configToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  configText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    marginLeft: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent.techno,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  actionButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    marginLeft: 8,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  retryButtonText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginLeft: 6,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.accent.techno,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  testButtonText: {
    color: 'white',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    marginLeft: 6,
  },
});
