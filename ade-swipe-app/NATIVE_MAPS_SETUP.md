# Native Google Maps Setup Guide

This guide explains how to set up the native Google Maps implementation for both Android and iOS platforms.

## Prerequisites

1. **Google Cloud Console Setup**
   - Create a Google Cloud project
   - Enable the Maps SDK for Android and iOS
   - Create API keys for both platforms
   - Restrict API keys to your app's bundle ID/package name

2. **Development Environment**
   - Android Studio with Google Play Services
   - Xcode with iOS development tools
   - React Native development environment

## Android Setup

### 1. Add Google Play Services
Add to your `android/app/build.gradle`:

```gradle
dependencies {
    implementation 'com.google.android.gms:play-services-maps:18.1.0'
    implementation 'com.google.android.gms:play-services-location:21.0.1'
}
```

### 2. Add API Key
Update `src/native/android/AndroidManifest.xml`:
```xml
<meta-data
    android:name="com.google.android.geo.API_KEY"
    android:value="YOUR_ACTUAL_GOOGLE_MAPS_API_KEY" />
```

### 3. Register Native Module
Add to your `MainApplication.java`:

```java
import com.adeswipeapp.native.GoogleMapsPackage;

@Override
protected List<ReactPackage> getPackages() {
    return Arrays.<ReactPackage>asList(
        new MainReactPackage(),
        new GoogleMapsPackage() // Add this line
    );
}
```

## iOS Setup

### 1. Install Google Maps SDK
Add to your `ios/Podfile`:

```ruby
pod 'GoogleMaps'
pod 'Google-Maps-iOS-Utils'
```

Then run:
```bash
cd ios && pod install
```

### 2. Add API Key
Update `src/native/ios/GoogleMaps-Info.plist`:
```xml
<key>GMSApiKey</key>
<string>YOUR_ACTUAL_GOOGLE_MAPS_API_KEY</string>
```

### 3. Initialize Google Maps
Add to your `AppDelegate.mm` or `AppDelegate.swift`:

**Objective-C:**
```objc
#import <GoogleMaps/GoogleMaps.h>

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
    [GMSServices provideAPIKey:@"YOUR_ACTUAL_GOOGLE_MAPS_API_KEY"];
    // ... rest of your code
}
```

**Swift:**
```swift
import GoogleMaps

func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    GMSServices.provideAPIKey("YOUR_ACTUAL_GOOGLE_MAPS_API_KEY")
    // ... rest of your code
}
```

### 4. Register Native Module
Add to your `AppDelegate.mm` or `AppDelegate.swift`:

**Objective-C:**
```objc
#import "GoogleMapsPackage.h"

- (NSArray<id<RCTBridgeModule>> *)extraModulesForBridge:(RCTBridge *)bridge
{
    return @[new GoogleMapsPackage()];
}
```

**Swift:**
```swift
import GoogleMapsPackage

override func extraModulesForBridge(_ bridge: RCTBridge!) -> [RCTBridgeModule]! {
    return [GoogleMapsPackage()]
}
```

## Environment Variables

Create a `.env` file in your project root:

```env
GOOGLE_MAPS_API_KEY_ANDROID=your_android_api_key_here
GOOGLE_MAPS_API_KEY_IOS=your_ios_api_key_here
```

## Usage

The native Google Maps implementation is now ready to use:

```tsx
import { EventMap } from '@/components/maps/EventMap';

export default function MapScreen() {
  return (
    <EventMap 
      events={events}
      onEventSelected={(event) => console.log('Event selected:', event)}
    />
  );
}
```

## Features

- ✅ Native Google Maps on both platforms
- ✅ User location display
- ✅ Event markers with custom info
- ✅ Marker interaction (tap to select)
- ✅ Navigation integration
- ✅ Camera controls (zoom, compass)
- ✅ Integration with existing location service
- ✅ Event data from API

## Troubleshooting

### Android Issues
- Ensure Google Play Services is installed on the device
- Check that the API key is correctly added to AndroidManifest.xml
- Verify package name matches the one registered in Google Cloud Console

### iOS Issues
- Ensure Google Maps SDK is properly installed via CocoaPods
- Check that the API key is correctly added to Info.plist
- Verify bundle identifier matches the one registered in Google Cloud Console

### Common Issues
- **"API key not found"**: Check that API keys are correctly configured
- **"Maps not loading"**: Verify internet connection and API key restrictions
- **"Location not showing"**: Check location permissions in app settings

## Security Notes

- Never commit API keys to version control
- Use environment variables for API keys
- Restrict API keys to specific bundle IDs/package names
- Enable only necessary APIs in Google Cloud Console
- Monitor API usage and set up billing alerts
