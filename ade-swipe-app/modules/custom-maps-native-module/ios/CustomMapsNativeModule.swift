import ExpoModulesCore
import MapKit

public class CustomMapsNativeModule: Module {
  private var appleMap: MKMapView?
  private var mapView: CustomMapsNativeModuleView?
  private var markers: [String: MKPointAnnotation] = [:]
  private var heatmapOverlay: MKOverlay?

  public func definition() -> ModuleDefinition {
    Name("CustomMapsNativeModule")

    Constants([
      "PI": Double.pi
    ])

    Events("onChange", "onMarkerPressed", "onMapReady", "onCameraChanged")

    Function("hello") {
      return "Hello world! 👋"
    }

    AsyncFunction("setValueAsync") { (value: String) in
      self.sendEvent("onChange", [
        "value": value
      ])
    }

    // Apple Maps methods
    AsyncFunction("addMarker") { (markerData: [String: Any]) -> Void in
      guard let id = markerData["id"] as? String,
            let latitude = markerData["latitude"] as? Double,
            let longitude = markerData["longitude"] as? Double else {
        print("❌ Invalid marker data provided")
        return
      }
      
      let position = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
      let marker = MKPointAnnotation()
      marker.coordinate = position
      
      if let title = markerData["title"] as? String {
        marker.title = title
      }
      if let subtitle = markerData["snippet"] as? String {
        marker.subtitle = subtitle
      }
      
      // Use the map view's helper method for proper ID tracking
      if let mapView = self.mapView {
        mapView.addMarkerWithId(marker, id: id)
      } else {
        // Fallback to direct addition
        self.appleMap?.addAnnotation(marker)
      }
      self.markers[id] = marker
      print("📍 Added marker: \(id) at (\(latitude), \(longitude))")
    }

    AsyncFunction("removeMarker") { (markerId: String) -> Void in
      if let mapView = self.mapView {
        mapView.removeMarkerWithId(markerId)
      } else if let marker = self.markers[markerId] {
        self.appleMap?.removeAnnotation(marker)
      }
      self.markers.removeValue(forKey: markerId)
      print("📍 Removed marker: \(markerId)")
    }

    AsyncFunction("clearMarkers") { () -> Void in
      if let mapView = self.mapView {
        mapView.clearAllMarkers()
      } else {
        for (_, marker) in self.markers {
          self.appleMap?.removeAnnotation(marker)
        }
      }
      self.markers.removeAll()
      print("📍 Cleared all markers")
    }

    AsyncFunction("animateToLocation") { (latitude: Double, longitude: Double, zoom: Float) -> Void in
      let position = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
      let region = MKCoordinateRegion(center: position, latitudinalMeters: 1000 / Double(zoom), longitudinalMeters: 1000 / Double(zoom))
      self.appleMap?.setRegion(region, animated: true)
    }

    AsyncFunction("setMapType") { (mapType: String) -> Void in
      let mkMapType: MKMapType
      switch mapType {
      case "satellite":
        mkMapType = .satellite
      case "hybrid":
        mkMapType = .hybrid
      case "terrain":
        mkMapType = .satellite // Apple Maps doesn't have terrain, use satellite instead
      default:
        mkMapType = .standard
      }
      self.appleMap?.mapType = mkMapType
    }

    AsyncFunction("setMyLocationEnabled") { (enabled: Bool) -> Void in
      self.appleMap?.showsUserLocation = enabled
    }

    AsyncFunction("setZoomControlsEnabled") { (enabled: Bool) -> Void in
      self.appleMap?.isZoomEnabled = enabled
    }

    AsyncFunction("setCompassEnabled") { (enabled: Bool) -> Void in
      self.appleMap?.showsCompass = enabled
    }

    // Heatmap methods
    AsyncFunction("addHeatmap") { (heatmapData: [String: Any]) -> Void in
      guard let points = heatmapData["points"] as? [[String: Any]] else {
        print("❌ Invalid heatmap data provided")
        return
      }
      
      print("🔥 Adding heatmap with \(points.count) points")
      
      // Remove existing heatmap overlay
      if let existingOverlay = self.heatmapOverlay {
        self.appleMap?.removeOverlay(existingOverlay)
        print("🔥 Removed existing heatmap overlay")
      }
      
      // Create heatmap overlay
      let heatmapOverlay = HeatmapOverlay(points: points)
      self.heatmapOverlay = heatmapOverlay
      
      guard let mapView = self.appleMap else {
        print("❌ No map view available for heatmap")
        return
      }
      
      mapView.addOverlay(heatmapOverlay)
      print("🔥 Heatmap overlay added to map view")
      
      // Force a refresh of the map
      DispatchQueue.main.async {
        mapView.setNeedsDisplay()
      }
    }

    AsyncFunction("removeHeatmap") { () -> Void in
      if let overlay = self.heatmapOverlay {
        self.appleMap?.removeOverlay(overlay)
        self.heatmapOverlay = nil
        print("🔥 Heatmap overlay removed")
      }
    }

    // Store reference to the map view
    Function("setAppleMap") { (mapView: MKMapView) in
      self.appleMap = mapView
    }
    
    // Store reference to the custom map view
    Function("setMapView") { (mapView: CustomMapsNativeModuleView) in
      self.mapView = mapView
      self.appleMap = mapView.mapView
      print("🗺️ Connected map view to module")
    }

    View(CustomMapsNativeModuleView.self) {
      OnViewDidUpdateProps { (view: CustomMapsNativeModuleView) in
        // Connect the map view to the module when it's created
        self.mapView = view
        self.appleMap = view.mapView
        print("🗺️ Connected map view to module")
      }
      
      Prop("initialRegion") { (view: CustomMapsNativeModuleView, region: [String: Any]) in
        if let latitude = region["latitude"] as? Double,
           let longitude = region["longitude"] as? Double,
           let latitudeDelta = region["latitudeDelta"] as? Double,
           let longitudeDelta = region["longitudeDelta"] as? Double {
          let center = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
          let span = MKCoordinateSpan(latitudeDelta: latitudeDelta, longitudeDelta: longitudeDelta)
          let mapRegion = MKCoordinateRegion(center: center, span: span)
          view.mapView.setRegion(mapRegion, animated: false)
          print("🗺️ Set initial region: (\(latitude), \(longitude))")
        }
      }

      Prop("mapType") { (view: CustomMapsNativeModuleView, mapType: String) in
        let mkMapType: MKMapType
        switch mapType {
        case "satellite":
          mkMapType = .satellite
        case "hybrid":
          mkMapType = .hybrid
        case "terrain":
          mkMapType = .satellite // Apple Maps doesn't have terrain, use satellite instead
        default:
          mkMapType = .standard
        }
        view.mapView.mapType = mkMapType
      }

      Prop("showsUserLocation") { (view: CustomMapsNativeModuleView, shows: Bool) in
        view.mapView.showsUserLocation = shows
      }

      Prop("showsMyLocationButton") { (view: CustomMapsNativeModuleView, shows: Bool) in
        view.mapView.showsUserLocation = shows
      }

      Prop("showsCompass") { (view: CustomMapsNativeModuleView, shows: Bool) in
        view.mapView.showsCompass = shows
      }

      Prop("showsZoomControls") { (view: CustomMapsNativeModuleView, shows: Bool) in
        view.mapView.isZoomEnabled = shows
      }

      Events("onMarkerPressed", "onMapReady", "onCameraChanged")
    }
  }

