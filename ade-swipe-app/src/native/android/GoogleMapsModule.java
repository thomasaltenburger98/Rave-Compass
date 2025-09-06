package com.adeswipeapp.native;

import android.content.Context;
import android.graphics.Color;
import android.view.View;
import android.widget.FrameLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.ReadableArray;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.google.android.gms.maps.CameraUpdateFactory;
import com.google.android.gms.maps.GoogleMap;
import com.google.android.gms.maps.MapView;
import com.google.android.gms.maps.OnMapReadyCallback;
import com.google.android.gms.maps.model.BitmapDescriptorFactory;
import com.google.android.gms.maps.model.LatLng;
import com.google.android.gms.maps.model.Marker;
import com.google.android.gms.maps.model.MarkerOptions;

import java.util.HashMap;
import java.util.Map;

public class GoogleMapsModule extends ReactContextBaseJavaModule implements OnMapReadyCallback {
    private static final String MODULE_NAME = "GoogleMapsModule";
    private static final String EVENT_MARKER_PRESSED = "onMarkerPressed";
    private static final String EVENT_MAP_READY = "onMapReady";
    private static final String EVENT_CAMERA_CHANGED = "onCameraChanged";

    private ReactApplicationContext reactContext;
    private GoogleMap googleMap;
    private MapView mapView;
    private Map<String, Marker> markers = new HashMap<>();

    public GoogleMapsModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @NonNull
    @Override
    public String getName() {
        return MODULE_NAME;
    }

    @ReactMethod
    public void createMapView(int viewId) {
        // This will be called from React Native to create the map view
        // The actual map view creation will be handled by GoogleMapsViewManager
    }

    @ReactMethod
    public void addMarker(ReadableMap markerData) {
        if (googleMap == null) return;

        String id = markerData.getString("id");
        double latitude = markerData.getDouble("latitude");
        double longitude = markerData.getDouble("longitude");
        String title = markerData.hasKey("title") ? markerData.getString("title") : "";
        String snippet = markerData.hasKey("snippet") ? markerData.getString("snippet") : "";

        LatLng position = new LatLng(latitude, longitude);
        MarkerOptions markerOptions = new MarkerOptions()
                .position(position)
                .title(title)
                .snippet(snippet)
                .icon(BitmapDescriptorFactory.defaultMarker(BitmapDescriptorFactory.HUE_BLUE));

        Marker marker = googleMap.addMarker(markerOptions);
        markers.put(id, marker);
    }

    @ReactMethod
    public void removeMarker(String markerId) {
        if (markers.containsKey(markerId)) {
            markers.get(markerId).remove();
            markers.remove(markerId);
        }
    }

    @ReactMethod
    public void clearMarkers() {
        googleMap.clear();
        markers.clear();
    }

    @ReactMethod
    public void animateToLocation(double latitude, double longitude, float zoom) {
        if (googleMap == null) return;

        LatLng position = new LatLng(latitude, longitude);
        googleMap.animateCamera(CameraUpdateFactory.newLatLngZoom(position, zoom));
    }

    @ReactMethod
    public void setMapType(String mapType) {
        if (googleMap == null) return;

        switch (mapType) {
            case "satellite":
                googleMap.setMapType(GoogleMap.MAP_TYPE_SATELLITE);
                break;
            case "hybrid":
                googleMap.setMapType(GoogleMap.MAP_TYPE_HYBRID);
                break;
            case "terrain":
                googleMap.setMapType(GoogleMap.MAP_TYPE_TERRAIN);
                break;
            default:
                googleMap.setMapType(GoogleMap.MAP_TYPE_NORMAL);
                break;
        }
    }

    @ReactMethod
    public void setMyLocationEnabled(boolean enabled) {
        if (googleMap == null) return;
        googleMap.setMyLocationEnabled(enabled);
    }

    @ReactMethod
    public void setZoomControlsEnabled(boolean enabled) {
        if (googleMap == null) return;
        googleMap.getUiSettings().setZoomControlsEnabled(enabled);
    }

    @ReactMethod
    public void setCompassEnabled(boolean enabled) {
        if (googleMap == null) return;
        googleMap.getUiSettings().setCompassEnabled(enabled);
    }

    @Override
    public void onMapReady(GoogleMap map) {
        this.googleMap = map;
        
        // Configure map settings
        googleMap.getUiSettings().setZoomControlsEnabled(true);
        googleMap.getUiSettings().setCompassEnabled(true);
        googleMap.getUiSettings().setMyLocationButtonEnabled(true);
        googleMap.setMyLocationEnabled(true);

        // Set up marker click listener
        googleMap.setOnMarkerClickListener(new GoogleMap.OnMarkerClickListener() {
            @Override
            public boolean onMarkerClick(Marker marker) {
                WritableMap eventData = Arguments.createMap();
                eventData.putString("markerId", findMarkerId(marker));
                eventData.putString("title", marker.getTitle());
                eventData.putString("snippet", marker.getSnippet());
                
                sendEvent(EVENT_MARKER_PRESSED, eventData);
                return true; // Consume the event
            }
        });

        // Set up camera change listener
        googleMap.setOnCameraMoveListener(new GoogleMap.OnCameraMoveListener() {
            @Override
            public void onCameraMove() {
                WritableMap eventData = Arguments.createMap();
                LatLng center = googleMap.getCameraPosition().target;
                eventData.putDouble("latitude", center.latitude);
                eventData.putDouble("longitude", center.longitude);
                eventData.putDouble("zoom", googleMap.getCameraPosition().zoom);
                
                sendEvent(EVENT_CAMERA_CHANGED, eventData);
            }
        });

        // Notify React Native that map is ready
        WritableMap eventData = Arguments.createMap();
        sendEvent(EVENT_MAP_READY, eventData);
    }

    private String findMarkerId(Marker marker) {
        for (Map.Entry<String, Marker> entry : markers.entrySet()) {
            if (entry.getValue().equals(marker)) {
                return entry.getKey();
            }
        }
        return "";
    }

    private void sendEvent(String eventName, @Nullable WritableMap params) {
        reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(eventName, params);
    }

    public GoogleMap getGoogleMap() {
        return googleMap;
    }

    public void setGoogleMap(GoogleMap googleMap) {
        this.googleMap = googleMap;
    }
}
