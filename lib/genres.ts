export interface GenreMeta {
  name: string;
  slug: string;
  tag: string;
  description: string;
  featured?: boolean;
  scope?: "all" | "cinema" | "anime";
  href: string;
}

export const ALL_GENRES: GenreMeta[] = [
  // Core & Featured Categories (Cross-Media)
  { name: "Action", slug: "Action", tag: "Action", description: "High-octane fights, dynamic martial arts, stunts, and epic battles.", featured: true, scope: "all", href: "/search?genre=Action" },
  { name: "Fantasy", slug: "Fantasy", tag: "Fantasy", description: "Mythical lands, swords, magic spells, and legendary creatures.", featured: true, scope: "all", href: "/search?genre=Fantasy" },
  { name: "Drama", slug: "Drama", tag: "Emotional", description: "Emotionally charged plots, deep relationships, and heartfelt struggles.", featured: true, scope: "all", href: "/search?genre=Drama" },
  { name: "Slice of Life", slug: "Slice of Life", tag: "Daily Life", description: "Comforting day-to-day moments, relaxing friendships, and warmth.", featured: true, scope: "anime", href: "/search?genre=Slice+of+Life" },
  { name: "Adventure", slug: "Adventure", tag: "Exploration", description: "Epic journeys, wilderness exploration, and grand quests.", featured: true, scope: "all", href: "/search?genre=Adventure" },
  { name: "Comedy", slug: "Comedy", tag: "Humor", description: "Laugh-out-loud humor, hilarious parodies, sitcoms, and fun antics.", featured: true, scope: "all", href: "/search?genre=Comedy" },
  { name: "Romance", slug: "Romance", tag: "Love", description: "Love stories, romantic chemistry, courtship, and emotional warmth.", featured: true, scope: "all", href: "/search?genre=Romance" },
  { name: "Sci-Fi", slug: "Sci-Fi", tag: "Science Fiction", description: "Futuristic technology, space travel, AI, and scientific discoveries.", featured: true, scope: "all", href: "/search?genre=Sci-Fi" },
  { name: "Documentary", slug: "Documentary", tag: "Non-Fiction", description: "Real-world investigations, nature expeditions, profiles, and history.", featured: true, scope: "cinema", href: "/search?genre=Documentary" },
  { name: "Isekai", slug: "Isekai", tag: "Other World", description: "Transported or reincarnated into an alternate fantasy realm.", featured: true, scope: "anime", href: "/isekai" },
  { name: "Donghua", slug: "Donghua", tag: "Chinese Anime", description: "Chinese 3D and 2D animation, cultivation sagas, and martial arts.", featured: true, scope: "anime", href: "/donghua" },

  // Movies & TV Series Genres (Beyond Anime)
  { name: "Animation", slug: "Animation", tag: "Animated Cinema", description: "Feature animated films and adult/family animated series from global studios.", scope: "cinema", href: "/search?genre=Animation" },
  { name: "Anthology", slug: "Anthology", tag: "Episodic Stories", description: "Self-contained episodes exploring a new story, cast, or twist each chapter.", scope: "cinema", href: "/search?type=series&genre=Anthology" },
  { name: "Biography", slug: "Biography", tag: "True Story", description: "Dramatized true stories of historical icons, artists, leaders, and pioneers.", scope: "cinema", href: "/search?genre=Biography" },
  { name: "Disaster", slug: "Disaster", tag: "Catastrophe", description: "High-stakes survival against natural disasters, pandemics, and collapses.", scope: "cinema", href: "/search?type=movies&genre=Disaster" },
  { name: "Espionage", slug: "Espionage", tag: "Spy & Intel", description: "Covert agents, international intrigue, double-crosses, and cold-war thrills.", scope: "cinema", href: "/search?genre=Espionage" },
  { name: "Film-Noir", slug: "Film-Noir", tag: "Neo-Noir", description: "Cynical detectives, shadowy streets, moral ambiguity, and classic crime.", scope: "cinema", href: "/search?type=movies&genre=Film-Noir" },
  { name: "Game-Show", slug: "Game-Show", tag: "Competition", description: "High-stakes quizzes, survival competitions, and reality challenges.", scope: "cinema", href: "/search?type=series&genre=Game-Show" },
  { name: "Heist", slug: "Heist", tag: "Caper", description: "Precision robberies, vault break-ins, con artists, and mastermind crews.", scope: "cinema", href: "/search?genre=Heist" },
  { name: "History", slug: "History", tag: "World History", description: "Sweeping historical epics, empires, revolutions, and period dramas.", scope: "cinema", href: "/search?genre=History" },
  { name: "K-Drama", slug: "K-Drama", tag: "Korean Series", description: "Gripping Korean television dramas, thrillers, and sweeping romances.", scope: "cinema", href: "/search?type=series&genre=K-Drama" },
  { name: "Musical", slug: "Musical", tag: "Stage & Film", description: "Storytelling driven by original songs, showstopping choreography, and spectacle.", scope: "cinema", href: "/search?genre=Musical" },
  { name: "Reality-TV", slug: "Reality-TV", tag: "Unscripted", description: "Unscripted competitions, lifestyle docuseries, and social experiments.", scope: "cinema", href: "/search?type=series&genre=Reality-TV" },
  { name: "Short", slug: "Short", tag: "Short Film", description: "Focused short-form cinema, festival gems, and compact visual storytelling.", scope: "cinema", href: "/search?type=movies&genre=Short" },
  { name: "Sitcom", slug: "Sitcom", tag: "Situation Comedy", description: "Ensemble workplace, family, and hangout comedies built for binge watching.", scope: "cinema", href: "/search?type=series&genre=Sitcom" },
  { name: "Stand-Up", slug: "Stand-Up", tag: "Live Comedy", description: "Live comedy specials, sharp observational sets, and touring headliners.", scope: "cinema", href: "/search?genre=Stand-Up" },
  { name: "Talk-Show", slug: "Talk-Show", tag: "Late Night", description: "Celebrity interviews, topical monologues, panel discussions, and variety.", scope: "cinema", href: "/search?type=series&genre=Talk-Show" },
  { name: "True Crime", slug: "True Crime", tag: "Real Cases", description: "Real criminal investigations, cold cases, trials, and forensic deep dives.", scope: "cinema", href: "/search?genre=True+Crime" },
  { name: "Western", slug: "Western", tag: "Frontier", description: "Outlaws, frontier towns, desert showdowns, and rugged neo-westerns.", scope: "cinema", href: "/search?genre=Western" },

  // Full A-Z Genre & Theme Directory
  { name: "Aliens", slug: "Aliens", tag: "Extraterrestrial", description: "Extraterrestrial beings, invasions, and cosmic encounters.", scope: "all", href: "/search?genre=Aliens" },
  { name: "Anthro", slug: "Anthro", tag: "Animal Characters", description: "Anthropomorphic animal characters and beast-folk societies.", scope: "anime", href: "/search?genre=Anthro" },
  { name: "Avant Garde", slug: "Avant Garde", tag: "Experimental", description: "Surreal imagery, abstract concepts, and experimental art.", scope: "anime", href: "/search?genre=Avant+Garde" },
  { name: "Award Winning", slug: "Award Winning", tag: "Critically Acclaimed", description: "Critically acclaimed masterworks and festival prize winners.", scope: "all", href: "/search?genre=Award+Winning" },
  { name: "Boys Love", slug: "Boys Love", tag: "BL", description: "Romantic and affectionate bonds between male leads.", scope: "anime", href: "/search?genre=Boys+Love" },
  { name: "Cars", slug: "Cars", tag: "Vehicles", description: "Automobile racing, drifting, tuners, and high-speed motorsport.", scope: "all", href: "/search?genre=Cars" },
  { name: "Cooking", slug: "Cooking", tag: "Culinary", description: "Delicious gastronomy, gourmet battles, and culinary mastery.", scope: "all", href: "/search?genre=Cooking" },
  { name: "Crime", slug: "Crime", tag: "Underworld", description: "Underworld syndicates, heists, mafias, and criminal investigations.", scope: "all", href: "/search?genre=Crime" },
  { name: "Cultivation", slug: "Cultivation", tag: "Daoist Mastery", description: "Ascension to godhood through spiritual qi and Daoist training.", scope: "anime", href: "/search?genre=Cultivation" },
  { name: "Cyberpunk", slug: "Cyberpunk", tag: "High-Tech Low-Life", description: "Neon dystopias, cyborg augmentations, and AI megacorporations.", scope: "all", href: "/search?genre=Cyberpunk" },
  { name: "Delinquents", slug: "Delinquents", tag: "Rebels", description: "Rebellious youths, street gangs, and brawl rivalries.", scope: "anime", href: "/search?genre=Delinquents" },
  { name: "Dementia", slug: "Dementia", tag: "Mind Bending", description: "Psychological distortion, paranoia, and fragmented realities.", scope: "anime", href: "/search?genre=Dementia" },
  { name: "Demons", slug: "Demons", tag: "Supernatural", description: "Underworld beings, exorcists, demonic pacts, and dark lore.", scope: "all", href: "/search?genre=Demons" },
  { name: "Detective", slug: "Detective", tag: "Investigation", description: "Clever sleuths, crime solving, and deducing mysterious cases.", scope: "all", href: "/search?genre=Detective" },
  { name: "Ecchi", slug: "Ecchi", tag: "Humor", description: "Cheeky humor and playful situations.", scope: "anime", href: "/search?genre=Ecchi" },
  { name: "Erotica", slug: "Erotica", tag: "Romance", description: "Sensual narratives and adult romance.", scope: "anime", href: "/search?genre=Erotica" },
  { name: "Family", slug: "Family", tag: "Kinship", description: "Heartwarming parent-child relationships and household dynamics.", scope: "all", href: "/search?genre=Family" },
  { name: "Game", slug: "Game", tag: "Gaming", description: "Card tournaments, board strategies, and high-stakes matches.", scope: "anime", href: "/search?genre=Game" },
  { name: "Gender Bender", slug: "Gender Bender", tag: "Identity", description: "Body swaps, disguises, and gender transformations.", scope: "anime", href: "/search?genre=Gender+Bender" },
  { name: "Girls Love", slug: "Girls Love", tag: "GL", description: "Delicate romance and affectionate bonds between female leads.", scope: "anime", href: "/search?genre=Girls+Love" },
  { name: "Gothic", slug: "Gothic", tag: "Dark Victorian", description: "Victorian aesthetics, haunted manors, and dark romanticism.", scope: "all", href: "/search?genre=Gothic" },
  { name: "Gourmet", slug: "Gourmet", tag: "Food", description: "Sensory appreciation of fine dishes and restaurant life.", scope: "anime", href: "/search?genre=Gourmet" },
  { name: "Harem", slug: "Harem", tag: "Romance", description: "A lead surrounded by multiple romantic interests.", scope: "anime", href: "/search?genre=Harem" },
  { name: "Healing", slug: "Healing", tag: "Soothing", description: "Gentle pacing, comforting vistas, and therapeutic tranquility.", scope: "anime", href: "/search?genre=Healing" },
  { name: "Historical", slug: "Historical", tag: "Period", description: "Feudal eras, samurai clans, historic wars, and ancient dynasties.", scope: "all", href: "/search?genre=Historical" },
  { name: "Horror", slug: "Horror", tag: "Fear", description: "Spine-chilling terror, macabre mysteries, and eerie survival.", scope: "all", href: "/search?genre=Horror" },
  { name: "Idols", slug: "Idols", tag: "Performers", description: "Musical performers, choreography, concerts, and stardom.", scope: "anime", href: "/search?genre=Idols" },
  { name: "Iyashikei", slug: "Iyashikei", tag: "Therapeutic", description: "Peaceful daily moments designed to heal the viewer's soul.", scope: "anime", href: "/search?genre=Iyashikei" },
  { name: "Josei", slug: "Josei", tag: "Adult Women", description: "Mature romance, adult life realities, and sophisticated drama.", scope: "anime", href: "/search?genre=Josei" },
  { name: "Kids", slug: "Kids", tag: "Children", description: "Wholesome, colorful fun suitable for young audiences.", scope: "all", href: "/search?genre=Kids" },
  { name: "Magic", slug: "Magic", tag: "Arcane", description: "Ancient spells, wizard academies, grimoires, and arcane arts.", scope: "all", href: "/search?genre=Magic" },
  { name: "Magical Girl", slug: "Magical Girl", tag: "Mahou Shoujo", description: "Magical girl transformations, celestial power, and destiny.", scope: "anime", href: "/search?genre=Magical+Girl" },
  { name: "Martial Arts", slug: "Martial Arts", tag: "Combat", description: "Kung fu, hand-to-hand combat, dojo rivalries, and discipline.", scope: "all", href: "/search?genre=Martial+Arts" },
  { name: "Mature", slug: "Mature", tag: "Realism", description: "Grit, graphic realism, and mature themes.", scope: "all", href: "/search?genre=Mature" },
  { name: "Mecha", slug: "Mecha", tag: "Robots", description: "Giant armored robots, high-tech war machines, and cockpit pilots.", scope: "anime", href: "/search?genre=Mecha" },
  { name: "Medical", slug: "Medical", tag: "Healthcare", description: "Surgeons, hospitals, emergency triage, and medical mysteries.", scope: "all", href: "/search?genre=Medical" },
  { name: "Military", slug: "Military", tag: "Tactical", description: "Armed conflicts, tactical warfare, commanders, and soldiers.", scope: "all", href: "/search?genre=Military" },
  { name: "Monsters", slug: "Monsters", tag: "Creatures", description: "Beasts, kaiju, monster tamers, and dangerous fauna.", scope: "all", href: "/search?genre=Monsters" },
  { name: "Music", slug: "Music", tag: "Soundtrack", description: "Orchestras, rock bands, vocalists, and musical growth.", scope: "all", href: "/search?genre=Music" },
  { name: "Mystery", slug: "Mystery", tag: "Enigma", description: "Detectives, suspense, unsolved crimes, and clever clues.", scope: "all", href: "/search?genre=Mystery" },
  { name: "Mythology", slug: "Mythology", tag: "Folklore", description: "Ancient deities, legendary pantheons, and folklore myths.", scope: "all", href: "/search?genre=Mythology" },
  { name: "Otaku", slug: "Otaku", tag: "Fandom", description: "Manga creators, gaming culture, conventions, and fan hobbies.", scope: "anime", href: "/search?genre=Otaku" },
  { name: "Parody", slug: "Parody", tag: "Satire", description: "Satire, pop-culture mockery, and absurd comedic tropes.", scope: "all", href: "/search?genre=Parody" },
  { name: "Performing Arts", slug: "Performing Arts", tag: "Stage", description: "Theater, ballet, traditional instruments, and stagecraft.", scope: "all", href: "/search?genre=Performing+Arts" },
  { name: "Police", slug: "Police", tag: "Law Enforcement", description: "Officers, squad detectives, precincts, and criminal apprehensions.", scope: "all", href: "/search?genre=Police" },
  { name: "Post-Apocalyptic", slug: "Post-Apocalyptic", tag: "Wasteland", description: "Ruined civilizations, fallout survival, and rebuilding humanity.", scope: "all", href: "/search?genre=Post-Apocalyptic" },
  { name: "Psychological", slug: "Psychological", tag: "Mind Games", description: "Mind games, moral crises, mental duels, and plot twists.", scope: "all", href: "/search?genre=Psychological" },
  { name: "Racing", slug: "Racing", tag: "Speed", description: "Speed contests on asphalt, tracks, circuits, and velodromes.", scope: "all", href: "/search?genre=Racing" },
  { name: "Reincarnation", slug: "Reincarnation", tag: "Rebirth", description: "Reborn into a new life with past memories intact.", scope: "anime", href: "/search?genre=Reincarnation" },
  { name: "Reverse Harem", slug: "Reverse Harem", tag: "Female Lead", description: "A female protagonist pursued by several attractive suitors.", scope: "anime", href: "/search?genre=Reverse+Harem" },
  { name: "Samurai", slug: "Samurai", tag: "Bushido", description: "Katanas, ronin, the way of the warrior, and feudal duels.", scope: "anime", href: "/search?genre=Samurai" },
  { name: "School", slug: "School", tag: "Campus", description: "High school youth, club adventures, friendships, and exams.", scope: "anime", href: "/search?genre=School" },
  { name: "Seinen", slug: "Seinen", tag: "Adult Men", description: "Dark narratives, psychological depth, and complex adult themes.", scope: "anime", href: "/search?genre=Seinen" },
  { name: "Shoujo", slug: "Shoujo", tag: "Young Women", description: "Delicate romance, blossoming youth, and emotional bonds.", scope: "anime", href: "/search?genre=Shoujo" },
  { name: "Shounen", slug: "Shounen", tag: "Heroic", description: "Friendship, hard work, inspiring heroes, and power-ups.", scope: "anime", href: "/search?genre=Shounen" },
  { name: "Space", slug: "Space", tag: "Cosmos", description: "Intergalactic fleets, space exploration, and star voyages.", scope: "all", href: "/search?genre=Space" },
  { name: "Sports", slug: "Sports", tag: "Athletics", description: "Athletic rivalries, team tournaments, perseverance, and triumph.", scope: "all", href: "/search?genre=Sports" },
  { name: "Super Power", slug: "Super Power", tag: "Abilities", description: "Superhuman gifts, energy blasts, and unnatural powers.", scope: "anime", href: "/search?genre=Super+Power" },
  { name: "Superhero", slug: "Superhero", tag: "Justice", description: "Costumed champions defending society against villainy.", scope: "all", href: "/search?genre=Superhero" },
  { name: "Supernatural", slug: "Supernatural", tag: "Paranormal", description: "Spirits, curses, deities, ghosts, and esoteric powers.", scope: "all", href: "/search?genre=Supernatural" },
  { name: "Survival", slug: "Survival", tag: "Life or Death", description: "Desperate struggles against death games, wilderness, and calamity.", scope: "all", href: "/search?genre=Survival" },
  { name: "Suspense", slug: "Suspense", tag: "Tension", description: "Nail-biting tension, ticking clocks, and unpredictable turns.", scope: "all", href: "/search?genre=Suspense" },
  { name: "Swordplay", slug: "Swordplay", tag: "Blades", description: "Mastery of blades, sword dueling tournaments, and fencing.", scope: "anime", href: "/search?genre=Swordplay" },
  { name: "Thriller", slug: "Thriller", tag: "High Stakes", description: "Edge-of-your-seat suspense, dangerous stakes, and conspiracy.", scope: "all", href: "/search?genre=Thriller" },
  { name: "Time Travel", slug: "Time Travel", tag: "Temporal", description: "Timeloops, altering timelines, and temporal paradoxes.", scope: "all", href: "/search?genre=Time+Travel" },
  { name: "Urban Fantasy", slug: "Urban Fantasy", tag: "Hidden Magic", description: "Magic and mythical creatures hidden within modern metropolises.", scope: "all", href: "/search?genre=Urban+Fantasy" },
  { name: "Vampire", slug: "Vampire", tag: "Bloodlines", description: "Bloodlines, gothic crypts, immortal aristocrats, and hunters.", scope: "all", href: "/search?genre=Vampire" },
  { name: "Video Game", slug: "Video Game", tag: "Virtual World", description: "MMORPG worlds, leveling systems, and trapped players.", scope: "anime", href: "/search?genre=Video+Game" },
  { name: "Virtual Reality", slug: "Virtual Reality", tag: "VR", description: "Full-dive headsets, simulated universes, and digital avatars.", scope: "all", href: "/search?genre=Virtual+Reality" },
  { name: "War", slug: "War", tag: "Conflict", description: "Nation-state battles, battlefields, geopolitics, and soldiers.", scope: "all", href: "/search?genre=War" },
  { name: "Workplace", slug: "Workplace", tag: "Professional", description: "Office careers, adult professions, and corporate life.", scope: "all", href: "/search?genre=Workplace" },
  { name: "Wuxia", slug: "Wuxia", tag: "Martial Heroes", description: "Chinese traditional martial arts heroes, chivalry, and codes of honor.", scope: "anime", href: "/search?genre=Wuxia" },
  { name: "Xianxia", slug: "Xianxia", tag: "Immortal Cultivation", description: "Chinese fantasy of Daoist immortals, spiritual beasts, and heavens.", scope: "anime", href: "/search?genre=Xianxia" },
  { name: "Yaoi", slug: "Yaoi", tag: "Male Romance", description: "Explicit male-male romantic and passionate stories.", scope: "anime", href: "/search?genre=Yaoi" },
  { name: "Yuri", slug: "Yuri", tag: "Female Romance", description: "Passionate female-female romance and affection.", scope: "anime", href: "/search?genre=Yuri" },
  { name: "Zombies", slug: "Zombies", tag: "Undead", description: "Undead hordes, bio-apocalypses, and barricaded survival.", scope: "all", href: "/search?genre=Zombies" },
];

export const GENRES = Array.from(new Set(ALL_GENRES.map((g) => g.name))).sort((a, b) =>
  a.localeCompare(b)
);

export const FORMATS = [
  { value: "TV", label: "TV Show" },
  { value: "MOVIE", label: "Movie" },
  { value: "TV_SHORT", label: "TV Short" },
  { value: "SPECIAL", label: "Special" },
  { value: "OVA", label: "OVA" },
  { value: "ONA", label: "ONA" },
  { value: "MUSIC", label: "Music Video" },
];

export const STATUSES = [
  { value: "FINISHED", label: "Finished" },
  { value: "RELEASING", label: "Airing" },
  { value: "NOT_YET_RELEASED", label: "Upcoming" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "HIATUS", label: "Hiatus" },
];

export const SEASONS = ["WINTER", "SPRING", "SUMMER", "FALL"];

export const SORTS = [
  { value: "POPULARITY_DESC", label: "Popularity" },
  { value: "TRENDING_DESC", label: "Trending" },
  { value: "START_DATE_DESC", label: "Newest Releases" },
  { value: "START_DATE", label: "Upcoming Releases" },
  { value: "UPDATED_AT_DESC", label: "Recently Updated" },
  { value: "SCORE_DESC", label: "Average Score" },
];
