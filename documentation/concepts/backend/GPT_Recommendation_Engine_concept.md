

## 1. Ziel
Temporär soll statt dem eigenen Machine-Learning Service die API von GPT genutzt werden, um Empfehlungen sowie personalisierte Daten zu erhalten. 
Zwar sind Musikempfehlungen über LLMs wie GPT nicht sehr präzise und von hoher Qualität (im Vergleich zu echter Songanalyse, wie dies unser eigener ML-Service tut), jedoch reicht dies für den Anfang als Prototyp bzw. für unseren MVP. 
Die Nutzung von GPT für personalisierte Empfehlungen ist nur temporär und wird nach Release der App durch den eigenen ML-Service ersetzt. 

## Prompts 

### Prompt um Daten für UserGenreProfile zu erhalten 

```text
Der User mag folgende Künstler: Künstler A, Künstler B, Künstler C, ... 
Der User mag folgende Künstler nicht: Künstler X, Künstler Y, Künstler Z, ...

Welche Genre sowie Facetten könnte der User mögen? 

Output:
Antworte ausschließlich im JSON-Format mit folgendem Schema (Wert: 1 = 100%, 0 = 0%): 
{
    "genres": [{"Genre 1": 1}, {"Genre 2": 0.5}],
    "facets": [{"Facet 1": 0.8}, {"Facet 2": 0.6}, {"Facet 3": 0.9}]
}
``` 