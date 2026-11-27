# Bygg ordet

Kotten visar en bild och säger hela ordet: *Solen. Bygg ordet!* Under bilden finns två tomma
rutor och i bricklådan tre stavelsebrickor — två som hör till ordet, en som hör till ett annat.
Barnet drar (eller trycker) brickorna på plats, hör varje stavelse sägas, och när båda rutorna är
fyllda sägs hela ordet högt. Sex ord → fest där varje byggt ord kan tryckas på och höras igen.

- **Tränar:** stavelsesyntes (fonologisk medvetenhet), ljud–skrift-koppling, ordning och arbetsminne.
- **Ingen förlust:** fel bricka skakar vänligt och går tillbaka; efter två försök lyser rätt bricka.
- **Ingen text att läsa:** bilden och rösten bär uppgiften; stavelserna står på brickorna.

## Ord (10, sex slumpas per omgång)

| ord | stavelser | bild |
| --- | --- | --- |
| solen | sol + en | sol |
| katten | katt + en | katt |
| bilen | bil + en | bil |
| huset | hus + et | hus |
| fisken | fisk + en | fisk |
| bollen | boll + en | boll |
| hästen | häst + en | häst |
| musen | mus + en | mus |
| blomman | blomm + an | blomma |
| stjärnan | stjärn + an | stjärna |

Distraktorn är alltid en stavelse som hör till ett annat ord i listan, aldrig "en"/"an" i fel
ord (den kan alltså vara rätt ljud men fel ord — det är meningen att barnet ska lyssna på helheten).

## Filer

- `index.html`, `app.js` (allt i canvas), `kotten.js` (figuren), `ljud/` (röst från Shipholm:
  `roster.txt` → `rost.py` → `lines.js` + `rosten.js` + mp3), `sw.js`, `manifest.webmanifest`,
  `icon-180.png`, `icon-512.png`, `delningsbild.png`, `larare.html`.

## Publicering

    bash verktyg/publicera.sh byggordet
    bash verktyg/publicera.sh spel hubben

Live: https://byggordet.shipholm.dev/