import os
import re
import numpy as np
import librosa
import torch
import laion_clap
import requests
import shutil
try:
    import yt_dlp  # Optional, for YouTube audio
    _YT_DLP_AVAILABLE = True
except Exception:
    yt_dlp = None
    _YT_DLP_AVAILABLE = False
import torch.nn.functional as F

model = laion_clap.CLAP_Module(enable_fusion=False, amodel= 'HTSAT-base')
model.load_ckpt("music_audioset_epoch_15_esc_90.14.pt")

# Audio files to analyze
audio_files = [
    # ['./audio/first.mp3', 'Vini Vici'],
    # ['./audio/second.mp3', 'Rüfüs Du Sol']
]

# ===== SOUNDLOUD LOADER =====

class SoundCloudLoader:
    """Download SoundCloud tracks (and playlists) using the public API.

    Requires environment variable SOUNDCLOUD_CLIENT_ID or pass client_id explicitly.
    """

    def __init__(self, client_id: str, download_dir: str = "./downloads"):
        self.client_id = client_id
        self.download_dir = download_dir
        if not os.path.isdir(self.download_dir):
            os.makedirs(self.download_dir, exist_ok=True)

    def _slugify(self, text: str) -> str:
        text = re.sub(r"[^\w\-\. ]+", "", text, flags=re.UNICODE)
        text = text.strip().replace(" ", "-")
        return re.sub(r"-+", "-", text)

    def _resolve(self, url: str):
        resp = requests.get(
            "https://api-v2.soundcloud.com/resolve",
            params={"url": url, "client_id": self.client_id},
            timeout=20,
        )
        resp.raise_for_status()
        return resp.json()

    def _get_progressive_mp3_transcoding(self, media_obj):
        transcodings = media_obj.get("transcodings", []) or []
        # Prefer progressive mp3
        for t in transcodings:
            fmt = t.get("format", {})
            if fmt.get("protocol") == "progressive" and "mp3" in (fmt.get("mime_type") or ""):
                return t
        # Fallback: any progressive
        for t in transcodings:
            fmt = t.get("format", {})
            if fmt.get("protocol") == "progressive":
                return t
        return None

    def _get_stream_url(self, transcoding_url: str) -> str:
        r = requests.get(transcoding_url, params={"client_id": self.client_id}, timeout=20)
        r.raise_for_status()
        data = r.json()
        return data.get("url")

    def _download_stream_to_file(self, stream_url: str, target_path: str):
        with requests.get(stream_url, stream=True, timeout=60) as r:
            r.raise_for_status()
            with open(target_path, "wb") as f:
                for chunk in r.iter_content(chunk_size=8192):
                    if chunk:
                        f.write(chunk)

    def download_track(self, track_obj: dict) -> list:
        user = (track_obj.get("user") or {}).get("username") or "Unknown Artist"
        title = track_obj.get("title") or f"soundcloud-track-{track_obj.get('id', '')}"
        track_id = str(track_obj.get("id") or "")
        media = track_obj.get("media") or {}

        transcoding = self._get_progressive_mp3_transcoding(media)
        if not transcoding:
            raise RuntimeError("No progressive transcoding available for this track")

        stream_url = self._get_stream_url(transcoding.get("url"))
        safe_name = f"{self._slugify(title)}-{track_id}.mp3" if track_id else f"{self._slugify(title)}.mp3"
        target_path = os.path.join(self.download_dir, safe_name)

        self._download_stream_to_file(stream_url, target_path)
        return [target_path, user]

    def download(self, urls: list) -> list:
        results = []
        for url in urls:
            try:
                resolved = self._resolve(url)
                kind = resolved.get("kind")
                if kind == "track":
                    results.append(self.download_track(resolved))
                elif kind == "playlist":
                    for tr in resolved.get("tracks", []) or []:
                        try:
                            results.append(self.download_track(tr))
                        except Exception:
                            continue
                else:
                    continue
            except Exception:
                continue
        return results

# Optional: load SoundCloud URLs from environment and append to audio_files
sc_client_id = os.environ.get("SOUNDCLOUD_CLIENT_ID")
sc_urls_env = os.environ.get("SOUNDCLOUD_TRACK_URLS")
if sc_client_id and sc_urls_env:
    sc_urls = [u.strip() for u in sc_urls_env.split(",") if u.strip()]
    if sc_urls:
        try:
            sc_loader = SoundCloudLoader(client_id=sc_client_id, download_dir="./downloads")
            downloaded = sc_loader.download(sc_urls)
            print("Downloaded:")
            print(downloaded)
            audio_files.extend(downloaded)
        except Exception:
            pass

