package expo.modules.custommapsnativemodule

import android.content.Context
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import com.google.android.gms.maps.CameraUpdateFactory
import com.google.android.gms.maps.GoogleMap
import com.google.android.gms.maps.MapView
import com.google.android.gms.maps.OnMapReadyCallback
import com.google.android.gms.maps.model.LatLng
import com.google.android.gms.maps.model.Marker
import com.google.android.gms.maps.model.MarkerOptions
import com.google.maps.android.clustering.ClusterManager
import com.google.maps.android.clustering.view.DefaultClusterRenderer
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView

// ClusterItem implementation for event markers
data class EventMarkerItem(
  val id: String,
  val lat: Double,
  val lng: Double,
  val markerTitle: String?,
  val markerSnippet: String?
) : com.google.maps.android.clustering.ClusterItem {
  override fun getPosition(): LatLng = LatLng(lat, lng)
  override fun getTitle(): String? = markerTitle
  override fun getSnippet(): String? = markerSnippet
  override fun getZIndex(): Float = 0f
}

class CustomMapsNativeModuleView(context: Context, appContext: AppContext) : ExpoView(context, appContext), OnMapReadyCallback {
  private var googleMap: GoogleMap? = null
  internal val mapView = MapView(context)
  private var clusterManager: ClusterManager<EventMarkerItem>? = null
  private val markerIdMap = mutableMapOf<String, EventMarkerItem>()
  private val mainHandler = Handler(Looper.getMainLooper())

  val onMarkerPressed by EventDispatcher()
  val onMapReady by EventDispatcher()
  val onCameraChanged by EventDispatcher()

  var module: CustomMapsNativeModule? = null

  init {
    println("🗺️ CustomMapsNativeModuleView init called")

    mapView.layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
    addView(mapView)

    // MapView lifecycle must be called explicitly for rendering to work
    mapView.onCreate(null)
    mapView.onStart()
    mapView.onResume()
    mapView.getMapAsync(this)

    println("🗺️ CustomMapsNativeModuleView initialized with Google Maps")
  }

  override fun onMapReady(map: GoogleMap) {
    println("🗺️ Google Maps is ready")
    googleMap = map

    // Set default location to Amsterdam
    val amsterdam = LatLng(52.3676, 4.9041)
    map.moveCamera(CameraUpdateFactory.newLatLngZoom(amsterdam, 12f))

    // Configure map settings
    map.uiSettings.isZoomControlsEnabled = true
    map.uiSettings.isCompassEnabled = true
    map.uiSettings.isMyLocationButtonEnabled = true

    // Initialize ClusterManager
    clusterManager = ClusterManager<EventMarkerItem>(context, map).apply {
      // Custom renderer for event markers
      renderer = object : DefaultClusterRenderer<EventMarkerItem>(context, map, this) {
        override fun onBeforeClusterItemRendered(item: EventMarkerItem, markerOptions: MarkerOptions) {
          markerOptions.title(item.title)
          markerOptions.snippet(item.snippet)
        }
      }

      // Set up cluster item click listener
      setOnClusterItemClickListener { item ->
        val eventData = mapOf(
          "markerId" to item.id,
          "latitude" to item.position.latitude,
          "longitude" to item.position.longitude,
          "title" to (item.title ?: ""),
          "snippet" to (item.snippet ?: "")
        )

        println("📍 Cluster item pressed: ${item.id} - ${item.title ?: "No title"}")
        onMarkerPressed(eventData)
        module?.sendEvent("onMarkerPressed", eventData)
        true
      }
    }

    // Forward camera and marker events to ClusterManager
    map.setOnCameraIdleListener {
      clusterManager?.onCameraIdle()

      // Also dispatch camera change event
      val position = map.cameraPosition
      val eventData = mapOf(
        "latitude" to position.target.latitude,
        "longitude" to position.target.longitude,
        "latitudeDelta" to 0.01,
        "longitudeDelta" to 0.01
      )

      onCameraChanged(eventData)
      module?.sendEvent("onCameraChanged", eventData)
    }

    map.setOnMarkerClickListener { marker ->
      clusterManager?.onMarkerClick(marker) ?: false
    }

    onMapReady(emptyMap<String, Any>())
    module?.sendEvent("onMapReady", emptyMap<String, Any>())
  }

