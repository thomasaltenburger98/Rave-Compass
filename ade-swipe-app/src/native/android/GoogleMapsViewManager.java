package com.adeswipeapp.native;

import android.content.Context;
import android.view.View;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContext;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.uimanager.SimpleViewManager;
import com.facebook.react.uimanager.ThemedReactContext;
import com.facebook.react.uimanager.annotations.ReactProp;
import com.facebook.react.uimanager.events.RCTEventEmitter;
import com.google.android.gms.maps.MapView;
import com.google.android.gms.maps.OnMapReadyCallback;
import com.google.android.gms.maps.GoogleMap;

public class GoogleMapsViewManager extends SimpleViewManager<MapView> implements OnMapReadyCallback {
    private static final String REACT_CLASS = "GoogleMapsView";
    private static final String PROP_INITIAL_REGION = "initialRegion";
    private static final String PROP_MAP_TYPE = "mapType";
    private static final String PROP_SHOWS_USER_LOCATION = "showsUserLocation";
    private static final String PROP_SHOWS_MY_LOCATION_BUTTON = "showsMyLocationButton";
    private static final String PROP_SHOWS_COMPASS = "showsCompass";
    private static final String PROP_SHOWS_ZOOM_CONTROLS = "showsZoomControls";

    private ReactApplicationContext reactContext;
    private GoogleMapsModule mapsModule;

    public GoogleMapsViewManager(ReactApplicationContext reactContext) {
        this.reactContext = reactContext;
        this.mapsModule = new GoogleMapsModule(reactContext);
    }

    @NonNull
    @Override
    public String getName() {
        return REACT_CLASS;
    }

    @NonNull
    @Override
    protected MapView createViewInstance(@NonNull ThemedReactContext reactContext) {
        MapView mapView = new MapView(reactContext);
        mapView.onCreate(null);
        mapView.onResume();
        mapView.getMapAsync(this);
        
        return mapView;
    }

    @Override
    public void onMapReady(GoogleMap googleMap) {
        mapsModule.onMapReady(googleMap);
    }

    @ReactProp(name = PROP_INITIAL_REGION)
    public void setInitialRegion(MapView mapView, @Nullable com.facebook.react.bridge.ReadableMap initialRegion) {
        if (initialRegion != null && mapsModule.getGoogleMap() != null) {
            double latitude = initialRegion.getDouble("latitude");
            double longitude = initialRegion.getDouble("longitude");
            double latitudeDelta = initialRegion.getDouble("latitudeDelta");
            double longitudeDelta = initialRegion.getDouble("longitudeDelta");
            
            // Calculate zoom level from delta values
            float zoom = calculateZoomLevel(latitudeDelta, longitudeDelta);
            
            mapsModule.animateToLocation(latitude, longitude, zoom);
        }
    }

    @ReactProp(name = PROP_MAP_TYPE)
    public void setMapType(MapView mapView, @Nullable String mapType) {
        if (mapType != null) {
            mapsModule.setMapType(mapType);
        }
    }

    @ReactProp(name = PROP_SHOWS_USER_LOCATION)
    public void setShowsUserLocation(MapView mapView, boolean showsUserLocation) {
        mapsModule.setMyLocationEnabled(showsUserLocation);
    }

    @ReactProp(name = PROP_SHOWS_MY_LOCATION_BUTTON)
    public void setShowsMyLocationButton(MapView mapView, boolean showsMyLocationButton) {
        // This is handled in the map settings
    }

    @ReactProp(name = PROP_SHOWS_COMPASS)
    public void setShowsCompass(MapView mapView, boolean showsCompass) {
        mapsModule.setCompassEnabled(showsCompass);
    }

    @ReactProp(name = PROP_SHOWS_ZOOM_CONTROLS)
    public void setShowsZoomControls(MapView mapView, boolean showsZoomControls) {
        mapsModule.setZoomControlsEnabled(showsZoomControls);
    }

    private float calculateZoomLevel(double latitudeDelta, double longitudeDelta) {
        // Simple zoom calculation based on latitude delta
        // This is a basic implementation - you might want to use a more sophisticated formula
        if (latitudeDelta > 10) return 3.0f;
        if (latitudeDelta > 5) return 4.0f;
        if (latitudeDelta > 2) return 5.0f;
        if (latitudeDelta > 1) return 6.0f;
        if (latitudeDelta > 0.5) return 7.0f;
        if (latitudeDelta > 0.2) return 8.0f;
        if (latitudeDelta > 0.1) return 9.0f;
        if (latitudeDelta > 0.05) return 10.0f;
        if (latitudeDelta > 0.02) return 11.0f;
        if (latitudeDelta > 0.01) return 12.0f;
        if (latitudeDelta > 0.005) return 13.0f;
        if (latitudeDelta > 0.002) return 14.0f;
        if (latitudeDelta > 0.001) return 15.0f;
        return 16.0f;
    }

    @Override
    public void onDropViewInstance(@NonNull MapView mapView) {
        super.onDropViewInstance(mapView);
        mapView.onDestroy();
    }
}
