/* What a pupil can choose for the figure. Kept apart from the 3D code, so pages can read a look without loading three.js. */
export type Look3 = {
  skin: number; face: number; chin: number; nose: number; eye: number; eyes: number; mouth: number; lips?: number; brow: number; beard: number; body: number; freck?: boolean; lash?: boolean; gloss?: boolean;
  /* beauty marks: one bit for each place in MOLES, moleS puts them on the other side of the face, moleZ = size, moleC = colour */
  mole: number; moleS?: boolean; moleZ: number; moleC: number;
  freckK: number; lashK: number; rouge: number; contour: number; shadow: number; stick: number;
  hair: string; hairC: number; scarfC: string;
  glass: string; glassC: string; phones: string; phonesC: string; rings: string; ringsC: string;
  top: string; topC: string; bottom: string; botC: string; shoes: string; shoesC: string; h: number;
  hat: string; hatC: string; brand: string;
  cover: string; coverC: string;
  dress: string; dressC: string;
  bag: string; bagC: string;
  kind: string;
  bone?: number; jaw?: number; dimple?: boolean;
  /* the profile selfie the pupil has picked (SELFIE_IDS), "" = the plain portrait */
  selfie: string;
};
/* `seen` = the skin as the studio's light draws it: a cheek, and the shade under the chin. The cloth's colour is held against these two (apart.ts) */
export const SKIN = [
  {c: "#f8ddd0", lip: "#e58f90", blush: "#f3a39a", glow: "#ffbfa8", seen: ["#f5d3c3", "#c59d8c"]}, {c: "#f2cdb8", lip: "#df8485", blush: "#ee9a8e", glow: "#ffb79c", seen: ["#f4c9b1", "#c0917a"]},
  {c: "#dcae8f", lip: "#bb7266", blush: "#d28672", glow: "#f59c78", seen: ["#eeb794", "#b0795a"]}, {c: "#c69370", lip: "#a5614f", blush: "#bb7059", glow: "#e88c66", seen: ["#dfa27a", "#9e6441"]},
  {c: "#ab7753", lip: "#8d5242", blush: "#9f5d45", glow: "#d67f58", seen: ["#c4875f", "#8a4f28"]}, {c: "#8c5b3e", lip: "#784438", blush: "#834a36", glow: "#c0704c", seen: ["#a36947", "#703b18"]},
  {c: "#6c4430", lip: "#653a32", blush: "#683829", glow: "#a86044", seen: ["#7f4c31", "#54290e"]}, {c: "#4f3225", lip: "#543029", blush: "#502c22", glow: "#935540", seen: ["#5e3620", "#3c1b08"]},
];
export const HAIRC = [
  {c: "#1d1816", tip: "#3a302b"}, {c: "#32221a", tip: "#5d4739"}, {c: "#553626", tip: "#855a42"}, {c: "#8a5a34", tip: "#b27d4e"},
  {c: "#a47640", tip: "#d8ae74", brow: "#8d6435"}, {c: "#cfa45f", tip: "#f3dda8", brow: "#a07a44"}, {c: "#9a4522", tip: "#cc7a44", brow: "#84371c"}, {c: "#8a8a92", tip: "#c4c4cc"},
  {c: "#2c5fd0", tip: "#5f95f2", brow: "#2a2c44"}, {c: "#c8488f", tip: "#ef86bd", brow: "#4a2438"},
];
export const EYEC = ["#8a4d20", "#4a2a16", "#7d8a3c", "#3f8f63", "#3b7fc4", "#7f98a8"];
export const CLOTH: Record<string, {c: string; b?: string; k?: string}> = {
  white: {c: "#ecebe9", b: "#d3d3d8"}, black: {c: "#26272d", b: "#494b55"}, grey: {c: "#9a9ea8", b: "#d6d9df"}, navy: {c: "#27365f", b: "#e9ecf5"}, midnight: {c: "#262d40"}, blue: {c: "#2f6fe0", b: "#dce8ff"},
  sky: {c: "#7db8ee", b: "#ffffff"}, teal: {c: "#17897f", b: "#c9f0ea"}, green: {c: "#56a06a", b: "#dff5df"}, yellow: {c: "#f3b52b", b: "#fff0c4"}, orange: {c: "#ee7433", b: "#ffe2cd"},
  red: {c: "#d6464a", b: "#ffe0de"}, pink: {c: "#ee8fb4", b: "#fff0f6"}, purple: {c: "#8f8ae6", b: "#e6e2ff"}, sand: {c: "#cdb592", b: "#f2e8d6"},
  denim: {c: "#3f6292", b: "#c98f4a"},
  /* hat colours from David's sheet (felt, straw, khaki) */
  brown: {c: "#77503a"}, tan: {c: "#a08569"}, olive: {c: "#5a6340"}, khaki: {c: "#a99d80"}, wine: {c: "#7d1f28"}, straw: {c: "#d8bd88"}, charcoal: {c: "#55585e"}, taupe: {c: "#817a7a"}, beige: {c: "#c1b29c"}, sage: {c: "#84906e"}, slate: {c: "#4a5770"}, graphite: {c: "#3b3e43"}, denimD: {c: "#26375a", b: "#b98546"}, denimL: {c: "#83aede", b: "#d9b27a"}, denimM: {c: "#6c94be", b: "#d0a468"}, biscuit: {c: "#b99c74", b: "#efe4d0"}, petrol: {c: "#2b3f50", b: "#6d6352"}, ashblack: {c: "#48484a", b: "#77736c"},
};
/* calm colours for the collections: tonal, wool and festive shades (b = buttons and stitches) */
export const LUXE: Record<string, {c: string; b?: string}> = {ecru: {c: "#ece4d4", b: "#d8cdb8"}, oat: {c: "#d3c2a4", b: "#efe6d4"}, camel: {c: "#a97a4c", b: "#e6d2b4"}, cocoa: {c: "#4a3024", b: "#c9a57a"}, forest: {c: "#2c4636", b: "#d8cfa8"}, burgundy: {c: "#6a2030", b: "#e8c9a0"}, stone: {c: "#b3ada2", b: "#ece8e0"}, powder: {c: "#a7bcd3", b: "#f1f4f8"}, blush: {c: "#e6c0b6", b: "#fbf0ec"}, ink: {c: "#1f2433", b: "#c9a96a"}, cream: {c: "#f4efe4", b: "#e2d9c6"}, mocha: {c: "#7a5a46", b: "#e8d8c4"}, emerald: {c: "#264539", b: "#94815a"}, silver: {c: "#9c9b9b", b: "#54402f"}, tweed: {c: "#5f5045", b: "#3f2c20"}, maroon: {c: "#431b22", b: "#94815a"}, soot: {c: "#2c2d31"}, chalk: {c: "#d2d3d6"}};
/* the calm colours of David's sheets of trousers and skirts (2026-12-24) that were missing */
Object.assign(CLOTH, LUXE, {fawn: {c: "#96795c", b: "#e6d2b4"}, chestnut: {c: "#664737"}, moss: {c: "#4b5139", b: "#d8cfa8"}, rose: {c: "#a88884", b: "#ecd3d3"}, terracotta: {c: "#8f5847", b: "#efd2c4"}, mint: {c: "#a2b09b", b: "#e6eee2"}, dune: {c: "#b8a387", b: "#f0e4d0"}, cognac: {c: "#76432b"}, caramel: {c: "#987049"}, lilac: {c: "#a996c9"},
  /* the dresses on David's sheet: matt and toned down */
  reed: {c: "#7e9188", b: "#e6ece2"}, lichen: {c: "#74765a", b: "#d9d8c2"}, oldrose: {c: "#a97f86", b: "#f3e2e2"}, wisteria: {c: "#a99fcb", b: "#efe9f6"}, bottle: {c: "#1f5746", b: "#cfe3d8"}, flax: {c: "#bbb1a8", b: "#efe6db"}, nightblue: {c: "#282e41", b: "#e4e7f0"}, raven: {c: "#292b30", b: "#5a5c63"}, skyblue: {c: "#94b3d4", b: "#eef3f9"}, hazel: {c: "#7b5236", b: "#d8b98f"}, merlot: {c: "#4b1b25", b: "#e8c9a0"}, spruce: {c: "#294a3c", b: "#d8cfa8"}, basalt: {c: "#33353a", b: "#6b6d74"}, horn: {c: "#5c4d42", b: "#a08c78"},
  /* the pieces cut for a girl */
  petal: {c: "#d0a0a6", b: "#faeff0"}});
