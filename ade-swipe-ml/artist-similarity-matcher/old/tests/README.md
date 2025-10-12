# 🧪 Test Suite - Empfehlungssystem

## Überblick

Umfassende Test-Suite für das Rave Compass Empfehlungssystem.

## 📁 Struktur

```
tests/
├── run_all_tests.py                  # Master Test Runner
├── test_song_embeddings.py           # Song-Embedding Tests (32 Tests)
├── test_artist_embeddings.py         # Artist-Embedding Tests (TODO)
├── test_event_embeddings.py          # Event-Embedding Tests (TODO)
├── test_user_embeddings.py           # User-Embedding Tests (TODO)
├── test_integration.py               # Integration Tests (TODO)
├── TEST_RESULTS_SONG_EMBEDDINGS.md   # Detaillierte Ergebnisse
└── README.md                         # Diese Datei
```

## 🚀 Quick Start

### Alle Tests ausführen
```bash
python3 tests/run_all_tests.py
```

### Einzelne Test-Suite ausführen
```bash
# Song Embeddings
python3 tests/test_song_embeddings.py

# Artist Embeddings
python3 tests/test_artist_embeddings.py

# Event Embeddings
python3 tests/test_event_embeddings.py

# User Embeddings
python3 tests/test_user_embeddings.py
```

## 📊 Test-Kategorien

### 1. Song Embeddings (✅ Implementiert)

**32 Tests in 7 Kategorien:**

#### TEST 1: File Existence & Structure
- ✓ Song vectors file exists
- ✓ Song index file exists
- ✓ Analysis files exist

#### TEST 2: Data Integrity
- ✓ Vectors are numpy array
- ✓ Vectors are 2D
- ✓ Index structure valid
- ✓ Song counts match
- ✓ No NaN/Inf values

#### TEST 3: Vector Properties
- ✓ Vectors are unique
- ✓ Vectors have variance
- ⚠️  Value range reasonable
- ⚠️  Vectors normalized

#### TEST 4: Label Distribution
- ✓ All facets have labels
- ✓ Genre diversity
- ✓ No invalid labels

#### TEST 5: Audio Features
- ✓ All features present
- ✓ Tempo range plausible
- ✓ Energy range plausible
- ✓ Features have variance

#### TEST 6: Vector-Label Consistency
- ✓ Dimensions match structure
- ✓ Label values reasonable

#### TEST 7: Similarity Sanity Check
- ✓ Self-similarity correct
- ✓ Similarity range valid
- ⚠️  Similarity variety (abhängig von Dataset-Größe)

### 2. Artist Embeddings (🔨 TODO)

**Geplante Tests:**
- File existence & structure
- Aggregation correctness (Song → Artist)
- Artist-to-Artist similarity
- Facet consistency
- Artist count matches songs

### 3. Event Embeddings (🔨 TODO)

**Geplante Tests:**
- File existence & structure
- Aggregation correctness (Artist → Event)
- Headliner weighting works
- Artist matching coverage
- Event-to-Event similarity

### 4. User Embeddings (🔨 TODO)

**Geplante Tests:**
- File existence & structure
- Incremental mean correctness
- User-to-Song similarity
- User-to-Artist similarity
- User-to-Event similarity

### 5. Integration Tests (🔨 TODO)

**Geplante Tests:**
- Cross-level similarity works
- Dimension consistency across all levels
- Full pipeline works (Song → Artist → Event → User)
- Recommendation quality
- Performance benchmarks

## 🎯 Test-Kriterien

### Pass Rates:
- **100%**: ✅ Production Ready
- **90-99%**: ⚠️  Mostly Passing (usable mit Einschränkungen)
- **70-89%**: ⚠️  Needs Attention
- **< 70%**: ❌ Critical Issues

### Status Indicators:
- ✓ PASS: Test bestanden
- ✗ FAIL: Test fehlgeschlagen
- ⚠️  WARNING: Test bestanden, aber Warnung
- ℹ️  INFO: Zusätzliche Information

## 📈 Aktuelle Ergebnisse

### Song Embeddings: 93.8% (30/32)
**Status**: ⚠️  MOSTLY PASSING

**Bekannte Issues:**
1. Vektoren nicht normalisiert (behebbar durch Code-Änderung)
2. Zu wenig Songs für Diversity-Tests (mehr Daten sammeln)

**Siehe**: `TEST_RESULTS_SONG_EMBEDDINGS.md` für Details

## 🔧 Problembehebung

### Problem: Tests schlagen fehl wegen fehlender Dateien

**Lösung**:
```bash
# Generiere fehlende Embeddings
python3 song_embedding.py
python3 artist_embedding.py
python3 event_embedding.py
python3 user_embedding.py
```

### Problem: "Vectors not normalized"