  private func findMarkerId(_ marker: MKPointAnnotation) -> String? {
    for (id, storedMarker) in markers {
      if storedMarker == marker {
        return id
      }
    }
    return nil
  }
}

// Custom heatmap overlay class
class HeatmapOverlay: NSObject, MKOverlay {
  let coordinate: CLLocationCoordinate2D
  let boundingMapRect: MKMapRect
  let points: [[String: Any]]
  
  init(points: [[String: Any]]) {
    self.points = points
    
    // Calculate center coordinate and bounding rect
    var minLat = Double.greatestFiniteMagnitude
    var maxLat = -Double.greatestFiniteMagnitude
    var minLng = Double.greatestFiniteMagnitude
    var maxLng = -Double.greatestFiniteMagnitude
    
    for point in points {
      if let lat = point["latitude"] as? Double,
         let lng = point["longitude"] as? Double {
        minLat = min(minLat, lat)
        maxLat = max(maxLat, lat)
        minLng = min(minLng, lng)
        maxLng = max(maxLng, lng)
      }
    }
    
    let centerLat = (minLat + maxLat) / 2
    let centerLng = (minLng + maxLng) / 2
    self.coordinate = CLLocationCoordinate2D(latitude: centerLat, longitude: centerLng)
    
    let topLeft = MKMapPoint(CLLocationCoordinate2D(latitude: maxLat, longitude: minLng))
    let bottomRight = MKMapPoint(CLLocationCoordinate2D(latitude: minLat, longitude: maxLng))
    self.boundingMapRect = MKMapRect(x: min(topLeft.x, bottomRight.x),
                                   y: min(topLeft.y, bottomRight.y),
                                   width: abs(bottomRight.x - topLeft.x),
                                   height: abs(bottomRight.y - topLeft.y))
  }
}