# ===== GENERIC HTTP(S) AUDIO URL LOADER =====

class GenericURLLoader:
    def __init__(self, download_dir: str = "./downloads"):
        self.download_dir = download_dir
        if not os.path.isdir(self.download_dir):
            os.makedirs(self.download_dir, exist_ok=True)

    def _slugify(self, text: str) -> str:
        text = re.sub(r"[^\w\-\. ]+", "", text, flags=re.UNICODE)
        text = text.strip().replace(" ", "-")
        return re.sub(r"-+", "-", text)

    def _infer_filename(self, url: str, response: requests.Response) -> str:
        cd = response.headers.get("Content-Disposition") or ""
        match = re.search(r'filename="?([^";]+)"?', cd)
        if match:
            return match.group(1)
        # Fallback to path segment
        name = os.path.basename(url.split("?")[0])
        if not name:
            name = "audio.mp3"
        if not os.path.splitext(name)[1]:
            name += ".mp3"
        return name

    def download(self, urls: list) -> list:
        results = []
        for url in urls:
            try:
                with requests.get(url, stream=True, timeout=60) as r:
                    r.raise_for_status()
                    filename = self._infer_filename(url, r)
                    safe_name = self._slugify(filename)
                    target_path = os.path.join(self.download_dir, safe_name)
                    with open(target_path, "wb") as f:
                        for chunk in r.iter_content(chunk_size=8192):
                            if chunk:
                                f.write(chunk)
                    results.append([target_path, "Unknown Artist"])
            except Exception:
                continue
        return results

audio_urls_env = os.environ.get("AUDIO_URLS")
if audio_urls_env:
    http_urls = [u.strip() for u in audio_urls_env.split(",") if u.strip()]
    if http_urls:
        try:
            http_loader = GenericURLLoader(download_dir="./downloads")
            downloaded = http_loader.download(http_urls)
            audio_files.extend(downloaded)
        except Exception:
            pass

# ===== YOUTUBE LOADER (yt-dlp) =====

class YouTubeLoader:
    def __init__(self, download_dir: str = "./downloads"):
        self.download_dir = download_dir
        if not os.path.isdir(self.download_dir):
            os.makedirs(self.download_dir, exist_ok=True)

    def download(self, urls: list) -> list:
        if not _YT_DLP_AVAILABLE:
            return []
        results = []
        ffmpeg_location = os.environ.get("FFMPEG_LOCATION") # TODO remove
        ffmpeg_available = bool(ffmpeg_location) or bool(shutil.which("ffmpeg"))
        ydl_opts = {
            'format': 'bestaudio/best',
            'outtmpl': os.path.join(self.download_dir, '%(title)s-%(id)s.%(ext)s'),
            'quiet': True,
            'noprogress': True,
            'noplaylist': True,            # ensure only the single video is downloaded
            'playlist_items': '1',         # hard limit in case a playlist slips through
        }
        if ffmpeg_available:
            if ffmpeg_location:
                ydl_opts['ffmpeg_location'] = ffmpeg_location
            ydl_opts['postprocessors'] = [{
                'key': 'FFmpegExtractAudio',
                'preferredcodec': 'mp3',
                'preferredquality': '192',
            }]
        else:
            # Avoid requiring ffmpeg; download bestaudio as-is (e.g., m4a/webm)
            ydl_opts['postprocessors'] = []
            ydl_opts['format'] = 'bestaudio[ext=m4a]/bestaudio/best'

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            for url in urls:
                try:
                    # First probe to compute expected output path without downloading
                    info = ydl.extract_info(url, download=False)
                    base_path = ydl.prepare_filename(info)
                    if ffmpeg_available:
                        root, _ = os.path.splitext(base_path)
                        final_path = root + '.mp3'
                    else:
                        final_path = base_path
                    artist = info.get('uploader') or 'YouTube'

                    # Skip download if file already exists
                    if os.path.exists(final_path):
                        results.append([final_path, artist])
                        continue

                    # Otherwise perform the download
                    info = ydl.extract_info(url, download=True)
                    base_path = ydl.prepare_filename(info)
                    if ffmpeg_available:
                        root, _ = os.path.splitext(base_path)
                        final_path = root + '.mp3'
                    else:
                        final_path = base_path
                    results.append([final_path, artist])
                except Exception:
                    continue
        return results