  private fun runOnMainThread(block: () -> Unit) {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      block()
    } else {
      mainHandler.post(block)
    }
  }

  fun addMarkerWithId(markerOptions: MarkerOptions, id: String) {
    runOnMainThread {
      clusterManager?.let { manager ->
        val item = EventMarkerItem(
          id = id,
          lat = markerOptions.position.latitude,
          lng = markerOptions.position.longitude,
          markerTitle = markerOptions.title,
          markerSnippet = markerOptions.snippet
        )
        markerIdMap[id] = item
        manager.addItem(item)
        manager.cluster()
        println("📍 Added marker with ID: $id")
      }
    }
  }

  fun addMarkersWithIds(markers: List<MarkerOptions>, ids: List<String>) {
    runOnMainThread {
      if (markers.size != ids.size) {
        println("❌ Marker count mismatch: ${markers.size} markers vs ${ids.size} ids")
        return@runOnMainThread
      }

      clusterManager?.let { manager ->
        val items = markers.mapIndexed { index, markerOptions ->
          EventMarkerItem(
            id = ids[index],
            lat = markerOptions.position.latitude,
            lng = markerOptions.position.longitude,
            markerTitle = markerOptions.title,
            markerSnippet = markerOptions.snippet
          ).also { item ->
            markerIdMap[ids[index]] = item
          }
        }

        manager.addItems(items)
        manager.cluster()
        println("📍 Added ${items.size} markers in batch")
      }
    }
  }

  fun removeMarkerWithId(id: String) {
    runOnMainThread {
      markerIdMap[id]?.let { item ->
        clusterManager?.removeItem(item)
        clusterManager?.cluster()
        markerIdMap.remove(id)
        println("📍 Removed marker with ID: $id")
      }
    }
  }

  fun clearAllMarkers() {
    runOnMainThread {
      clusterManager?.clearItems()
      clusterManager?.cluster()
      markerIdMap.clear()
      println("📍 Cleared all markers")
    }
  }

  fun animateToLocation(latitude: Double, longitude: Double, zoom: Float) {
    runOnMainThread {
      googleMap?.animateCamera(
        CameraUpdateFactory.newLatLngZoom(LatLng(latitude, longitude), zoom)
      )
    }
  }

  fun setMapType(mapType: Int) {
    runOnMainThread {
      googleMap?.mapType = mapType
    }
  }

  fun setMyLocationEnabled(enabled: Boolean) {
    runOnMainThread {
      try {
        googleMap?.isMyLocationEnabled = enabled
      } catch (e: SecurityException) {
        println("❌ Location permission not granted: ${e.message}")
      }
    }
  }

  fun setZoomControlsEnabled(enabled: Boolean) {
    runOnMainThread {
      googleMap?.uiSettings?.isZoomControlsEnabled = enabled
    }
  }

  fun setCompassEnabled(enabled: Boolean) {
    runOnMainThread {
      googleMap?.uiSettings?.isCompassEnabled = enabled
    }
  }

  // Lifecycle methods
  fun onStart() {
    mapView.onStart()
  }

  fun onResume() {
    mapView.onResume()
  }

  fun onPause() {
    mapView.onPause()
  }

  fun onStop() {
    mapView.onStop()
  }

  fun onDestroy() {
    mapView.onDestroy()
  }

  fun onLowMemory() {
    mapView.onLowMemory()
  }

  fun onSaveInstanceState(outState: Bundle) {
    mapView.onSaveInstanceState(outState)
  }
}
