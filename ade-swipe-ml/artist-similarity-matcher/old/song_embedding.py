# -*- coding: utf-8 -*-
"""
EDM Labeling Pipeline (CLAP + Heuristics)
- Segment-basierte Audio-Embeddings
- Getrennte Facetten (Genre / Mood / Character / Vocal / Context)
- Prompt-Engineering je Facette
- BPM-/4-on-floor-Priors + Hard-Constraints
- Z-Norm-Kalibrierung
- "Context" nicht in Overall-Fusion mischen

Dependencies:
  pip install laion-clap torch librosa soundfile requests yt-dlp (optional)

Env (optional):
  SOUNDCLOUD_CLIENT_ID
  SOUNDCLOUD_TRACK_URLS="url1,url2,..."
  AUDIO_URLS="https://...mp3,https://...m4a"
  FFMPEG_LOCATION=/usr/bin/ffmpeg (oder im PATH)
"""

import os
import re
import numpy as np
from typing import Dict, Any, List
import librosa
import torch
import laion_clap
import requests
import shutil
import json
import warnings
warnings.filterwarnings("ignore", category=UserWarning)

try:
    import yt_dlp  # Optional
    _YT_DLP_AVAILABLE = True
except Exception:
    yt_dlp = None
    _YT_DLP_AVAILABLE = False

import torch.nn.functional as F

import multiprocessing as mp

DOWNLOADS_DIR = os.path.join(os.path.dirname(__file__), "downloads")
OUT_DIR = os.path.join(DOWNLOADS_DIR, "song_embeddings")


# =========================
# Variablen
# =========================
model = None;
# =========================
# Label-Sets & Aliases
# =========================
# Genres (enhanced for EDM specificity)
genre_labels = [
    'techno','melodic techno','progressive techno','hard techno',
    'house','progressive house','deep house','tech house','melodic house','future house',
        'trance','progressive trance','psytrance','psychedelic trance','uplifting trance',
    'drum and bass','liquid drum and bass','neurofunk',
    'dubstep','future bass','trap',
    'electronica','indie dance','indie electronic',
    'ambient','downtempo','chillout'
]

# Mood (keine "genre"-Wörter)
mood_labels = [
    'energetic','uplifting','melancholic','dreamy','hypnotic','dark','bright','chill',
    'driving','euphoric','sad','happy','calm','epic'
]

vocal_labels = ['with male vocals','with female vocals','instrumental','chanting vocals']

# Context separat behandeln (nicht in Overall-Fusion)
context_labels = ['club music','festival music','meditation music','workout music','background music']

character_labels = [
    'strong bass','punchy kick','steady four-on-the-floor beat',
    'slow tempo','fast tempo','rich pads','arpeggiated synths'
]

# Alias-Mapping (vereinheitlichte Schreibweisen)
alias_map = {
    'melodic house & techno': 'melodic techno',
    'melodic house and techno': 'melodic techno'
}

# Confidence filtering for labels (z-scores)
FACET_Z_THRESHOLDS = {
    'genre': 0.4,
    'mood':  0.4,
    'vocal': 0.4,
    'context': 0.4,
    'character': 0.4,
}

FACET_MARGIN_THRESHOLDS = {
    'genre': 0.2,
    'mood':  0.2,
    'vocal': 0.2,
    'context': 0.2,
    'character': 0.2,
}


