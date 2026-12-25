import { MOBILITY_TESTS } from "./tests.js";

// Faste tips til hvert af testens 8 områder. Appen viser tips for dine to svageste områder
// og skifter mellem tipsene fra dag til dag.

export const TIPS = {
  hip_flexors: [
    "Rejs dig og gå lidt rundt hver time, hvis du sidder meget. Hoftebøjerne bliver korte af at sidde.",
    "I udfaldsstrækket: klem balden på det bageste ben, og skub hoften let frem. Så strækkes hoften i stedet for, at lænden buer.",
    "Pust ud, mens du sænker hoften lidt mere i strækket. Dybe, rolige åndedrag hjælper musklen med at give slip.",
  ],
  hamstrings: [
    "Bøj i hoften og ikke i ryggen, når du folder fremad. Hold ryggen lang, og lad brystet gå frem først.",
    "Bøj knæene lidt, hvis det trækker bag knæet. Du strækker stadig baglåret.",
    "Stræk gerne efter en gåtur eller en træning. Varme muskler giver ofte mere bevægelighed.",
  ],
  hip_rotators: [
    "Sid på gulvet i stedet for stolen i ti minutter om dagen, fx foran tv'et, og skift stilling undervejs.",
    "Pres ikke knæet ned med hånden. Lad vægten og vejrtrækningen gøre arbejdet.",
    "Hold øvelser som 90/90 og pigeon i 1-2 minutter pr. side. Hofterne reagerer langsomt, så tålmodighed betaler sig.",
  ],
  thoracic: [
    "Ræk armene op og drej overkroppen, mens du sidder ved skrivebordet. Lidt bevægelse i den øvre ryg hver time gør en forskel.",
    "Roter fra brystet og ikke fra lænden. Hold hofterne stille, så det er den øvre ryg, der bevæger sig.",
    "En foam roller under den øvre ryg med armene ud til siden åbner brystet og gør det lettere at løfte armene over hovedet.",
  ],
  shoulders: [
    "Hold skuldrene nede og væk fra ørerne, når du løfter armene. Så bruger du skulderen og ikke nakken.",
    "Træk skulderbladene let sammen og nedad, før du går over hovedet. Det giver mere plads i skulderen.",
    "Stræk også brystet og siderne af ryggen. Stramme muskler dér begrænser, hvor højt du kan løfte armene.",
  ],
  ankles: [
    "Stå ved en væg, og skub knæet frem over tæerne med hælen i gulvet. Lidt hver dag ændrer meget over få uger.",
    "Gå gerne barfodet hjemme. Fødderne og anklerne får mere bevægelse end i stive sko.",
    "Stræk både med strakt og bøjet knæ. De to stræk rammer forskellige dele af læggen.",
  ],
  squat_mobility: [
    "Sid i dyb squat i et par minutter om dagen, fx mens du venter på kaffen. Brug en støtte, hvis det er svært.",
    "Spred tæerne lidt ud, og pres knæene ud med albuerne. Så får hofterne mere plads.",
    "Løft hælene op på en lille bog eller skive, hvis anklerne er stramme. Det er en god start.",
  ],
  lower_back: [
    "Lænden er ofte stiv, fordi hofterne og brystryggen ikke bevæger sig nok. Arbejd også med dem.",
    "Lav små, rolige bevægelser i vejrtrækningens rytme frem for store og hurtige bevægelser i lænden.",
    "Hvis det gør ondt, så stop. Smerte er ikke det samme som at strække, og vedvarende smerter bør undersøges af en behandler.",
  ],
};

const GENERAL = [
  "Du ligger godt i alle områder. Fortsæt med korte sessioner, hellere ofte end langt.",
  "Prøv at holde strækkene lidt længere, eller vælg øvelser du ikke plejer, for at udfordre dig selv.",
  "Tag testen igen om en måned, og se, om du holder niveauet.",
];

// Vælger tips til de (op til) to svageste områder. dayNumber gør, at tipsene skifter fra dag til dag.
export function pickTips(scores, dayNumber) {
  if (!scores) return [];
  const ranked = Object.entries(scores).sort((a, b) => a[1] - b[1]);
  const weak = ranked.filter(([, v]) => v <= 3).slice(0, 2);
  if (!weak.length) return [{ area: null, name: "Vedligehold", tip: GENERAL[dayNumber % GENERAL.length] }];
  return weak.map(([key], i) => {
    const list = TIPS[key] || [];
    const t = MOBILITY_TESTS.find((x) => x.id === key);
    return { area: key, name: t ? t.name : key, tip: list.length ? list[(dayNumber + i) % list.length] : "" };
  }).filter((x) => x.tip);
}
