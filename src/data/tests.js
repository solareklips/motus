export const MOBILITY_TESTS = [
  {
    id: "hip_flexors", illustration: "hip_flexors",
    name: "Hoftebøjere", icon: "🦵",
    question: "Tag et dybt knælende udfald. Kan du holde hoften lavt og ryggen oprejst uden at kompensere?",
    options: [
      { label: "Ja, nemt — ingen begrænsning", score: 5 },
      { label: "Næsten — let trækken i hoften", score: 3 },
      { label: "Svært — hoften trækker sig op og ryg kompenserer", score: 1 }
    ]
  },
  {
    id: "hamstrings", illustration: "hamstrings",
    name: "Baglår", icon: "🏃",
    question: "Stå med strakte knæ og forsøg at røre gulvet med fingerspidserne. Hvor langt når du?",
    options: [
      { label: "Håndfladerne flat mod gulvet", score: 5 },
      { label: "Fingerspidser rører gulvet", score: 3 },
      { label: "Kun til skinnebenet eller højere", score: 1 }
    ]
  },
  {
    id: "hip_rotators", illustration: "hip_rotators",
    name: "Hofte-rotation", icon: "🔄",
    question: "Sid i 90/90 position (begge knæ 90°, ét foran og ét til siden). Kan du holde positionen uden at vælte?",
    options: [
      { label: "Ja, sidder komfortabelt i positionen", score: 5 },
      { label: "Kan komme i positionen men det er stramt", score: 3 },
      { label: "Kan ikke sidde i positionen — falder til siden", score: 1 }
    ]
  },
  {
    id: "thoracic", illustration: "thoracic",
    name: "Øvre ryg (thorakal)", icon: "🔙",
    question: "Sid oprejst og rotér kun overkroppen — ikke hofterne — maksimalt til den ene side. Hvor langt kan du dreje?",
    options: [
      { label: "Over 60° — god rotation", score: 5 },
      { label: "30–60° — moderat rotation", score: 3 },
      { label: "Under 30° — meget begrænset", score: 1 }
    ]
  },
  {
    id: "shoulders", illustration: "shoulders",
    name: "Skuldre", icon: "💪",
    question: "Stå med ryggen mod væggen, løft armene strakt op og forsøg at røre væggen med hænderne. Kan du gøre det uden at ryggen buer?",
    options: [
      { label: "Ja, hænderne rører væggen, ryggen flad", score: 5 },
      { label: "Næsten — lidt bue i ryggen", score: 3 },
      { label: "Nej — armene kan ikke gå op uden ryg-kompensation", score: 1 }
    ]
  },
  {
    id: "ankles", illustration: "ankles",
    name: "Ankler", icon: "🦶",
    question: "Stå 10 cm fra en væg og forsøg at røre væggen med knæet uden at hæve hælen.",
    options: [
      { label: "Knæet rører væggen, hælen flad", score: 5 },
      { label: "Næsten — hælen vil gerne op", score: 3 },
      { label: "Nej — hælen løfter sig eller knæet rører ikke", score: 1 }
    ]
  },
  {
    id: "squat_mobility", illustration: "squat_mobility",
    name: "Dybt squat", icon: "🏋️",
    question: "Sæt dig i et fuldt squat med fødder skulder-bredde. Kan du holde hælene nede og brystet oppe?",
    options: [
      { label: "Ja — hæle nede, bryst op, komfortabelt", score: 5 },
      { label: "Delvist — hælene løftes lidt eller brystet falder", score: 3 },
      { label: "Nej — falder bagover eller meget begrænset", score: 1 }
    ]
  },
  {
    id: "lower_back", illustration: "lower_back",
    name: "Lænde & kerne", icon: "🌊",
    question: "Lig på ryggen og træk begge knæ til brystet. Kan du trykke lænden helt flad mod gulvet?",
    options: [
      { label: "Ja — lænden flad, intet gap", score: 5 },
      { label: "Næsten — lille gap", score: 3 },
      { label: "Nej — stort gap/spænding i lænden", score: 1 }
    ]
  }
];

