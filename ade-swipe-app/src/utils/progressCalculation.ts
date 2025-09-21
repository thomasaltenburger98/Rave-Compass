export interface ProgressCalculationOptions {
  minimumDisplayTime: number; // seconds
  smoothing?: boolean;
  updateInterval?: number; // milliseconds
}

export const calculateCombinedProgress = (
  currentTime: number,
  duration: number,
  minDisplayTime: number,
  displayStartTime: number
): number => {
  const videoProgress = duration > 0 ? currentTime / duration : 0;
  const elapsedDisplayTime = (Date.now() - displayStartTime) / 1000; // Convert to seconds
  const minTimeProgress = Math.min(elapsedDisplayTime / minDisplayTime, 1);

  // Return the maximum of video progress and minimum time progress
  // This ensures we show progress even if video is shorter than minimum time
  return Math.max(videoProgress, minTimeProgress);
};

export const shouldCompleteDisplay = (
  currentTime: number,
  duration: number,
  minDisplayTime: number,
  displayStartTime: number
): boolean => {
  const elapsedDisplayTime = (Date.now() - displayStartTime) / 1000;
  const videoComplete = duration > 0 && currentTime >= duration;
  const minTimeComplete = elapsedDisplayTime >= minDisplayTime;

  return videoComplete && minTimeComplete;
};

export const getTimeRemaining = (
  currentTime: number,
  duration: number,
  minDisplayTime: number,
  displayStartTime: number
): number => {
  const elapsedDisplayTime = (Date.now() - displayStartTime) / 1000;
  const videoTimeRemaining = Math.max(0, duration - currentTime);
  const minTimeRemaining = Math.max(0, minDisplayTime - elapsedDisplayTime);

  // Return the longer of the two remaining times
  return Math.max(videoTimeRemaining, minTimeRemaining);
};

export const createProgressTracker = (
  options: ProgressCalculationOptions,
  onProgress: (progress: number, timeRemaining: number) => void
) => {
  let startTime = 0;
  let intervalId: number | null = null;
  let currentVideoTime = 0;
  let videoDuration = 0;

  const start = () => {
    startTime = Date.now();

    intervalId = window.setInterval(() => {
      const progress = calculateCombinedProgress(
        currentVideoTime,
        videoDuration,
        options.minimumDisplayTime,
        startTime
      );

      const timeRemaining = getTimeRemaining(
        currentVideoTime,
        videoDuration,
        options.minimumDisplayTime,
        startTime
      );

      onProgress(progress, timeRemaining);

      // Auto-complete when both conditions are met
      if (shouldCompleteDisplay(
        currentVideoTime,
        videoDuration,
        options.minimumDisplayTime,
        startTime
      )) {
        stop();
      }
    }, options.updateInterval || 100) as unknown as number;
  };

  const stop = () => {
    if (intervalId) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
  };

  const updateVideoTime = (time: number, duration: number) => {
    currentVideoTime = time;
    videoDuration = duration;
  };

  return {
    start,
    stop,
    updateVideoTime,
  };
};