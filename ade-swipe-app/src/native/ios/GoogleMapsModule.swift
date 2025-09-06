import Foundation
import GoogleMaps
import React

@objc(GoogleMapsModule)
class GoogleMapsModule: RCTEventEmitter {
    
    private var googleMap: GMSMapView?
    private var markers: [String: GMSMarker] = [:]
    
    override func supportedEvents() -> [String]! {
        return ["onMarkerPressed", "onMapReady", "onCameraChanged"]
    }
    
    @objc
    func addMarker(_ markerData: NSDictionary, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        guard let googleMap = googleMap else {
            rejecter("MAP_NOT_READY", "Google Map is not ready", nil)
            return
        }
        
        guard let id = markerData["id"] as? String,
              let latitude = markerData["latitude"] as? Double,
              let longitude = markerData["longitude"] as? Double else {
            rejecter("INVALID_MARKER_DATA", "Invalid marker data provided", nil)
            return
        }
        
        let position = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
        let marker = GMSMarker(position: position)
        
        if let title = markerData["title"] as? String {
            marker.title = title
        }
        
        if let snippet = markerData["snippet"] as? String {
            marker.snippet = snippet
        }
        
        marker.map = googleMap
        markers[id] = marker
        
        resolver(["success": true])
    }
    
    @objc
    func removeMarker(_ markerId: String, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        if let marker = markers[markerId] {
            marker.map = nil
            markers.removeValue(forKey: markerId)
            resolver(["success": true])
        } else {
            rejecter("MARKER_NOT_FOUND", "Marker with id \(markerId) not found", nil)
        }
    }
    
    @objc
    func clearMarkers(_ resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        googleMap?.clear()
        markers.removeAll()
        resolver(["success": true])
    }
    
    @objc
    func animateToLocation(_ latitude: Double, longitude: Double, zoom: Float, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        guard let googleMap = googleMap else {
            rejecter("MAP_NOT_READY", "Google Map is not ready", nil)
            return
        }
        
        let position = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
        let camera = GMSCameraPosition.camera(withTarget: position, zoom: zoom)
        
        googleMap.animate(to: camera)
        resolver(["success": true])
    }
    
    @objc
    func setMapType(_ mapType: String, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        guard let googleMap = googleMap else {
            rejecter("MAP_NOT_READY", "Google Map is not ready", nil)
            return
        }
        
        switch mapType {
        case "satellite":
            googleMap.mapType = .satellite
        case "hybrid":
            googleMap.mapType = .hybrid
        case "terrain":
            googleMap.mapType = .terrain
        default:
            googleMap.mapType = .normal
        }
        
        resolver(["success": true])
    }
    
    @objc
    func setMyLocationEnabled(_ enabled: Bool, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        googleMap?.isMyLocationEnabled = enabled
        resolver(["success": true])
    }
    
    @objc
    func setZoomControlsEnabled(_ enabled: Bool, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        googleMap?.settings.zoomGestures = enabled
        resolver(["success": true])
    }
    
    @objc
    func setCompassEnabled(_ enabled: Bool, resolver: @escaping RCTPromiseResolveBlock, rejecter: @escaping RCTPromiseRejectBlock) {
        googleMap?.settings.compassButton = enabled
        resolver(["success": true])
    }
    
    func setGoogleMap(_ map: GMSMapView) {
        self.googleMap = map
        setupMapDelegates()
    }
    
    private func setupMapDelegates() {
        guard let googleMap = googleMap else { return }
        
        // Set up marker click delegate
        googleMap.delegate = self
        
        // Notify React Native that map is ready
        sendEvent(withName: "onMapReady", body: ["ready": true])
    }
    
    private func findMarkerId(_ marker: GMSMarker) -> String? {
        for (id, storedMarker) in markers {
            if storedMarker == marker {
                return id
            }
        }
        return nil
    }
}

// MARK: - GMSMapViewDelegate
extension GoogleMapsModule: GMSMapViewDelegate {
    func mapView(_ mapView: GMSMapView, didTap marker: GMSMarker) -> Bool {
        let markerId = findMarkerId(marker) ?? ""
        
        let eventData: [String: Any] = [
            "markerId": markerId,
            "title": marker.title ?? "",
            "snippet": marker.snippet ?? ""
        ]
        
        sendEvent(withName: "onMarkerPressed", body: eventData)
        return true // Consume the event
    }
    
    func mapView(_ mapView: GMSMapView, didChange position: GMSCameraPosition) {
        let eventData: [String: Any] = [
            "latitude": position.target.latitude,
            "longitude": position.target.longitude,
            "zoom": position.zoom
        ]
        
        sendEvent(withName: "onCameraChanged", body: eventData)
    }
}
