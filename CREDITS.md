# Credits

pianohear learned from recordings that other people chose to share. The sounds themselves are not included, except those used by the tests (last section). For training they were cut, mixed and altered to imitate rooms and microphones.

Please keep this file with the models if you redistribute them: the CC BY licenses ask that these authors be credited.

## Pianos

| Work | Authors | License |
|---|---|---|
| [KRAISLER](https://doi.org/10.5281/zenodo.21082251), piano parts of piano and violin duets | Hyemi Kim, Jiyun Park, Sein Lee, Taegyun Kwon, Sunjae Won, Juhan Nam | CC BY 4.0<!-- kraisler -->, with a restriction in its notice: see [below](#the-notice-of-kraisler)<!-- /kraisler --> |
| [The Vienna 4x22 Piano Corpus](https://github.com/CPJKU/vienna4x22) | Werner Goebl; updates by the Institute of Computational Perception | CC BY 4.0 |
| [Dataset for Analysing Effects of Piano Pedalling Techniques](https://doi.org/10.5281/zenodo.3242149) | Beici Liang | CC BY 4.0 |
| [Salamander Grand Piano V3](https://sfzinstruments.github.io/pianos/salamander) | Alexander Holm | CC BY 3.0 |
| [Headroom Piano](https://sfzinstruments.github.io/pianos/headroom_piano) | Bengt Nilsson | CC BY 4.0 |
| [NSynth](https://magenta.tensorflow.org/datasets/nsynth), keyboards | Magenta, Google | CC BY 4.0 |
| [VCSL](https://github.com/sgossner/VCSL): Knight, Yamaha, Kawai and Steinway pianos | Versilian Studios | CC0 1.0 |
| [Osiris Piano](https://shop.karoryfer.com/pages/free-samples) | Versilian Studios, Karoryfer Lecolds | CC0 1.0 |
| [Meta Piano](https://github.com/facebookincubator/Meta-open-sound), an upright; `standard` only | Meta Platforms | CC0 1.0 |

## Scores

| Work | Authors | License |
|---|---|---|
| [PDMX](https://doi.org/10.5281/zenodo.14648209), a collection of public domain scores in MusicXML; `standard` only | Phillip Long, Zachary Novack, Taylor Berg-Kirkpatrick, Julian McAuley | CC BY 4.0 for the collection; each score used is marked CC0 or public domain |

The network learned from 1,035 of these scores, played by the sampled pianos above with changes of speed, loudness and pedal. The marks on each score come from the people who shared it. The two pieces shown in the README are not among them.

## Voices, noises, rooms and microphones

| Work | Authors | License |
|---|---|---|
| [FSDKaggle2018](https://doi.org/10.5281/zenodo.2552860), 1547 sounds | Eduardo Fonseca, Xavier Favory, Jordi Pons, Frederic Font, Manoj Plakal, Daniel P. W. Ellis, Xavier Serra, and the Freesound authors, named with the title of each recording in [docs/noise-credits.txt](docs/noise-credits.txt) | Per sound, as read on its page in December 2026: CC BY 3.0 (469), CC BY 4.0 (420), CC0 (654, of which 648 are counted there without being listed); one sound is CC BY-NC 4.0 (a non-commercial license, flagged in that file); 3 pages no longer exist |
| [LibriSpeech](https://www.openslr.org/12/) | Vassil Panayotov, Guoguo Chen, Daniel Povey, Sanjeev Khudanpur | CC BY 4.0 |
| [Multilingual LibriSpeech](https://www.openslr.org/94/), French | Facebook AI Research | CC BY 4.0 |
| [POLIPHONE](https://doi.org/10.5281/zenodo.13903412), measured phone microphones | Davide Salvi, Daniele Ugo Leonzio, Antonio Giganti, Claudio Eutizi, Sara Mandelli, Paolo Bestagini, Stefano Tubaro | CC BY 4.0 |
| [Room Impulse Response and Noise Database](https://www.openslr.org/28/), simulated rooms only | OpenSLR 28 | Apache 2.0 |

Licenses: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).

<!-- kraisler -->
## The notice of KRAISLER

[KRAISLER](https://doi.org/10.5281/zenodo.21082251) is published under CC BY 4.0. Its notice adds: “It is provided primarily for research purposes and may not be used for commercial purposes.” `standard` and `small` both learned from it. For a commercial use of the models, ask its authors; their address is on that page.
<!-- /kraisler -->

## A Freesound sound whose license changed

FSDKaggle2018 published Freesound sound 264833 ("Dog Barking.wav" by 18hiltc) as CC BY, and a Creative Commons license once granted is not withdrawn. Its page now shows CC BY-NC 4.0. `small` 1.0.0 and `standard` 1.0.0 learned with it. The last stages of the training of `standard` 2.0.0 leave it out, but they started from the weights of the earlier versions, which had heard it. This note states facts; it is not legal advice.

## Sounds and lettering in this repository

The files in `test/sounds` are made from [Piano FB](https://freepats.zenvoid.org/), recorded by Piotr Barcz and assembled by FreePats (CC0 1.0). The models never trained on this piano.

The demonstrations in `docs/animations` use two recordings, both CC0 1.0: the Prelude in C major by J. S. Bach played by Kimiko Ishizaka ([Open Well-Tempered Clavier](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg)) and the Prelude in E minor by F. Chopin played by Jeannette Fang for Musopen ([Complete Works](https://archive.org/details/musopen-chopin-complete-works-flac)). `docs/animations/glyphs.json` contains, and the pictures use, the outlines of [Jost](https://fonts.google.com/specimen/Jost) and [GFS Didot](https://fonts.google.com/specimen/GFS+Didot) (SIL Open Font License 1.1, copied with their copyright notices in [docs/animations/OFL.txt](docs/animations/OFL.txt)).
