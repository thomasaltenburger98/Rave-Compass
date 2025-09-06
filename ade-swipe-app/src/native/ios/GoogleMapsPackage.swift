import Foundation
import React

@objc(GoogleMapsPackage)
class GoogleMapsPackage: NSObject, RCTBridgeModule {
    
    static func moduleName() -> String! {
        return "GoogleMapsPackage"
    }
    
    static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    func constantsToExport() -> [AnyHashable : Any]! {
        return [:]
    }
}