yt_urls = [
    "https://www.youtube.com/watch?v=KFWHhDpi4Yc", # Waste my time – CamelPhat & Kölsch
    "https://www.youtube.com/watch?v=0ohuSUNHePA", # Vini Vici & Armin Van Buuren - Great Spirit
    "https://www.youtube.com/watch?v=ck8NSJPuC9E", # Richard Durand 
]
if _YT_DLP_AVAILABLE and yt_urls:
    if len(yt_urls) > 0:
        try:
            yt_loader = YouTubeLoader(download_dir="./downloads")
            print("Downloading YouTube URLs ...")
            downloaded = yt_loader.download(yt_urls)
            audio_files.extend(downloaded)
        except Exception:
            pass

# ===== SONG LABELING AND FEATURE EXTRACTION =====

# Faceted label sets (tuned for electronic music)
genre_labels = [
    'electronic music', 'trance', 'psytrance', 'psychedelic trance', 'progressive trance',
    'house', 'progressive house', 'deep house', 'tech house', 'techno',
    'melodic techno', 'melodic house', 'melodic house & techno', 'melodic house and techno', 'progressive techno',
    'indie electronic', 'indie dance', 'downtempo', 'chillout', 'ambient', 'electronica',
    'drum and bass', 'dubstep', 'pop', 'rock', 'jazz', 'classical'
]

mood_labels = [
    'energetic', 'uplifting', 'melancholic', 'dreamy', 'hypnotic', 'dark', 'bright', 'chill',
    'driving', 'euphoric', 'sad', 'happy', 'calm', 'epic'
]

vocal_labels = [
    'with male vocals', 'with female vocals', 'instrumental', 'chanting vocals'
]

context_labels = [
    'club music', 'festival music', 'dancefloor music', 'meditation music', 'relaxing music',
    'workout music', 'background music', 'pop remix', 'pop techno', 'pop techno remix'
]

character_labels = [
    'strong bass', 'punchy kick', 'steady four-on-the-floor beat', 'slow tempo', 'fast tempo',
    'rich pads', 'arpeggiated synths'
]

def build_prompt_variants(label: str):
    return [
        f'a recording of {label}',
        f'the sound of {label}',
        f'a high quality recording of {label}',
        f'this is {label}',
        f'a song in the {label} genre',
        f'electronic dance music in the {label} style'
    ]

def embed_labels_with_prompts(labels):
    """Return tensor of shape (len(labels), D) by averaging prompt variants per label."""
    embeddings = []
    with torch.no_grad():
        for label in labels:
            prompts = build_prompt_variants(label)
            prompt_embeds = model.get_text_embedding(prompts, use_tensor=True)  # (P, D)
            prompt_embeds = F.normalize(prompt_embeds, dim=1)
            mean_embed = prompt_embeds.mean(dim=0, keepdim=True)               # (1, D)
            mean_embed = F.normalize(mean_embed, dim=1)
            embeddings.append(mean_embed)
    return torch.cat(embeddings, dim=0)  # (L, D)

# Precompute text embeddings for each facet
with torch.no_grad():
    genre_embeds = embed_labels_with_prompts(genre_labels)
    mood_embeds = embed_labels_with_prompts(mood_labels)
    vocal_embeds = embed_labels_with_prompts(vocal_labels)
    context_embeds = embed_labels_with_prompts(context_labels)
    character_embeds = embed_labels_with_prompts(character_labels)

def topk_labels(audio_embed_1xd, label_embeds, label_list, k=5, weights: torch.Tensor | None = None):
    sims = (audio_embed_1xd @ label_embeds.T).squeeze(0)
    if weights is not None:
        sims = sims * weights
    top = torch.topk(sims, k=min(k, len(label_list)))
    return [(label_list[i], float(top.values[j])) for j, i in enumerate(top.indices.tolist())]

print("\n" + "="*60)
print("🎵 SONG ANALYSIS: LABELS AND FEATURES")
print("="*60)

