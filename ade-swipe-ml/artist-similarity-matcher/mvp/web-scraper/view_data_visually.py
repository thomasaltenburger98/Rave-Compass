import json
import matplotlib.pyplot as plt
from collections import Counter

# Lade die JSON-Daten
with open('artists_genres.json', 'r', encoding='utf-8') as f:
        data = json.load(f)

# Extrahiere die Genres aus den Künstlerdaten
all_genres = []
for artist in data:
        # Wenn artist ein Dict ist, extrahiere die Genres
        if isinstance(artist, dict):
            genres = artist.get('genres', [])
            all_genres.extend(genres)
        # Wenn artist ein String ist, ist das direkt das Genre
        elif isinstance(artist, str):
            all_genres.append(artist)

# Zähle, wie oft jedes Genre vorkommt
genre_counts = Counter(all_genres)

# Sortiere nach Häufigkeit
sorted_genres = genre_counts.most_common()

# Daten für das Diagramm
genres, counts = zip(*sorted_genres)

# Erstelle das Balkendiagramm
plt.figure(figsize=(12, 6))
plt.bar(genres, counts)
plt.xticks(rotation=45, ha='right')
plt.xlabel('Genre')
plt.ylabel('Anzahl Künstler')
plt.title('Häufigkeit der Genres')
plt.tight_layout()
plt.show()