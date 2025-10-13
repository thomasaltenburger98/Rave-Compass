import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000';

// getFeed returns array directly, not wrapped in object
type FeedResponse = any[];

async function createTestUser(): Promise<{ userId: string; accessToken: string }> {
  const timestamp = Date.now();
  console.log('📝 Creating guest user...');

  try {
    const response = await axios.post(`${API_BASE_URL}/api/auth/guest`, {
      onboardingData: {
        selectedGenres: ['techno', 'house'],
        selectedFestivalId: 'ade2025',
      },
    });

    const userId = response.data.user?.id;
    const accessToken = response.data.accessToken;

    if (!accessToken) {
      console.error('Response data:', JSON.stringify(response.data, null, 2));
      throw new Error('No access token received from guest registration');
    }

    console.log('✅ Guest user created successfully');
    console.log('User ID:', userId);
    console.log('Token:', accessToken.substring(0, 20) + '...');
    return { userId, accessToken };
  } catch (error: any) {
    console.error('❌ Failed to create guest user:', error.response?.data || error.message);
    throw error;
  }
}

async function fetchFeed(userId: string, skip: number = 0): Promise<FeedResponse> {
  const response = await axios.get(`${API_BASE_URL}/api/recommend/feed/test`, {
    params: {
      userId,
      skip,
      take: 10,
    },
  });
  return response.data;
}