**Lösung**: Siehe `TEST_RESULTS_SONG_EMBEDDINGS.md` → Quick Fix

### Problem: "Too few songs"

**Lösung**: Analysiere mehr Songs in `song_embedding.py`

### Problem: "Dimensions mismatch"

**Lösung**: Regeneriere alle Embeddings in der richtigen Reihenfolge:
```bash
python3 song_embedding.py
python3 artist_embedding.py
python3 event_embedding.py
python3 user_embedding.py
```

## 📚 Test-Entwicklung

### Neue Tests hinzufügen

#### 1. Erstelle Test-Datei
```python
# tests/test_my_component.py

def test_something():
    # Arrange
    data = load_data()
    
    # Act
    result = process_data(data)
    
    # Assert
    assert result == expected
    print_test("My test", result == expected)

if __name__ == "__main__":
    test_something()
```

#### 2. Registriere in Master Test Runner
```python
# tests/run_all_tests.py

test_suites = [
    # ... existing ...
    ("My Component", "test_my_component.py"),
]
```

#### 3. Ausführen
```bash
python3 tests/run_all_tests.py
```

### Test-Guidelines

**DO:**
- ✅ Teste eine Sache pro Test
- ✅ Gebe klare Fehlermeldungen
- ✅ Nutze farbige Output-Funktionen
- ✅ Dokumentiere erwartete Werte
- ✅ Handle Exceptions gracefully

**DON'T:**
- ❌ Teste mehrere Dinge in einem Test
- ❌ Verlasse dich auf Test-Reihenfolge
- ❌ Ändere Produktionsdaten
- ❌ Ignoriere Edge Cases

## 🎓 Best Practices

### 1. Deterministische Tests
Tests sollten immer das gleiche Ergebnis liefern:
```python
# Good
assert len(vectors) == 10

# Bad (abhängig von Zufall)
assert random.choice(vectors) in expected_vectors
```

### 2. Aussagekräftige Assertions
```python
# Good
print_test(f"Tempo in range (actual: {tempo:.1f} BPM)",
           60 < tempo < 200,
           f"Tempo {tempo} outside expected range 60-200 BPM")

# Bad
assert tempo > 60
```

### 3. Test-Isolation
Jeder Test sollte unabhängig laufen:
```python
# Good
def test_something():
    data = load_fresh_data()
    # test ...

# Bad (abhängig von globaler Variable)
global_data = None
def test_something():
    # uses global_data
```

### 4. Performance
Tests sollten schnell sein:
```python
# Good (sample data)
vectors = vectors[:100]  # Test mit Subset

# Bad (full dataset)
for i in range(1000000):
    # very slow test
```

## 📊 Metriken

### Code Coverage (Ziel: > 80%)
- Song Embeddings: ~90%
- Artist Embeddings: TODO
- Event Embeddings: TODO
- User Embeddings: TODO

### Test Execution Time
- Song Embeddings: ~3 Sekunden
- Full Suite: < 30 Sekunden (Ziel)

## 🔄 CI/CD Integration

### GitHub Actions (geplant)
```yaml
name: Test Suite
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - run: pip install -r requirements.txt
      - run: python3 tests/run_all_tests.py
```

### Pre-commit Hook
```bash
#!/bin/bash
# .git/hooks/pre-commit
python3 tests/run_all_tests.py
if [ $? -ne 0 ]; then
    echo "Tests failed. Commit aborted."
    exit 1
fi
```

## 📝 Changelog

### v1.0.0 (2025-10-11)
- ✅ Song Embedding Test Suite (32 Tests)
- ✅ Master Test Runner
- ✅ Colored terminal output
- ✅ Comprehensive documentation

### v1.1.0 (geplant)
- 🔨 Artist Embedding Tests
- 🔨 Event Embedding Tests
- 🔨 User Embedding Tests
- 🔨 Integration Tests

## 🤝 Contributing

### Test hinzufügen:
1. Kopiere Template von `test_song_embeddings.py`
2. Implementiere Tests
3. Füge zu `run_all_tests.py` hinzu
4. Dokumentiere in README
5. Commit & Push

### Bug melden:
1. Führe `python3 tests/run_all_tests.py` aus
2. Kopiere Output
3. Erstelle Issue mit Output
4. Beschreibe erwartetes vs. tatsächliches Verhalten

## 📞 Support

Bei Fragen oder Problemen:
1. Siehe `TEST_RESULTS_*.md` für Details
2. Prüfe Known Issues
3. Führe `python3 tests/test_*.py` aus für spezifische Tests
4. Öffne Issue mit vollständigem Test-Output

---

**Version**: 1.0.0  
**Status**: ✅ Song Embeddings getestet, weitere in Entwicklung  
**Letzte Aktualisierung**: 11. Oktober 2025
