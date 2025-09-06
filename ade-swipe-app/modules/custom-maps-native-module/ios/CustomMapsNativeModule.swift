import ExpoModulesCore
import MapKit

public class CustomMapsNativeModule: Module {
  private var appleMap: MKMapView?
  private var markers: [String: MKPointAnnotation] = [:]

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
      
      self.appleMap?.addAnnotation(marker)
      self.markers[id] = marker
    }

    AsyncFunction("removeMarker") { (markerId: String) -> Void in
      if let marker = self.markers[markerId] {
        self.appleMap?.removeAnnotation(marker)
        self.markers.removeValue(forKey: markerId)
      }
    }

    AsyncFunction("clearMarkers") { () -> Void in
      for (_, marker) in self.markers {
        self.appleMap?.removeAnnotation(marker)
      }
      self.markers.removeAll()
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

    // Store reference to the map view
    Function("setAppleMap") { (mapView: MKMapView) in
      self.appleMap = mapView
    }

    View(CustomMapsNativeModuleView.self) {
      Prop("initialRegion") { (view: CustomMapsNativeModuleView, region: [String: Any]) in
        if let latitude = region["latitude"] as? Double,
           let longitude = region["longitude"] as? Double,
           let latitudeDelta = region["latitudeDelta"] as? Double,
           let longitudeDelta = region["longitudeDelta"] as? Double {
          let center = CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
          let span = MKCoordinateSpan(latitudeDelta: latitudeDelta, longitudeDelta: longitudeDelta)
          let mapRegion = MKCoordinateRegion(center: center, span: span)
          view.mapView.setRegion(mapRegion, animated: false)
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