/* leather takes a deeper dye than cloth: the colours of the sewn shoes (cobbler.py) that are not those of the clothes */
export const HIDE: Record<string, string> = {black: "#101011", green: "#2a5a49", burgundy: "#6a2033", cream: "#d3d0c4", cognac: "#76432b", caramel: "#987049", white: "#e8ecf0", red: "#ab3036", lilac: "#aba2b0", navy: "#2a3852", olive: "#5f6545", mocha: "#3f2f26", grey: "#3d3f43"};
export const HEIGHT = [{k: .9, head: .96}, {k: 1, head: 1}, {k: 1.09, head: 1.025}];
/* one line for each part of the look, here and in clean(), so that work on two parts does not collide */
/* the profile selfies by id (selfies.ts holds what each one is; saved with the figure, so an id keeps its meaning and new ones go last) */
export const SELFIE_IDS = ["calm", "smile", "wave", "wink", "thumbs", "think", "doubt", "chin", "cheeks", "giggle", "shh", "cheer", "fist", "chill", "heart", "tongue", "laugh", "sleep", "angel", "imp", "love", "hearteyes", "stareyes", "dizzy", "cold", "angry", "hungry", "spa", "puppy", "idea"];
export const START: Look3 = {
  skin: 2, face: 0, chin: 0, nose: 0, eye: 0, eyes: 0, mouth: 0, lips: 0, brow: 0, beard: 0, body: 0,
  hair: "short", hairC: 1, scarfC: "teal",
  glass: "", glassC: "black", phones: "", phonesC: "graphite", rings: "", ringsC: "silver",
  top: "hoodie", topC: "blue", bottom: "jeans", botC: "denim", shoes: "sneak", shoesC: "white", h: 1,
  hat: "", hatC: "navy", brand: "",
  cover: "", coverC: "sand",
  dress: "", dressC: "pink",
  bag: "", bagC: "navy",
  kind: "",
  bone: 0, jaw: 0, dimple: false,
  mole: 0, moleS: false, moleZ: 1, moleC: 0,
  freckK: 0, lashK: 0, rouge: 0, contour: 0, shadow: 0, stick: 0,
  selfie: "",
};

/* ---------- the choices on the design page, in Swedish ---------- */
export type Opt = {id: string; name: string};
const opts = (l: [string, string][]): Opt[] => l.map(([id, name]) => ({id, name}));
/* pieces that are made but not shown, since David has not approved how they look (2026-12-24). When he has, their name is taken out of here */
export const WAITING = ["dress-fest", "dress-velvet"];
const ready = (kind: string, l: [string, string][]) => opts(l).filter(o => !WAITING.includes(kind + "-" + o.id));
export const HAIRS = opts([["short", "Kort"], ["messy", "Rufsigt"], ["quiff", "Uppåt"], ["curtain", "Mittbena"], ["fade", "Lockig topp"], ["crop", "Snaggat"], ["curly", "Lockigt"], ["afro", "Afro"], ["bob", "Page"], ["long", "Långt"], ["wavy", "Vågigt"], ["pony", "Hästsvans"], ["braids", "Flätor"], ["bun", "Knut"], ["hijab", "Hijab"], ["wavyfringe", "Vågor med lugg"], ["shoulder", "Axellångt"], ["sidefringe", "Sidlugg"], ["spiky", "Taggigt"], ["spacebuns", "Två knutar"], ["sidebraid", "Sidfläta"], ["twists", "Twists"], ["locs", "Locs"], ["cornrows", "Cornrows"], ["bald", "Rakat"], ["updo", "Uppsatt"], ["layers", "Gardinlugg"], ["mullet", "Hockeyfrilla"], ["curltop", "Lockig lugg"], ["tails", "Tofsar"], ["boxbraids", "Box braids"], ["bowl", "Pottfrilla"], ["mohawk", "Tuppkam"], ["choppy", "Klippt lugg"], ["wave", "Stor våg"], ["sweep", "Rakad sida"], ["shortlocs", "Korta locs"], ["puffs", "Afrotofsar"], ["french", "Franska flätor"], ["halfup", "Halvuppsatt"], ["blunt", "Rak lugg"], ["asymbob", "Sned page"], ["bunsfringe", "Knutar med lugg"], ["bunfringe", "Hög knut med lugg"], ["sidepony", "Sidosvans"], ["loclong", "Långa locs"], ["boxbuns", "Box braids med knutar"], ["tightcurls", "Långa lockar"], ["highpuff", "Hög afrotofs"]]);
/* head cloths (David's sheet of ten head coverings): worn over the hairstyle, which stays saved under it. Saved in `cover`, with the colour in coverC. `classic` is the newest hijab and comes first */
export const COVERS = opts([["", "Ingen"], ["classic", "Hijab"], ["hijab", "Virad hijab"], ["drape", "Draperad hijab"], ["sport", "Sporthijab"], ["turban", "Turban"], ["wrap", "Kort hijab"], ["ghutra", "Ghutra"], ["shemagh", "Shemagh"]]);
/* the piece in the file each one shows (the shemagh is the ghutra's cloth with red checks), and the colour it starts with */
export const COVER_PIECE: Record<string, string> = {shemagh: "ghutra"}, COVER_START: Record<string, string> = {classic: "beige", hijab: "beige", drape: "taupe", sport: "graphite", turban: "sage", wrap: "slate", ghutra: "white", shemagh: "red"};
export const COVER_COLOURS: [string, string][] = [["white", "Vit"], ["beige", "Beige"], ["sand", "Sand"], ["taupe", "Gråbrun"], ["grey", "Grå"], ["graphite", "Grafit"], ["black", "Svart"], ["navy", "Marinblå"], ["slate", "Skifferblå"], ["blue", "Blå"], ["teal", "Turkos"], ["sage", "Salviagrön"], ["olive", "Olivgrön"], ["green", "Grön"], ["wine", "Vinröd"], ["red", "Röd"], ["pink", "Rosa"], ["purple", "Lila"], ["brown", "Brun"]];
/* the one question hats and headphones ask: are the hair and the ears under a cloth? */
export const covered = (l: {cover?: string}) => !!l.cover;
/* earrings can't be seen when the ears are under a cloth, except with the turban: below its edge they hang out */
export const noRings = (l: {cover?: string}) => covered(l) && l.cover !== "turban";
/* a hijab closes round the chin: a beard stays in the look, but is not shown under it */
export const underChin = (l: {cover?: string}) => ["classic", "hijab", "drape", "sport", "wrap"].includes(l.cover || "");
export const TIED = ["pony", "braids", "bun", "tails", "puffs", "french", "halfup", "bunsfringe", "bunfringe", "sidepony", "highpuff"]; // styles with a hair band, coloured by scarfC
/* Clothes: one list for each section of the design page, each on a line of its own, so that work on two sections does not collide. New ones go last in their list, and the name in the file is top-, bot-, dress- or bag- and the id.
   Coats and jackets have a shirt of their own under them, so they are tops like the others */