for audio_file, artist in audio_files:
    # ===== AUDIO FEATURE EXTRACTION =====
    print(f"\n🔍 DETAILED AUDIO FEATURES:")
    print("-" * 40)

    # Load audio for feature extraction using native sample rate for accurate spectral metrics
    audio_data_features, sr = librosa.load(audio_file, sr=None)

    # Extract various audio features
    def extract_audio_features(audio, sr):
        features = {}

        # Tempo and rhythm
        tempo, beats = librosa.beat.beat_track(y=audio, sr=sr)
        features['tempo'] = float(np.squeeze(tempo))
        features['beat_count'] = int(len(beats))

        # Spectral features
        spectral_centroids = librosa.feature.spectral_centroid(y=audio, sr=sr)[0]
        features['spectral_centroid_mean'] = float(np.mean(spectral_centroids))
        features['spectral_centroid_std'] = float(np.std(spectral_centroids))

        # Energy and loudness
        rms = librosa.feature.rms(y=audio)[0]
        features['energy_mean'] = float(np.mean(rms))
        features['energy_std'] = float(np.std(rms))
        # Convert to approximate dBFS for interpretation
        energy_db = float(librosa.amplitude_to_db(np.array([features['energy_mean']]), ref=1.0)[0])
        features['energy_db'] = energy_db

        # Zero crossing rate (indicates noisiness/percussiveness)
        zcr = librosa.feature.zero_crossing_rate(audio)[0]
        features['zero_crossing_rate'] = float(np.mean(zcr))

        # Spectral rolloff (brightness)
        rolloff = librosa.feature.spectral_rolloff(y=audio, sr=sr)[0]
        features['spectral_rolloff'] = float(np.mean(rolloff))

        # MFCC features (timbral characteristics)
        mfccs = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=13)
        for i in range(5):  # First 5 MFCCs are most important
            features[f'mfcc_{i+1}'] = float(np.mean(mfccs[i]))

        # Chroma features (harmonic content)
        chroma = librosa.feature.chroma_stft(y=audio, sr=sr)
        features['chroma_energy'] = float(np.sum(chroma))

        return features

    # Extract features
    audio_features = extract_audio_features(audio_data_features, sr)

    # Display features in a nice format
    print(f"🎼 Tempo: {audio_features['tempo']:.1f} BPM")
    print(f"🔊 Energy (RMS mean): {audio_features['energy_mean']:.4f} (±{audio_features['energy_std']:.4f})")
    print(f"📣 Loudness (approx dBFS): {audio_features['energy_db']:.1f} dB")
    print(f"✨ Brightness (Spectral Centroid): {audio_features['spectral_centroid_mean']:.1f} Hz")
    print(f"🌊 Spectral Rolloff: {audio_features['spectral_rolloff']:.1f} Hz")
    print(f"📊 Zero Crossing Rate: {audio_features['zero_crossing_rate']:.4f}")
    print(f"🎹 Harmonic Content (Chroma): {audio_features['chroma_energy']:.2f}")

    # Interpret features
    print(f"\n🧠 INTERPRETATION:")
    print("-" * 40)

    # Tempo interpretation
    if audio_features['tempo'] < 80:
        tempo_desc = "Very Slow (Ballad/Ambient)"
    elif audio_features['tempo'] < 100:
        tempo_desc = "Slow (Downtempo/Chill)"
    elif audio_features['tempo'] < 118:
        tempo_desc = "Moderate (Pop/Indie)"
    elif audio_features['tempo'] < 132:
        tempo_desc = "Fast (House/Techno range)"
    else:
        tempo_desc = "Very Fast (Hard/Breakneck)"

    # Energy interpretation using dBFS (rough)
    edb = audio_features['energy_db']
    if edb <= -30:
        energy_desc = "Very Low Energy (Ambient/Quiet)"
    elif edb <= -22:
        energy_desc = "Low Energy (Chill/Relaxed)"
    elif edb <= -16:
        energy_desc = "Moderate Energy (Balanced)"
    elif edb <= -12:
        energy_desc = "High Energy (Dancefloor)"
    else:
        energy_desc = "Very High Energy (Intense/Loud)"

    print(f"⏱️  Tempo Category: {tempo_desc}")
    print(f"⚡ Energy Category: {energy_desc}")

    # Brightness interpretation using normalized spectral centroid
    nyquist = sr / 2.0
    centroid_norm = audio_features['spectral_centroid_mean'] / nyquist
    if centroid_norm < 0.25:
        brightness_desc = "Dark/Warm (Bass-focused)"
    elif centroid_norm < 0.45:
        brightness_desc = "Balanced (Even frequency distribution)"
    elif centroid_norm < 0.65:
        brightness_desc = "Bright (Treble-emphasized)"
    else:
        brightness_desc = "Very Bright (High-frequency dominant)"

    print(f"💡 Brightness: {brightness_desc}")

    # ===== LABELING (feature-informed re-ranking) =====
    with torch.no_grad():
        # CLAP expects 48kHz mono
        audio_embed = model.get_audio_embedding_from_filelist(x=[audio_file], use_tensor=True)  # (1, D)
        audio_embed = F.normalize(audio_embed, dim=1)

        # Per-facet top labels (unweighted, for transparency)
        top_genre = topk_labels(audio_embed, genre_embeds, genre_labels, k=5)
        top_mood = topk_labels(audio_embed, mood_embeds, mood_labels, k=5)
        top_vocal = topk_labels(audio_embed, vocal_embeds, vocal_labels, k=3)
        top_context = topk_labels(audio_embed, context_embeds, context_labels, k=3)
        top_character = topk_labels(audio_embed, character_embeds, character_labels, k=5)

        # Combined with facet and feature-informed weights
        all_labels = genre_labels + mood_labels + vocal_labels + context_labels + character_labels
        all_embeds = torch.cat([genre_embeds, mood_embeds, vocal_embeds, context_embeds, character_embeds], dim=0)
        weights = torch.ones(len(all_labels))
        # Facet priors
        g_end = len(genre_labels)
        m_end = g_end + len(mood_labels)
        v_end = m_end + len(vocal_labels)
        c_end = v_end + len(context_labels)
        # Boost genres and contexts slightly
        weights[:g_end] *= 1.30
        weights[m_end:v_end] *= 0.85  # vocals minor
        weights[v_end:c_end] *= 1.10  # context
        weights[c_end:] *= 0.95       # character

        # Feature-informed boosts
        tempo = audio_features['tempo']
        centroid = centroid_norm
        def boost(labels_to_boost, factor):
            for lbl in labels_to_boost:
                try:
                    idx = all_labels.index(lbl)
                    weights[idx] *= factor
                except ValueError:
                    continue

        # House/Techno range tempo
        if 118 <= tempo <= 130:
            boost([
                'house', 'progressive house', 'tech house', 'melodic techno',
                'melodic house', 'melodic house & techno', 'melodic house and techno', 'progressive techno', 'techno'
            ], 1.15)

        # Slight extra for techno-ish in upper house range
        if 125 <= tempo <= 132:
            boost(['techno', 'melodic techno', 'progressive techno'], 1.05)

        # Balanced-to-dark brightness tends to align with melodic house/techno aesthetics
        if 0.15 <= centroid <= 0.45:
            boost(['melodic techno', 'progressive house', 'melodic house & techno', 'melodic house', 'progressive techno'], 1.08)

        # Compute re-ranked overall labels
        top_overall = topk_labels(audio_embed, all_embeds, all_labels, k=50, weights=weights)

    # Present results
    print(f"\n🏷️  TOP GENRES: {audio_file}")
    print("-" * 40)
    for rank, (label, score) in enumerate(top_genre, start=1):
        print(f"{rank:2d}. {label:<28} | Score: {score:.4f}")

    print(f"\n🎭 TOP MOODS")
    print("-" * 40)
    for rank, (label, score) in enumerate(top_mood, start=1):
        print(f"{rank:2d}. {label:<28} | Score: {score:.4f}")

    print(f"\n🎤 VOCALS")
    print("-" * 40)
    for rank, (label, score) in enumerate(top_vocal, start=1):
        print(f"{rank:2d}. {label:<28} | Score: {score:.4f}")

    print(f"\n📍 CONTEXT")
    print("-" * 40)
    for rank, (label, score) in enumerate(top_context, start=1):
        print(f"{rank:2d}. {label:<28} | Score: {score:.4f}")

    print(f"\n🧩 CHARACTER")
    print("-" * 40)
    for rank, (label, score) in enumerate(top_character, start=1):
        print(f"{rank:2d}. {label:<28} | Score: {score:.4f}")

    print(f"\n🏷️  RE-RANKED OVERALL TOP 10 LABELS")
    print("-" * 40)
    for rank, (label, score) in enumerate(top_overall, start=1):
        if (score > 0.4):
            print(f"{rank:2d}. {label:<28} | Score: {score:.4f}")

    print("\n" + "="*60)