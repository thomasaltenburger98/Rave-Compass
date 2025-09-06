import Foundation
import GoogleMaps
import React

@objc(GoogleMapsViewManager)
class GoogleMapsViewManager: RCTViewManager {
    
    override func view() -> UIView! {
        return GoogleMapsView()
    }
    
    override static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    @objc
    func setInitialRegion(_ view: GoogleMapsView, initialRegion: NSDictionary) {
        guard let latitude = initialRegion["latitude"] as? Double,
              let longitude = initialRegion["longitude"] as? Double,
              let latitudeDelta = initialRegion["latitudeDelta"] as? Double,
              let longitudeDelta = initialRegion["longitudeDelta"] as? Double else {
            return
        }
        
        let center = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
        let zoom = calculateZoomLevel(latitudeDelta: latitudeDelta, longitudeDelta: longitudeDelta)
        let camera = GMSCameraPosition.camera(withTarget: center, zoom: zoom)
        
        view.setCamera(camera)
    }
    
    @objc
    func setMapType(_ view: GoogleMapsView, mapType: String) {
        switch mapType {
        case "satellite":
            view.mapType = .satellite
        case "hybrid":
            view.mapType = .hybrid
        case "terrain":
            view.mapType = .terrain
        default:
            view.mapType = .normal
        }
    }
    
    @objc
    func setShowsUserLocation(_ view: GoogleMapsView, showsUserLocation: Bool) {
        view.isMyLocationEnabled = showsUserLocation
    }
    
    @objc
    func setShowsMyLocationButton(_ view: GoogleMapsView, showsMyLocationButton: Bool) {
        view.settings.myLocationButton = showsMyLocationButton
    }
    
    @objc
    func setShowsCompass(_ view: GoogleMapsView, showsCompass: Bool) {
        view.settings.compassButton = showsCompass
    }
    
    @objc
    func setShowsZoomControls(_ view: GoogleMapsView, showsZoomControls: Bool) {
        view.settings.zoomGestures = showsZoomControls
    }
    
    private func calculateZoomLevel(latitudeDelta: Double, longitudeDelta: Double) -> Float {
        // Simple zoom calculation based on latitude delta
        if latitudeDelta > 10 { return 3.0 }
        if latitudeDelta > 5 { return 4.0 }
        if latitudeDelta > 2 { return 5.0 }
        if latitudeDelta > 1 { return 6.0 }
        if latitudeDelta > 0.5 { return 7.0 }
        if latitudeDelta > 0.2 { return 8.0 }
        if latitudeDelta > 0.1 { return 9.0 }
        if latitudeDelta > 0.05 { return 10.0 }
        if latitudeDelta > 0.02 { return 11.0 }
        if latitudeDelta > 0.01 { return 12.0 }
        if latitudeDelta > 0.005 { return 13.0 }
        if latitudeDelta > 0.002 { return 14.0 }
        if latitudeDelta > 0.001 { return 15.0 }
        return 16.0
    }
}

class GoogleMapsView: GMSMapView {
    
    override init(frame: CGRect) {
        super.init(frame: frame)
        setupMap()
    }
    
    required init?(coder: NSCoder) {
        super.init(coder: coder)
        setupMap()
    }
    
    private func setupMap() {
        // Configure map settings
        settings.zoomGestures = true
        settings.compassButton = true
        settings.myLocationButton = true
        isMyLocationEnabled = true
        
        // Set up the module reference
        if let module = RCTBridge.current().module(for: GoogleMapsModule.self) as? GoogleMapsModule {
            module.setGoogleMap(self)
        }
    }
}