export const SWEATERS = opts([["hoodie", "Huvtröja"], ["tee", "T-shirt"], ["stripe", "Randig tröja"], ["knit", "Stickad tröja"], ["blouse", "Blus"], ["ziphood", "Ziptröja"], ["turtle", "Polotröja"], ["sweat", "Collegetröja"], ["polo", "Pikétröja"], ["cardigan", "Kofta"],
  /* cut for a girl (tools/avatar/girltops.py) */
  ["cropknit", "Kort stickad tröja"], ["softcardi", "Kort kofta"], ["collarknit", "Tröja med spetskrage"], ["peplum", "Blus med volang"], ["bowblouse", "Blus med rosett"], ["shorthood", "Kort huvtröja"]]);
/* the collections Akademi and Fest & Eid (tools/avatar/formal.py) */
export const SMART = ready("top", [["shirt", "Skjorta"], ["knitvest", "Slipover"], ["blazer", "Kavaj"], ["velvetblazer", "Sammetskavaj"], ["dbblazer", "Dubbelknäppt kavaj"], ["openblazer", "Öppen kavaj"], ["checkblazer", "Rutig kavaj"], ["schoolblazer", "Skolkavaj"], ["tux", "Smoking"]]);
export const COATS = opts([["jacket", "Collegejacka"], ["puffer", "Dunjacka"], ["vest", "Dunväst"], ["bomber", "Bomberjacka"], ["parka", "Parkas"], ["coat", "Kappa"], ["denim", "Jeansjacka"], ["jeansopen", "Öppen jeansjacka"], ["jeanshood", "Jeansjacka med huva"], ["suede", "Mockajacka"], ["bomberopen", "Öppen bomberjacka"], ["pilot", "Pilotjacka"], ["harrington", "Harringtonjacka"], ["coach", "Coachjacka"], ["field", "Fältjacka"], ["puffshort", "Kort dunjacka"], ["vestopen", "Öppen dunväst"], ["pufflong", "Lång dunjacka"], ["pea", "Sjömansjacka"], ["trench", "Trenchcoat"], ["wrap", "Kappa med skärp"],
  /* cut for a girl (tools/avatar/girltops.py) */
  ["cropdenim", "Kort öppen jeansjacka"], ["princess", "Kappa med vid kjol"], ["tweed", "Kort tweedjacka"], ["teddy", "Kort teddyjacka"], ["puffbelt", "Dunjacka med midja"], ["biker", "Kort skinnjacka"]]);
export const TRACK_TOPS = opts([["track", "Träningsjacka"], ["trackhood", "Träningshuvtröja"], ["tracksweat", "Träningströja slät"], ["kit", "Fotbollströja"], ["retro", "Retrojacka"]]);
/* the first twenty in the order of David's sheet (2026-12-24); the turned-up jeans, the shorts and our own ideas come after them */
export const TROUSERS = ready("bot", [["straight", "Raka jeans"], ["carpenter", "Snickarjeans"], ["ripped", "Slitna jeans"], ["wide", "Vida jeans"], ["flare", "Utsvängda jeans"], ["para", "Fallskärmsbyxor"], ["corduroy", "Manchesterbyxor"], ["cargo", "Cargobyxor"], ["check", "Rutiga byxor"], ["leather", "Skinnbyxor"], ["suit", "Kostymbyxor"], ["flannel", "Flanellbyxor"], ["chino", "Chinos"], ["palazzo", "Vida kostymbyxor"], ["cropped", "Ankelbyxor"], ["trackwide", "Raka träningsbyxor"], ["jog", "Mjukisbyxor"], ["leggings", "Leggings"], ["widejog", "Vida mjukisbyxor"], ["linen", "Linnebyxor"], ["jeans", "Jeans med uppvik"], ["shorts", "Shorts"], ["jshorts", "Jeansshorts"], ["baggy", "Baggy jeans"], ["ripbaggy", "Slitna baggy jeans"], ["flarepant", "Utsvängda byxor"], ["stripes", "Randiga byxor"], ["leopard", "Leopardbyxor"], ["winter", "Vintermönstrade byxor"],
  /* cut for girls, with a high waist (tools/avatar/highwaist.py) */
  ["hiwide", "Vida jeans med hög midja"], ["hiflare", "Utsvängda jeans med fickor fram"], ["himom", "Raka jeans med hög midja"], ["hipleat", "Vida byxor med veck och skärp"], ["bowpant", "Byxor med knytskärp"], ["hiflower", "Jeans med broderade blommor"], ["culotte", "Culottes"], ["softflower", "Blommiga byxor"], ["ribwide", "Ribbstickade byxor"], ["cordflare", "Utsvängda manchesterbyxor"]]);
/* the bottoms made of denim: their colours are the washes in DENIMS */
export const JEANS = ["jeans", "straight", "carpenter", "wide", "baggy", "flare", "ripped", "ripbaggy", "jshorts", "aline", "longdenim", "hiwide", "hiflare", "himom", "hiflower"];
/* the first twenty in the order of David's sheet (2026-12-24) */
export const SKIRTS = opts([["longdenim", "Lång jeanskjol"], ["aline", "Jeanskjol med knappar"], ["cargoskirt", "Cargokjol"], ["chinoskirt", "Chinokjol"], ["tiers", "Volangkjol i bomull"], ["pleat", "Veckad kjol"], ["tartan", "Rutig kjol"], ["midpleat", "Veckad midikjol"], ["tweed", "Tweedkjol"], ["wrap", "Omlottkjol"], ["plisse", "Plisserad kjol"], ["satin", "Satinkjol"], ["flared", "Vid lång kjol"], ["maxi", "Lång linnekjol"], ["tiered", "Volangkjol"], ["ribskirt", "Ribbstickad kjol"], ["cordskirt", "Manchesterkjol"], ["sweatskirt", "Mjukiskjol"], ["leatherskirt", "Skinnkjol"], ["pencil", "Smal kjol"], ["skirt", "Kort kjol"]]);
export const TRACK_BOTTOMS = opts([["track", "Träningsbyxor"], ["track3", "Träningsbyxor tre ränder"], ["tracksweat", "Mjukisbyxor släta"], ["kit", "Fotbollsshorts"]]);
/* a dress takes the place of both top and bottom, which stay saved under it, as the hair does under a head cloth */
export const DRESSES = ready("dress", [["", "Ingen"], ["check", "Rutig klänning"], ["pinafore", "Förklädesklänning"], ["flower", "Lång blommig klänning"], ["fest", "Festklänning"], ["velvet", "Sammetsklänning"], ["tee", "T-shirtklänning"], ["tiered", "Volangklänning"],
  ["shirt", "Skjortklänning"], ["breton", "Randig T-shirtklänning"], ["utility", "Skjortklänning med fickor"], ["jumper", "Stickad poloklänning"], ["cordbib", "Hängselklänning"], ["hoodie", "Huvklänning"], ["flannel", "Rutig skjortklänning"], ["cardigan", "Lång kofta"], ["ruffle", "Lång klänning med volang"], ["pleated", "Lång plisserad klänning"],
  ["navy", "Lång volangklänning"], ["wrap", "Omlottklänning"], ["long", "Lång skjortklänning"], ["satin", "Satinklänning"], ["bow", "Plisserad klänning med rosett"], ["wine", "Sammetsklänning med vid kjol"], ["blazer", "Kavajklänning"], ["flutter", "Lång klänning med vida ärmar"]]);
