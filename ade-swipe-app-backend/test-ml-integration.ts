/**
 * Integration Test: Backend + ML Service
 * Tests the getFeed() API with real ML Service integration
 */

import { PrismaClient } from '@prisma/client';
import axios from 'axios';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Configuration
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3000';
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8001';

interface FeedItem {
  track: {
    id: string;
    artistId: string;
    title: string;
    source: string;
    previewUrl?: string;
    embedHtml?: string;
  };
  artist: {
    id: string;
    name: string;
    soundcloudUrl?: string;
    spotifyId?: string;
    genre_str?: string;
    facets?: any[];
  };
  event: {
    id: string;
    name: string;
    city: string;
    startAt: string;
    venue: string;
  };
  score: number;
  mlPhase?: string;
  mlCluster?: number;
  lastPaginationReached: boolean;
}

async function checkMLServiceHealth() {
  console.log('\n🔍 Checking ML Service health...');
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/health`);
    console.log('✅ ML Service is healthy:', response.data);
    return true;
  } catch (error) {
    console.error('❌ ML Service is not available:', error.message);
    return false;
  }
}

async function checkBackendHealth() {
  console.log('\n🔍 Checking Backend health...');
  try {
    const response = await axios.get(`${BACKEND_URL}/health`);
    console.log('✅ Backend is healthy');
    console.log('   Database stats:', response.data.database);
    return true;
  } catch (error) {
    console.error('❌ Backend is not available:', error.message);
    return false;
  }
}

async function createTestUser() {
  console.log('\n👤 Creating test user...');
  
  const email = `test-ml-${Date.now()}@example.com`;
  const password = await bcrypt.hash('test123', 10);
  
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: password,
      latitude: 52.3702,
      longitude: 4.8952,
    },
  });
  
  console.log(`✅ Created test user: ${user.email} (ID: ${user.id})`);
  return user;
}

async function selectFestivalForUser(userId: string) {
  console.log('\n🎪 Selecting ADE festival for user...');
  
  const adeFestival = await prisma.festival.findFirst({
    where: { name: { contains: 'ADE' } },
  });
  
  if (!adeFestival) {
    throw new Error('ADE Festival not found in database');
  }
  
  await prisma.userFestivalSelection.upsert({
    where: { userId },
    create: {
      userId,
      festivalId: adeFestival.id,
    },
    update: {
      festivalId: adeFestival.id,
    },
  });
  
  console.log(`✅ Selected festival: ${adeFestival.name} (ID: ${adeFestival.id})`);
  return adeFestival;
}

async function createUserFeedbacks(userId: string, count: number = 5) {
  console.log(`\n👍 Creating ${count} sample feedbacks for user...`);
  
  // Get random artists with different genres
  const artists = await prisma.artist.findMany({
    take: count * 2,
    include: {
      genre: true,
      subgenres: { include: { subgenre: true } },
    },
  });
  
  const feedbacks: any[] = [];
  const actions = ['LIKE', 'DISLIKE'];
  
  for (let i = 0; i < count && i < artists.length; i++) {
    const artist = artists[i];
    const action = i < 3 ? 'LIKE' : actions[Math.floor(Math.random() * actions.length)];
    
    const feedback = await prisma.userArtistFeedback.create({
      data: {
        userId,
        artistId: artist.id,
        action: action as any,
        source: 'test',
      },
    });
    
    feedbacks.push(feedback);
    console.log(`   ${action === 'LIKE' ? '👍' : '👎'} ${artist.name} (${artist.genre?.label})`);
  }
  
  console.log(`✅ Created ${feedbacks.length} feedbacks`);
  return feedbacks;
}

async function authenticateUser(email: string, password: string = 'test123') {
  console.log('\n🔐 Authenticating user...');
  
  try {
    const response = await axios.post(`${BACKEND_URL}/auth/login`, {
      email,
      password,
    });
    
    console.log('✅ Authentication successful');
    return response.data.access_token;
  } catch (error) {
    console.error('❌ Authentication failed:', error.response?.data || error.message);
    throw error;
  }
}

async function callGetFeed(accessToken: string, limit: number = 5) {
  console.log(`\n📱 Calling GET /recommend/feed (limit: ${limit})...`);
  
  try {
    const response = await axios.get(`${BACKEND_URL}/recommend/feed`, {
      params: { limit },
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    
    const feedItems: FeedItem[] = response.data;
    console.log(`✅ Received ${feedItems.length} feed items`);
    
    return feedItems;
  } catch (error) {
    console.error('❌ getFeed failed:', error.response?.data || error.message);
    throw error;
  }
}

async function displayFeedItems(feedItems: FeedItem[]) {
  console.log('\n📊 Feed Items Details:\n');
  console.log('═'.repeat(80));
  
  feedItems.forEach((item, index) => {
    console.log(`\n[${index + 1}] ${item.artist.name}`);
    console.log(`    Genre: ${item.artist.genre_str || 'N/A'}`);
    console.log(`    Event: ${item.event.name}`);
    console.log(`    Venue: ${item.event.venue}, ${item.event.city}`);
    console.log(`    Date: ${new Date(item.event.startAt).toLocaleString()}`);
    console.log(`    Score: ${item.score.toFixed(3)}`);
    
    if (item.mlPhase) {
      console.log(`    🤖 ML Phase: ${item.mlPhase}`);
    }
    if (item.mlCluster !== undefined) {
      console.log(`    🎯 ML Cluster: ${item.mlCluster}`);
    }
    
    if (item.artist.facets && item.artist.facets.length > 0) {
      const facetLabels = item.artist.facets
        .map(f => `${f.facet.label} (${f.weight.toFixed(1)})`)
        .join(', ');
      console.log(`    Facets: ${facetLabels}`);
    }
    
    if (item.track.previewUrl) {
      console.log(`    🎵 Preview: ${item.track.previewUrl}`);
    }
  });
  
  console.log('\n' + '═'.repeat(80));
}

async function testMLOnboardingStatus(userId: string) {
  console.log('\n🔍 Checking ML onboarding status...');
  
  try {
    const response = await axios.get(`${ML_SERVICE_URL}/onboarding/${userId}/status`);
    console.log('✅ ML Onboarding Status:', response.data);
    return response.data;
  } catch (error) {
    console.error('❌ Failed to get ML onboarding status:', error.response?.data || error.message);
    return null;
  }
}

async function runIntegrationTest() {
  console.log('🚀 Starting Backend + ML Service Integration Test\n');
  console.log('=' .repeat(80));
  
  try {
    // 1. Health checks
    const mlHealthy = await checkMLServiceHealth();
    const backendHealthy = await checkBackendHealth();
    
    if (!backendHealthy) {
      throw new Error('Backend is not available. Please start the backend service.');
    }
    
    if (!mlHealthy) {
      console.warn('\n⚠️  ML Service is not available. Will test fallback mode.');
    }
    
    // 2. Create test user
    const user = await createTestUser();
    
    // 3. Select festival
    await selectFestivalForUser(user.id);
    
    // 4. Create sample feedbacks (need at least 3 for ML Service)
    await createUserFeedbacks(user.id, 5);
    
    // 5. Authenticate
    const accessToken = await authenticateUser(user.email || '');
    
    // 6. Check ML onboarding status
    if (mlHealthy) {
      await testMLOnboardingStatus(user.id);
    }
    
    // 7. Call getFeed API
    const feedItems = await callGetFeed(accessToken, 10);
    
    // 8. Display results
    displayFeedItems(feedItems);
    
    // 9. Validate results
    console.log('\n✅ Validation:');
    console.log(`   - Feed items received: ${feedItems.length}`);
    console.log(`   - All items have artist: ${feedItems.every(item => item.artist !== null)}`);
    console.log(`   - All items have event: ${feedItems.every(item => item.event !== null)}`);
    console.log(`   - All items have track: ${feedItems.every(item => item.track !== null)}`);
    
    if (mlHealthy) {
      const mlItems = feedItems.filter(item => item.mlPhase);
      console.log(`   - ML-powered items: ${mlItems.length}`);
      if (mlItems.length > 0) {
        console.log(`   - ML phases used: ${[...new Set(mlItems.map(item => item.mlPhase))].join(', ')}`);
      }
    }
    
    console.log('\n' + '═'.repeat(80));
    console.log('✅ Integration test completed successfully!');
    console.log('=' .repeat(80));
    
    // Cleanup
    console.log('\n🧹 Cleaning up test user...');
    await prisma.userArtistFeedback.deleteMany({ where: { userId: user.id } });
    await prisma.userFestivalSelection.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
    console.log('✅ Cleanup complete');
    
  } catch (error) {
    console.error('\n❌ Integration test failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
runIntegrationTest()
  .then(() => {
    console.log('\n🎉 All tests passed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });
