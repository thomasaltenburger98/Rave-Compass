export type Artist = {
  id: string;
  name: string;
  image?: string;
  aliases?: string[];
  // Audio platform integration
  soundcloudUrl?: string;
  appleId?: string;
  spotifyId?: string;
  // Categorization
  genre?: Genre;
  genre_str?: string;
  subgenres?: Subgenre[];
  facets?: Facet[];
  personalized?: boolean;
};

export type Facet = {
  artistId: string;
  facetId: string;
  weight: number;
  facet: {
    id: string;
    label: string;
  };
};

export type Genre = {
  id: string;
  label: string;
  genreId?: string;
};

export type Subgenre = {
  id: string;
  subgenreId: string;
  subgenre: Genre;
};

export type AudioSource = 'apple' | 'soundcloud' | 'spotify' | 'youtube';

export type UserGenreProfile = {
  userId: string;
  genreScores: Record<string, number>;
  subgenreScores: Record<string, number>;
  facetScores: Record<string, number>;
  updatedAt: Date;
};

export type MusicFacet = {
  id: string;
  label: string;
  description?: string;
};

export type MusicGenre = {
  id: string;
  label: string;
};

export type Track = {
  id: string;
  artistId: string;
  title: string;
  source: AudioSource;
  // Audio metadata
  previewUrl?: string;
  releaseDate?: string;
  popularity?: number;
  bpm?: number;
  loudness?: number;
  // SoundCloud-specific fields
  embedHtml?: string;
  // YouTube-specific fields
  videoId?: string;
  channelId?: string;
  channelName?: string;
  thumbnailUrl?: string;
  videoDuration?: number; // in seconds
};

// Audio player specific types
export type AudioPlayerProps = {
  track: Track;
  artist: Artist;
  autoPlay?: boolean;
  lazyLoad?: boolean;
  isVisible?: boolean;
  useYouTubeFallback?: boolean;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
};

export type SpotifyEmbedProps = {
  artistId: string;
  trackId: string;
  width?: number;
  height?: number;
  lazyLoad?: boolean;
  isVisible?: boolean;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
};

export type SoundCloudEmbedProps = {
  embedHtml?: string;
  soundcloudUrl?: string;
  trackId: string;
  width?: number;
  height?: number;
  lazyLoad?: boolean;
  isVisible?: boolean;
  onReady?: () => void;
  onPlay?: () => void;
  onPause?: () => void;
  onEnd?: () => void;
  onError?: (error: string) => void;
};

export type YouTubeLinkFallbackProps = {
  videoId: string;
  thumbnailUrl?: string;
  title?: string;
  channelName?: string;
  trackId: string;
  width?: number;
  height?: number;
  onPress?: () => void;
};

export type AudioPlayerError = {
  code: string;
  message: string;
  source: AudioSource;
  trackId: string;
};

export type AudioPlayerState = {
  trackId?: string;
  isPlaying: boolean;
  progress: number;
  duration: number;
  source?: AudioSource;
  hasError: boolean;
  errorMessage?: string;
};

export type EventFacet = {
  id: string;
  label: string;
  createdAt?: string;
  updatedAt?: string;
  totalWeight?: number;
};

export type Festival = {
  id: string;
  name: string;
  description?: string | null;
  city: string;
  country: string;
  startDate: string;
  endDate: string;
  image?: string | null;
  website?: string | null;
  ticketUrl?: string | null;
  eventCount?: number;
  topGenres?: string[];
  createdAt: string;
  updatedAt: string;
};

export type UserFestivalSelection = {
  userId: string;
  festivalId: string;
  selectedAt: string;
  updatedAt: string;
  festival?: Festival;
};

export type FestivalSelectionPayload = {
  userId: string;
  festivalId: string;
};

export type Event = {
  id: string;
  name: string;
  venue?: string;
  startAt: string;
  endAt?: string;
  city: string;
  image?: string;
  ticketUrl?: string;
  sourceUrl?: string;
  festivalId?: string;
  festival?: Festival;
  lineup?: Lineup[];
  likes?: number;
  capacity?: number; // TODO: backend
  mood?: number; // TODO: backend
  facets?: EventFacet[] | string[]; // Support both API format and mock format
  eta?: number;
  latitude?: number;
  longitude?: number;
};

export type Lineup = { 
  artist: Artist;
};

export type FeedItem = { track: Track; artist: Artist; event?: Event; score?: number; lastPaginationReached?: boolean };

export type FeedbackAction = 'LIKE' | 'skip' | 'DISLIKE';

export type Comment = {
  id: string;
  userId: string;
  eventId: string;
  userName: string;
  userAvatar?: string;
  comment: string;
  createdAt: string;
  likes: number;
  isLiked?: boolean;
};