/* the colour each dress has when it is put on, as on David's sheet, and the calm colours that dresses are offered in */
export const DRESS_START: Record<string, string> = {check: "red", pinafore: "hazel", flower: "navy", tee: "grey", tiered: "blush", shirt: "skyblue", breton: "navy", utility: "lichen", jumper: "merlot", cordbib: "hazel", hoodie: "grey", flannel: "spruce", cardigan: "basalt", ruffle: "reed", pleated: "flax", navy: "nightblue", wrap: "oldrose", long: "raven", satin: "bottle", bow: "flax", wine: "merlot", blazer: "nightblue", flutter: "wisteria"};
export const DRESS_COLOURS: [string, string][] = [["cream", "Gräddvit"], ["grey", "Grå"], ["charcoal", "Mellangrå"], ["basalt", "Mörkgrå"], ["raven", "Svart"], ["nightblue", "Marinblå"], ["navy", "Blå"], ["skyblue", "Ljusblå"], ["bottle", "Smaragdgrön"], ["spruce", "Skogsgrön"], ["reed", "Salviagrön"], ["lichen", "Mossgrön"], ["flax", "Beige"], ["hazel", "Brun"], ["merlot", "Vinröd"], ["oldrose", "Gammalrosa"], ["blush", "Ljusrosa"], ["pink", "Rosa"], ["wisteria", "Lila"]];
/* sport sets: one tap picks top and bottom in one colour (tools/avatar/sets.py) */
export const SETS: {id: string; name: string; top: string; bottom: string; topC: string; botC: string}[] = [{id: "track", name: "Träningsset", top: "track", bottom: "track", topC: "navy", botC: "navy"}, {id: "hood", name: "Huvset", top: "trackhood", bottom: "track3", topC: "black", botC: "black"}, {id: "sweat", name: "Mjukisset", top: "tracksweat", bottom: "tracksweat", topC: "grey", botC: "grey"}, {id: "kit", name: "Fotbollsställ", top: "kit", bottom: "kit", topC: "red", botC: "white"}];
export const BAGS = opts([["", "Ingen"], ["backpack", "Ryggsäck"], ["cross", "Liten axelväska"], ["tote", "Tygkasse"], ["gym", "Gympåse"], ["heart", "Hjärtväska"], ["barrel", "Sportväska"], ["cloud", "Molnväska"], ["owl", "Uggleryggsäck"], ["bucket", "Fransväska"],
  ["quilt", "Quiltad kedjeväska"], ["baguette", "Blomväska"], ["bow", "Rosettväska"], ["handbag", "Liten handväska"], ["citypack", "Stadsryggsäck"], ["pleat", "Plisserad miniväska"]]);
/* The colour a piece has when it is put on. It is also the one on its card (tools/avatar/cards.mjs): the colour David saw when he said yes to the piece. A new piece needs its line here, and dresses have theirs in DRESS_START */
export const TOP_START: Record<string, string> = {
  hoodie: "grey", tee: "red", stripe: "navy", knit: "oat", blouse: "white", ziphood: "charcoal", turtle: "cream", sweat: "sage", polo: "blue", cardigan: "mocha",
  shirt: "sky", knitvest: "forest", blazer: "ink", velvetblazer: "plum", dbblazer: "emerald", openblazer: "silver", checkblazer: "tweed", schoolblazer: "maroon", tux: "black",
  jacket: "burgundy", puffer: "navy", vest: "orange", bomber: "black", parka: "olive", coat: "camel", denim: "denim", jeansopen: "denimM", jeanshood: "charcoal", suede: "brown", bomberopen: "burgundy", pilot: "cocoa", harrington: "biscuit", coach: "sage", field: "olive", puffshort: "ecru", vestopen: "midnight", pufflong: "graphite", pea: "midnight", trench: "beige", wrap: "graphite",
  track: "navy", trackhood: "black", tracksweat: "grey", kit: "red", retro: "navy",
  cropknit: "wisteria", softcardi: "blush", collarknit: "merlot", peplum: "reed", bowblouse: "skyblue", shorthood: "flax",
  cropdenim: "denimL", princess: "oldrose", tweed: "petal", teddy: "ecru", puffbelt: "mint", biker: "rose",
};
export const BOT_START: Record<string, string> = {
  straight: "black", carpenter: "denimD", ripped: "denimL", wide: "ecru", flare: "denimD", para: "mint", corduroy: "chestnut", cargo: "khaki", check: "charcoal", leather: "black", suit: "midnight", flannel: "charcoal", chino: "moss", palazzo: "fawn", cropped: "black", trackwide: "midnight", jog: "burgundy", leggings: "black", widejog: "forest", linen: "stone", baggy: "petrol", ripbaggy: "ashblack", leopard: "stone",
  jeans: "denim", shorts: "stone", jshorts: "denimL", flarepant: "midnight", stripes: "navy", winter: "red",
  hiwide: "denimL", hiflare: "denimD", himom: "denim", hipleat: "cream", bowpant: "rose", hiflower: "denimM", culotte: "fawn", softflower: "midnight", ribwide: "stone", cordflare: "chestnut",
  longdenim: "denim", aline: "black", cargoskirt: "moss", chinoskirt: "khaki", tiers: "cream", pleat: "midnight", tartan: "burgundy", midpleat: "charcoal", tweed: "chestnut", wrap: "fawn", plisse: "rose", satin: "mint", flared: "black", maxi: "stone", tiered: "terracotta", ribskirt: "cream", cordskirt: "chestnut", sweatskirt: "charcoal", leatherskirt: "black", pencil: "midnight", skirt: "navy",
  track: "navy", track3: "black", tracksweat: "grey", kit: "white",
};
export const BAG_START: Record<string, string> = {backpack: "navy", cross: "brown", tote: "cream", gym: "orange", heart: "red", barrel: "blue", cloud: "sky", owl: "brown", bucket: "camel", quilt: "oldrose", baguette: "denimM", bow: "merlot", handbag: "mint", citypack: "wisteria", pleat: "navy"};
export const TOPS = [...SWEATERS, ...SMART, ...COATS, ...TRACK_TOPS], BOTTOMS = [...TROUSERS, ...TRACK_BOTTOMS, ...SKIRTS];
export const SHOES = ready("shoe", [["sneak", "Låga"], ["high", "Höga"], ["loafer", "Loafers"],
  ["court", "Sneakers"], ["laceboot", "Snörkängor"], ["hoop", "Basketskor"], ["run", "Löparskor"], ["chunky", "Tjocka sneakers"], ["white", "Tygskor"], ["slipon", "Slip-on"], ["canvas", "Canvasskor"], ["boat", "Seglarskor"], ["retro", "Retroskor"], ["trail", "Vandringsskor"], ["desert", "Ökenkängor"], ["welly", "Gummistövlar"], ["snowboot", "Vinterkängor"], ["chelsea", "Chelseaboots"], ["derby", "Finskor"], ["ballet", "Ballerinor"], ["slide", "Badtofflor"], ["sandal", "Sandaler"]]);
