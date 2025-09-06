import ExpoModulesCore
import MapKit

// This view will be used as a native component. Make sure to inherit from `ExpoView`
// to apply the proper styling (e.g. border radius and shadows).
class CustomMapsNativeModuleView: ExpoView {
  let mapView = MKMapView()
  let onMarkerPressed = EventDispatcher()
  let onMapReady = EventDispatcher()
  let onCameraChanged = EventDispatcher()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    
    // Initialize Apple Maps with default location (Amsterdam)
    let center = CLLocationCoordinate2D(latitude: 52.3676, longitude: 4.9041)
    let region = MKCoordinateRegion(center: center, latitudinalMeters: 10000, longitudinalMeters: 10000)
    mapView.setRegion(region, animated: false)
    
    // Set up map view
    mapView.delegate = self
    addSubview(mapView)
  }

  override func layoutSubviews() {
    mapView.frame = bounds
  }
}

extension CustomMapsNativeModuleView: MKMapViewDelegate {
  func mapView(_ mapView: MKMapView, didSelect view: MKAnnotationView) {
    guard let annotation = view.annotation as? MKPointAnnotation else { return }
    
    let eventData: [String: Any] = [
      "markerId": "", // We'll need to track this differently for Apple Maps
      "latitude": annotation.coordinate.latitude,
      "longitude": annotation.coordinate.longitude,
      "title": annotation.title ?? "",
      "snippet": annotation.subtitle ?? ""
    ]
    
    onMarkerPressed(eventData)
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
  }

  func mapViewDidFinishLoadingMap(_ mapView: MKMapView) {
    onMapReady([:])
  }
  
  // Handle overlay rendering for heatmap
  func mapView(_ mapView: MKMapView, rendererFor overlay: MKOverlay) -> MKOverlayRenderer {
    if let heatmapOverlay = overlay as? HeatmapOverlay {
      return HeatmapRenderer(overlay: heatmapOverlay)
    }
    return MKOverlayRenderer(overlay: overlay)
  }
}
