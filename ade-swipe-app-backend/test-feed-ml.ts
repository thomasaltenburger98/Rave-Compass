/**
 * Test /api/recommend/feed endpoint and verify ML Service integration
 * Tests that ML Service is used instead of fallback
 */

import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

async function testFeedWithMLService() {
  console.log('🚀 Testing /api/recommend/feed with ML Service Integration\n');
  console.log('='.repeat(80));

  try {
    // 1. Check ML Service availability
    console.log('\n🔍 Checking ML Service availability...');
    try {
      const mlHealth = await axios.get(`${ML_SERVICE_URL}/health`, { timeout: 3000 });
      console.log(`✅ ML Service is available: ${mlHealth.data.status}`);
    } catch (error) {
      console.error('❌ ML Service is NOT available!');
      console.error(`   Make sure the ML Service is running at ${ML_SERVICE_URL}`);
      console.error('   Run: cd ade-swipe-ml/artist-similarity-matcher/mvp && python app.py');
      process.exit(1);
    }

    // 2. Get or create test user
    console.log('\n👤 Finding test user...');
    const users = await prisma.user.findMany({
      include: {
        festivalSelection: {
          include: { festival: true },
        },
      },
      take: 1,
    });

    const user = users[0];
    if (!user) {
      console.error('❌ No users found. Please run seed first.');
      process.exit(1);
    }

    console.log(`✅ Using user: ${user.email || user.id}`);
    if (user.festivalSelection) {
      console.log(`   Festival: ${user.festivalSelection.festival?.name}`);
    }

    // 3. Check user feedback count
    const feedbackCount = await prisma.userArtistFeedback.count({
      where: { userId: user.id },
    });
    console.log(`   Feedback count: ${feedbackCount}`);

    // 4. Test /feed endpoint (via test endpoint without auth)
    console.log(`\n📡 Testing /api/recommend/feed/test endpoint...`);
    console.log(`   URL: ${BACKEND_URL}/api/recommend/feed/test?userId=${user.id}&limit=5`);

    const startTime = Date.now();
    const response = await axios.get(
      `${BACKEND_URL}/api/recommend/feed/test`,
      {
        params: {
          userId: user.id,
          limit: 5,
        },
        timeout: 30000, // 30 second timeout
      }
    );
    const duration = Date.now() - startTime;

    console.log(`✅ Feed endpoint responded in ${duration}ms`);
    console.log(`   Returned ${response.data.length} feed items`);

    // 5. Analyze response to verify ML Service was used
    console.log('\n🔬 Analyzing response for ML Service indicators...');

    let mlServiceUsed = false;
    let fallbackUsed = false;

    if (response.data.length > 0) {
      const firstItem = response.data[0];

      // Check for ML-specific fields
      if (firstItem.mlPhase || firstItem.mlCluster !== undefined) {
        mlServiceUsed = true;
        console.log('✅ ML Service indicators found:');
        console.log(`   - mlPhase: ${firstItem.mlPhase || 'N/A'}`);
        console.log(`   - mlCluster: ${firstItem.mlCluster}`);
      } else {
        fallbackUsed = true;
        console.log('⚠️  No ML Service indicators found (mlPhase, mlCluster)');
        console.log('   This suggests the fallback was used instead of ML Service');
      }

      // Display sample feed items
      console.log('\n📊 Sample Feed Items:');
      response.data.slice(0, 3).forEach((item: any, i: number) => {
        console.log(`\n[${i + 1}] ${item.artist?.name || 'Unknown Artist'}`);
        console.log(`    Event: ${item.event?.name}`);
        console.log(`    Score: ${item.score?.toFixed(3) || 'N/A'}`);
        console.log(`    Source: ${item.track?.source || 'N/A'}`);
        if (item.mlPhase) {
          console.log(`    ML Phase: ${item.mlPhase}`);
          console.log(`    ML Cluster: ${item.mlCluster || 'N/A'}`);
        }
      });
    }

    // 6. Check backend logs for ML Service calls
    console.log('\n📝 To verify ML Service integration, check backend logs for:');
    console.log('   - "[getFeed] ML Service returned X artists"');
    console.log('   - "[getFeed] Initializing ML onboarding session"');
    console.log('   - "[getFeed] ML Service unavailable, falling back to legacy feed" (should NOT appear)');

    // 7. Summary
    console.log('\n' + '='.repeat(80));
    console.log('📊 Test Summary:');
    console.log(`   Backend API: ✅ Accessible`);
    console.log(`   ML Service: ✅ Available at ${ML_SERVICE_URL}`);
    console.log(`   Feed Endpoint: ✅ Responding (${duration}ms)`);
    console.log(`   Feed Items: ${response.data.length} items returned`);

    if (mlServiceUsed) {
      console.log(`   ML Integration: ✅ ML SERVICE IS BEING USED`);
      console.log('\n🎉 SUCCESS: ML Service is properly integrated!');
    } else if (fallbackUsed) {
      console.log(`   ML Integration: ❌ FALLBACK IS BEING USED`);
      console.log('\n⚠️  WARNING: Fallback is being used instead of ML Service');
      console.log('   Check backend logs for error messages');
      process.exit(1);
    }
    console.log('='.repeat(80));

  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('\n❌ API Request failed:');
      console.error(`   Status: ${error.response?.status}`);
      console.error(`   Message: ${error.message}`);
      console.error(`   Data:`, error.response?.data);
    } else {
      console.error('\n❌ Test failed:', error);
    }
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run test
testFeedWithMLService()
  .then(() => {
    console.log('\n✅ Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed with error:', error.message);
    process.exit(1);
  });
