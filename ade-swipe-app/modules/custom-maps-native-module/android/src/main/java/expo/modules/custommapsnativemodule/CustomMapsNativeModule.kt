package expo.modules.custommapsnativemodule

import android.os.Bundle
import com.google.android.gms.maps.GoogleMap
import com.google.android.gms.maps.model.LatLng
import com.google.android.gms.maps.model.MarkerOptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class CustomMapsNativeModule : Module() {
  private var mapView: CustomMapsNativeModuleView? = null
  private val markers = mutableMapOf<String, MarkerOptions>()

  override fun definition() = ModuleDefinition {
    Name("CustomMapsNativeModule")

    Constants(
      "PI" to Math.PI
    )

    Events("onChange", "onMarkerPressed", "onMapReady", "onCameraChanged")

    Function("hello") {
      "Hello world! 👋"
    }

    AsyncFunction("setValueAsync") { value: String ->
      sendEvent("onChange", mapOf(
        "value" to value
      ))
    }

    // Single marker operations - AsyncFunction with Dispatchers.Main
    AsyncFunction("addMarker") { markerData: Map<String, Any?> ->
      val id = markerData["id"] as? String ?: run {
        println("❌ Invalid marker data: missing id")
        return@AsyncFunction
      }
      val latitude = markerData["latitude"] as? Double ?: run {
        println("❌ Invalid marker data: missing latitude")
        return@AsyncFunction
      }
      val longitude = markerData["longitude"] as? Double ?: run {
        println("❌ Invalid marker data: missing longitude")
        return@AsyncFunction
      }

      val markerOptions = MarkerOptions()
        .position(LatLng(latitude, longitude))
        .title(markerData["title"] as? String)
        .snippet(markerData["snippet"] as? String)

      markers[id] = markerOptions
      mapView?.addMarkerWithId(markerOptions, id)
      println("📍 Added marker: $id at ($latitude, $longitude)")
    }

    // Batch marker operation - AsyncFunction with Dispatchers.Main for performance
    AsyncFunction("addMarkers") { markersData: List<Map<String, Any?>> ->
      val markerOptionsList = mutableListOf<MarkerOptions>()
      val markerIds = mutableListOf<String>()

      for (markerData in markersData) {
        val id = markerData["id"] as? String ?: continue
        val latitude = markerData["latitude"] as? Double ?: continue
        val longitude = markerData["longitude"] as? Double ?: continue

        val markerOptions = MarkerOptions()
          .position(LatLng(latitude, longitude))
          .title(markerData["title"] as? String)
          .snippet(markerData["snippet"] as? String)

        markerOptionsList.add(markerOptions)
        markerIds.add(id)
        markers[id] = markerOptions
      }

      mapView?.addMarkersWithIds(markerOptionsList, markerIds)
      println("📍 Added ${markerOptionsList.size} markers in batch")
    }

    AsyncFunction("removeMarker") { markerId: String ->
      mapView?.removeMarkerWithId(markerId)
      markers.remove(markerId)
      println("📍 Removed marker: $markerId")
    }

    AsyncFunction("clearMarkers") {
      mapView?.clearAllMarkers()
      markers.clear()
      println("📍 Cleared all markers")
    }

    AsyncFunction("animateToLocation") { latitude: Double, longitude: Double, zoom: Float ->
      mapView?.animateToLocation(latitude, longitude, zoom)
      println("🗺️ Animating to location: ($latitude, $longitude) with zoom $zoom")
    }

    // Small operations - synchronous Functions (run on main thread automatically)
    Function("setMapType") { mapType: String ->
      val googleMapType = when (mapType) {
        "satellite" -> GoogleMap.MAP_TYPE_SATELLITE
        "hybrid" -> GoogleMap.MAP_TYPE_HYBRID
        "terrain" -> GoogleMap.MAP_TYPE_TERRAIN
        else -> GoogleMap.MAP_TYPE_NORMAL
      }
      mapView?.setMapType(googleMapType)
      println("🗺️ Set map type: $mapType")
    }

    Function("setMyLocationEnabled") { enabled: Boolean ->
      mapView?.setMyLocationEnabled(enabled)
      println("🗺️ Set my location enabled: $enabled")
    }

    Function("setZoomControlsEnabled") { enabled: Boolean ->
      mapView?.setZoomControlsEnabled(enabled)
      println("🗺️ Set zoom controls enabled: $enabled")
    }

    Function("setCompassEnabled") { enabled: Boolean ->
      mapView?.setCompassEnabled(enabled)
      println("🗺️ Set compass enabled: $enabled")
    }

    // View definition
    View(CustomMapsNativeModuleView::class) {
      OnViewDidUpdateProps { view: CustomMapsNativeModuleView ->
        mapView = view
        view.module = this@CustomMapsNativeModule
        println("🗺️ Connected map view to module")
      }

      Prop("initialRegion") { view: CustomMapsNativeModuleView, region: Map<String, Any?> ->
        val latitude = region["latitude"] as? Double
        val longitude = region["longitude"] as? Double
        val latitudeDelta = region["latitudeDelta"] as? Double
        val longitudeDelta = region["longitudeDelta"] as? Double

        if (latitude != null && longitude != null) {
          // Calculate zoom level from latitudeDelta
          // Formula: zoom = log2(360 / latitudeDelta)
          val zoom = if (latitudeDelta != null && latitudeDelta > 0) {
            Math.log(360.0 / latitudeDelta) / Math.log(2.0)
          } else {
            12.0
          }

          view.animateToLocation(latitude, longitude, zoom.toFloat())
          println("🗺️ Set initial region: ($latitude, $longitude) with zoom $zoom")
        }
      }

      Prop("mapType") { view: CustomMapsNativeModuleView, mapType: String ->
        val googleMapType = when (mapType) {
          "satellite" -> GoogleMap.MAP_TYPE_SATELLITE
          "hybrid" -> GoogleMap.MAP_TYPE_HYBRID
          "terrain" -> GoogleMap.MAP_TYPE_TERRAIN
          else -> GoogleMap.MAP_TYPE_NORMAL
        }
        view.setMapType(googleMapType)
      }

      Prop("showsUserLocation") { view: CustomMapsNativeModuleView, shows: Boolean ->
        view.setMyLocationEnabled(shows)
      }

      Prop("showsMyLocationButton") { view: CustomMapsNativeModuleView, shows: Boolean ->
        // Note: Google Maps handles this differently than Apple Maps
        // The My Location button is controlled by the UI settings
        view.setMyLocationEnabled(shows)
      }

      Prop("showsCompass") { view: CustomMapsNativeModuleView, shows: Boolean ->
        view.setCompassEnabled(shows)
      }

      Prop("showsZoomControls") { view: CustomMapsNativeModuleView, shows: Boolean ->
        view.setZoomControlsEnabled(shows)
      }

      Events("onMarkerPressed", "onMapReady", "onCameraChanged")
    }
  }
}
