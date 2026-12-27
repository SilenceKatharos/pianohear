<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/hero-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/hero-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.svg">
  <img src="docs/images/hero-light.svg" width="1000" alt="Une onde sonore entre dans pianohear. Les notes C4, E4 et G4 (do, mi, sol) en sortent, et les mêmes touches s'allument sur un piano.">
</picture></p>

# pianohear

**Entend quelles touches de piano sont jouées.** Du son en entrée, des notes en sortie, en direct, dans le navigateur, Node ou Python. Le modèle pèse 1,1 Mo et tourne sur l'appareil : pas de serveur, et le son ne va nulle part.

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/highlights-fr-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/highlights-fr-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/highlights-fr-dark.svg">
  <img src="docs/images/highlights-fr-light.svg" width="1000" alt="Score F1 en direct : 90,4, devant ByteDance, Transkun et Basic Pitch. Délai habituel sur de la vraie musique de piano, dans de bons enregistrements : 0,09 s. Taille du modèle standard : 1,1 Mo, sur l'appareil, sans serveur. Notes seules trouvées en écoute libre : 99,5 %.">
</picture></p>

*[Read in English](README.md)*

```js
import { createDetector } from 'pianohear';

const detector = await createDetector();
detector.on('note', (note) => console.log(note.name, note.time));

button.onclick = () => detector.listen(); // demande le micro
```

Jouez le do du milieu, vous recevez :

```js
{ midi: 60, name: 'C4', time: 1.43, confidence: 0.94 }
```

`time` est l'instant de l'attaque, en secondes depuis le début du son. Les noms suivent l'usage anglais : C est do, D est ré, et ainsi de suite jusqu'à B, si.

## Deux modèles

Les deux sont dans ce dépôt et arrivent avec la bibliothèque. Le code est le même : seul le nom change.

