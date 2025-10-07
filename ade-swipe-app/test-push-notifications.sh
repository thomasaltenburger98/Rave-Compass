#!/bin/bash

echo "🧪 Testing Push Notifications for ADE Swipe App..."
echo "Bundle ID: com.tomaltenburger.ravecompass"
echo ""

# Check if iOS Simulator is running
if ! xcrun simctl list devices | grep -q "Booted"; then
    echo "❌ No iOS Simulator is running. Please start one first."
    exit 1
fi

echo "📱 iOS Simulator is running. Sending test notifications..."
echo ""

# Test 1: Simple notification
echo "1️⃣ Sending simple test notification..."
xcrun simctl push booted com.tomaltenburger.ravecompass simple-test.apns
sleep 2

# Test 2: Event reminder
echo "2️⃣ Sending event reminder notification..."
xcrun simctl push booted com.tomaltenburger.ravecompass test-payload.apns
sleep 2

# Test 3: Event reminder with actions
echo "3️⃣ Sending event reminder with actions..."
xcrun simctl push booted com.tomaltenburger.ravecompass test-payload-with-actions.apns
sleep 2

echo ""
echo "✅ All test notifications sent!"
echo ""
echo "💡 To verify:"
echo "   - Check notification center on simulator"
echo "   - Tap notifications to test deep linking"
echo "   - Check app console for notification handling logs"
echo ""
echo "🔄 To send more notifications:"
echo "   xcrun simctl push booted com.tomaltenburger.ravecompass <payload-file>"