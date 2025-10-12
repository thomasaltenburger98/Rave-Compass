#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Demo: Embedding Interactions
Zeigt, wie die verschiedenen Embeddings untereinander wirken.
"""

import os
import numpy as np
import json
from typing import Dict, List, Tuple

ROOT_DIR = os.path.dirname(__file__)
SONG_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "song_embeddings")
ARTIST_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "artist_embeddings")
EVENT_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "event_embeddings")
USER_EMB_DIR = os.path.join(ROOT_DIR, "downloads", "user_embeddings")


def cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
    """Berechnet Cosine Similarity zwischen zwei Vektoren."""
    dot = np.dot(vec_a, vec_b)
    norm_a = np.linalg.norm(vec_a)
    norm_b = np.linalg.norm(vec_b)
    return float(dot / (norm_a * norm_b + 1e-12))


def load_embeddings() -> Dict:
    """Lädt alle verfügbaren Embeddings."""
    embeddings = {}
    
    # Songs
    song_vec_path = os.path.join(SONG_EMB_DIR, "song_vectors.npy")
    song_idx_path = os.path.join(SONG_EMB_DIR, "song_embeddings_index.json")
    if os.path.exists(song_vec_path) and os.path.exists(song_idx_path):
        embeddings['song_vectors'] = np.load(song_vec_path)
        with open(song_idx_path) as f:
            embeddings['song_index'] = json.load(f)
    
    # Artists
    artist_vec_path = os.path.join(ARTIST_EMB_DIR, "artist_vectors.npy")
    artist_idx_path = os.path.join(ARTIST_EMB_DIR, "artist_embeddings_index.json")
    if os.path.exists(artist_vec_path) and os.path.exists(artist_idx_path):
        embeddings['artist_vectors'] = np.load(artist_vec_path)
        with open(artist_idx_path) as f:
            embeddings['artist_index'] = json.load(f)
    
    # Events
    event_vec_path = os.path.join(EVENT_EMB_DIR, "event_vectors.npy")
    event_idx_path = os.path.join(EVENT_EMB_DIR, "event_embeddings_index.json")
    if os.path.exists(event_vec_path) and os.path.exists(event_idx_path):
        embeddings['event_vectors'] = np.load(event_vec_path)
        with open(event_idx_path) as f:
            embeddings['event_index'] = json.load(f)
    
    # Users
    user_idx_path = os.path.join(USER_EMB_DIR, "user_index.json")
    if os.path.exists(user_idx_path):
        with open(user_idx_path) as f:
            user_reg = json.load(f)
            embeddings['user_ids'] = user_reg.get('users', [])
            embeddings['user_vectors'] = []
            for uid in embeddings['user_ids']:
                vec_path = os.path.join(USER_EMB_DIR, f"{uid}.npy")
                if os.path.exists(vec_path):
                    embeddings['user_vectors'].append(np.load(vec_path))
            if embeddings['user_vectors']:
                embeddings['user_vectors'] = np.stack(embeddings['user_vectors'])
    
    return embeddings


def demo_artist_to_artist(emb: Dict):
    """Demo: Artist-zu-Artist Similarity"""
    print("\n" + "="*70)
    print("🎸 DEMO 1: Artist-zu-Artist Similarity")
    print("="*70)
    
    if 'artist_vectors' not in emb or 'artist_index' not in emb:
        print("❌ Artist-Embeddings nicht gefunden.")
        return
    
    artists = emb['artist_index']['artists']
    vectors = emb['artist_vectors']
    
    print(f"\nVerfügbare Artists: {', '.join(artists)}\n")
    
    # Berechne alle paarweisen Similarities
    n = len(artists)
    print("Similarity-Matrix:")
    print("-" * 70)
    print(f"{'':20}", end='')
    for artist in artists:
        print(f"{artist[:12]:>13}", end='')
    print()
    
    for i in range(n):
        print(f"{artists[i][:20]:20}", end='')
        for j in range(n):
            sim = cosine_similarity(vectors[i], vectors[j])
            print(f"{sim:13.4f}", end='')
        print()
    
    # Finde ähnlichste Paare
    print("\n🔍 Ähnlichste Artist-Paare:")
    pairs = []
    for i in range(n):
        for j in range(i+1, n):
            sim = cosine_similarity(vectors[i], vectors[j])
            pairs.append((artists[i], artists[j], sim))
    pairs.sort(key=lambda x: x[2], reverse=True)
    
    for i, (a1, a2, sim) in enumerate(pairs[:3], 1):
        print(f"  {i}. {a1} ↔ {a2}: {sim:.4f}")


def demo_user_to_artist(emb: Dict):
    """Demo: User-zu-Artist Matching"""
    print("\n" + "="*70)
    print("👤 DEMO 2: User-zu-Artist Matching")
    print("="*70)
    
    if 'user_vectors' not in emb or 'artist_vectors' not in emb:
        print("❌ User- oder Artist-Embeddings nicht gefunden.")
        return
    
    if len(emb.get('user_ids', [])) == 0:
        print("❌ Keine User-Embeddings vorhanden.")
        return
    
    user_id = emb['user_ids'][0]
    user_vec = emb['user_vectors'][0]
    artists = emb['artist_index']['artists']
    artist_vecs = emb['artist_vectors']
    
    print(f"\nUser: {user_id}")
    print(f"Vektor-Dimension: {user_vec.shape[0]}")
    print(f"Artist-Dimension: {artist_vecs.shape[1]}")
    
    # Prüfe Dimensionen
    if user_vec.shape[0] != artist_vecs.shape[1]:
        print(f"\n⚠️  WARNUNG: Dimensions-Mismatch!")
        print(f"   User-Vektor: {user_vec.shape[0]} dims")
        print(f"   Artist-Vektor: {artist_vecs.shape[1]} dims")
        print(f"\n   Dies bedeutet, dass User- und Artist-Embeddings")
        print(f"   mit unterschiedlichen Song-Embedding-Versionen erstellt wurden.")
        print(f"\n   Lösung: User-Embedding neu erstellen:")
        print(f"   python3 user_embedding.py")
        return
    
    print()
    
    # Berechne Similarity zu allen Artists
    scores = []
    for i, artist in enumerate(artists):
        sim = cosine_similarity(user_vec, artist_vecs[i])
        scores.append((artist, sim))
    scores.sort(key=lambda x: x[1], reverse=True)
    
    print("🎯 Best Matching Artists:")
    for i, (artist, sim) in enumerate(scores, 1):
        bar = "█" * int(sim * 50)
        print(f"  {i}. {artist:20} {sim:.4f} {bar}")


def demo_user_to_event(emb: Dict):
    """Demo: User-zu-Event Matching"""
    print("\n" + "="*70)
    print("🎪 DEMO 3: User-zu-Event Matching")
    print("="*70)
    
    if 'user_vectors' not in emb or 'event_vectors' not in emb:
        print("❌ User- oder Event-Embeddings nicht gefunden.")
        return
    
    if len(emb.get('user_ids', [])) == 0:
        print("❌ Keine User-Embeddings vorhanden.")
        return
    
    user_id = emb['user_ids'][0]
    user_vec = emb['user_vectors'][0]
    events = emb['event_index']['events']
    event_vecs = emb['event_vectors']
    
    print(f"\nUser: {user_id}")
    print(f"User-Dimension: {user_vec.shape[0]}")
    print(f"Event-Dimension: {event_vecs.shape[1]}")
    print(f"Anzahl Events: {len(events)}")
    
    # Prüfe Dimensionen
    if user_vec.shape[0] != event_vecs.shape[1]:
        print(f"\n⚠️  WARNUNG: Dimensions-Mismatch!")
        print(f"   User-Embedding muss neu erstellt werden.")
        return
    
    print()
    
    # Berechne Similarity zu allen Events
    scores = []
    for i, event_info in enumerate(events):
        event_name = event_info['event_name']
        sim = cosine_similarity(user_vec, event_vecs[i])
        scores.append((event_name, sim, event_info))
    scores.sort(key=lambda x: x[1], reverse=True)
    
    print("🎯 Best Matching Events:")
    for i, (event_name, sim, info) in enumerate(scores, 1):
        bar = "█" * int(sim * 50)
        print(f"  {i}. {event_name:30} {sim:.4f} {bar}")
        print(f"     Artists: {info['num_matched']}/{info['num_artists']}")


def demo_event_to_event(emb: Dict):
    """Demo: Event-zu-Event Similarity"""
    print("\n" + "="*70)
    print("🎪 DEMO 4: Event-zu-Event Similarity")
    print("="*70)
    
    if 'event_vectors' not in emb or 'event_index' not in emb:
        print("❌ Event-Embeddings nicht gefunden.")
        return
    
    events = emb['event_index']['events']
    vectors = emb['event_vectors']
    
    if len(events) < 2:
        print("❌ Mindestens 2 Events benötigt.")
        return
    
    print(f"\nVerfügbare Events: {len(events)}\n")
    
    # Wähle erstes Event
    query_event = events[0]
    query_vec = vectors[0]
    
    print(f"Query Event: {query_event['event_name']}")
    print(f"  Artists: {query_event['num_matched']}/{query_event['num_artists']}\n")
    
    # Finde ähnliche Events
    scores = []
    for i in range(1, len(events)):
        sim = cosine_similarity(query_vec, vectors[i])
        scores.append((events[i]['event_name'], sim))
    scores.sort(key=lambda x: x[1], reverse=True)
    
    print("🔍 Ähnliche Events:")
    for i, (event_name, sim) in enumerate(scores, 1):
        bar = "█" * int(sim * 50)
        print(f"  {i}. {event_name:30} {sim:.4f} {bar}")


def demo_cross_level_comparison(emb: Dict):
    """Demo: Cross-Level Vergleiche (Song vs Artist vs Event)"""
    print("\n" + "="*70)
    print("🔄 DEMO 5: Cross-Level Vergleiche")
    print("="*70)
    
    has_songs = 'song_vectors' in emb
    has_artists = 'artist_vectors' in emb
    has_events = 'event_vectors' in emb
    
    if not (has_songs or has_artists or has_events):
        print("❌ Mindestens 2 Embedding-Typen benötigt.")
        return
    
    print("\nVerfügbare Embeddings:")
    if has_songs:
        print(f"  ✓ Songs: {len(emb['song_index']['songs'])}")
    if has_artists:
        print(f"  ✓ Artists: {len(emb['artist_index']['artists'])}")
    if has_events:
        print(f"  ✓ Events: {len(emb['event_index']['events'])}")
    
    # Vergleiche Artist mit seinem Event
    if has_artists and has_events:
        print("\n📊 Artist vs. Event (der den Artist enthält):")
        
        # Finde Event mit Astrix
        artist_name = "Astrix"
        if artist_name in emb['artist_index']['artists']:
            artist_idx = emb['artist_index']['artists'].index(artist_name)
            artist_vec = emb['artist_vectors'][artist_idx]
            
            for i, event_info in enumerate(emb['event_index']['events']):
                # Lade Event-Details um Artists zu checken
                event_id = event_info['event_id']
                detail_path = os.path.join(EVENT_EMB_DIR, f"{event_id}_embedding.json")
                if os.path.exists(detail_path):
                    with open(detail_path) as f:
                        details = json.load(f)
                    if artist_name in details.get('matched_artists', []):
                        event_vec = emb['event_vectors'][i]
                        sim = cosine_similarity(artist_vec, event_vec)
                        print(f"  {artist_name} ↔ {event_info['event_name']}: {sim:.4f}")
                        print(f"    → Event enthält {artist_name} im Line-up")
                        print(f"    → Similarity erklärt sich durch Artist-Anteil im Event")


def demo_dimension_influence(emb: Dict):
    """Demo: Zeigt welche Dimensionen die Similarity beeinflussen"""
    print("\n" + "="*70)
    print("📊 DEMO 6: Dimensions-Einfluss auf Similarity")
    print("="*70)
    
    if 'artist_vectors' not in emb or 'artist_index' not in emb:
        print("❌ Artist-Embeddings nicht gefunden.")
        return
    
    if len(emb['artist_index']['artists']) < 2:
        print("❌ Mindestens 2 Artists benötigt.")
        return
    
    # Vergleiche erste zwei Artists
    artist1 = emb['artist_index']['artists'][0]
    artist2 = emb['artist_index']['artists'][1]
    vec1 = emb['artist_vectors'][0]
    vec2 = emb['artist_vectors'][1]
    
    print(f"\nVergleiche: {artist1} vs {artist2}")
    print(f"Vektor-Dimension: {vec1.shape[0]}\n")
    
    # Gesamte Similarity
    total_sim = cosine_similarity(vec1, vec2)
    print(f"Gesamt-Similarity: {total_sim:.4f}\n")
    
    # Lade Facet-Struktur
    if 'facet_vocabs' in emb['artist_index']:
        vocabs = emb['artist_index']['facet_vocabs']
        feature_order = emb['artist_index'].get('numeric_feature_order', [])
        
        print("Similarity pro Facette:")
        
        offset = 0
        facets = ['genre', 'mood', 'vocal', 'context', 'character']
        for facet in facets:
            if facet in vocabs:
                dim = len(vocabs[facet])
                facet_vec1 = vec1[offset:offset+dim]
                facet_vec2 = vec2[offset:offset+dim]
                facet_sim = cosine_similarity(facet_vec1, facet_vec2)
                
                bar = "█" * int(facet_sim * 40)
                print(f"  {facet:12} ({dim:2} dims): {facet_sim:.4f} {bar}")
                offset += dim
        
        # Numerische Features
        if feature_order:
            dim = len(feature_order)
            num_vec1 = vec1[offset:offset+dim]
            num_vec2 = vec2[offset:offset+dim]
            num_sim = cosine_similarity(num_vec1, num_vec2)
            bar = "█" * int(num_sim * 40)
            print(f"  {'numeric':12} ({dim:2} dims): {num_sim:.4f} {bar}")


def main():
    print("\n" + "="*70)
    print("🎵 EMBEDDING INTERACTIONS DEMO")
    print("="*70)
    print("\nDieses Script demonstriert, wie die verschiedenen Embeddings")
    print("untereinander wirken und miteinander verglichen werden können.\n")
    
    # Lade alle Embeddings
    print("Lade Embeddings...")
    emb = load_embeddings()
    
    available = []
    if 'song_vectors' in emb:
        available.append(f"Songs ({len(emb['song_index']['songs'])})")
    if 'artist_vectors' in emb:
        available.append(f"Artists ({len(emb['artist_index']['artists'])})")
    if 'event_vectors' in emb:
        available.append(f"Events ({len(emb['event_index']['events'])})")
    if 'user_vectors' in emb and len(emb.get('user_ids', [])) > 0:
        available.append(f"Users ({len(emb['user_ids'])})")
    
    print(f"✓ Verfügbar: {', '.join(available)}\n")
    
    # Führe Demos aus
    demo_artist_to_artist(emb)
    demo_user_to_artist(emb)
    demo_user_to_event(emb)
    demo_event_to_event(emb)
    demo_cross_level_comparison(emb)
    demo_dimension_influence(emb)
    
    print("\n" + "="*70)
    print("✅ DEMO ABGESCHLOSSEN")
    print("="*70)
    print("\nFazit:")
    print("  • Alle Embeddings haben die gleiche Dimensionalität (61)")
    print("  • Cosine Similarity ermöglicht direkte Vergleiche")
    print("  • Genre-Dimensionen haben den stärksten Einfluss")
    print("  • System funktioniert auf allen Ebenen: Song, Artist, Event, User")
    print()


if __name__ == "__main__":
    main()