| | `standard` | `small` |
|---|--:|--:|
| À choisir pour | la meilleure précision | les appareils lents, ou pour ménager la batterie |
| Poids | 1,1 Mo | 0,13 Mo |
| Calcul comparé | 1 | environ 0,25 |
| Score F1 en direct, [comparé aux autres](#comparé-à-dautres-détecteurs) | 90,4 | 88,1 |
| En JavaScript | `createDetector()` | `createDetector('small')` |
| En Python | `Detector()` | `Detector('small')` |

Sauf mention contraire, le reste de cette page parle de `standard`.

## Ce que chaque modèle réussit

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/kinds-fr-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/kinds-fr-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/kinds-fr-dark.svg">
  <img src="docs/images/kinds-fr-light.svg" width="1000" alt="Ce que chaque modèle réussit, en % des fois où c'était joué. Un accord ne compte que si toutes ses notes sont trouvées. Une note : en écoute libre, standard 99,5 %, small 98,8 % ; partition connue, standard 99,8 %, small 99,7 %. Accord de 2 notes : en écoute libre, standard 99,4 %, small 99,1 % ; partition connue, standard 100 %, small 100 %. Accord de 3 notes : en écoute libre, standard 97,2 %, small 97,2 % ; partition connue, standard 99,0 %, small 99,1 %. Accord de 4 notes : en écoute libre, standard 64,5 %, small 58,1 % ; partition connue, standard 85,3 %, small 81,0 %. Deux mains : en écoute libre, standard 87,7 %, small 77,2 % ; partition connue, standard 92,9 %, small 86,5 %. Fausses notes (repérées) : en écoute libre, standard 98,1 %, small 93,9 % ; partition connue, standard 93,1 %, small 90,5 %. Fausses alertes (le plus bas gagne) : en écoute libre, standard 1,3 %, small 2,6 % ; partition connue, standard 0,2 %, small 0,2 %.">
</picture></p>

**Les notes seules et les accords de deux ou trois notes sont presque toujours trouvés. Les accords de quatre notes sont le point difficile**, surtout pour `small`.

**Ce qui a reculé depuis les versions précédentes.** Avec la partition connue, `standard` repère moins de fausses notes jouées : 93,1 % au lieu de 95,9 %. En écoute libre, `small` donne plus de fausses alertes, 2,6 % au lieu de 1,2 %, et entend moins de fausses notes jouées, 93,9 % au lieu de 96,1 %. Ce qui a progressé est dans la [liste des versions](CHANGELOG.md#models) (en anglais).

- *Partition connue* : l'application dit quelles notes doivent venir. Le modèle en trouve alors davantage.
- *Deux mains* : une note ou un accord à la main gauche, une note à la main droite.
- *Fausses notes repérées* : une autre touche a été jouée, et le modèle l'a entendue. *Fausses alertes* : les bonnes touches ont été jouées, et le modèle a annoncé en plus une note que personne n'a jouée.

<details>
<summary>Les mêmes chiffres en texte, avec le nombre de fois où chacun a été joué</summary>

| | Écoute libre<br>`standard` | Écoute libre<br>`small` | Partition connue<br>`standard` | Partition connue<br>`small` |
|---|--:|--:|--:|--:|
| Une note | 99,5 %<br>5 739 sur 5 769 | 98,8 %<br>1 890 sur 1 913 | 99,8 %<br>5 760 sur 5 769 | 99,7 %<br>1 908 sur 1 913 |
| Accord de 2 notes | 99,4 %<br>615 sur 619 | 99,1 %<br>211 sur 213 | 100 %<br>619 sur 619 | 100 %<br>213 sur 213 |
| Accord de 3 notes | 97,2 %<br>950 sur 977 | 97,2 %<br>313 sur 322 | 99,0 %<br>967 sur 977 | 99,1 %<br>319 sur 322 |
| Accord de 4 notes | 64,5 %<br>399 sur 619 | 58,1 %<br>122 sur 210 | 85,3 %<br>528 sur 619 | 81,0 %<br>170 sur 210 |
| Deux mains | 87,7 %<br>1 042 sur 1 188 | 77,2 %<br>308 sur 399 | 92,9 %<br>1 104 sur 1 188 | 86,5 %<br>345 sur 399 |
| Tous les accords et deux mains | 88,3 %<br>3 006 sur 3 403 | 83,4 %<br>954 sur 1 144 | 94,6 %<br>3 218 sur 3 403 | 91,5 %<br>1 047 sur 1 144 |
| Fausses notes, repérées | 98,1 %<br>527 sur 537 | 93,9 %<br>168 sur 179 | 93,1 %<br>500 sur 537 | 90,5 %<br>162 sur 179 |
| Fausses alertes, le plus bas gagne | 1,3 %<br>116 sur 9 172 | 2,6 %<br>80 sur 3 057 | 0,2 %<br>14 sur 9 172 | 0,2 %<br>7 sur 3 057 |

</details>

Mesuré sur deux pianos que les modèles n'ont jamais entendus à l'entraînement, à travers des pièces et des micros simulés. `small` a été mesuré sur une scène sur trois ; sur ces mêmes scènes, `standard` trouve 99,4 % des notes seules et 89,2 % des accords et deux mains.

## Ce qu'il entend

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/bach-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/bach-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/bach-dark.svg">
  <img src="docs/images/bach-light.svg" width="1000" alt="Le son d'un prélude de Bach défile devant une aiguille pendant que les notes trouvées par le modèle descendent vers un clavier, dont les touches s'allument une à une.">
</picture></p>

**Une note après l'autre.** Les premières mesures du prélude en do majeur de Bach : 64 notes jouées, 64 trouvées, aucune inventée. [Voir la vidéo avec le son](docs/images/bach.mp4).

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/chopin-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/chopin-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/chopin-dark.svg">
  <img src="docs/images/chopin-light.svg" width="1000" alt="Les accords doux d'un prélude de Chopin descendent vers le clavier. Les notes pleines allument leur touche ; les notes en creux, que le modèle a manquées, ne l'allument pas.">
</picture></p>

**Des accords doux, tenus par la pédale.** Les premières mesures du prélude en mi mineur de Chopin : sur les 106 notes de la partition, 95 trouvées, aucune inventée. La version précédente en trouvait 97. Les notes en creux sont dans la partition, mais le modèle les a manquées. [Voir la vidéo avec le son](docs/images/chopin.mp4).

Dans les deux cas, c'est la sortie du modèle, aux instants qu'il a donnés. Il n'a pas appris sur ces deux morceaux, mais il a appris sur d'autres enregistrements des deux mêmes pianistes. Vous pouvez [refaire ces images](docs/animations) avec votre version du modèle.

### En combien de temps

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/delay-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/delay-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/delay-dark.svg">
  <img src="docs/images/delay-light.svg" width="1000" alt="Une note au ralenti : le son entre dans pianohear et la touche s'allume 0,11 seconde après l'attaque.">
</picture></p>

Une note du Bach, vingt fois ralentie. Sur de la vraie musique de piano (179 extraits), le délai habituel est de 0,09 s, dans de bons enregistrements comme à travers des micros simulés. Il est de 0,11 s dans le Bach, une note à la fois, comme dans les accords doux du Chopin ; dans ces deux morceaux, il n'atteint jamais 0,3 s. Votre micro et votre appareil ajoutent leur propre délai.

## Comparé à d'autres détecteurs

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/comparison-fr-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/comparison-fr-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-fr-dark.svg">
  <img src="docs/images/comparison-fr-light.svg" width="1000" alt="Scores F1, sur une échelle de 0 à 100. En direct, 0,25 seconde après chaque note : pianohear standard 90,4, pianohear small 88,1, ByteDance 86,3, Transkun 82,2, Basic Pitch 74,8. Enregistrement entier : Transkun 93,7, pianohear standard 92,4, pianohear small 90,0, ByteDance 88,0, Basic Pitch 78,3.">
</picture></p>

Le score F1 va de 0 à 100. Il baisse à chaque note manquée et à chaque note inventée. Les traits fins montrent l'intervalle où tombe le score 95 fois sur 100.

- **En direct, `standard` est devant ByteDance, Transkun et Basic Pitch** : 4,2 points de plus que ByteDance [3,0 ; 5,4]. **`small` vient ensuite** : il est devant Transkun et Basic Pitch, mais son avance de 1,8 point sur ByteDance [-0,1 ; 3,6] est encore trop faible pour trancher. L'essai en direct est petit : 21 extraits de 20 secondes, 3 884 notes. Si l'on ajoute des concerts de MAESTRO, `standard` garde 2,4 points d'avance [1,1 ; 3,7], et `small` est à égalité avec ByteDance.
- **À travers des pièces et des micros simulés**, `standard` et `small` sont tous deux devant les trois autres.
- **Sur un enregistrement entier, Transkun est meilleur** : 93,7 contre 92,4 pour `standard` ; `small` (90,0) est devant ByteDance (88,0). Transkun se sert de ce qui suit chaque note, que pianohear n'attend jamais. Pour transcrire des enregistrements terminés, choisissez Transkun.
- **Les trois autres ne sont pas faits pour le direct.** Toutes les 50 ms, nous leur avons donné seulement le son déjà passé. Leurs scores en direct sont donc un minimum, pas ce qu'ils atteindraient une fois adaptés.
- **Des détecteurs pensés pour le direct existent, et nous ne les avons pas mesurés** : [Mobile-AMT](https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0000036.pdf), [Onsets and Velocities](https://doi.org/10.48550/arXiv.2303.04485), les [modèles autorégressifs de Kwon, Jeong et Nam](https://doi.org/10.48550/arXiv.2404.06818) et le [modèle à faible latence de Hu et ses collègues](https://doi.org/10.48550/arXiv.2509.07586).

### Notes seules et accords, en direct

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/comparison-chords-fr-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/comparison-chords-fr-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-chords-fr-dark.svg">
  <img src="docs/images/comparison-chords-fr-light.svg" width="1000" alt="Notes seules et accords entiers trouvés en direct, en % de ceux qui sont joués. Le meilleur de chaque ligne est signalé. Son d'origine. Notes seules : pianohear standard 75 %, pianohear small 73 %, ByteDance 77 %, Transkun 69 %, Basic Pitch 60 % ; meilleur de la ligne : ByteDance. Accords de 2 notes : pianohear standard 84 %, pianohear small 82 %, ByteDance 84 %, Transkun 64 %, Basic Pitch 56 % ; meilleur de la ligne : pianohear standard. Accords de 3 notes : pianohear standard 81 %, pianohear small 72 %, ByteDance 75 %, Transkun 58 %, Basic Pitch 39 % ; meilleur de la ligne : pianohear standard. Accords de 4 et plus : pianohear standard 75 %, pianohear small 69 %, ByteDance 60 %, Transkun 49 %, Basic Pitch 23 % ; meilleur de la ligne : pianohear standard. Notes inventées (par minute, à éviter) : pianohear standard 31, pianohear small 44, ByteDance 69, Transkun 64, Basic Pitch 82 ; meilleur de la ligne : pianohear standard. Pièces et micros simulés. Notes seules : pianohear standard 72 %, pianohear small 69 %, ByteDance 63 %, Transkun 67 %, Basic Pitch 46 % ; meilleur de la ligne : pianohear standard. Accords de 2 notes : pianohear standard 82 %, pianohear small 78 %, ByteDance 67 %, Transkun 62 %, Basic Pitch 35 % ; meilleur de la ligne : pianohear standard. Accords de 3 notes : pianohear standard 75 %, pianohear small 67 %, ByteDance 50 %, Transkun 51 %, Basic Pitch 24 % ; meilleur de la ligne : pianohear standard. Accords de 4 et plus : pianohear standard 67 %, pianohear small 59 %, ByteDance 32 %, Transkun 44 %, Basic Pitch 11 % ; meilleur de la ligne : pianohear standard. Notes inventées (par minute, à éviter) : pianohear standard 35, pianohear small 47, ByteDance 89, Transkun 65, Basic Pitch 53 ; meilleur de la ligne : pianohear standard.">
</picture></p>

Le même essai en direct, avec les mêmes réglages. Des notes frappées à moins de 50 ms l'une de l'autre forment un accord, qui ne compte que si toutes ses notes sont trouvées.

- **Avec le son d'origine, `standard` et ByteDance sont proches.** ByteDance trouve un peu plus de notes seules. `standard` trouve plus de grands accords, mais cela dépend des réglages : si on permet à ByteDance plus de fausses notes, il en trouve autant, ou plus. Avec les réglages de l'image, il invente déjà plus de deux fois plus de notes que `standard`.
- **À travers des pièces et des micros simulés, `standard` est premier sur toutes les lignes**, avec ces réglages.
- **`small`** trouve moins de notes seules que ByteDance dans de bons enregistrements, à peu près autant d'accords de deux et trois notes, et plus de grands accords, ce qui dépend là aussi des réglages. À travers des micros simulés, il trouve plus que ByteDance sur toutes les lignes. Partout, il trouve plus que Basic Pitch.
- **Pourquoi moins que les 99,5 % plus haut ?** Ce sont des morceaux de concert, jusqu'à 14 frappes par seconde, et une note ne compte qu'à 50 ms près de son étiquette. Une étude très rapide de Liszt contient 245 des 1 049 notes seules, et aucun détecteur n'en trouve plus de 53. Sans elle, `standard` en trouve 93 % et ByteDance 95 %.

<details>
<summary>Le même tableau en texte, avec le nombre de fois où chacun a été joué</summary>

| | pianohear<br>`standard` | pianohear<br>`small` | ByteDance | Transkun | Basic Pitch |
|---|--:|--:|--:|--:|--:|
| **Son d'origine** | | | | | |
| Notes seules (1 049) | 75 % | 73 % | **77 %** | 69 % | 60 % |
| Accords de 2 notes (405) | **84 %** | 82 % ≈ | 84 % ≈ | 64 % | 56 % |
| Accords de 3 notes (227) | **81 %** | 72 % | 75 % ≈ | 58 % | 39 % |
| Accords de 4 et plus (300) | **75 %** | 69 % | 60 % | 49 % | 23 % |
| Notes inventées, par minute, à éviter | **31** | 44 | 69 | 64 | 82 |
| **Pièces et micros simulés** | | | | | |
| Notes seules (1 049) | **72 %** | 69 % | 63 % | 67 % | 46 % |
| Accords de 2 notes (405) | **82 %** | 78 % | 67 % | 62 % | 35 % |
| Accords de 3 notes (227) | **75 %** | 67 % ≈ | 50 % | 51 % | 24 % |
| Accords de 4 et plus (300) | **67 %** | 59 % | 32 % | 44 % | 11 % |
| Notes inventées, par minute, à éviter | **35** | 47 | 89 | 65 | 53 |

≈ trop proche du meilleur pour trancher. Intervalles et autres réglages : [How the comparison was made](docs/comparison.md#notes-alone-and-chords) (en anglais).

</details>

### Précision, taille et vitesse

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/images/comparison-table-fr-narrow-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/images/comparison-table-fr-narrow-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/comparison-table-fr-dark.svg">
  <img src="docs/images/comparison-table-fr-light.svg" width="1000" alt="Le meilleur de chaque ligne est signalé. En direct (score F1) : pianohear standard 90,4, pianohear small 88,1, ByteDance 86,3, Transkun 82,2, Basic Pitch 74,8 ; meilleur de la ligne : pianohear standard. En direct (pièces et micros simulés) : pianohear standard 88,6, pianohear small 86,0, ByteDance 76,7, Transkun 81,1, Basic Pitch 65,3 ; meilleur de la ligne : pianohear standard. Enregistrement entier (score F1) : pianohear standard 92,4, pianohear small 90,0, ByteDance 88,0, Transkun 93,7, Basic Pitch 78,3 ; meilleur de la ligne : Transkun. Enregistrement entier (pièces et micros simulés) : pianohear standard 90,2, pianohear small 86,8, ByteDance 77,5, Transkun 92,8, Basic Pitch 65,3 ; meilleur de la ligne : Transkun. Poids (en Mo, le plus petit gagne) : pianohear standard 1,1, pianohear small 0,13, ByteDance 81, Transkun 54, Basic Pitch 0,07 ; meilleur de la ligne : Basic Pitch. Temps de calcul (secondes, pour 1 s de son) : pianohear standard 0,10, pianohear small 0,04, ByteDance 0,8, Transkun 1,5, Basic Pitch 0,04 ; meilleur de la ligne : Basic Pitch. Dans un navigateur (tel que publié) : pianohear standard oui, pianohear small oui, ByteDance non, Transkun non, Basic Pitch oui ; meilleur de la ligne : pianohear standard et pianohear small et Basic Pitch.">
</picture></p>

<details>
<summary>Le même tableau en texte, avec deux lignes de plus</summary>

| | pianohear<br>`standard` | pianohear<br>`small` | [ByteDance](https://github.com/bytedance/piano_transcription) | [Transkun](https://github.com/Yujia-Yan/Transkun) | [Basic Pitch](https://github.com/spotify/basic-pitch) |
|---|--:|--:|--:|--:|--:|
| En direct | **90,4** | 88,1 | 86,3 | 82,2 | 74,8 |
| En direct, pièces et micros simulés | **88,6** | 86,0 | 76,7 | 81,1 | 65,3 |
| Enregistrement entier | 92,4 | 90,0 | 88,0 | **93,7** | 78,3 |
| Entier, pièces et micros simulés | 90,2 | 86,8 | 77,5 | **92,8** | 65,3 |
| Poids, en Mo | 1,1 | 0,13 | 81 | 54 | **0,07** |
| Temps de calcul en secondes, pour 1 s de son | 0,10 | 0,04 | 0,8 | 1,5 | **0,04** |
| Travaille sur | le son déjà passé | le son déjà passé | 10 s à la fois | 16 s à la fois | 2 s à la fois |
| Tourne dans | **navigateur, Node, Python** | **navigateur, Node, Python** | Python | Python | **navigateur, Node, Python** |
| Instruments | piano | piano | piano | piano | **tous** |

</details>

C'est notre propre mesure, sur un seul piano droit (la collection MAPS). Les enregistrements de concert de MAESTRO sont écartés : les trois autres ont appris dessus, en tout ou en partie. Les cinq seuils ont été réglés de la même façon, sur d'autres enregistrements ; avec les seuils livrés, qui laissent passer moins de fausses notes, `standard` obtient 90,2 en direct, comme la version précédente, et 92,2 sur un enregistrement entier, `small` 87,7 et 89,2. Les poids sont comptés seuls, 4 octets par nombre appris. Les temps de calcul sont arrondis : côte à côte, Basic Pitch est un peu plus rapide que `small`. [Méthode, liste des extraits et ce qui rend la comparaison imparfaite](docs/comparison.md) (en anglais).

## Installer

```sh
# navigateur et Node, sans dépendance
npm install github:SilenceKatharos/pianohear#v0.3.0

# Python 3.9 ou plus récent, avec numpy et onnxruntime
pip install git+https://github.com/SilenceKatharos/pianohear@v0.3.0
```

Les deux commandes ont besoin de git, et apportent les modèles avec le code. pianohear n'est ni sur npm ni sur PyPI : `npm install pianohear` et `pip install pianohear` ne marchent pas.

Dans une page sans étape de construction, importez-le depuis un CDN :

```html
<script type="module">
  import { createDetector } from 'https://cdn.jsdelivr.net/gh/SilenceKatharos/pianohear@v0.3.0/src/index.js';
</script>
```

Gardez la version dans l'adresse (`@v0.3.0`) : sans elle, une mise à jour changerait le code sous vos pieds.

Le paquet est fait de modules ES seulement : utilisez `import`, dans un fichier en `.mjs` ou dans un projet dont le `package.json` contient `"type": "module"`. Avec TypeScript, mettez `moduleResolution` à `bundler` ou `nodenext` : l'ancien `node` ne trouve pas les types.

## Utiliser

### Ce qui entre, ce qui sort

| Vous donnez | |
|---|---|
| `samples` | le son, un seul canal : un `Float32Array` en JavaScript, un tableau numpy de nombres à virgule en Python. Valeurs de -1 à 1, au niveau où elles ont été enregistrées |
| `sampleRate` | la fréquence en Hz, un nombre entier de 8 000 à 384 000. La conversion vers les 24 000 Hz du modèle est faite pour vous |

Avec `listen()`, le micro fournit les deux. En retour, vous recevez un objet par touche frappée :

| Vous recevez | |
|---|---|
| `midi` | la touche, de 21 (la plus grave) à 108 (la plus aiguë) ; 60 est le do du milieu |
| `name` | la même touche par son nom, comme `C4` ou `F#3` |
| `time` | l'instant de l'attaque, en secondes depuis le début du son |
| `confidence` | la certitude du modèle, de 0 à 1 |
| `expected` | `true` ou `false`, seulement [si vous avez donné la partition](#quand-vous-connaissez-la-partition) |

Un accord donne un objet par note. La durée et la force des notes ne sont pas données. Pour employer le réseau seul, sans cette bibliothèque, son entrée et sa sortie brutes sont décrites dans [The ONNX models](docs/onnx.md) (en anglais).

### Avec le micro, dans un navigateur

```js
const detector = await createDetector();
detector.on('note', ({ name }) => console.log(name));
await detector.listen();   // depuis un clic ou un toucher, en https:// ou sur localhost
detector.stop();
```

### Avec n'importe quel flux de son

```js
detector.push(samples, sampleRate);
```

`samples` est un `Float32Array` à un seul canal, en blocs de toute longueur et à toute fréquence usuelle. Les notes vont à vos fonctions d'écoute, et `push` rend aussi celles qu'il vient de reconnaître. Appelez `stop()` à la fin pour recevoir les dernières.

### Avec un enregistrement complet

```js
import { detect } from 'pianohear';

const notes = await detect(samples, sampleRate);
```

Dans un navigateur, pour lire un fichier choisi par quelqu'un, dans tout format que le navigateur sait jouer :

```js
const sound = await new AudioContext().decodeAudioData(await file.arrayBuffer());
const notes = await detect(sound.getChannelData(0), sound.sampleRate);
```

### En Python

```python
from pianohear import Detector, detect

notes = detect(samples, sample_rate)   # un enregistrement complet

detector = Detector()                  # ou un flux
for note in detector.push(block, sample_rate):
    print(f"{note.name} {note.time:.2f}")
```

`samples` est un tableau numpy à un seul canal, de -1 à 1. `push` rend les notes, et `stop()` les dernières.

### Quand vous connaissez la partition

Si votre application sait ce qui doit venir, dites-le. Le modèle trouve plus de notes, 102 au lieu de 95 dans le Chopin ci-dessus, et chacune indique si elle était attendue. Il se laisse aussi plus facilement convaincre : dans le Bach, il annonce alors deux notes attendues qui n'ont pas été rejouées.

```js
detector.expect([43, 59, 62, 67]);   // numéros midi
detector.expect(null);               // retour à l'écoute libre
```

<p><picture>
  <source media="(prefers-color-scheme: dark) and (prefers-reduced-motion: reduce)" srcset="docs/images/expect-dark-still.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/expect-light-still.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/expect-dark.svg">
  <img src="docs/images/expect-light.svg" width="1000" alt="Des anneaux marquent les notes attendues de quatre accords. Les notes entendues s'allument en orange, sauf au troisième accord : un F4 (fa) qui n'était pas attendu s'allume en bleu, et l'anneau de G4 (sol) reste vide.">
</picture></p>

Les anneaux sont les notes données à `expect`, les touches allumées ce que le modèle a entendu. Au troisième accord, le pianiste joue F4 (fa) au lieu de G4 (sol) : F4 arrive avec `expected: false`, et G4 n'est pas annoncé.

## Essayer

```sh
git clone https://github.com/SilenceKatharos/pianohear && cd pianohear
python3 -m http.server
```

Ouvrez <http://localhost:8000/examples/browser/>, appuyez sur Listen et jouez. Le dossier [examples](examples) contient aussi un script pour les fichiers WAV en [Node](examples/node/detect-file.js), qui marche depuis ce dossier, et en [Python](examples/python/detect_file.py), une fois la bibliothèque installée (`pip install .` depuis ce dossier).

## Ses résultats

[Ce que chaque modèle réussit](#ce-que-chaque-modèle-réussit) vient de deux pianos joués à travers des pièces et des micros simulés, avec des voix, des bruits et des chocs. En écoute libre, `standard` y trouve 97,0 % de toutes les touches frappées, et 1,2 % des notes qu'il annonce n'ont été jouées par personne, moins de 1 par minute. Les morceaux de concert sont plus difficiles : 89 % des notes dans de bons enregistrements, 82 % à travers des micros simulés, avec 14 et 16 notes par minute que personne n'a jouées. L'examen final, sur des enregistrements mis de côté depuis le début, vient ensuite.

<!-- exam:table-fr -->
| Examen final, partition connue | `standard 2.1.0` | `standard 2.0.0` |
|---|--:|--:|
| **Ensemble principal** |  |  |
| Notes seules trouvées | 99,0 % (10 299 sur 10 398) | 98,9 % (10 288 sur 10 398) |
| Accords et deux mains, toutes les notes trouvées | 96,3 % (5 772 sur 5 994) | 94,4 % (5 656 sur 5 994) |
| Fausses notes jouées et signalées | 87,7 % (1 087 sur 1 240) | 91,5 % (1 134 sur 1 240) |
| Étapes justes avec une fausse note signalée | 0,08 % (13 sur 16 392) | 0,26 % (42 sur 16 392) |
| Étapes avec une erreur, prises pour justes | 0,63 % (5 sur 790) | 0,63 % (5 sur 790) |
| Délai médian | 0,12 s | 0,12 s |
| **Appareils (téléphones, tablettes, micros médiocres, pianos désaccordés)** |  |  |
| Notes seules trouvées | 99,1 % (sur 14 846), pire famille 98,2 % | 99,0 % (sur 14 846), pire famille 98,3 % |
| Accords et deux mains, toutes les notes trouvées | 94,2 % (sur 9 241), pire famille 88,9 % (micro médiocre) | 91,9 % (sur 9 241), pire famille 81,3 % (micro médiocre) |
| Fausses notes jouées et signalées | 85,1 % (1 353 sur 1 589) | 88,5 % (1 406 sur 1 589) |
| Étapes justes avec une fausse note signalée | 0,07 % (18 sur 24 087) | 0,30 % (73 sur 24 087) |
| Étapes avec une erreur, prises pour justes | 0,93 % (10 sur 1 074) | 0,28 % (3 sur 1 074) |
| **Vraies vidéos d'un piano numérique** |  |  |
| Notes trouvées | 590 sur 590 | 588 sur 590 |
| Accords trouvés | 635 sur 636 | 633 sur 636 |

**Mieux que 2.0.0** : les accords complets, et les fausses notes signalées alors que le pianiste avait bien joué. **Moins bien** : le modèle repère moins de fausses notes jouées, 87,7 % au lieu de 91,5 %, et 85,1 % au lieu de 88,5 % sur les appareils, où il prend aussi plus souvent pour juste une étape avec une erreur, 0,93 % au lieu de 0,28 %.

Ces enregistrements ont été mis de côté depuis le début : aucun modèle n'a appris dessus, aucun réglage n'y a été choisi. Mais les résultats de 2.0.0 ont montré ce qu'il fallait travailler pour la version suivante : cet examen n'est donc plus aussi neutre que la première fois. Les chiffres passent par la logique de décision de l'application qui a d'abord employé le modèle. Elle calcule la même chose que cette bibliothèque et donne les mêmes comptes sur 424 autres scènes ; la demi-seconde de silence que la bibliothèque ajoute avant chaque son déplace seulement quelques notes de 0,02 s, et change une note dans deux de ces scènes. `small` n'a pas passé cet examen.
<!-- /exam -->

Après les accords de quatre notes, le plus difficile est le piano désaccordé. Les résultats par piano et par micro sont dans la [fiche du modèle](MODEL_CARD.md).

## Limites

- Il n'a pas encore été essayé sur un vrai téléphone ni une vraie tablette, seulement avec des micros et des pièces simulés.
- Il entend les attaques. Il ne dit ni combien de temps une note est tenue, ni avec quelle force elle est jouée.
- Dans un accord, la note du haut d'une octave est la plus souvent manquée : la note du bas contient déjà son timbre.
- Sur un piano loin du la 440 Hz (plus d'un tiers de demi-ton environ), une touche peut être prise pour sa voisine.
- Avec la partition connue, une fausse note sur huit est passée inaperçue à l'examen final, plus qu'avec la version précédente ([chiffres](#ses-résultats)). Si votre application doit relever chaque erreur, écoutez librement, ou [réglez vos propres seuils](docs/advanced.md) (en anglais).
- Les cloches, les horloges et les autres objets qui sonnent peuvent être entendus comme des notes, moins souvent qu'avant : 31 notes inventées dans 72 scènes de bruit continu, au lieu de 159. Un choc près du micro l'est parfois.
- Si un enregistrement commence alors que des cordes sonnent encore, leurs notes sont annoncées à l'instant 0.
- Il est fait pour un seul piano. Les autres instruments qui l'accompagnent seront entendus comme des notes.

## Bon à savoir

- **Ne traitez pas le son** avant de le donner : ni normalisation, ni réduction de bruit, ni gain automatique. `listen()` demande déjà un son brut au navigateur.
- **Navigateurs** : Chrome 92, Firefox 90, Safari 15.4, ou plus récents. Safari avant 16.4 est plus lent : il n'a pas WebAssembly SIMD.
- **Empaqueteurs** : Vite (construction) et webpack 5 copient d'eux-mêmes les fichiers du modèle. Le serveur de développement de Vite (essayé avec les versions 6 et 7) demande `optimizeDeps: { exclude: ['pianohear'] }` dans `vite.config.js` : sans cela, `createDetector()` échoue avec un message sur du JSON. esbuild ne les copie pas : voir [Another model](docs/advanced.md#another-model) (en anglais), qui vaut aussi pour tout autre outil.
- **Politique de sécurité** (CSP) : la page doit avoir `'wasm-unsafe-eval'` dans `script-src`, sinon `createDetector()` échoue. Depuis un CDN, son adresse doit aussi figurer dans `script-src` et `connect-src`. Avec une politique stricte (`'self'`), la construction de Vite met les petits fichiers, comme le worklet et `model.json`, en adresses `data:`, que la politique refuse : mettez `build.assetsInlineLimit: 0` (essayé avec Vite 6.4).
- **Firefox et `listen(stream)`** : Firefox refuse un flux dont la fréquence n'est pas celle de la carte son (essayé avec des flux faits dans la page, à 44,1 et 16 kHz). Le micro par défaut n'est pas touché quand il tourne à cette fréquence. Sinon, donnez le son à `push(samples, sampleRate)`, qui accepte toutes les fréquences.
- **Le silence n'est pas gratuit.** Le détecteur travaille tant qu'il écoute, musique ou non (environ 2 ms de calcul toutes les 20 ms pour `standard`, sur un PC). Quand plus personne ne joue (page cachée, aucune note depuis un moment), appelez `stop()` ; `listen()` repart.
- **Longs enregistrements** : `detect()` travaille bloc par bloc et sa mémoire ne grandit pas avec la durée du son, mais il occupe la page pendant qu'il travaille (environ 10 % de la durée du son, sur un PC). Dans une page, lancez-le dans un worker, ou donnez le son à `push()` par morceaux.
- **Audio suspendu** : si le navigateur suspend l'audio (un appel, un écran verrouillé sur iOS), le détecteur n'entend rien et ne dit rien. Appelez `stop()` puis `listen()` au retour de la page.

Pour aller plus loin (en anglais) : [probabilités brutes, vos propres décisions, accord du piano](docs/advanced.md) · [ONNX pour iOS, Android et le reste](docs/onnx.md) · [publier un nouveau modèle](docs/new-model.md)

## Crédits

Les modèles ont appris sur des enregistrements partagés par beaucoup de personnes, toutes citées dans [CREDITS.md](CREDITS.md) : gardez ce fichier avec eux.

Le Bach est joué par Kimiko Ishizaka, dans l'[Open Well-Tempered Clavier](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg) (CC0), et le Chopin par Jeannette Fang, pour [Musopen](https://archive.org/details/musopen-chopin-complete-works-flac) (CC0). Les accords sont faits des notes de [Piano FB](https://freepats.zenvoid.org/), par FreePats (CC0). Les lettres des images sont en [GFS Didot](https://fonts.google.com/specimen/GFS+Didot) et [Jost](https://fonts.google.com/specimen/Jost) (SIL Open Font License).

## Licence

[MIT](LICENSE).

Les modèles ont appris sur des enregistrements publiés sous CC0, CC BY ou Apache 2.0, ou dans le domaine public. Les versions d'avant `standard` 2.1.0 et `small` 2.0.0 avaient aussi appris sur une source dont la notice exclut l'usage commercial : voir [Earlier versions](CREDITS.md#earlier-versions) (en anglais).

Réalisé avec l'aide d'outils d'IA.
