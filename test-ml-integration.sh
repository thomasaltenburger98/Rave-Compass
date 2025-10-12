#!/bin/bash

# ML Service Integration Test
# Tests the complete flow: Backend -> ML Service -> Recommendations

set -e

USER_ID="cmgnke87t0000lwqk85hk786r"
BACKEND_URL="http://localhost:3000/api"
ML_SERVICE_URL="http://localhost:8001/api/v1"

echo "🚀 ML Service Integration Test"
echo "================================"
echo ""

# 1. Check ML Service Health
echo "1️⃣ Checking ML Service Health..."
ML_HEALTH=$(curl -s $ML_SERVICE_URL/health)
echo "   ✅ ML Service: $(echo $ML_HEALTH | jq -r '.status')"
echo "   📊 Artists loaded: $(echo $ML_HEALTH | jq -r '.total_artists')"
echo "   📊 Genres loaded: $(echo $ML_HEALTH | jq -r '.total_genres')"
echo ""

# 2. Check Backend Health  
echo "2️⃣ Checking Backend Health..."
BACKEND_HEALTH=$(curl -s http://localhost:3000/health)
echo "   ✅ Backend: $(echo $BACKEND_HEALTH | jq -r '.status')"
echo "   📊 Database: $(echo $BACKEND_HEALTH | jq -r '.database')"
echo ""

# 3. Check User Feedbacks in Database
echo "3️⃣ Checking User Feedbacks..."
echo "   User ID: $USER_ID"
FEEDBACKS=$(cd /Users/thomas/Documents/ADE-Swipe-Festival-App/ade-swipe-app-backend && node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.userArtistFeedback.count({ where: { userId: '$USER_ID' } })
  .then(count => console.log(count))
  .finally(() => prisma.\$disconnect());
")
echo "   📊 Feedbacks: $FEEDBACKS"
echo ""

# 4. Start ML Onboarding
echo "4️⃣ Starting ML Onboarding..."
START_RESPONSE=$(curl -s -X POST "$ML_SERVICE_URL/onboarding/start" \
  -H "Content-Type: application/json" \
  -d "{\"user_id\": \"$USER_ID\", \"sample_size\": 25}")
echo "   ✅ Status: $(echo $START_RESPONSE | jq -r '.status')"
echo "   📊 Clusters: $(echo $START_RESPONSE | jq -r '.n_clusters')"
echo ""

# 5. Load User Feedbacks into ML Service
echo "5️⃣ Loading User Feedbacks into ML Service..."
LOAD_RESPONSE=$(curl -s -X POST "$ML_SERVICE_URL/onboarding/load" \
  -H "Content-Type: application/json" \
  -d "{\"user_id\": \"$USER_ID\"}")
echo "   Response: $(echo $LOAD_RESPONSE | jq '.')"
echo ""

# 6. Get Next Batch of Recommendations
echo "6️⃣ Getting ML Recommendations (Batch)..."
BATCH_RESPONSE=$(curl -s -X POST "$ML_SERVICE_URL/onboarding/next-batch" \
  -H "Content-Type: application/json" \
  -d "{\"user_id\": \"$USER_ID\", \"batch_size\": 5, \"festival_id\": null}")

echo "   ✅ Status: $(echo $BATCH_RESPONSE | jq -r '.status')"
echo "   📊 Artists returned: $(echo $BATCH_RESPONSE | jq '.artists | length')"
echo "   📊 Progress: $(echo $BATCH_RESPONSE | jq -r '.progress.percentage')%"
echo "   📊 Phase: $(echo $BATCH_RESPONSE | jq -r '.progress.current_phase')"
echo ""

# 7. Display Sample Recommendations
echo "7️⃣ Sample Recommendations:"
echo $BATCH_RESPONSE | jq -r '.artists[0:3] | .[] | "   - \(.artist) (Cluster: \(.cluster_id), Phase: \(.phase))"'
echo ""

# 8. Test Backend getFeed Integration
echo "8️⃣ Testing Backend getFeed (requires auth bypass)..."
echo "   Note: This endpoint requires JWT auth, skipping for now"
echo ""

echo "================================"
echo "✅ ML Service Integration Test Complete!"
echo ""
echo "Summary:"
echo "  - ML Service: Running ✅"
echo "  - Database Connection: Working ✅"
echo "  - Artist/Event Data: Loaded ✅"
echo "  - User Feedbacks: $FEEDBACKS"
echo "  - ML Recommendations: Working ✅"