/* the colour each shoe has when it is put on, as on David's sheet of twenty, and the colours that shoes are offered in */
export const SHOE_START: Record<string, string> = {sneak: "white", high: "black", loafer: "black", court: "green", hoop: "red", run: "black", chunky: "lilac", white: "white", slipon: "black", canvas: "burgundy", boat: "caramel", retro: "navy", trail: "olive", laceboot: "black", desert: "mocha", welly: "navy", snowboot: "grey", chelsea: "black", derby: "cognac", ballet: "cream", slide: "grey", sandal: "grey"};
export const SHOE_COLOURS: [string, string][] = [["white", "Vit"], ["cream", "Gräddvit"], ["grey", "Grå"], ["black", "Svart"], ["navy", "Marinblå"], ["blue", "Blå"], ["sky", "Ljusblå"], ["teal", "Turkos"], ["green", "Grön"], ["olive", "Olivgrön"], ["yellow", "Gul"], ["orange", "Orange"], ["red", "Röd"], ["burgundy", "Vinröd"], ["pink", "Rosa"], ["purple", "Lila"], ["lilac", "Ljuslila"], ["sand", "Sand"], ["caramel", "Kamel"], ["cognac", "Brun"], ["mocha", "Mörkbrun"]];
/* David's sheet of ten hats, in his order. Only the sporty ones can carry a brand mark (brands.ts) */
export const HATS = opts([["", "Ingen"], ["cap", "Keps"], ["snap", "Snapback"], ["visor", "Skärm"], ["plain", "Buckethatt"], ["bucket", "Fiskehatt"], ["fedora", "Fedora"], ["straw", "Stråhatt"], ["fez", "Fez"], ["beret", "Basker"], ["flat", "Sixpence"], ["cowboy", "Cowboyhatt"], ["beanie", "Mössa"]]);
export const BRANDABLE = ["cap", "snap", "visor", "plain", "bucket"];
/* the colour a hat starts with when it is picked (straw and felt look best in their own colours) */
export const HAT_START: Record<string, string> = {cap: "midnight", snap: "charcoal", visor: "white", plain: "beige", bucket: "khaki", fedora: "tan", straw: "straw", fez: "wine", beret: "olive", flat: "charcoal", cowboy: "brown", beanie: "charcoal"};
export const HAT_COLOURS: [string, string][] = [["white", "Vit"], ["grey", "Grå"], ["charcoal", "Mörkgrå"], ["black", "Svart"], ["midnight", "Mörkblå"], ["navy", "Marinblå"], ["blue", "Blå"], ["red", "Röd"], ["wine", "Vinröd"], ["pink", "Rosa"], ["green", "Grön"], ["olive", "Olivgrön"], ["khaki", "Khaki"], ["straw", "Halm"], ["beige", "Beige"], ["sand", "Sand"], ["tan", "Ljusbrun"], ["brown", "Brun"]];
/* glasses, sunglasses, headphones and earrings in the order of David's sheet of ten (tools/avatar/specs.py) */
export const GLASSES = opts([["", "Inga"], ["round", "Runda"], ["square", "Fyrkantiga"], ["bold", "Kraftiga"], ["cat", "Kattögon"], ["brow", "Halvbågar"], ["aviator", "Pilot"], ["sun", "Solglasögon"], ["sport", "Sport"]]);
export const PHONES = opts([["", "Inga"], ["over", "Hörlurar"]]);
export const RINGS = opts([["", "Inga"], ["hoop", "Ringar"], ["stud", "Pärlor"], ["set", "Tre ringar"]]);
/* colours for frames, headphones and earrings: `metal` ones shine like metal, k = the light spots in tortoiseshell. Any cloth colour works too */
export const FRAME: Record<string, {c: string; k?: string}> = {gold: {c: "#e0c593"}, silver: {c: "#c9ccd2"}, rose: {c: "#dca08c"}, steel: {c: "#6b7079"}, ink: {c: "#1b1c20"}, tortoise: {c: "#2c1610", k: "#6b3717"}, plum: {c: "#35161f"}, graphite: {c: "#4b4d53"}, cocoa: {c: "#2a1511"}};
export const WIRE_COLOURS: [string, string][] = [["gold", "Guld"], ["silver", "Silver"], ["rose", "Roséguld"], ["steel", "Stål"], ["black", "Svart"]];
export const FRAME_COLOURS: [string, string][] = [["ink", "Svart"], ["graphite", "Mörkgrå"], ["cocoa", "Mörkbrun"], ["tortoise", "Sköldpadda"], ["plum", "Plommon"], ["navy", "Marinblå"], ["blue", "Blå"], ["teal", "Turkos"], ["red", "Röd"], ["pink", "Rosa"], ["purple", "Lila"], ["white", "Vit"]];
export const PHONE_COLOURS: [string, string][] = [["graphite", "Mörkgrå"], ["ink", "Svart"], ["white", "Vit"], ["silver", "Silver"], ["navy", "Marinblå"], ["blue", "Blå"], ["teal", "Turkos"], ["red", "Röd"], ["pink", "Rosa"], ["purple", "Lila"], ["yellow", "Gul"]];
/* metal frames have metal colours, and each kind starts in the colour it has on the sheet */
export const WIRES = ["round", "brow", "aviator"], GLASS_START: Record<string, string> = {round: "gold", square: "ink", bold: "cocoa", cat: "plum", brow: "silver", aviator: "gold", sun: "ink", sport: "graphite"};
/* the numbered choices: the place in the list is the number that is saved, so new ones go last */
export const FACES = ["Oval", "Rund", "Smal", "Bred", "Hjärta", "Lång", "Päron", "Diamant", "Fyllig", "Kantig"];
/* David crossed out the pear (6) on 2026-12-30: it is not shown any more, and a figure saved with it gets the full face (8) */
export const FACE_ORDER = [0, 1, 2, 3, 4, 5, 7, 8, 9];
export const CHINS = ["Mjuk", "Spetsig", "Rund", "Bred", "Grop", "Liten", "Lång", "Framskjuten", "Tillbakadragen"];
/* cheekbones and jawline (faces.py BONES, JAWS): 0 = as the face shape has them */
export const BONES = ["Vanliga", "Höga", "Markerade", "Runda"], JAWS = ["Vanlig", "Mjuk", "Markerad", "Smal"];
export const EYES = ["Mandel", "Runda", "Utan veck", "Tunga lock", "Kattögon", "Valpögon", "Djupa", "Smala", "Sömniga", "Stora", "Små", "Små runda", "Glada", "Rävögon", "Utstående"];
export const BROWS = ["Mjuka", "Böjda", "Kraftiga", "Raka", "Tunna", "Höga", "Buskiga", "Vinklade", "Platta", "Sammanvuxna", "Lyfta", "Fluffiga", "Hårstrå", "Ett snitt", "Två snitt"];
/* the brows are shown in the order of David's sheet of ten (1-10); the saved numbers stay places in BROWS, so new kinds go last there */
export const BROW_ORDER = [0, 3, 5, 1, 6, 4, 7, 8, 2, 9, 10, 11, 12, 13, 14];
/* the noses (faces.py NOSES): 5-12 after David 2026-12-23 asked for real kinds and not only higher or lower, the most common first */
export const NOSES = ["Liten", "Lång", "Bred", "Uppnäsa", "Markerad", "Köttig", "Platt och bred", "Lång och bred", "Romersk", "Örnnäsa", "Knappnäsa", "Rak", "Stora näsborrar"];
/* the mouth's expression; the shape of the lips is chosen apart from it (LIPS) and stays the same when the figure laughs */
export const MOUTHS = ["Leende", "Skratt", "Lugn", "Snett leende", "Brett leende", "Allvarlig"];
export const LIPS = ["Naturliga", "Fylliga", "Tunna", "Breda", "Små", "Hjärtformade", "Fyllig underläpp", "Fyllig överläpp", "Runda", "Tydlig båge", "Breda och fylliga", "Raka"];
export const BEARDS = ["Inget", "Stubb", "Mustasch", "Hakskägg", "Kort skägg", "Helskägg", "Långt skägg", "Cirkelskägg", "Kantskägg", "Spetsskägg", "Ankarskägg"];
/* the piece of each beard in the file (tools/avatar/beards.py; stubble is drawn on the skin), and the order the design page shows them in */
export const BEARD_IDS = ["", "", "mous", "soul", "short", "full", "long", "circle", "chin", "vandyke", "anchor"], BEARD_ORDER = [0, 1, 4, 5, 6, 7, 8, 2, 9, 10, 3];
export const HEIGHTS = ["Kort", "Mellan", "Lång"];
/* girl or boy, asked first in grades 7-9 (David 2026-12-23). "" = the body everybody has up to grade 6, also for looks saved before the question was there */
export const KINDS = opts([["girl", "Tjej"], ["boy", "Kille"]]);
export const BODIES = 8;
/* the builds (BUILD in figure.ts): the name of each saved number, and the order on the design page from thin to heavy */
export const BODY_NAMES = ["Mellan", "Bredare", "Mullig", "Smal", "Sportig", "Stark", "Rund", "Kraftig"], BODY_ORDER = [3, 0, 1, 4, 5, 2, 6, 7];
export const HAIR_NAMES = ["Svart", "Mörkbrunt", "Brunt", "Ljusbrunt", "Mörkblont", "Blont", "Rött", "Grått", "Blått", "Rosa"], EYE_NAMES = ["Bruna", "Mörkbruna", "Hasselbruna", "Gröna", "Blå", "Grå"];
export const COLOURS: [string, string][] = [["white", "Vit"], ["grey", "Grå"], ["black", "Svart"], ["navy", "Marinblå"], ["blue", "Blå"], ["sky", "Ljusblå"], ["teal", "Turkos"], ["green", "Grön"], ["yellow", "Gul"], ["orange", "Orange"], ["red", "Röd"], ["pink", "Rosa"], ["purple", "Lila"], ["sand", "Sand"]];
/* coats and jackets come in the quieter colours of outdoor clothes too */
export const COAT_COLOURS: [string, string][] = [...COLOURS, ["ecru", "Naturvit"], ["beige", "Beige"], ["camel", "Kamel"], ["brown", "Ljusbrun"], ["cocoa", "Mörkbrun"], ["sage", "Salviagrön"], ["olive", "Olivgrön"], ["burgundy", "Vinröd"], ["denimL", "Ljus jeansblå"], ["midnight", "Mörkblå"], ["charcoal", "Mörkgrå"], ["graphite", "Grafit"], ["denimM", "Jeansblå"], ["biscuit", "Sandbeige"]];
export const DENIMS: [string, string][] = [["denim", "Blå"], ["denimD", "Mörkblå"], ["denimL", "Ljusblå"], ["black", "Svart"], ["grey", "Grå"], ["white", "Vit"], ["ecru", "Krämvit"], ["petrol", "Petrolblå"], ["ashblack", "Tvättad svart"]];
/* trousers and skirts that are not of denim: the calm colours first, as they are worn, then the bright ones */
export const BOTTOM_COLOURS: [string, string][] = [["black", "Svart"], ["charcoal", "Mörkgrå"], ["grey", "Grå"], ["midnight", "Mörkblå"], ["navy", "Marinblå"], ["stone", "Beige"], ["cream", "Krämvit"], ["dune", "Varm beige"], ["khaki", "Khaki"], ["fawn", "Kamel"], ["chestnut", "Brun"], ["terracotta", "Terrakotta"], ["burgundy", "Vinröd"], ["rose", "Gammelrosa"], ["moss", "Oliv"], ["mint", "Salvia"], ["forest", "Mörkgrön"], ...COLOURS.filter(([id]) => !["black", "grey", "navy"].includes(id))];

