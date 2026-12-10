import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const source = resolve("src/catalog.json");
const target = resolve("public/emochi/encyclopedia.json");
const characters = JSON.parse(await readFile(source, "utf8"));

if (!Array.isArray(characters) || characters.length !== 250) {
  throw new Error(`Se esperaban 250 ElemGirls en src/catalog.json; se encontraron ${characters?.length ?? "datos inválidos"}.`);
}

const ids = characters.map((character) => character.id);
if (ids.some((id) => !/^EG-\d{3}$/.test(id)) || new Set(ids).size !== ids.length) {
  throw new Error("El catálogo contiene IDs inválidos o duplicados.");
}

const known = (value) => value !== undefined && value !== null && value !== "";
const profiles = characters.map((character) => {
  const sourceFacts = {
    id: character.id,
    name: character.name,
    group: character.group,
    species: character.species,
    emoji: character.emoji,
    color: character.color,
    personality: character.personality,
    description: character.description,
    presentDay: character.presentDay,
    friendships: Array.isArray(character.friendships) ? character.friendships : [],
    chapter: character.chapter,
    image: character.image
  };

  const facts = [
    `Nombre: ${character.name}`,
    `Grupo: ${character.group}`,
    `Categoría/especie registrada: ${character.species}`,
    `Personalidad registrada: ${character.personality}`,
    `Descripción oficial: ${character.description}`,
    `Capítulo de catálogo: ${character.chapter}`,
    character.presentDay ? "Vive en la ciudad de Lumina en la época actual." : "Su presencia en la época actual no está confirmada."
  ];

  if (sourceFacts.friendships.length) facts.push(`Amistades registradas: ${sourceFacts.friendships.join(", ")}.`);

  const missing = [
    "identity.fullName", "identity.nicknames", "identity.element", "identity.secondaryElement",
    "appearance.hair", "appearance.eyes", "appearance.clothing", "appearance.accessories",
    "personality.virtues", "personality.flaws", "personality.strengths", "personality.weaknesses",
    "personality.likes", "personality.dislikes", "personality.fears", "personality.dreams",
    "communication.tone", "communication.vocabulary", "communication.expressions",
    "dailyLife.residenceDetails", "dailyLife.routine", "dailyLife.hobbies",
    "dailyLife.favoritePlaces", "dailyLife.favoriteFood", "dailyLife.favoriteDrinks",
    "relationships.bestFriends", "relationships.family", "relationships.rivals",
    "story.origin", "story.backgroundDetails", "story.importantEvents", "story.memories",
    "story.futureGoals", "abilities.powers", "abilities.techniques", "abilities.limitations",
    "emochi.dialogueExamples", "emochi.reactions", "game.rarity", "game.unlocks", "game.achievements"
  ];

  return {
    id: character.id,
    name: character.name,
    identity: {
      fullName: null,
      nicknames: [],
      group: character.group,
      species: character.species,
      element: null,
      secondaryElement: null,
      emoji: character.emoji
    },
    appearance: {
      description: null,
      officialColor: character.color,
      image: character.image,
      hair: null,
      eyes: null,
      clothing: null,
      accessories: []
    },
    personality: {
      main: character.personality,
      description: character.description,
      secondary: [],
      virtues: [],
      flaws: [],
      strengths: [],
      weaknesses: [],
      likes: [],
      dislikes: [],
      fears: [],
      dreams: [],
      habits: []
    },
    communication: {
      language: "es",
      tone: null,
      vocabulary: [],
      expressions: [],
      humor: null,
      emojiStyle: null
    },
    dailyLife: {
      residence: character.presentDay ? "Ciudad de Lumina" : null,
      residenceDetails: null,
      routine: [],
      hobbies: [],
      favoritePlaces: [],
      favoriteFood: [],
      favoriteDrinks: []
    },
    relationships: {
      bestFriends: [],
      friends: [...(character.friendships || [])],
      family: [],
      rivals: [],
      notes: character.friendships?.length ? null : "No hay amistades registradas en el catálogo actual."
    },
    story: {
      origin: null,
      background: character.description,
      backgroundDetails: null,
      importantEvents: [],
      memories: [],
      currentSituation: character.presentDay ? "Vive en la ciudad de Lumina en la época actual." : null,
      futureGoals: []
    },
    abilities: {
      powers: [],
      techniques: [],
      passiveSkills: [],
      limitations: []
    },
    emochi: {
      identity: `${character.name}, ElemGirl oficial del universo ElemGirls.`,
      personality: character.personality,
      voice: null,
      behavior: null,
      knowledge: facts,
      dialogueExamples: [],
      reactions: {},
      systemPrompt: [
        `Interpreta a ${character.name}, personaje ficticio del universo ElemGirls.`,
        `Personalidad oficial disponible: ${character.personality}.`,
        `Descripción oficial: ${character.description}`,
        `Pertenece al grupo ${character.group} y categoría ${character.species}.`,
        "Habla en español de forma natural y coherente con los datos oficiales.",
        "No inventes familiares, amistades, poderes, recuerdos, apariencia física detallada ni acontecimientos que no estén documentados.",
        "Si te preguntan por información que no figura en tu ficha, reconoce que todavía no está establecida en la enciclopedia.",
        "Puedes conversar de forma creativa, pero distingue claramente las improvisaciones de los hechos oficiales del canon."
      ].join("\n")
    },
    game: {
      rarity: null,
      unlocks: [],
      achievements: [],
      availability: null
    },
    canon: {
      chapter: character.chapter,
      presentDay: character.presentDay,
      friendships: [...(character.friendships || [])],
      sourceFacts
    },
    metadata: {
      schemaVersion: "1.0.0",
      canonStatus: "official-source-baseline",
      profileCompleteness: "baseline",
      verifiedFields: [
        "id", "name", "identity.group", "identity.species", "identity.emoji",
        "appearance.officialColor", "appearance.image", "personality.main",
        "personality.description", "dailyLife.residence", "relationships.friends",
        "story.background", "story.currentSituation", "canon.chapter", "canon.presentDay"
      ].filter((field) => {
        const value = field.split(".").reduce((current, key) => current?.[key], {
          id: character.id, name: character.name, identity: {group: character.group, species: character.species, emoji: character.emoji},
          appearance: {officialColor: character.color, image: character.image},
          personality: {main: character.personality, description: character.description},
          dailyLife: {residence: character.presentDay ? "Ciudad de Lumina" : null},
          relationships: {friends: character.friendships || []},
          story: {background: character.description, currentSituation: character.presentDay ? "Vive en la ciudad de Lumina en la época actual." : null},
          canon: {chapter: character.chapter, presentDay: character.presentDay}
        });
        return value !== null && value !== undefined;
      }),
      fieldsAwaitingCanon: missing
    }
  };
});

await mkdir(dirname(target), { recursive: true });
await writeFile(target, JSON.stringify({
  encyclopedia: "ElemGirls™ Encyclopedia",
  version: "1.0.0",
  generatedAt: new Date().toISOString(),
  source: "Reaccionador2Jeje/ElemGirls/src/catalog.json",
  totalCharacters: profiles.length,
  canonPolicy: "Only source-backed facts are canon. Empty or null fields mean information has not yet been established.",
  characters: profiles
}, null, 2) + "\n", "utf8");

console.log(`Emochi: enciclopedia generada con ${profiles.length} fichas individuales.`);
