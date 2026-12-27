# Credits

pianohear learned from recordings that other people chose to share. The sounds themselves are not included, except those used by the tests (last section). For training they were cut, mixed and altered to imitate rooms and microphones.

Please keep this file with the models if you redistribute them: the CC BY licenses ask that these authors be credited.

This file is about `standard` 2.1.0 and `small` 2.0.0, which learned from the same data. What earlier versions learned from is [at the end](#earlier-versions).

## Pianos

| Work | Authors | License |
|---|---|---|
| [The Vienna 4x22 Piano Corpus](https://github.com/CPJKU/vienna4x22) | Werner Goebl; updates by the Institute of Computational Perception | CC BY 4.0 |
| [Dataset for Analysing Effects of Piano Pedalling Techniques](https://doi.org/10.5281/zenodo.3242149), the exercises only | Beici Liang | CC BY 4.0 |
| [RUBATO](https://doi.org/10.5281/zenodo.23472735), the recordings that its authors made on a player piano | Yannik Venohr, Leonie Schafferhans, Yiwei Ding, Simon Schwär, Christof Weiß | CC BY 3.0 |
| [The Well-Tempered Clavier, Book 1](https://archive.org/details/bach-well-tempered-clavier-book-1) and the [Goldberg Variations](https://archive.org/details/cassetteur-open-goldberg-v1) by J. S. Bach | played by Kimiko Ishizaka | CC0 1.0 |
| [The Complete Works of Frédéric Chopin](https://archive.org/details/musopen-chopin-complete-works-flac), for Musopen | played by Jeannette Fang, Luke Faulkner, Olga Gurevich, Xuan He, Aya Higuchi, Diana Hughes, Frank Levy, Edward Neeman, Paul Pitman, Luis Sarro, Christoph Zbinden | CC0 1.0 |
| Fourteen mazurkas by F. Chopin, [listed below](#the-fourteen-mazurkas) | played by Christoph Zbinden | CC BY 4.0 |
| [Prelude in E flat minor BWV 853](https://commons.wikimedia.org/wiki/File:Carlos_Gardels_-_01_-_Bach_-_Book_I_Prelude_and_Fugue_No_8_in_E_Flat_Minor_BWV_853_Prelude.ogg) by J. S. Bach | played by Carlos Gardels | CC0 1.0 |
| [October](https://archive.org/details/CaelaHarrisonOctober_Tchaikovsky_) by P. I. Tchaikovsky, and the [Invention no. 8](https://archive.org/details/CaelaHarrisonInventionNo8inF_Bach_) by J. S. Bach | played by Caela Harrison and by her daughter | CC BY 2.5 |
| [Some short preludes and fugues of Bach](https://archive.org/details/SomeShortPreludesAndFuguesOfBach) | played by Rafi Simcha | public domain, says the player |
| [Automatic Practice Logging](https://archive.org/details/Automatic_Practice_Logging) | played by R. Michael Winters | public domain, says the player |
| [Salamander Grand Piano V3](https://sfzinstruments.github.io/pianos/salamander) | Alexander Holm | CC BY 3.0 |
| [Headroom Piano](https://sfzinstruments.github.io/pianos/headroom_piano) | Bengt Nilsson | CC BY 4.0 |
| [NSynth](https://magenta.tensorflow.org/datasets/nsynth), keyboards | Magenta, Google | CC BY 4.0 |
| [VCSL](https://github.com/sgossner/VCSL): Knight, Yamaha, Kawai and Steinway pianos | Versilian Studios | CC0 1.0 |
| [Osiris Piano](https://shop.karoryfer.com/pages/free-samples) | Versilian Studios, Karoryfer Lecolds | CC0 1.0 |
| [Meta Piano](https://github.com/facebookincubator/Meta-open-sound), an upright | Meta Platforms | CC0 1.0 |

Most of these recordings of concert pieces came without the list of the notes played. We made it ourselves, by laying the score along the sound with the help of `standard` 2.0.0.

## Scores

| Work | Authors | License |
|---|---|---|
| [PDMX](https://doi.org/10.5281/zenodo.14648209), a collection of public domain scores in MusicXML | Phillip Long, Zachary Novack, Taylor Berg-Kirkpatrick, Julian McAuley | CC BY 4.0 for the collection; each score used is marked CC0 or public domain, except the next line |
| 45 first editions of Chopin, in that same collection | [Fryderyk Chopin Institute](https://nifc.pl/) | CC BY 4.0 |
| 24 scores of [Mutopia](https://www.mutopiaproject.org/) | the volunteers of the project | public domain (22) and CC BY 3.0 (2, the mazurkas op. 6 no. 1 and op. 33 no. 1) |

The networks learned from 1,030 scores of PDMX (732 marked CC0, 298 public domain), played by the sampled pianos above with changes of speed, loudness and pedal. The marks on each score come from the people who shared it. The other scores only served to find which notes the pianists play in the recordings. The two pieces shown in the README are not among them.

## Voices, noises, rooms and microphones

| Work | Authors | License |
|---|---|---|
| [FSDKaggle2018](https://doi.org/10.5281/zenodo.2552860), 1543 sounds | Eduardo Fonseca, Xavier Favory, Jordi Pons, Frederic Font, Manoj Plakal, Daniel P. W. Ellis, Xavier Serra, and the Freesound authors, named with the title of each recording in [docs/noise-credits.txt](docs/noise-credits.txt) | Per sound, as read on its page in December 2026: CC BY 3.0 (469), CC BY 4.0 (420), CC0 (654, of which 648 are counted there without being listed) |
| [LibriSpeech](https://www.openslr.org/12/) | Vassil Panayotov, Guoguo Chen, Daniel Povey, Sanjeev Khudanpur | CC BY 4.0 |
| [Multilingual LibriSpeech](https://www.openslr.org/94/), French | Facebook AI Research | CC BY 4.0 |
| [POLIPHONE](https://doi.org/10.5281/zenodo.13903412), measured phone microphones | Davide Salvi, Daniele Ugo Leonzio, Antonio Giganti, Claudio Eutizi, Sara Mandelli, Paolo Bestagini, Stefano Tubaro | CC BY 4.0 |
| [Room Impulse Response and Noise Database](https://www.openslr.org/28/), simulated rooms only | OpenSLR 28 | Apache 2.0 |

Bells, clocks, ringtones and held sounds made by our own programs were added to these noises.

Licenses: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0).

### The fourteen mazurkas

Played by Christoph Zbinden, on Wikimedia Commons, CC BY 4.0: [op. 6 no. 3](https://commons.wikimedia.org/wiki/File:IMSLP365198-PMLP02286-Mazurka_E-Dur_Op_6_Nr_3.ogg), [op. 7 no. 4](https://commons.wikimedia.org/wiki/File:IMSLP365203-PMLP02289-Mazurka_As-Dur_Op_7_Nr_4.ogg), [op. 7 in C major](https://commons.wikimedia.org/wiki/File:IMSLP365204-PMLP02289-Mazurka_C-Dur_Op.ogg), [op. 30 no. 1](https://commons.wikimedia.org/wiki/File:IMSLP365256-PMLP02283-Mazurka_c-moll_Op_30_Nr_1.ogg), [op. 33 no. 1](https://commons.wikimedia.org/wiki/File:IMSLP365260-PMLP02284-Mazurka_gis-moll_Op_33_Nr_1.ogg), [op. 33 no. 3](https://commons.wikimedia.org/wiki/File:IMSLP365262-PMLP02284-Mazurka_C-Dur_Op_33_Nr_3.ogg), [op. 41 no. 2](https://commons.wikimedia.org/wiki/File:IMSLP365265-PMLP02285-Mazurka_H-Dur_Op_41_Nr_2.ogg), [op. 41 no. 3](https://commons.wikimedia.org/wiki/File:IMSLP365266-PMLP02285-Mazurka_As-Dur_Op_41_Nr_3.ogg), [op. 56 no. 2](https://commons.wikimedia.org/wiki/File:IMSLP365272-PMLP02278-Mazurka_C-Dur_Op_56_Nr_2.ogg), [op. 63 no. 2](https://commons.wikimedia.org/wiki/File:IMSLP365278-PMLP02280-Mazurka_f-moll_Op_63_Nr_2.ogg), [op. 67 no. 1](https://commons.wikimedia.org/wiki/File:IMSLP365280-PMLP02287-Mazurka_G-Dur_Op_67_Nr_1.ogg), [op. 67 no. 3](https://commons.wikimedia.org/wiki/File:IMSLP365282-PMLP02287-Mazurka_C-Dur_Op_67_Nr_3.ogg), [op. 68 no. 1](https://commons.wikimedia.org/wiki/File:IMSLP365284-PMLP02288-Mazurka_C-Dur_Op_68_Nr_1.ogg), [op. 68 no. 3](https://commons.wikimedia.org/wiki/File:IMSLP365286-PMLP02288-Mazurka_F-Dur_Op_68_Nr_3.ogg).

## Earlier versions

`standard` 1.0.0 and 2.0.0 and `small` 1.0.0 (library 0.2.0) learned from two sources that the present models left out. Both present models were trained again from the start.

- [KRAISLER](https://doi.org/10.5281/zenodo.21082251), piano parts of piano and violin duets, by Hyemi Kim, Jiyun Park, Sein Lee, Taegyun Kwon, Sunjae Won and Juhan Nam. It is published under CC BY 4.0, but its notice adds: “It is provided primarily for research purposes and may not be used for commercial purposes.” For a commercial use of these earlier versions, ask its authors; their address is on that page. One trace remains: `standard` 2.0.0, which had learned from KRAISLER, helped to place in time the notes of the concert pieces listed above.
- Freesound sound 264833 ("Dog Barking.wav" by 18hiltc). FSDKaggle2018 published it as CC BY, and a Creative Commons license once granted is not withdrawn, but its page now shows CC BY-NC 4.0. The present models leave it out, with three other sounds whose pages no longer exist (14642, 238675 and 238676).

This note states facts; it is not legal advice.

## Sounds and lettering in this repository

The files in `test/sounds` are made from [Piano FB](https://freepats.zenvoid.org/), recorded by Piotr Barcz and assembled by FreePats (CC0 1.0). The models never trained on this piano.

The demonstrations in `docs/animations` use two recordings, both CC0 1.0: the Prelude in C major by J. S. Bach played by Kimiko Ishizaka ([Open Well-Tempered Clavier](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg)) and the Prelude in E minor by F. Chopin played by Jeannette Fang for Musopen ([Complete Works](https://archive.org/details/musopen-chopin-complete-works-flac)). `docs/animations/glyphs.json` contains, and the pictures use, the outlines of [Jost](https://fonts.google.com/specimen/Jost) and [GFS Didot](https://fonts.google.com/specimen/GFS+Didot) (SIL Open Font License 1.1, copied with their copyright notices in [docs/animations/OFL.txt](docs/animations/OFL.txt)).