// Heatmap renderer
class HeatmapRenderer: MKOverlayRenderer {
  override func draw(_ mapRect: MKMapRect, zoomScale: MKZoomScale, in context: CGContext) {
    guard let heatmapOverlay = overlay as? HeatmapOverlay else { 
      print("🔥 HeatmapRenderer: No heatmap overlay found")
      return 
    }
    
    print("🔥 HeatmapRenderer: Drawing \(heatmapOverlay.points.count) points")
    
    // Set up drawing context
    context.setBlendMode(.normal)
    context.setAlpha(0.8)
    
    // Draw heatmap points
    for (index, point) in heatmapOverlay.points.enumerated() {
      guard let lat = point["latitude"] as? Double,
            let lng = point["longitude"] as? Double,
            let weight = point["weight"] as? Double,
            let radius = point["radius"] as? Double else { 
        print("🔥 HeatmapRenderer: Invalid point data at index \(index)")
        continue 
      }
      
      let coordinate = CLLocationCoordinate2D(latitude: lat, longitude: lng)
      let mapPoint = MKMapPoint(coordinate)
      
      // Check if point is in the visible map rect
      if !mapRect.contains(mapPoint) {
        continue
      }
      
      // Convert radius from meters to map points (make it larger for visibility)
      let radiusInMapPoints = max(50, radius * MKMapPointsPerMeterAtLatitude(lat) * 2)
      
      // Calculate color based on weight
      let color = getHeatmapColor(for: weight)
      context.setFillColor(color.cgColor)
      
      // Draw circle with stroke for better visibility
      let rect = CGRect(x: mapPoint.x - radiusInMapPoints/2,
                       y: mapPoint.y - radiusInMapPoints/2,
                       width: radiusInMapPoints,
                       height: radiusInMapPoints)
      
      // Fill the circle
      context.fillEllipse(in: rect)
      
      // Add a stroke for better visibility
      context.setStrokeColor(UIColor.white.withAlphaComponent(0.3).cgColor)
      context.setLineWidth(2.0)
      context.strokeEllipse(in: rect)
      
      if index < 5 { // Log first few points for debugging
        print("🔥 HeatmapRenderer: Drew point \(index) at (\(lat), \(lng)) with weight \(weight)")
      }
    }
  }
  
  private func getHeatmapColor(for weight: Double) -> UIColor {
    // Color gradient from blue (low) to red (high) - make colors more vibrant
    if weight >= 0.7 {
      return UIColor(red: 1.0, green: 0.0, blue: 0.0, alpha: 0.9) // Bright Red
    } else if weight >= 0.4 {
      return UIColor(red: 1.0, green: 0.4, blue: 0.0, alpha: 0.8) // Orange
    } else if weight >= 0.2 {
      return UIColor(red: 1.0, green: 0.8, blue: 0.0, alpha: 0.7) // Yellow
    } else {
      return UIColor(red: 0.0, green: 0.6, blue: 1.0, alpha: 0.6) // Blue
    }
  }
}