# =========================
# Funktionen START
# =========================
# Utility function for JSON serialization
def convert_numpy_types(obj):
    """Convert NumPy types to JSON-serializable Python types."""
    if isinstance(obj, dict):
        return {key: convert_numpy_types(value) for key, value in obj.items()}
    elif isinstance(obj, list):
        return [convert_numpy_types(item) for item in obj]
    elif isinstance(obj, tuple):
        return tuple(convert_numpy_types(item) for item in obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    else:
        return obj

# =========================
# Prompt-Engineering je Facette
# =========================
def build_prompts(label, kind):
    lbl = alias_map.get(label, label)
    if kind == "genre":
        return [
          f"an electronic dance track in the {lbl} style with a steady 4/4 kick",
          f"a club-ready {lbl} track with driving beat and synths",
          f"{lbl} DJ track suitable for peak-time club play",
        ]
    elif kind == "mood":
        return [
          f"an electronic track that feels {lbl}",
          f"{lbl} atmosphere in a dance track",
          f"EDM track evoking a {lbl} mood",
        ]
    elif kind == "vocal":
        return [
          f"an electronic track {lbl}",
          f"EDM song {lbl}",
          f"dance track {lbl}",
        ]
    elif kind == "character":
        return [
          f"an EDM track with {lbl}",
          f"dance music featuring {lbl}",
          f"a club track characterized by {lbl}",
        ]
    elif kind == "context":
        return [
          f"an EDM track for {lbl}",
          f"dance music suitable for {lbl}",
          f"a DJ track commonly played as {lbl}",
        ]
    return [f"{lbl}"]

@torch.no_grad()
def embed_labels_with_prompts(labels, kind):
    embs = []
    for lbl in labels:
        prompts = build_prompts(lbl, kind)
        print("prompts: ")
        print(prompts)


        e = model.get_text_embedding(prompts, use_tensor=True)  # (P,D)
        e = F.normalize(e, dim=1).mean(dim=0, keepdim=True)
        e = F.normalize(e, dim=1)
        embs.append(e)
    return torch.cat(embs, dim=0)  # (L,D)

# =========================
# Audio-Feature-Extraction
# =========================
def extract_audio_features(audio, sr):
    # TODO put keys (tempo, beat_count, ...) into own Dict or array, so that other functions can use it

    features = {}
    # Tempo / Beats
    tempo, beats = librosa.beat.beat_track(y=audio, sr=sr)
    features['tempo'] = float(np.squeeze(tempo))
    features['beat_count'] = int(len(beats))
    
    # Spectral
    spectral_centroids = librosa.feature.spectral_centroid(y=audio, sr=sr)[0]
    features['spectral_centroid_mean'] = float(np.mean(spectral_centroids))
    features['spectral_centroid_std']  = float(np.std(spectral_centroids))
    
    # Energy / Loudness
    rms = librosa.feature.rms(y=audio)[0]
    features['energy_mean'] = float(np.mean(rms))
    features['energy_std']  = float(np.std(rms))
    energy_db = float(librosa.amplitude_to_db(np.array([features['energy_mean']]), ref=1.0)[0])
    features['energy_db'] = energy_db
    
    # ZCR
    zcr = librosa.feature.zero_crossing_rate(audio)[0]
    features['zero_crossing_rate'] = float(np.mean(zcr))
    
    # Rolloff
    rolloff = librosa.feature.spectral_rolloff(y=audio, sr=sr)[0]
    features['spectral_rolloff'] = float(np.mean(rolloff))
    
    # MFCC (erste 5)
    mfccs = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=13)
    for i in range(5):
        features[f'mfcc_{i+1}'] = float(np.mean(mfccs[i]))
    
    # Chroma
    chroma = librosa.feature.chroma_stft(y=audio, sr=sr)
    features['chroma_energy'] = float(np.sum(chroma))
    
    # === EDM-SPECIFIC FEATURES ===
    
    # Key Detection
    try:
        chroma_cqt = librosa.feature.chroma_cqt(y=audio, sr=sr)
        chroma_mean = np.mean(chroma_cqt, axis=1)
        key_idx = np.argmax(chroma_mean)
        key_names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
        features['key'] = key_names[key_idx]
        features['key_strength'] = float(chroma_mean[key_idx])
    except:
        features['key'] = 'Unknown'
        features['key_strength'] = 0.0
    
    # Bassline Analysis (Low-frequency energy)
    # Focus on sub-bass (20-60Hz) and bass (60-250Hz) regions
    stft = librosa.stft(audio)
    freqs = librosa.fft_frequencies(sr=sr)
    
    # Sub-bass energy (20-60 Hz)
    sub_bass_mask = (freqs >= 20) & (freqs <= 60)
    sub_bass_energy = float(np.mean(np.abs(stft[sub_bass_mask, :])))
    features['sub_bass_energy'] = sub_bass_energy
    
    # Bass energy (60-250 Hz)
    bass_mask = (freqs >= 60) & (freqs <= 250)
    bass_energy = float(np.mean(np.abs(stft[bass_mask, :])))
    features['bass_energy'] = bass_energy
    
    # Bass-to-total ratio
    total_energy = float(np.mean(np.abs(stft)))
    features['bass_ratio'] = bass_energy / max(total_energy, 1e-6)
    
    # Drop Detection (Energy variance and onset strength)
    onset_env = librosa.onset.onset_strength(y=audio, sr=sr)
    features['onset_strength_mean'] = float(np.mean(onset_env))
    features['onset_strength_std'] = float(np.std(onset_env))
    
    # Energy dynamics (for drop detection)
    hop_length = 512
    frame_length = 2048
    energy_frames = librosa.feature.rms(y=audio, frame_length=frame_length, hop_length=hop_length)[0]
    
    # Rolling energy variance (indicates build-ups and drops)
    window_size = min(50, len(energy_frames) // 4)  # Adaptive window
    if len(energy_frames) > window_size:
        energy_variance = []
        for i in range(window_size, len(energy_frames) - window_size):
            window = energy_frames[i-window_size:i+window_size]
            energy_variance.append(np.var(window))
        features['energy_variance_mean'] = float(np.mean(energy_variance))
        features['energy_variance_max'] = float(np.max(energy_variance))
    else:
        features['energy_variance_mean'] = 0.0
        features['energy_variance_max'] = 0.0
    
    # Rhythmic Complexity (beyond 4-on-floor)
    # Measure syncopation and rhythmic variation
    tempogram = librosa.feature.tempogram(y=audio, sr=sr)
    features['rhythmic_complexity'] = float(np.std(tempogram))
    
    # High-frequency content (for brightness/presence)
    high_freq_mask = freqs >= 8000  # Above 8kHz
    high_freq_energy = float(np.mean(np.abs(stft[high_freq_mask, :])))
    features['high_freq_energy'] = high_freq_energy
    features['brightness_ratio'] = high_freq_energy / max(total_energy, 1e-6)
    
    return features

def is_four_on_floor(audio, sr):
    tempo, beats = librosa.beat.beat_track(y=audio, sr=sr)
    if len(beats) < 8:
        return True
    ibt = np.diff(librosa.frames_to_time(beats, sr=sr))
    return np.std(ibt) < 0.06  # sehr regelmäßige 4/4

def quarter_note_periodicity(y, sr, tempo):
    hop = 512
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
    ac = librosa.autocorrelate(env)
    frames_per_sec = sr / hop
    target_lag = int((60.0 / max(tempo, 1e-6)) * frames_per_sec)
    win = 5
    denom = np.max(ac[:max(1, target_lag*2)]) + 1e-6
    return float(np.max(ac[max(1, target_lag-win):target_lag+win]) / denom)

# =========================
# Segment-Embeddings
# =========================
import tempfile
import soundfile as sf

@torch.no_grad()
def segment_embeddings(audio_path, segment_secs=30, hop_secs=20, max_segments=4, skip_intro_secs=30):
    y, sr = librosa.load(audio_path, sr=48000, mono=True, res_type='kaiser_best')
    seg_len = int(segment_secs * sr)
    hop_len = int(hop_secs * sr)
    starts = list(range(int(skip_intro_secs*sr), max(len(y)-seg_len, 1), hop_len))
    if not starts:
        starts = [0]
    starts = starts[:max_segments]

    tmp_dir = tempfile.mkdtemp(prefix="clap_seg_")
    seg_paths = []
    for i, st in enumerate(starts):
        seg = y[st:st+seg_len]
        p = os.path.join(tmp_dir, f"seg_{i}.wav")
        sf.write(p, seg, sr)
        seg_paths.append(p)

    emb = model.get_audio_embedding_from_filelist(x=seg_paths, use_tensor=True)  # (S,D)
    emb = F.normalize(emb, dim=1).mean(dim=0, keepdim=True)
    emb = F.normalize(emb, dim=1)
    return emb  # (1,D)

def calibrated_cosine(audio_emb, label_embs):
    sims = (audio_emb @ label_embs.T).squeeze(0).detach().cpu().numpy()
    mu, sigma = sims.mean(), sims.std() + 1e-6
    return (sims - mu) / sigma  # z-norm

def topk_from_scores(labels, scores, k=5):
    pairs = list(zip(labels, scores))
    pairs.sort(key=lambda x: x[1], reverse=True)
    return pairs[:min(k, len(pairs))]

def confident_labels(labels, scores, facet: str):
    pairs = list(zip(labels, scores))
    pairs.sort(key=lambda x: x[1], reverse=True)
    z_thr = FACET_Z_THRESHOLDS.get(facet, 1.2)
    margin_thr = FACET_MARGIN_THRESHOLDS.get(facet, 0.4)

    if not pairs:
        return []

    # For genre, include multiple labels above a (possibly tightened) threshold.
    if facet == 'genre':
        if len(pairs) == 1:
            return [pairs[0]] if pairs[0][1] >= z_thr else []
        top1, top2 = pairs[0], pairs[1]
        margin = top1[1] - top2[1]
        # If ambiguous (small margin), require a slightly higher z to reduce false positives
        effective_thr = z_thr if margin >= margin_thr else (z_thr + 0.3)
        return [(lab, sc) for (lab, sc) in pairs if sc >= effective_thr]

    # For other facets, return all labels above z-threshold
    return [(lab, sc) for (lab, sc) in pairs if sc >= z_thr]

# =========================
# Reporting Helpers
# =========================
def tempo_category(bpm):
    return "BPM:" + str(bpm)
    if bpm < 80:   return "Very Slow (Ballad/Ambient)"
    if bpm < 100:  return "Slow (Downtempo/Chill)"
    if bpm < 118:  return "Moderate (Pop/Indie)"
    if bpm < 132:  return "Fast (House/Techno range)"
    return "Very Fast (Hard/Breakneck)"

def energy_category(edb):
    return "EDB:" + str(edb)
    if edb <= -30: return "Very Low Energy (Ambient/Quiet)"
    if edb <= -22: return "Low Energy (Chill/Relaxed)"
    if edb <= -16: return "Moderate Energy (Balanced)"
    if edb <= -12: return "High Energy (Dancefloor)"
    return "Very High Energy (Intense/Loud)"


FACETS = ["genre", "mood", "vocal", "context", "character"]
def _build_song_vectors(song_data: List[Dict[str, Any]]) -> np.ndarray:
    """Builds a fixed-order numeric vector per song.

    Composition per song vector (concatenated in this order):
    1) Numeric audio features (stable key order)
    2) Selected numeric analysis fields (with boolean encoded)
    3) Facet label score vectors aligned to global vocabularies
    """
    facet_order = FACETS

    # Global vocabularies per facet (fixed order)
    facet_vocabs: Dict[str, List[str]] = {
        "genre": genre_labels,
        "mood": mood_labels,
        "vocal": vocal_labels,
        "context": context_labels,
        "character": character_labels,
    }

    # Stable order of numeric audio features defined in extract_audio_features
    audio_feature_keys: List[str] = [
        "tempo",
        "beat_count",
        "spectral_centroid_mean",
        "spectral_centroid_std",
        "energy_mean",
        "energy_std",
        "energy_db",
        "zero_crossing_rate",
        "spectral_rolloff",
        "mfcc_1",
        "mfcc_2",
        "mfcc_3",
        "mfcc_4",
        "mfcc_5",
        "chroma_energy",
        "key_strength",
        "sub_bass_energy",
        "bass_energy",
        "bass_ratio",
        "onset_strength_mean",
        "onset_strength_std",
        "energy_variance_mean",
        "energy_variance_max",
        "rhythmic_complexity",
        "high_freq_energy",
        "brightness_ratio",
    ]

    # Selected numeric analysis keys (skip string categories)
    analysis_numeric_keys: List[str] = [
        "quarter_note_periodicity",
        "brightness_normalized",
    ]

    song_vectors: List[np.ndarray] = []
    for song in song_data:
        song_vector_parts: List[np.ndarray] = []

        audio_features: Dict[str, Any] = song.get("audio_features", {})
        analysis: Dict[str, Any] = song.get("analysis", {})
        song_labels: Dict[str, Any] = song.get("labels", {})

        # 1) Numeric audio features in fixed key order (0.0 when missing)
        af_values: List[float] = []
        for key in audio_feature_keys:
            val = audio_features.get(key, 0.0)
            try:
                af_values.append(float(val))
            except Exception:
                af_values.append(0.0)
        song_vector_parts.append(np.asarray(af_values, dtype=np.float32))

        # 2) Numeric analysis fields (+ boolean encoding for four_on_floor)
        # four_on_floor could be bool or string
        fof_raw = analysis.get("four_on_floor", False)
        if isinstance(fof_raw, bool):
            four_on_floor_val = 1.0 if fof_raw else 0.0
        elif isinstance(fof_raw, str):
            four_on_floor_val = 1.0 if fof_raw.strip().lower() == "true" else 0.0
        else:
            try:
                four_on_floor_val = 1.0 if float(fof_raw) != 0.0 else 0.0
            except Exception:
                four_on_floor_val = 0.0
        an_values: List[float] = [four_on_floor_val]
        for key in analysis_numeric_keys:
            val = analysis.get(key, 0.0)
            try:
                an_values.append(float(val))
            except Exception:
                an_values.append(0.0)
        song_vector_parts.append(np.asarray(an_values, dtype=np.float32))

        # 3) Facet label score vectors aligned to vocab (use confident label scores)
        for facet in facet_order:
            vocab = facet_vocabs[facet]
            confident_pairs = song_labels.get(facet, [])  # List[Tuple[str, float]]
            label_to_score = {}
            try:
                # ensure proper structure
                label_to_score = {str(lbl): float(score) for (lbl, score) in confident_pairs}
            except Exception:
                label_to_score = {}
            facet_scores = [label_to_score.get(lbl, 0.0) for lbl in vocab]
            song_vector_parts.append(np.asarray(facet_scores, dtype=np.float32))

        # Concatenate all parts for this song
        if song_vector_parts:
            song_vector = np.concatenate(song_vector_parts, axis=0)
        else:
            song_vector = np.zeros((0,), dtype=np.float32)
        song_vectors.append(song_vector)

    # Stack into (num_songs, vector_dim)
    if not song_vectors:
        return np.zeros((0, 0), dtype=np.float32)
    return np.stack(song_vectors, axis=0)


# =========================
# Funktionen ENDE
# =========================

# --- YouTube Loader (optional) ---
class YouTubeLoader:
    def __init__(self, download_dir: str = "./downloads"):
        self.download_dir = download_dir
        os.makedirs(self.download_dir, exist_ok=True)

    def download(self, yt_data: list) -> list:
        if not _YT_DLP_AVAILABLE:
            return []
        results = []
        ffmpeg_location = os.environ.get("FFMPEG_LOCATION")
        ffmpeg_available = bool(ffmpeg_location) or bool(shutil.which("ffmpeg"))
        ydl_opts = {
            'format': 'bestaudio/best',
            'outtmpl': os.path.join(self.download_dir, '%(title)s-%(id)s.%(ext)s'),
            'quiet': True,
            'noprogress': True,
            'noplaylist': True,
            'playlist_items': '1',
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
            ydl_opts['postprocessors'] = []
            ydl_opts['format'] = 'bestaudio[ext=m4a]/bestaudio/best'

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            for url, artist in yt_data:
                try:
                    info = ydl.extract_info(url, download=False)
                    base_path = ydl.prepare_filename(info)
                    final_path = os.path.splitext(base_path)[0] + ('.mp3' if ffmpeg_available else os.path.splitext(base_path)[1])
                    yt_uploader = info.get('uploader') or 'YouTube'
                    if os.path.exists(final_path):
                        results.append([final_path, yt_uploader, artist, info.get('title')])
                        continue
                    info = ydl.extract_info(url, download=True)
                    base_path = ydl.prepare_filename(info)
                    final_path = os.path.splitext(base_path)[0] + ('.mp3' if ffmpeg_available else os.path.splitext(base_path)[1])
                    results.append([final_path, yt_uploader, artist, info.get('title')])
                except Exception:
                    continue
        return results

def main() -> None:
    torch.set_num_threads(min(8, max(1, mp.cpu_count())))

    # =========================
    # Model laden (HTSAT-base)
    # =========================
    device = "mps" if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available() \
        else ("cuda" if torch.cuda.is_available() else "cpu")
    print("Using device:", device)
    os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")

    global model
    model = laion_clap.CLAP_Module(enable_fusion=False, amodel='HTSAT-base')
    model.load_ckpt("music_audioset_epoch_15_esc_90.14.pt")
    model = model.to(device)

    # =========================
    # Audio-Quellen (lokal/SC/URL/YT)
    # =========================
    audio_files = []  # Liste von [path, yt_uploader, artist]


    yt_urls = [
        # Waste My Time – CamelPhat & Kölsch
        #["https://www.youtube.com/watch?v=KFWHhDpi4Yc", "CamelPhat & Kölsch"],
        # Vini Vici & Armin van Buuren - Great Spirit
        #["https://www.youtube.com/watch?v=0ohuSUNHePA", "Vini Vici"],
        #["https://www.youtube.com/watch?v=hMQSJ5xuitE", "Vini Vici"],
        #["https://www.youtube.com/watch?v=JCO_Kg6Q_v8", "Vini Vici"],
        #["https://www.youtube.com/watch?v=5_ehdwsv5BI", "Astrix"],
        ["https://www.youtube.com/watch?v=_Y90HbsWjqY", "Astrix"],
        #["https://www.youtube.com/watch?v=ts-2r8E85-8", "Ace Ventura"],
        ["https://www.youtube.com/watch?v=QSwg7fxXsd8", "Ace Ventura"]
        # Richard Durand DJ-Set
        # ["https://www.youtube.com/watch?v=ck8NSJPuC9E", "Richard Durand"],
    ]
    if _YT_DLP_AVAILABLE and yt_urls:
        try:
            yt_loader = YouTubeLoader(download_dir="./downloads")
            print("Downloading YouTube URLs ...")
            downloaded = yt_loader.download(yt_urls)
            audio_files.extend(downloaded)
        except Exception:
            pass


    print("Embedding label prompts...")
    genre_embeds    = embed_labels_with_prompts(genre_labels,    kind="genre")
    mood_embeds     = embed_labels_with_prompts(mood_labels,     kind="mood")
    vocal_embeds    = embed_labels_with_prompts(vocal_labels,    kind="vocal")
    context_embeds  = embed_labels_with_prompts(context_labels,  kind="context")
    character_embeds= embed_labels_with_prompts(character_labels,kind="character")

    # =========================
    # Hauptschleife
    # =========================
    print("\n" + "="*60)
    print("🎵 SONG ANALYSIS: LABELS AND FEATURES (Improved)")
    print("="*60)


    final_results = []


    for audio_path, yt_uploader, artist, song_name in audio_files:
        try:
            # Für Feature-Interpretation: native SR
            y_feat, sr_feat = librosa.load(audio_path, sr=None, mono=True, res_type='kaiser_best')
            feats = extract_audio_features(y_feat, sr_feat)
            nyquist = sr_feat / 2.0
            centroid_norm = feats['spectral_centroid_mean'] / max(nyquist, 1e-6)
            four4 = is_four_on_floor(y_feat, sr_feat)
            qnp = quarter_note_periodicity(y_feat, sr_feat, feats['tempo'])

            # Segment-basierte Embeddings (48kHz mono)
            with torch.no_grad():
                audio_emb = segment_embeddings(audio_path)  # (1,D) normalized

            # -------- GENRE --------
            g_scores_z_full = calibrated_cosine(audio_emb, genre_embeds)  # (L,)
            top_genre = topk_from_scores(genre_labels, g_scores_z_full, k=10)

            # -------- MOOD / VOCAL / CONTEXT / CHARACTER --------
            m_scores = calibrated_cosine(audio_emb, mood_embeds)
            v_scores = calibrated_cosine(audio_emb, vocal_embeds)
            c_scores = calibrated_cosine(audio_emb, context_embeds)
            ch_scores= calibrated_cosine(audio_emb, character_embeds)

            top_mood    = topk_from_scores(mood_labels, m_scores, k=10)
            top_vocal   = topk_from_scores(vocal_labels, v_scores, k=5)
            top_context = topk_from_scores(context_labels, c_scores, k=10)
            top_char    = topk_from_scores(character_labels, ch_scores, k=10)

            # -------- Overall Fusion (Genre + Mood + Character), Context separat --------
            # Fusion auf Z-Scores (bereits z-normiert). Mappe zurück per Label.
            # Gewichte: Genre 0.6, Mood 0.25, Character 0.15
            # g_map = {lab: g_scores_z_full[genre_labels.index(lab)] for lab in genre_labels}
            # m_map = {lab: m_scores[i] for i, lab in enumerate(mood_labels)}
            # ch_map= {lab: ch_scores[i] for i, lab in enumerate(character_labels)}

            # # Für eine einheitliche "Overall"-Liste: nimm alle Genres + Top-Mood/Char Heuristik
            # # (praktikabel: kombiniere nur Genre-Labels; addiere best matching mood/char als Bonus)
            # def genre_overall_score(g):
            #     return g_map[g]*0.6 + max(m_map.values())*0.25 + max(ch_map.values())*0.15

            # overall_pairs = [(g, float(genre_overall_score(g))) for g in genre_labels]
            # overall_pairs.sort(key=lambda x: x[1], reverse=True)
            # top_overall = overall_pairs[:10]

            # -------- Ausgabe --------
            print(f"\n🔊 File: {audio_path}")
            print(f"👤 Artist: {artist}")
            print(f"🎵 Song: {song_name}")
            print("-"*40)
            print(f"🎼 Tempo: {feats['tempo']:.1f} BPM")
            print(f"🎵 Key: {feats['key']} (strength: {feats['key_strength']:.3f})")
            print(f"🔊 Energy (RMS mean): {feats['energy_mean']:.4f} (±{feats['energy_std']:.4f})")
            print(f"📣 Loudness (approx dBFS): {feats['energy_db']:.1f} dB")
            print(f"✨ Brightness (Spectral Centroid): {feats['spectral_centroid_mean']:.1f} Hz (norm {centroid_norm:.2f})")
            print(f"🌊 Spectral Rolloff: {feats['spectral_rolloff']:.1f} Hz")
            print(f"📊 Zero Crossing Rate: {feats['zero_crossing_rate']:.4f}")
            print(f"🎹 Harmonic Content (Chroma): {feats['chroma_energy']:.2f}")
            print(f"🧱 4-on-floor: {four4} | 🥁 Quarter-Note Periodicity: {qnp:.3f}")
            print(f"🎸 Bass Energy: {feats['bass_energy']:.4f} | Sub-bass: {feats['sub_bass_energy']:.4f}")
            print(f"📈 Bass Ratio: {feats['bass_ratio']:.3f} | Brightness Ratio: {feats['brightness_ratio']:.3f}")
            print(f"💥 Energy Variance: {feats['energy_variance_mean']:.4f} (max: {feats['energy_variance_max']:.4f})")
            print(f"🎭 Rhythmic Complexity: {feats['rhythmic_complexity']:.4f}")
            print(f"🎤 Onset Strength: {feats['onset_strength_mean']:.3f} (±{feats['onset_strength_std']:.3f})")
            print("\n🧠 INTERPRETATION:")
            print("-"*40)
            print(f"⏱️  Tempo Category: {tempo_category(feats['tempo'])}")
            print(f"⚡ Energy Category: {energy_category(feats['energy_db'])}")
            print(f"💡 Brightness: {centroid_norm}")

            def pretty_confident(title, labels_list):
                print(f"\n{title}\n" + "-"*40)
                if not labels_list:
                    print("(keine Labels mit hoher Konfidenz)")
                    return
                for i, (lab, score) in enumerate(labels_list, start=1):
                    print(f"{i:2d}. {lab:<28} | Score(z): {score:.4f}")

            # Konfidenz-gefilterte Listen erzeugen
            conf_genre   = confident_labels(genre_labels,   g_scores_z_full, facet='genre')
            conf_mood    = confident_labels(mood_labels,    m_scores,        facet='mood')
            conf_vocal   = confident_labels(vocal_labels,   v_scores,        facet='vocal')
            conf_context = confident_labels(context_labels, c_scores,        facet='context')
            conf_char    = confident_labels(character_labels, ch_scores,     facet='character')

            pretty_confident("🏷️  CONFIDENT GENRES", conf_genre)
            pretty_confident("🎭 CONFIDENT MOODS", conf_mood)
            pretty_confident("🎤 CONFIDENT VOCALS", conf_vocal)
            pretty_confident("📍 CONFIDENT CONTEXT", conf_context)
            pretty_confident("🧩 CONFIDENT CHARACTER", conf_char)

            # Create comprehensive result with audio features
            result = {
                "file": audio_path,
                "song_name": song_name,
                "artist": artist,
                "audio_features": feats,  # Include all extracted audio features
                "analysis": {
                    "four_on_floor": str(four4),
                    "quarter_note_periodicity": qnp,
                    "tempo_category": tempo_category(feats['tempo']),
                    "energy_category": energy_category(feats['energy_db']),
                    "brightness_normalized": centroid_norm
                },
                "labels": {
                    "genre": conf_genre,
                    "mood": conf_mood,
                    "vocal": conf_vocal,
                    "context": conf_context,
                    "character": conf_char,
                },
                # "raw_scores": {
                #     "genre": top_genre,
                #     "mood": top_mood,
                #     "vocal": top_vocal,
                #     "context": top_context,
                #     "character": top_char,
                # }
            }
            
            final_results.append(result)
            
            # Save individual JSON file per song
            base_name = os.path.splitext(os.path.basename(audio_path))[0]
            safe_name = re.sub(r'[^\w\-_\.]', '_', base_name)  # Make filename safe
            individual_json = f"./downloads/{safe_name}_analysis.json"
            
            # Convert NumPy types for individual file
            converted_result = convert_numpy_types(result)
            
            with open(individual_json, "w", encoding="utf-8") as f:
                json.dump(converted_result, f, ensure_ascii=False, indent=2)
            
            print(f"💾 Saved individual analysis: {individual_json}")
            # pretty_top("🏁 OVERALL (Genre+Mood+Character, Context separat)", top_overall)

            # Optional: JSON Output pro Track
            # result = {
            #     "file": audio_path,
            #     "artist": artist,
            #     "features": feats,
            #     "four_on_floor": four4,
            #     "quarter_note_periodicity": qnp,
            #     "top": {
            #         "genre": top_genre,
            #         "mood": top_mood,
            #         "vocal": top_vocal,
            #         "context": top_context,
            #         "character": top_char,
            #         "overall": top_overall
            #     }
            # }
            # # Speichern neben der Datei
            # out_json = os.path.splitext(audio_path)[0] + ".labels.json"
            # with open(out_json, "w", encoding="utf-8") as f:
            #     json.dump(result, f, ensure_ascii=False, indent=2)

        except Exception as e:
            print(f"\n[WARN] Failed on {audio_path}: {e}")

    from collections import defaultdict

    print(final_results)
    # Save song vectors and index
    os.makedirs(OUT_DIR, exist_ok=True)
    song_vectors = _build_song_vectors(final_results)
    vec_path = os.path.join(OUT_DIR, "song_vectors.npy")
    np.save(vec_path, song_vectors)

    # Build index with per-song metadata
    try:
        vector_dim = int(song_vectors.shape[1]) if song_vectors.ndim == 2 and song_vectors.shape[0] > 0 else 0
    except Exception:
        vector_dim = 0
    song_index = {
        "num_songs": int(song_vectors.shape[0] if song_vectors.ndim >= 1 else 0),
        "vector_dim": vector_dim,
        "songs": [
            {
                "index": i,
                "artist": r.get("artist", ""),
                "song_name": r.get("song_name", ""),
                "file": r.get("file", ""),
            } for i, r in enumerate(final_results)
        ],
    }
    with open(os.path.join(OUT_DIR, "song_embeddings_index.json"), "w", encoding="utf-8") as f:
        json.dump(convert_numpy_types(song_index), f, ensure_ascii=False, indent=2)

    # Group results by artist
    artist_groups = defaultdict(list)
    for result in final_results:
        artist = result.get("artist", "Unknown Artist")
        artist_groups[artist].append(result)

    # Optional: Create artist-grouped summary files (in addition to individual files)
    CREATE_ARTIST_SUMMARIES = False

    if CREATE_ARTIST_SUMMARIES:
        print(f"\n📁 Creating artist summary files...")
        for artist, results in artist_groups.items():
            print(f"Artist: {artist} - {len(results)} song(s)")
            
            # Convert NumPy types to JSON-serializable types
            converted_results = convert_numpy_types(results)
            
            # Create summary with aggregated stats
            summary = {
                "artist": artist,
                "song_count": len(results),
                "songs": converted_results
            }
            print(summary)
            
            safe_artist = re.sub(r'[^\w\-_\.]', '_', artist)
            out_json = f"./downloads/{safe_artist}_summary.json"
            with open(out_json, "w", encoding="utf-8") as f:
                json.dump(summary, f, ensure_ascii=False, indent=2)
            
            print(f"💾 Saved artist summary: {out_json}")

    print("\n" + "="*60)
    print("✅ Done")
    print("="*60)

if __name__ == "__main__":
    main()


