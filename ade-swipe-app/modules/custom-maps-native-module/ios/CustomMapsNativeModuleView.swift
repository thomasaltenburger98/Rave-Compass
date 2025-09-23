import ExpoModulesCore
import MapKit

// This view will be used as a native component. Make sure to inherit from `ExpoView`
// to apply the proper styling (e.g. border radius and shadows).
class CustomMapsNativeModuleView: ExpoView {
  let mapView = MKMapView()
  let onMarkerPressed = EventDispatcher()
  let onMapReady = EventDispatcher()
  let onCameraChanged = EventDispatcher()
  
  // Track markers with their IDs
  private var markerIdMap: [MKPointAnnotation: String] = [:]
  
  // Reference to the module for event dispatching
  weak var module: CustomMapsNativeModule?

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    print("🗺️ CustomMapsNativeModuleView init called")
    
    clipsToBounds = true
    
    // Add a background color for debugging
    backgroundColor = UIColor.systemRed.withAlphaComponent(0.3)
    
    // Initialize Apple Maps with default location (Amsterdam)
    let center = CLLocationCoordinate2D(latitude: 52.3676, longitude: 4.9041)
    let region = MKCoordinateRegion(center: center, latitudinalMeters: 10000, longitudinalMeters: 10000)
    mapView.setRegion(region, animated: false)
    
    // Set up map view
    mapView.delegate = self
    mapView.translatesAutoresizingMaskIntoConstraints = false
    
    // Add a background color for debugging
    mapView.backgroundColor = UIColor.systemBlue.withAlphaComponent(0.3)
    
    // Configure map view properties
    mapView.showsUserLocation = true
    mapView.showsCompass = true
    mapView.isZoomEnabled = true
    mapView.isScrollEnabled = true
    mapView.isRotateEnabled = true
    mapView.isPitchEnabled = true
    
    addSubview(mapView)
    print("🗺️ Map view added to view hierarchy")
    
    // Set up constraints to fill the entire view
    NSLayoutConstraint.activate([
      mapView.topAnchor.constraint(equalTo: topAnchor),
      mapView.leadingAnchor.constraint(equalTo: leadingAnchor),
      mapView.trailingAnchor.constraint(equalTo: trailingAnchor),
      mapView.bottomAnchor.constraint(equalTo: bottomAnchor)
    ])
    
    print("🗺️ Map view constraints activated")
    print("🗺️ CustomMapsNativeModuleView initialized with Apple Maps")
    
    // Fallback: trigger map ready after a short delay
    DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
      print("🗺️ Fallback: Triggering map ready after delay")
      self.onMapReady([:])
      self.module?.sendEvent("onMapReady", [:])
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    mapView.frame = bounds
    print("🗺️ Layout subviews: bounds = \(bounds), mapView frame = \(mapView.frame)")
  }
}

extension CustomMapsNativeModuleView: MKMapViewDelegate {
  func mapView(_ mapView: MKMapView, didSelect view: MKAnnotationView) {
    guard let annotation = view.annotation as? MKPointAnnotation else { return }
    
    // Get the marker ID from our tracking map
    let markerId = markerIdMap[annotation] ?? ""
    
    let eventData: [String: Any] = [
      "markerId": markerId,
      "latitude": annotation.coordinate.latitude,
      "longitude": annotation.coordinate.longitude,
      "title": annotation.title ?? "",
      "snippet": annotation.subtitle ?? ""
    ]
    
    print("📍 Marker pressed: \(markerId) - \(annotation.title ?? "No title")")
    onMarkerPressed(eventData)
    // Also dispatch through the module if available
    module?.sendEvent("onMarkerPressed", eventData)
  }

  func mapView(_ mapView: MKMapView, regionDidChangeAnimated animated: Bool) {
    let region = mapView.region
    let eventData: [String: Any] = [
      "latitude": region.center.latitude,
      "longitude": region.center.longitude,
      "latitudeDelta": region.span.latitudeDelta,
      "longitudeDelta": region.span.longitudeDelta
    ]
    
    onCameraChanged(eventData)
    // Also dispatch through the module if available
    module?.sendEvent("onCameraChanged", eventData)
  }

  func mapViewDidFinishLoadingMap(_ mapView: MKMapView) {
    print("🗺️ Apple Maps finished loading")
    onMapReady([:])
    // Also dispatch through the module if available
    module?.sendEvent("onMapReady", [:])
  }
  
  func mapViewDidFinishRenderingMap(_ mapView: MKMapView, fullyRendered: Bool) {
    if fullyRendered {
      print("🗺️ Apple Maps fully rendered")
      onMapReady([:])
      module?.sendEvent("onMapReady", [:])
    }
  }
  
  // Helper method to add marker with ID tracking
  func addMarkerWithId(_ marker: MKPointAnnotation, id: String) {
    DispatchQueue.main.async {
      self.markerIdMap[marker] = id
      self.mapView.addAnnotation(marker)
      print("📍 Added marker with ID: \(id)")
    }
  }
  
  // Helper method to remove marker and clear ID tracking
  func removeMarkerWithId(_ id: String) {
    DispatchQueue.main.async {
      if let marker = self.markerIdMap.first(where: { $0.value == id })?.key {
        self.markerIdMap.removeValue(forKey: marker)
        self.mapView.removeAnnotation(marker)
        print("📍 Removed marker with ID: \(id)")
      }
    }
  }
  
  // Helper method to clear all markers
  func clearAllMarkers() {
    DispatchQueue.main.async {
      // Only clear non-user location annotations
      let annotationsToRemove = self.mapView.annotations.filter { !($0 is MKUserLocation) }
      if !annotationsToRemove.isEmpty {
        self.mapView.removeAnnotations(annotationsToRemove)
      }
      self.markerIdMap.removeAll()
      print("📍 Cleared \(annotationsToRemove.count) markers")
    }
  }
  
  // Handle overlay rendering for heatmap
  func mapView(_ mapView: MKMapView, rendererFor overlay: MKOverlay) -> MKOverlayRenderer {
    if let heatmapOverlay = overlay as? HeatmapOverlay {
      return HeatmapRenderer(overlay: heatmapOverlay)
    }
    return MKOverlayRenderer(overlay: overlay)
  }
}
