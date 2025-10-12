#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Test Suite für Song Embeddings
Testet die Grundlage des gesamten Empfehlungssystems.
"""

import os
import sys
import json
import numpy as np
from typing import Dict, List, Tuple, Any
import glob

ROOT_DIR = os.path.dirname(os.path.dirname(__file__))
sys.path.insert(0, ROOT_DIR)

DOWNLOADS_DIR = os.path.join(ROOT_DIR, "downloads")
SONG_EMB_DIR = os.path.join(DOWNLOADS_DIR, "song_embeddings")
SONG_VECTORS_PATH = os.path.join(SONG_EMB_DIR, "song_vectors.npy")
SONG_INDEX_PATH = os.path.join(SONG_EMB_DIR, "song_embeddings_index.json")


class Colors:
    """ANSI Color codes für Terminal-Output"""
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    BOLD = '\033[1m'
    END = '\033[0m'


def print_header(text: str):
    """Druckt formatierte Überschrift"""
    print(f"\n{Colors.BOLD}{Colors.CYAN}{'='*70}")
    print(f"{text}")
    print(f"{'='*70}{Colors.END}\n")


def print_test(name: str, passed: bool, details: str = ""):
    """Druckt Test-Ergebnis"""
    status = f"{Colors.GREEN}✓ PASS" if passed else f"{Colors.RED}✗ FAIL"
    print(f"{status}{Colors.END} {name}")
    if details and not passed:
        print(f"      {Colors.YELLOW}→ {details}{Colors.END}")


def print_warning(text: str):
    """Druckt Warnung"""
    print(f"{Colors.YELLOW}⚠️  {text}{Colors.END}")


def print_info(text: str):
    """Druckt Info"""
    print(f"{Colors.BLUE}ℹ️  {text}{Colors.END}")


# ============================================================================
# TEST 1: File Existence & Structure
# ============================================================================

def test_file_existence() -> Dict[str, bool]:
    """Testet, ob alle erforderlichen Dateien existieren"""
    print_header("TEST 1: File Existence & Structure")
    
    results = {}
    
    # Song Vectors
    exists = os.path.exists(SONG_VECTORS_PATH)
    print_test("Song vectors file exists", exists, 
               f"Not found: {SONG_VECTORS_PATH}")
    results['vectors_exist'] = exists
    
    # Song Index
    exists = os.path.exists(SONG_INDEX_PATH)
    print_test("Song index file exists", exists,
               f"Not found: {SONG_INDEX_PATH}")
    results['index_exist'] = exists
    
    # Analysis Files
    analysis_files = glob.glob(os.path.join(DOWNLOADS_DIR, "*_analysis.json"))
    has_analysis = len(analysis_files) > 0
    print_test(f"Song analysis files exist ({len(analysis_files)} found)", has_analysis,
               "No *_analysis.json files found")
    results['analysis_exist'] = has_analysis
    
    return results


# ============================================================================
# TEST 2: Data Integrity
# ============================================================================

def test_data_integrity() -> Dict[str, bool]:
    """Testet die Integrität der Song-Daten"""
    print_header("TEST 2: Data Integrity")
    
    results = {}
    
    # Lade Daten
    try:
        vectors = np.load(SONG_VECTORS_PATH)
        with open(SONG_INDEX_PATH) as f:
            index = json.load(f)
        
        # Test: Vektoren sind NumPy Array
        is_array = isinstance(vectors, np.ndarray)
        print_test("Vectors are numpy array", is_array)
        results['vectors_array'] = is_array
        
        # Test: Vektoren sind 2D
        is_2d = vectors.ndim == 2
        print_test("Vectors are 2D array", is_2d,
                   f"Shape: {vectors.shape}, Expected: (N, D)")
        results['vectors_2d'] = is_2d
        
        # Test: Index ist Dictionary
        is_dict = isinstance(index, dict)
        print_test("Index is dictionary", is_dict)
        results['index_dict'] = is_dict
        
        # Test: Index hat erforderliche Felder
        required_fields = ['num_songs', 'vector_dim', 'songs']
        has_fields = all(field in index for field in required_fields)
        print_test("Index has required fields", has_fields,
                   f"Missing: {[f for f in required_fields if f not in index]}")
        results['index_fields'] = has_fields
        
        # Test: Anzahl Songs stimmt überein
        num_songs_vectors = vectors.shape[0] if is_2d else 0
        num_songs_index = index.get('num_songs', 0)
        num_songs_list = len(index.get('songs', []))
        
        match = (num_songs_vectors == num_songs_index == num_songs_list)
        print_test(f"Song counts match (vectors:{num_songs_vectors}, index:{num_songs_index}, list:{num_songs_list})",
                   match, "Count mismatch!")
        results['song_count_match'] = match
        
        # Test: Dimensionen stimmen überein
        vector_dim_actual = vectors.shape[1] if is_2d else 0
        vector_dim_index = index.get('vector_dim', 0)
        
        dim_match = (vector_dim_actual == vector_dim_index)
        print_test(f"Dimensions match (actual:{vector_dim_actual}, index:{vector_dim_index})",
                   dim_match, "Dimension mismatch!")
        results['dim_match'] = dim_match
        
        # Test: Keine NaN/Inf Werte
        has_nan = np.isnan(vectors).any()
        has_inf = np.isinf(vectors).any()
        no_invalid = not (has_nan or has_inf)
        print_test("No NaN/Inf values", no_invalid,
                   f"NaN: {has_nan}, Inf: {has_inf}")
        results['no_invalid_values'] = no_invalid
        
    except Exception as e:
        print_test("Data loading", False, str(e))
        results['loading_error'] = True
    
    return results


# ============================================================================
# TEST 3: Vector Properties
# ============================================================================

def test_vector_properties() -> Dict[str, bool]:
    """Testet Eigenschaften der Song-Vektoren"""
    print_header("TEST 3: Vector Properties")
    
    results = {}
    
    try:
        vectors = np.load(SONG_VECTORS_PATH)
        with open(SONG_INDEX_PATH) as f:
            index = json.load(f)
        
        # Test: Vektoren sind nicht alle identisch
        unique_vectors = len(np.unique(vectors, axis=0))
        all_different = unique_vectors == vectors.shape[0]
        print_test(f"Vectors are unique ({unique_vectors}/{vectors.shape[0]} unique)",
                   all_different,
                   "Some vectors are identical - possible data duplication")
        results['vectors_unique'] = all_different
        
        # Test: Vektoren haben Varianz
        variances = np.var(vectors, axis=0)
        zero_var_dims = np.sum(variances == 0)
        has_variance = zero_var_dims < vectors.shape[1] * 0.5
        print_test(f"Vectors have variance ({zero_var_dims}/{vectors.shape[1]} zero-variance dims)",
                   has_variance,
                   f"Too many zero-variance dimensions: {zero_var_dims}")
        results['has_variance'] = has_variance
        
        if zero_var_dims > 0:
            print_warning(f"   {zero_var_dims} dimensions have zero variance (constant across all songs)")
        
        # Test: Wertebereich plausibel
        min_val = np.min(vectors)
        max_val = np.max(vectors)
        mean_val = np.mean(vectors)
        std_val = np.std(vectors)
        
        reasonable_range = (-10 < min_val < 10) and (-10 < max_val < 10)
        print_test(f"Value range reasonable (min:{min_val:.3f}, max:{max_val:.3f}, mean:{mean_val:.3f}, std:{std_val:.3f})",
                   reasonable_range,
                   "Extreme values detected")
        results['reasonable_range'] = reasonable_range
        
        # Test: L2-Norm der Vektoren
        norms = np.linalg.norm(vectors, axis=1)
        mean_norm = np.mean(norms)
        std_norm = np.std(norms)
        
        # Prüfe ob normalisiert (L2-Norm ≈ 1)
        is_normalized = np.allclose(norms, 1.0, atol=0.1)
        print_test(f"Vectors L2-normalized (mean norm:{mean_norm:.3f}, std:{std_norm:.3f})",
                   is_normalized,
                   f"Vectors not normalized, norms vary: {norms[:5]}")
        results['normalized'] = is_normalized
        
        if not is_normalized:
            print_info(f"   Norm range: {np.min(norms):.3f} to {np.max(norms):.3f}")
        
    except Exception as e:
        print_test("Vector properties analysis", False, str(e))
        results['analysis_error'] = True
    
    return results


# ============================================================================
# TEST 4: Label Distribution
# ============================================================================

def test_label_distribution() -> Dict[str, bool]:
    """Testet die Verteilung der Labels in den Song-Analysen"""
    print_header("TEST 4: Label Distribution")
    
    results = {}
    
    try:
        analysis_files = glob.glob(os.path.join(DOWNLOADS_DIR, "*_analysis.json"))
        
        if not analysis_files:
            print_test("Analysis files found", False, "No analysis files to test")
            results['no_files'] = True
            return results
        
        # Sammle alle Labels
        all_labels = {
            'genre': {},
            'mood': {},
            'vocal': {},
            'context': {},
            'character': {}
        }
        
        num_songs = 0
        for file_path in analysis_files:
            try:
                with open(file_path) as f:
                    data = json.load(f)
                
                labels = data.get('labels', {})
                num_songs += 1
                
                for facet in all_labels.keys():
                    facet_labels = labels.get(facet, [])
                    for entry in facet_labels:
                        if isinstance(entry, (list, tuple)) and len(entry) >= 1:
                            label = str(entry[0])
                            all_labels[facet][label] = all_labels[facet].get(label, 0) + 1
            except Exception as e:
                print_warning(f"   Could not parse {os.path.basename(file_path)}: {e}")
        
        # Test: Jeder Facet hat Labels
        for facet in all_labels.keys():
            has_labels = len(all_labels[facet]) > 0
            print_test(f"Facet '{facet}' has labels ({len(all_labels[facet])} unique)",
                       has_labels,
                       f"No labels found for {facet}")
            results[f'{facet}_has_labels'] = has_labels
            
            if has_labels:
                # Zeige Top 3 Labels
                top_labels = sorted(all_labels[facet].items(), key=lambda x: x[1], reverse=True)[:3]
                print_info(f"   Top labels: {', '.join([f'{lbl}({cnt})' for lbl, cnt in top_labels])}")
        
        # Test: Genre-Vielfalt
        num_genres = len(all_labels['genre'])
        good_diversity = num_genres >= 3
        print_test(f"Genre diversity ({num_genres} genres for {num_songs} songs)",
                   good_diversity,
                   "Too few genres - consider analyzing more diverse music")
        results['genre_diversity'] = good_diversity
        
        # Test: Labels sind konsistent
        # (keine leeren Labels, keine "unknown" etc.)
        invalid_labels = []
        for facet, label_dict in all_labels.items():
            for label in label_dict.keys():
                if not label or label.lower() in ['unknown', 'none', 'n/a', '']:
                    invalid_labels.append(f"{facet}:{label}")
        
        no_invalid = len(invalid_labels) == 0
        print_test("No invalid labels", no_invalid,
                   f"Found: {invalid_labels}")
        results['no_invalid_labels'] = no_invalid
        
    except Exception as e:
        print_test("Label distribution analysis", False, str(e))
        results['analysis_error'] = True
    
    return results


# ============================================================================
# TEST 5: Audio Features
# ============================================================================

def test_audio_features() -> Dict[str, bool]:
    """Testet die Audio-Features in den Song-Analysen"""
    print_header("TEST 5: Audio Features")
    
    results = {}
    
    try:
        analysis_files = glob.glob(os.path.join(DOWNLOADS_DIR, "*_analysis.json"))
        
        if not analysis_files:
            print_test("Analysis files found", False, "No analysis files to test")
            return results
        
        # Erwartete Audio-Features
        expected_features = [
            'tempo', 'beat_count', 'energy_mean', 'energy_std',
            'spectral_centroid_mean', 'bass_energy', 'brightness_ratio'
        ]
        
        all_features = {}
        songs_with_features = 0
        
        for file_path in analysis_files:
            try:
                with open(file_path) as f:
                    data = json.load(f)
                
                features = data.get('audio_features', {})
                if features:
                    songs_with_features += 1
                    for key, value in features.items():
                        if key not in all_features:
                            all_features[key] = []
                        all_features[key].append(value)
            except Exception:
                continue
        
        # Test: Audio-Features vorhanden
        has_features = songs_with_features > 0
        print_test(f"Audio features present ({songs_with_features} songs)",
                   has_features, "No audio features found")
        results['has_features'] = has_features
        
        if not has_features:
            return results
        
        # Test: Erwartete Features vorhanden
        for feature in expected_features:
            present = feature in all_features
            print_test(f"Feature '{feature}' present",
                       present, f"Feature '{feature}' missing")
            results[f'has_{feature}'] = present
        
        # Test: Tempo-Bereich plausibel
        if 'tempo' in all_features:
            tempos = [t for t in all_features['tempo'] if isinstance(t, (int, float))]
            if tempos:
                min_tempo = min(tempos)
                max_tempo = max(tempos)
                mean_tempo = np.mean(tempos)
                
                reasonable_tempo = 60 < min_tempo and max_tempo < 200
                print_test(f"Tempo range reasonable ({min_tempo:.1f}-{max_tempo:.1f} BPM, mean:{mean_tempo:.1f})",
                           reasonable_tempo,
                           "Tempo values outside expected range (60-200 BPM)")
                results['reasonable_tempo'] = reasonable_tempo
        
        # Test: Energy-Werte plausibel
        if 'energy_mean' in all_features:
            energies = [e for e in all_features['energy_mean'] if isinstance(e, (int, float))]
            if energies:
                min_energy = min(energies)
                max_energy = max(energies)
                
                reasonable_energy = min_energy >= 0 and max_energy <= 1.0
                print_test(f"Energy range reasonable ({min_energy:.3f}-{max_energy:.3f})",
                           reasonable_energy,
                           "Energy values outside expected range (0-1)")
                results['reasonable_energy'] = reasonable_energy
        
        # Test: Features haben Varianz
        feature_variances = {}
        for feature, values in all_features.items():
            numeric_values = [v for v in values if isinstance(v, (int, float))]
            if numeric_values:
                feature_variances[feature] = np.var(numeric_values)
        
        zero_var_features = [f for f, v in feature_variances.items() if v == 0]
        has_variance = len(zero_var_features) == 0
        print_test(f"Features have variance ({len(zero_var_features)} zero-variance)",
                   has_variance,
                   f"Zero-variance features: {zero_var_features}")
        results['features_have_variance'] = has_variance
        
    except Exception as e:
        print_test("Audio features analysis", False, str(e))
        results['analysis_error'] = True
    
    return results


# ============================================================================
# TEST 6: Vector-Label Consistency
# ============================================================================

def test_vector_label_consistency() -> Dict[str, bool]:
    """Testet Konsistenz zwischen Vektoren und Labels"""
    print_header("TEST 6: Vector-Label Consistency")
    
    results = {}
    
    try:
        vectors = np.load(SONG_VECTORS_PATH)
        with open(SONG_INDEX_PATH) as f:
            index = json.load(f)
        
        # Lade Facet-Struktur
        if 'facet_vocabs' not in index:
            print_warning("   Facet vocabs not in index - using legacy song structure")
            # Legacy: Song-Vektoren haben andere Struktur
            results['legacy_structure'] = True
            return results
        
        facet_vocabs = index.get('facet_vocabs', {})
        
        # Berechne erwartete Dimensionen
        facets = ['genre', 'mood', 'vocal', 'context', 'character']
        label_dims = sum(len(facet_vocabs.get(f, [])) for f in facets)
        numeric_dims = len(index.get('numeric_feature_order', []))
        expected_dim = label_dims + numeric_dims
        
        actual_dim = vectors.shape[1]
        
        dim_match = (expected_dim == actual_dim)
        print_test(f"Vector dimensions match structure (expected:{expected_dim}, actual:{actual_dim})",
                   dim_match,
                   f"Dimension mismatch: {expected_dim} vs {actual_dim}")
        results['dim_structure_match'] = dim_match
        
        # Test: Label-Dimensionen haben plausible Werte
        offset = 0
        for facet in facets:
            vocab = facet_vocabs.get(facet, [])
            if not vocab:
                continue
            
            dim = len(vocab)
            facet_vectors = vectors[:, offset:offset+dim]
            
            # Prüfe Wertebereich (sollten Score-ähnlich sein)
            min_val = np.min(facet_vectors)
            max_val = np.max(facet_vectors)
            
            # Scores können negativ sein (z-scores) oder 0-1 (confidences)
            reasonable = min_val >= -5 and max_val <= 5
            print_test(f"Facet '{facet}' values reasonable ({min_val:.3f} to {max_val:.3f})",
                       reasonable,
                       f"Unusual value range for {facet}")
            results[f'{facet}_values_reasonable'] = reasonable
            
            offset += dim
        
    except Exception as e:
        print_test("Vector-label consistency", False, str(e))
        results['analysis_error'] = True
    
    return results


# ============================================================================
# TEST 7: Similarity Sanity Check
# ============================================================================

def test_similarity_sanity() -> Dict[str, bool]:
    """Testet ob Similarity-Berechnungen sinnvoll sind"""
    print_header("TEST 7: Similarity Sanity Check")
    
    results = {}
    
    try:
        vectors = np.load(SONG_VECTORS_PATH)
        with open(SONG_INDEX_PATH) as f:
            index = json.load(f)
        
        if vectors.shape[0] < 2:
            print_test("Enough songs for comparison", False,
                       "Need at least 2 songs")
            return results
        
        # Berechne Cosine Similarity Matrix
        def cosine_similarity(a, b):
            return np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12)
        
        # Test: Song mit sich selbst = 1.0
        self_sim = cosine_similarity(vectors[0], vectors[0])
        is_one = np.isclose(self_sim, 1.0, atol=0.01)
        print_test(f"Self-similarity ≈ 1.0 (actual: {self_sim:.4f})",
                   is_one,
                   "Self-similarity should be 1.0")
        results['self_similarity_correct'] = is_one
        
        # Test: Similarity-Bereich [-1, 1]
        similarities = []
        for i in range(min(5, vectors.shape[0])):
            for j in range(i+1, min(5, vectors.shape[0])):
                sim = cosine_similarity(vectors[i], vectors[j])
                similarities.append(sim)
        
        if similarities:
            min_sim = min(similarities)
            max_sim = max(similarities)
            mean_sim = np.mean(similarities)
            
            valid_range = -1.0 <= min_sim and max_sim <= 1.0
            print_test(f"Similarity in valid range (min:{min_sim:.3f}, max:{max_sim:.3f}, mean:{mean_sim:.3f})",
                       valid_range,
                       "Similarity values outside [-1, 1]")
            results['valid_similarity_range'] = valid_range
            
            # Test: Nicht alle Similarities identisch
            unique_sims = len(set([round(s, 4) for s in similarities]))
            has_variety = unique_sims > 1
            print_test(f"Similarity values vary ({unique_sims} unique values)",
                       has_variety,
                       "All similarities are identical - possible data issue")
            results['similarity_variety'] = has_variety
            
            # Warnung bei sehr hohen durchschnittlichen Similarities
            if mean_sim > 0.95:
                print_warning(f"   Mean similarity very high ({mean_sim:.3f}) - songs might be too similar")
        
    except Exception as e:
        print_test("Similarity sanity check", False, str(e))
        results['analysis_error'] = True
    
    return results


# ============================================================================
# Main Test Runner
# ============================================================================

def run_all_tests():
    """Führt alle Tests aus und gibt Zusammenfassung"""
    print(f"\n{Colors.BOLD}{Colors.BLUE}")
    print("╔" + "="*68 + "╗")
    print("║" + " "*20 + "SONG EMBEDDING TEST SUITE" + " "*23 + "║")
    print("╚" + "="*68 + "╝")
    print(Colors.END)
    
    all_results = {}
    
    # Führe Tests aus
    all_results['test1'] = test_file_existence()
    all_results['test2'] = test_data_integrity()
    all_results['test3'] = test_vector_properties()
    all_results['test4'] = test_label_distribution()
    all_results['test5'] = test_audio_features()
    all_results['test6'] = test_vector_label_consistency()
    all_results['test7'] = test_similarity_sanity()
    
    # Zusammenfassung
    print_header("TEST SUMMARY")
    
    total_tests = 0
    passed_tests = 0
    
    for test_name, test_results in all_results.items():
        for result_name, result_value in test_results.items():
            if isinstance(result_value, bool):
                total_tests += 1
                if result_value:
                    passed_tests += 1
    
    pass_rate = (passed_tests / total_tests * 100) if total_tests > 0 else 0
    
    print(f"Total Tests: {total_tests}")
    print(f"Passed: {Colors.GREEN}{passed_tests}{Colors.END}")
    print(f"Failed: {Colors.RED}{total_tests - passed_tests}{Colors.END}")
    print(f"Pass Rate: {Colors.BOLD}{pass_rate:.1f}%{Colors.END}")
    
    # Status
    print()
    if pass_rate == 100:
        print(f"{Colors.GREEN}{Colors.BOLD}✓ ALL TESTS PASSED!{Colors.END}")
        print("Song embeddings are ready for use in the recommendation system.")
    elif pass_rate >= 90:
        print(f"{Colors.YELLOW}{Colors.BOLD}⚠️  MOSTLY PASSING{Colors.END}")
        print("Song embeddings are usable, but some issues should be addressed.")
    elif pass_rate >= 70:
        print(f"{Colors.YELLOW}{Colors.BOLD}⚠️  SOME ISSUES DETECTED{Colors.END}")
        print("Song embeddings need attention before production use.")
    else:
        print(f"{Colors.RED}{Colors.BOLD}✗ CRITICAL ISSUES{Colors.END}")
        print("Song embeddings have serious problems. Review and regenerate.")
    
    print()
    
    return all_results


if __name__ == "__main__":
    results = run_all_tests()
    
    # Exit code basierend auf Ergebnissen
    total = sum(1 for test_results in results.values() 
                for v in test_results.values() if isinstance(v, bool))
    passed = sum(1 for test_results in results.values() 
                 for v in test_results.values() if isinstance(v, bool) and v)
    
    sys.exit(0 if passed == total else 1)