const num = (v: unknown, n: number, d = 0) => typeof v === "number" && v >= 0 && v < n && v % 1 === 0 ? v : d;
const one = (v: unknown, o: Opt[], d: string) => o.some(x => x.id === v) ? String(v) : d;
const frame = (v: unknown, d: string) => typeof v === "string" && (Object.hasOwn(FRAME, v) || Object.hasOwn(CLOTH, v)) ? v : d;
const colour = (v: unknown, d: string) => typeof v === "string" && Object.hasOwn(CLOTH, v) ? v : d;
/* before the lips had their own list, mouth 4 and 5 were full and small lips: such a look keeps those lips, with the plain smile */
const mouthOf = (l: Partial<Look3>) => l.lips == null && (l.mouth === 4 || l.mouth === 5) ? {mouth: 0, lips: l.mouth === 4 ? 1 : 4} : {mouth: num(l.mouth, MOUTHS.length), lips: num(l.lips, LIPS.length)};
/* a saved look may be older than this version (or come from another device): unknown values fall back to the start look */
/* a figure that was saved in a piece that is held back now keeps it on */
const held = (kind: string) => opts(WAITING.filter(w => w.startsWith(kind + "-")).map(w => [w.slice(kind.length + 1), ""]));
export function clean(l: Partial<Look3>): Look3 {
  const s = START, bottom = one(l.bottom, [...BOTTOMS, ...held("bot")], s.bottom), old = l.hair === "hijab", lashK = l.lashK === undefined ? +!!l.lash : num(l.lashK, LASHES.length);
  return {
    skin: num(l.skin, SKIN.length, s.skin), face: l.face === 6 ? 8 : num(l.face, FACES.length), chin: num(l.chin, CHINS.length), nose: num(l.nose, NOSES.length), eye: num(l.eye, EYES.length), eyes: num(l.eyes, EYEC.length), ...mouthOf(l), brow: num(l.brow, BROWS.length), beard: num(l.beard, BEARDS.length), body: num(l.body, BODIES),
    freck: !!l.freck, lash: lashBand(lashK), gloss: !!l.gloss,
    bone: num(l.bone, BONES.length), jaw: num(l.jaw, JAWS.length), dimple: !!l.dimple,
    hair: one(l.hair, HAIRS, s.hair), hairC: num(l.hairC, HAIRC.length, s.hairC), scarfC: colour(l.scarfC, s.scarfC),
    glass: one(l.glass, GLASSES, ""), glassC: frame(l.glassC, s.glassC), phones: one(l.phones, PHONES, ""), phonesC: frame(l.phonesC, s.phonesC), rings: one(l.rings, RINGS, ""), ringsC: frame(l.ringsC, s.ringsC),
    top: one(l.top, TOPS, s.top), topC: colour(l.topC, s.topC), bottom, botC: colour(l.botC, JEANS.includes(bottom) ? "denim" : "navy"), shoes: one(l.shoes, SHOES, s.shoes), shoesC: colour(l.shoesC, s.shoesC), h: num(l.h, HEIGHTS.length, 1),
    hat: one(l.hat, HATS, ""), hatC: colour(l.hatC, s.hatC), brand: typeof l.brand === "string" && BRANDABLE.includes(String(l.hat)) ? l.brand : "",
    /* the hijab used to be a hairstyle: such a look gets the hijab as its cloth, in the colour it had */
    ...(old ? {hair: "long", cover: "hijab", coverC: colour(l.scarfC, s.coverC)} : {cover: one(l.cover, COVERS, ""), coverC: colour(l.coverC, s.coverC)}),
    dress: one(l.dress, DRESSES, ""), dressC: colour(l.dressC, s.dressC),
    bag: one(l.bag, BAGS, ""), bagC: colour(l.bagC, s.bagC),
    kind: one(l.kind, KINDS, ""),
    /* makeup: none unless chosen. A look from before the lash kinds keeps its lashes as the natural ones */
    mole: num(l.mole, 1 << MOLES.length), moleS: !!l.moleS, moleZ: num(l.moleZ, MOLE_SIZES.length, 1), moleC: num(l.moleC, MOLE_COLOURS.length),
    freckK: num(l.freckK, FRECKS.length), lashK, rouge: num(l.rouge, ROUGES.length), contour: num(l.contour, CONTOURS.length), shadow: num(l.shadow, SHADOWS.length), stick: num(l.stick, STICKS.length),
    selfie: SELFIE_IDS.includes(String(l.selfie)) ? String(l.selfie) : "",
  };
}
/* Freckles and makeup, painted on the face picture (makeup.ts). Kept natural and light, for pupils of 8 to 15.
   Freckles, beauty marks and lashes are for everybody; blush, contour, eyeshadow and lipstick are shown on the design page from grade 7 (MAKEUP_OLDER). 0 means none in every list but FRECKS */