async function submitFeedback(artistId: string, action: 'LIKE' | 'DISLIKE', accessToken: string): Promise<void> {
  try {
    await axios.post(
      `${API_BASE_URL}/api/feedback/artist`,
      {
        artistId,
        action,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );
  } catch (error: any) {
    console.error(`Failed to submit feedback for artist ${artistId}:`, error.response?.status, error.response?.data);
    throw error;
  }
}

async function runStressTest(userId: string, accessToken: string) {
  const totalRuns = 20;
  const feedsPerRun = 10;
  
  console.log('\n🚀 Starting Feed Stress Test');
  console.log(`- User ID: ${userId}`);
  console.log(`- Total runs: ${totalRuns}`);
  console.log(`- Feeds per run: ${feedsPerRun}`);
  console.log(`- Total feed requests: ${totalRuns * feedsPerRun}`);
  console.log('='.repeat(60));

  const stats = {
    totalRequests: 0,
    successfulRequests: 0,
    failedRequests: 0,
    totalItems: 0,
    totalFeedbacks: 0,
    totalDuration: 0,
    runStats: [] as any[],
    phaseChanges: [] as Array<{run: number, feedbackCount: number, phase: string}>,
  };

  for (let run = 1; run <= totalRuns; run++) {
    console.log(`\n📦 Run ${run}/${totalRuns}`);
    const runStartTime = Date.now();
    const runStats = {
      run,
      requests: 0,
      successful: 0,
      failed: 0,
      items: 0,
      feedbacks: 0,
      duration: 0,
      errors: [] as string[],
      mlSessionIds: new Set<string>(),
      lastPhase: '',
    };

    for (let feedNum = 1; feedNum <= feedsPerRun; feedNum++) {
      const skip = (feedNum - 1) * 10;
      stats.totalRequests++;
      runStats.requests++;

      try {
        const startTime = Date.now();
        const feedResponse = await fetchFeed(userId, skip);
        const duration = Date.now() - startTime;

        stats.successfulRequests++;
        runStats.successful++;
        stats.totalItems += feedResponse.length;
        runStats.items += feedResponse.length;

        // Extract ML session ID and phase from first item
        let currentPhase = 'unknown';
        if (feedResponse.length > 0) {
          if (feedResponse[0].mlSessionId) {
            runStats.mlSessionIds.add(feedResponse[0].mlSessionId);
          }
          if (feedResponse[0].mlPhase) {
            currentPhase = feedResponse[0].mlPhase;
            // Track phase changes
            if (runStats.lastPhase && runStats.lastPhase !== currentPhase) {
              stats.phaseChanges.push({
                run,
                feedbackCount: stats.totalFeedbacks,
                phase: currentPhase,
              });
            }
            runStats.lastPhase = currentPhase;
          }
        }

        // Submit feedback for only one artist per feed (60% like rate)
        if (feedResponse.length > 0 && feedResponse[0].artist?.id) {
          const action = Math.random() > 0.4 ? 'LIKE' : 'DISLIKE';
          await submitFeedback(feedResponse[0].artist.id, action, accessToken);
          stats.totalFeedbacks++;
          runStats.feedbacks++;
        }

        console.log(
          `  ✅ Feed ${feedNum}/${feedsPerRun} - ` +
          `Items: ${feedResponse.length}, ` +
          `Feedbacks: +${runStats.feedbacks}, ` +
          `Duration: ${duration}ms, ` +
          `Phase: ${currentPhase}`
        );

      } catch (error: any) {
        stats.failedRequests++;
        runStats.failed++;
        const errorMsg = error.response?.data?.message || error.message;
        const errorDetail = error.config?.url || 'unknown endpoint';
        runStats.errors.push(`${errorMsg} (${errorDetail})`);
        console.log(`  ❌ Feed ${feedNum}/${feedsPerRun} - Error: ${errorMsg}`);
        console.log(`     URL: ${errorDetail}`);
      }

      // Small delay between requests to prevent overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const runDuration = Date.now() - runStartTime;
    runStats.duration = runDuration;
    stats.totalDuration += runDuration;
    stats.runStats.push(runStats);

    console.log(`  ⏱️  Run completed in ${runDuration}ms`);
    console.log(`  📊 Success rate: ${runStats.successful}/${runStats.requests}`);
    console.log(`  🎯 Items received: ${runStats.items}`);
    console.log(`  👍 Feedbacks submitted: ${runStats.feedbacks} (Total so far: ${stats.totalFeedbacks})`);
    console.log(`  🎭 Current phase: ${runStats.lastPhase}`);
    console.log(`  🔄 Unique ML sessions: ${runStats.mlSessionIds.size}`);
    
    if (runStats.errors.length > 0) {
      console.log(`  ⚠️  Errors encountered: ${runStats.errors.length}`);
    }

    // Delay between runs
    if (run < totalRuns) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  return stats;
}

function printSummary(stats: any) {
  console.log('\n' + '='.repeat(60));
  console.log('📊 STRESS TEST SUMMARY');
  console.log('='.repeat(60));
  console.log(`Total Requests:       ${stats.totalRequests}`);
  console.log(`Successful:           ${stats.successfulRequests} (${((stats.successfulRequests / stats.totalRequests) * 100).toFixed(2)}%)`);
  console.log(`Failed:               ${stats.failedRequests} (${((stats.failedRequests / stats.totalRequests) * 100).toFixed(2)}%)`);
  console.log(`Total Items:          ${stats.totalItems}`);
  console.log(`Total Feedbacks:      ${stats.totalFeedbacks}`);
  console.log(`Avg Items per Feed:   ${(stats.totalItems / stats.successfulRequests).toFixed(2)}`);
  console.log(`Total Duration:       ${stats.totalDuration}ms (${(stats.totalDuration / 1000).toFixed(2)}s)`);
  console.log(`Avg Request Duration: ${(stats.totalDuration / stats.totalRequests).toFixed(2)}ms`);

  // Phase transition summary
  if (stats.phaseChanges.length > 0) {
    console.log(`\n🎭 Phase Transitions:`);
    stats.phaseChanges.forEach((change: any) => {
      console.log(`  Run ${change.run}: → ${change.phase.toUpperCase()} (after ${change.feedbackCount} feedbacks)`);
    });
  } else {
    console.log(`\n⚠️  No phase transitions detected`);
  }
  
  // Analyze run statistics
  const avgItemsPerRun = stats.runStats.reduce((sum: number, r: any) => sum + r.items, 0) / stats.runStats.length;
  const avgDurationPerRun = stats.runStats.reduce((sum: number, r: any) => sum + r.duration, 0) / stats.runStats.length;
  const runsWithErrors = stats.runStats.filter((r: any) => r.errors.length > 0).length;
  
  console.log(`\nRun Statistics:`);
  console.log(`Avg Items per Run:    ${avgItemsPerRun.toFixed(2)}`);
  console.log(`Avg Duration per Run: ${avgDurationPerRun.toFixed(2)}ms`);
  console.log(`Runs with Errors:     ${runsWithErrors}/${stats.runStats.length}`);

  // Find runs with issues
  const problematicRuns = stats.runStats.filter((r: any) => r.failed > 0 || r.items === 0);
  if (problematicRuns.length > 0) {
    console.log(`\n⚠️  Problematic Runs:`);
    problematicRuns.forEach((r: any) => {
      console.log(`  Run ${r.run}: ${r.failed} failures, ${r.items} items, ${r.errors.length} errors`);
      if (r.errors.length > 0) {
        r.errors.forEach((err: string, idx: number) => {
          console.log(`    ${idx + 1}. ${err}`);
        });
      }
    });
  }

  console.log('='.repeat(60));
  
  if (stats.failedRequests === 0) {
    console.log('✅ ALL TESTS PASSED - System is stable!');
  } else if (stats.successfulRequests / stats.totalRequests > 0.95) {
    console.log('⚠️  MOSTLY SUCCESSFUL - Some failures detected');
  } else {
    console.log('❌ TESTS FAILED - Significant number of failures');
  }
  console.log('='.repeat(60));
}

async function main() {
  try {
    console.log('🎯 Feed Stress Test Starting...\n');

    // Create test user
    const { userId, accessToken } = await createTestUser();

    // Wait a bit for user creation to complete
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Run stress test
    const stats = await runStressTest(userId, accessToken);

    // Print summary
    printSummary(stats);

    process.exit(stats.failedRequests > 0 ? 1 : 0);

  } catch (error: any) {
    console.error('\n❌ Stress test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
    process.exit(1);
  }
}

main();
