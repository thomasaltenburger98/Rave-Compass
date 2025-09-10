export type Artist = {
  id: string;
  name: string;
  image?: string;
  aliases?: string[];
  soundcloudUrl?: string;
  appleId?: string;
  spotifyId?: string;
  genre?: Genre;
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

export type Track = {
  id: string;
  artistId: string;
  title: string;
  source: 'apple' | 'soundcloud' | 'spotify' | 'youtube';
  previewUrl?: string;
  embedHtml?: string;
  releaseDate?: string;
  popularity?: number;
  bpm?: number;
  loudness?: number;
};

export type EventFacet = {
  id: string;
  label: string;
  createdAt?: string;
  updatedAt?: string;
  totalWeight?: number;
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

export type FeedItem = { track: Track; artist: Artist; event?: Event; score?: number };

export type FeedbackAction = 'like' | 'skip' | 'dislike';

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

export type MeetupUser = {
  id: string;
  username: string;
  age: number;
  image?: string;
  genres: string[];
  distance: number; // in meters
  match?: number;
  matchText?: string;
  eventHint?: string;
};

export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'AUDIO';
export type MessageStatus = 'SENT' | 'DELIVERED' | 'READ';

export type ChatMessage = {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  messageType: MessageType;
  attachmentUrl?: string;
  status: MessageStatus;
  createdAt: string;
  updatedAt: string;
  readAt?: string;
  sender?: {
    id: string;
    email: string;
  };
};

export type Chat = {
  id: string;
  participant1Id: string;
  participant2Id: string;
  createdAt: string;
  updatedAt: string;
  lastMessageAt?: string;
  participant1?: {
    id: string;
    email: string;
  };
  participant2?: {
    id: string;
    email: string;
  };
  lastMessage?: ChatMessage;
  unreadCount?: number;
};

export type PaginatedMessages = {
  messages: ChatMessage[];
  hasMore: boolean;
  nextCursor?: string;
  totalCount: number;
};

export type TypingIndicator = {
  userId: string;
  chatId: string;
};