export const MAKEUP_OLDER = true;
/* beauty marks, several at a time: bit i of `mole` = place i. New places go last (at most 30) */
export const MOLES = ["Över läppen", "Under ögat", "På kinden", "Vid ögonvrån", "Vid mungipan", "Under läppen", "På hakan", "Vid käken"];
export const MOLE_SIZES = ["Små", "Mellan", "Stora"], MOLE_COLOURS = [{c: "#6b3a22", name: "Brun"}, {c: "#1b1615", name: "Mattsvart"}];
/* freck switches freckles on, freckK says which kind */
export const FRECKS = ["Strödda", "Över näsan", "Många", "Få", "Kinderna"];
/* 0 = none, 1 = only the dark line along the lid, the others are single hairs (lashes.ts), 5 = a few at the outer corner (lash is false then, as in looks that are saved already). LASH_ORDER = how they lie on the page; new ones go last here */
export const LASHES = ["Inga", "Linje", "Långa", "Fylliga", "Med underfransar", "Lätta", "Svepande", "Ytterst"], LASH_ORDER = [0, 2, 3, 6, 1, 7, 5, 4];
export const lashBand = (k: number) => k > 0 && k !== 5;
export const ROUGES: {name: string; c: string}[] = [{name: "Inget", c: ""}, {name: "Rosa", c: "#ee8aa0"}, {name: "Persika", c: "#f39c7c"}, {name: "Korall", c: "#ee7a6a"}, {name: "Bär", c: "#c9566f"}, {name: "Solkysst", c: "#e88a66"}];
export const CONTOURS = ["Ingen", "Kindben", "Kindben och käke", "Lyster", "Kontur och lyster"];
/* eyeshadow: soft colours; shine = a little glitter that catches the light */
export const SHADOWS: {name: string; c: string; shine?: number}[] = [{name: "Ingen", c: ""}, {name: "Naturell", c: "#b98a72"}, {name: "Brun", c: "#8a5a40"}, {name: "Rosa", c: "#e1909e"}, {name: "Persika", c: "#eea27c"}, {name: "Brons", c: "#b0703c", shine: 1}, {name: "Lila", c: "#8a78c8"}, {name: "Blågrå", c: "#7f97b8"}, {name: "Guld", c: "#d4a85a", shine: 1}];
export const STICKS: {name: string; c: string}[] = [{name: "Inget", c: ""}, {name: "Rosa", c: "#e0708a"}, {name: "Persika", c: "#ee8c74"}, {name: "Korall", c: "#e4625a"}, {name: "Hallon", c: "#c63e62"}, {name: "Bär", c: "#9c3452"}, {name: "Röd", c: "#c9343a"}];
/* ---------- girl or boy ---------- */
/* What turns a girl's figure into a boy (HIS) and a boy's into a girl (HERS), one line for each part: the piece that goes, and the one that takes its place.
   David 2026-12-24: only the body differed on the two cards of the question girl or boy, so a girl stood on both. Used for the cards, the change under Kropp, the suggestions and Slumpa; by hand everybody can choose everything.
   A new piece that only suits a girl or only a boy goes in here. What stands in both tables suits both, but the other card shows something else */
type Swap = Partial<Record<keyof Look3, Record<string, string | number | boolean>>>;
const none = (l: readonly unknown[]) => Object.fromEntries(l.slice(1).map((_, i) => [i + 1, 0])), off = (l: Opt[], to = "") => Object.fromEntries(l.filter(o => o.id).map(o => [o.id, to]));
export const HIS: Swap = {
  hair: {long: "quiff", wavy: "messy", pony: "quiff", braids: "sidefringe", bun: "quiff", bob: "sidefringe", wavyfringe: "messy", shoulder: "curtain", spacebuns: "spiky", sidebraid: "spiky", updo: "quiff", layers: "curtain", curly: "fade", afro: "fade", twists: "fade", locs: "crop", cornrows: "crop", tails: "messy", boxbraids: "curltop", puffs: "fade", french: "choppy", halfup: "wave", blunt: "bowl", asymbob: "sweep", bunsfringe: "choppy", bunfringe: "choppy", sidepony: "quiff", loclong: "shortlocs", boxbuns: "shortlocs", tightcurls: "curltop", highpuff: "fade"},
  cover: {classic: "", hijab: "", drape: "", sport: "", wrap: ""},
  brow: {0: 3, 1: 3, 4: 3, 5: 3, 7: 3, 10: 3, 12: 3},
  glass: {cat: "square"}, glassC: {pink: "ink", purple: "ink", plum: "ink", rose: "silver"}, rings: off(RINGS),
  top: {blouse: "shirt", cropknit: "knit", softcardi: "cardigan", collarknit: "knit", peplum: "shirt", bowblouse: "shirt", shorthood: "hoodie", cropdenim: "jeansopen", princess: "coat", tweed: "openblazer", teddy: "pilot", puffbelt: "puffshort", biker: "suede"}, bottom: {...off(SKIRTS, "jeans"), leggings: "jog", palazzo: "suit", flare: "straight", flarepant: "chino", leopard: "check", hiwide: "wide", hiflare: "straight", himom: "jeans", hipleat: "suit", bowpant: "chino", hiflower: "wide", culotte: "shorts", softflower: "linen", ribwide: "widejog", cordflare: "corduroy"}, dress: off(DRESSES), shoes: {ballet: "sneak"}, bag: {cross: "backpack", heart: "backpack", cloud: "backpack", bucket: "backpack", quilt: "backpack", baguette: "backpack", bow: "backpack", handbag: "backpack", pleat: "backpack"},
  lashK: none(LASHES), gloss: {true: false}, rouge: none(ROUGES), contour: none(CONTOURS), shadow: none(SHADOWS), stick: none(STICKS),
};
export const HERS: Swap = {
  hair: {short: "shoulder", messy: "wavy", quiff: "pony", curtain: "layers", fade: "curly", crop: "bob", sidefringe: "wavyfringe", spiky: "sidebraid", afro: "curly", twists: "braids", locs: "braids", cornrows: "braids", mullet: "shoulder", curltop: "curly", bowl: "blunt", mohawk: "sidepony", choppy: "bunsfringe", wave: "asymbob", sweep: "asymbob", shortlocs: "loclong"},
  cover: {ghutra: "", shemagh: ""},
  brow: {2: 0, 3: 0, 6: 0, 8: 0, 9: 0},
  beard: none(BEARDS),
};
const swaps = (f: keyof Look3, v: unknown, kind: string) => Object.hasOwn((kind === "boy" ? HIS : HERS)[f] || {}, String(v));
/* does this piece suit a girl, or a boy? Without an answer ("") everything does */
export const suits = (f: keyof Look3, v: unknown, kind: string) => !kind || !swaps(f, v, kind) || swaps(f, v, kind === "boy" ? "girl" : "boy");
/* what a figure looks like now, whatever body it has. A beard or a ghutra is a boy's; otherwise one piece that only suits a girl is enough. No trousers say it, only a skirt: a figure with short hair in leggings is still a boy */
const SIGNS = ["hair", "cover", "glass", "top", "dress", "lashK", "gloss", "rouge", "shadow", "stick"] as const;
export const seems = (l: Look3) => (["beard", "cover"] as const).some(f => !suits(f, l[f], "girl")) || SIGNS.every(f => suits(f, l[f], "boy")) && !SKIRTS.some(o => o.id === l.bottom) ? "boy" : "girl";
/* the same pupil as a girl or as a boy. A figure that looks like one already only gets the body. Otherwise skin, face, eyes, colours, height, build and all clothes that suit both stay */
export function asKind(l: Look3, kind: string): Look3 {
  if (!kind || seems(l) === kind) return {...l, kind};
  const n: Record<string, unknown> = {...l, kind}; for (const [f, t] of Object.entries(kind === "boy" ? HIS : HERS)) if (Object.hasOwn(t, String(n[f]))) n[f] = t[String(n[f])];
  if (kind === "girl") { n.lashK = l.lashK || 1; n.gloss = true; if (l.hair === "bald" || l.cover === "turban") n.rings = l.rings || "hoop"; } // no hair to tell her by
  if (JEANS.includes(String(n.bottom)) && !JEANS.includes(l.bottom) && !DENIMS.some(d => d[0] === l.botC)) n.botC = "denim"; // a skirt has become jeans
  return clean(n);
}
/* A change between girl and boy that can be taken back, so that nothing the pupil has designed is lost: the look before it and the look it gave.
   Going back, what has not been touched since gets its old value, and what has been picked since stays, unless it doesn't suit */
