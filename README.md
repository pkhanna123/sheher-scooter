# Sheher Scooter 🛵

Ride a scooter through **Saharanpur, Ghaziabad (Indirapuram) and Noida (Sector 18)** in your browser. The roads are real, from OpenStreetMap. Real street photos stand on boards at the places they show.

### [▶ Play now](https://pkhanna123.github.io/sheher-scooter/)

Free. No download and no sign-in. Works on a phone or a computer.

[![Sheher Scooter](preview.jpg)](https://pkhanna123.github.io/sheher-scooter/)

## Controls

| | Computer | Phone |
|---|---|---|
| Speed | ↑ or W | तेज़ |
| Brake | ↓ or S | ब्रेक |
| Turn | ← → or A D | ◀ ▶ |
| Horn | Space | पों |
| Pause | P | |

Pass close to traffic without touching it for +10. Pass a photo board for +50.

## How it was made

With Claude Opus 5.6, in five steps. [Watch the Hindi tutorial](https://youtu.be/LLtVOVceSHM).

The prompt:

```
Make a first-person scooter game in three.js.
Map: roads and buildings of my city from OpenStreetMap.
Traffic: autos, e-rickshaws, buses, bikes, food carts.
Put real street photos on boards at their true place.
Hindi road signs, mini map, score and horn.
Test with screenshots. Fix whatever looks wrong.
```

## Run it on your computer

```
git clone https://github.com/pkhanna123/sheher-scooter.git
cd sheher-scooter
python -m http.server 8000
```

Then open http://localhost:8000.

## Make your own city

1. In `tools/1_download_map.py`, put your city's centre (latitude, longitude) in `C`.
2. In `tools/2_build_map.py`, add the same centre and two or more points for the route to `CF`.
3. Run both from the main folder. They write `data/yourcity.json`.
4. Add the city to `CITY` in `game.js`, and your photos to `data/boards.json`. Use only openly licensed photos and name the photographer.

## What is real and what is not

Roads and mapped buildings are real. OpenStreetMap has very few buildings for Saharanpur, so most shops there are made up. All vehicles and people are made up.

## Licence

The code is under the MIT licence. The map data and photos keep their own licences: see [CREDITS.md](CREDITS.md).

Created and made by [Parikshit Khanna](https://www.parikshitkhanna.com).