export type Turn = {was: Look3; got: Look3};
export function turn(l: Look3, kind: string, last: Turn | null): [Look3, Turn | null] {
  const from = l.kind || seems(l); if (from === kind) return [{...l, kind}, last];
  const got = last && last.was.kind === kind ? clean(Object.fromEntries(Object.entries(l).map(([f, v]) => { const k = f as keyof Look3; return [f, v === last.got[k] || !suits(k, v, kind) ? last.was[k] : v]; }))) : asKind(l, kind);
  return [got, {was: {...l, kind: from}, got}];
}

/* What a girl meets first in the lists of clothes, in this order; the rest follows as it lies in the lists above. A boy gets what only suits a girl (HIS) last. Everything is still there for everybody.
   David 2026-12-24, after he had chosen the girl: "I see no girls' clothes, only the boys'". They were all there, but the lists began with the same hoodies for both */
const HER_FIRST: Partial<Record<keyof Look3, string[]>> = {
  top: ["cropknit", "softcardi", "collarknit", "peplum", "bowblouse", "shorthood", "cropdenim", "tweed", "teddy", "puffbelt", "biker", "princess", "blouse", "cardigan", "knit", "turtle", "stripe", "shirt", "checkblazer", "openblazer", "schoolblazer", "wrap", "coat", "trench", "jeansopen", "puffshort", "suede", "pea", "denim", "pufflong"],
  bottom: ["pleat", "satin", "tiered", "tartan", "aline", "plisse", "leggings", "flare", "palazzo", "wide", "flarepant", "leopard", "hiwide", "hiflare", "hipleat", "bowpant", "hiflower", "himom", "softflower", "ribwide", "culotte", "cordflare"],
  dress: ["tiered", "flower", "wrap", "satin", "flutter", "cordbib", "bow", "shirt", "ruffle", "wine"],
  shoes: ["ballet", "sandal", "loafer", "white", "canvas", "high", "chelsea", "laceboot"], bag: ["quilt", "heart", "bow", "baguette", "citypack", "handbag", "pleat", "cross", "bucket", "cloud", "tote", "owl"],
};
export function inOrder(f: keyof Look3, l: Opt[], who: string): Opt[] {
  const her = HER_FIRST[f] || [], place = (o: Opt) => !o.id ? -1 : who === "girl" ? her.indexOf(o.id) + 1 || her.length + 1 : who === "boy" ? +!suits(f, o.id, "boy") : 0;
  return [...l].sort((a, b) => place(a) - place(b));
}

/* ready figures to start from, so nobody begins with an empty page */
export const READY: Look3[] = ([
  {skin: 1, hair: "long", hairC: 2, lash: true, gloss: true, top: "hoodie", topC: "purple", bottom: "jeans", botC: "denimL", shoesC: "white"},
  {skin: 1, hair: "short", hairC: 2, brow: 3, body: 1, top: "tee", topC: "sky", bottom: "jeans", botC: "denimD", shoesC: "white"},
  {skin: 3, hair: "long", cover: "classic", coverC: "teal", lash: true, gloss: true, brow: 1, eye: 4, eyes: 2, top: "knit", topC: "sand", bottom: "maxi", botC: "navy", shoesC: "white"},
  {skin: 4, face: 3, hair: "fade", hairC: 0, brow: 3, body: 1, eyes: 1, mouth: 1, top: "jacket", topC: "red", bottom: "jog", botC: "black", shoes: "high", shoesC: "red"},
  {skin: 0, face: 1, hair: "braids", hairC: 6, scarfC: "yellow", freck: true, lash: true, eye: 1, eyes: 3, mouth: 1, top: "stripe", topC: "navy", bottom: "shorts", botC: "sand", shoesC: "yellow"},
  {skin: 2, face: 1, hair: "curtain", hairC: 1, chin: 2, body: 1, eye: 2, eyes: 1, mouth: 3, glass: "round", top: "knit", topC: "navy", bottom: "jeans", botC: "sand", shoesC: "white"},
  {skin: 6, face: 4, hair: "afro", hairC: 0, lash: true, gloss: true, nose: 2, mouth: 0, lips: 1, eyes: 1, top: "tee", topC: "yellow", bottom: "skirt", botC: "denimD", shoes: "high", shoesC: "white"},
  {skin: 0, face: 1, hair: "messy", hairC: 5, freck: true, nose: 3, eyes: 4, top: "hoodie", topC: "teal", bottom: "jog", botC: "grey", shoesC: "white"},
  /* girls in dresses, skirts and blouses */
  {skin: 1, hair: "wavy", hairC: 2, lashK: 2, gloss: true, eye: 1, mouth: 1, dress: "tiered", dressC: "wisteria", top: "blouse", topC: "white", bottom: "pleat", botC: "navy", shoes: "ballet", shoesC: "cream"},
  {skin: 0, face: 1, hair: "pony", hairC: 5, scarfC: "navy", lashK: 2, gloss: true, eyes: 4, mouth: 1, top: "blouse", topC: "white", bottom: "tartan", botC: "burgundy", shoes: "loafer", shoesC: "black"},
  {skin: 3, hair: "long", cover: "drape", coverC: "sand", lashK: 2, gloss: true, brow: 1, eye: 4, eyes: 1, dress: "ruffle", dressC: "reed", top: "knit", topC: "sand", bottom: "maxi", botC: "navy", shoes: "white", shoesC: "white"},
  {skin: 2, face: 1, hair: "bob", hairC: 1, lashK: 2, gloss: true, eye: 2, eyes: 1, glass: "round", top: "cardigan", topC: "mocha", bottom: "satin", botC: "mint", shoes: "laceboot", shoesC: "black"},
  {skin: 6, face: 4, hair: "puffs", hairC: 0, scarfC: "yellow", lashK: 2, gloss: true, nose: 2, lips: 1, eyes: 1, mouth: 1, top: "stripe", topC: "navy", bottom: "tiered", botC: "rose", shoes: "white", shoesC: "white"},
  {skin: 0, face: 1, hair: "braids", hairC: 6, scarfC: "teal", freck: true, lashK: 2, eye: 1, eyes: 3, dress: "cordbib", dressC: "hazel", top: "knit", topC: "white", bottom: "cordskirt", botC: "chestnut", shoes: "canvas", shoesC: "burgundy"},
  {skin: 4, face: 3, hair: "curly", hairC: 0, lashK: 2, gloss: true, lips: 1, eyes: 1, mouth: 1, top: "jeansopen", topC: "denimM", bottom: "tiers", botC: "cream", shoes: "high", shoesC: "white"},
  {skin: 1, hair: "halfup", hairC: 0, scarfC: "navy", lashK: 2, gloss: true, eye: 2, dress: "flower", dressC: "navy", top: "blouse", topC: "white", bottom: "maxi", botC: "navy", shoes: "ballet", shoesC: "black"},
] as Partial<Look3>[]).map(clean);
/* which of them are offered and in what order: to a girl those in girls' clothes first, to a boy the boys. The first one also stands for the answer on the question girl or boy, and is what the figure becomes */
const OFFER: Record<string, number[]> = {girl: [8, 9, 10, 11, 12, 13, 14, 15, 0, 2, 4, 6], boy: [1, 3, 5, 7, 0, 2, 4, 6], "": [0, 1, 8, 3, 2, 5, 9, 7, 12, 4, 10, 6]};
export const firstFor = (kind: string) => OFFER[kind] || OFFER[""];
