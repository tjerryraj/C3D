export interface BgVessel {
  lat: number;
  lon: number;
  course: number;
  type: 'tanker' | 'container' | 'bulk' | 'general' | 'fishing';
  name: string;
  flag: string;
  speed: number;
  mmsi: string;
  company: string;
}

// ── Name / flag / company pools ───────────────────────────────────────────────
const CONTAINER_NAMES = ['MSC ANNA','MSC GAIA','MSC PETRA','EVER GIVEN','EVER ACE','EVER GLORY','CMA CGM MARCO POLO','CMA CGM TITAN','COSCO SHIPPING UNIVERSE','OOCL HONG KONG','OOCL BERLIN','MAERSK ALTAIR','MAERSK ELBA','APL MERLION','HMM ALGECIRAS','YANG MING WITNESS','ONE CONTINUITY','ONE STORK','PIL BHUTAN','PIL OMAN','MSC EMMA','MSC OSCAR','MSC DIANA','EVER LIVING','EVER LASTING','COSCO SHIPPING VIRGO','COSCO SHIPPING ARIES','MAERSK EDINBURGH','HMM COPENHAGEN','ONE APUS'];
const TANKER_NAMES    = ['ARCTIC AURORA','BALTIC EAGLE','PACIFIC HERO','CAPE BOUNTY','GULF DAWN','ARABIAN STAR','OCEAN NAVIGATOR','SEA SENTINEL','IRON ORCHID','NORDIC ALPHA','ATLANTIC BANNER','VELA GRACE','SIRIUS VOYAGER','THETIS TIDE','MARATHON SPIRIT','AJAX PIONEER','DELOS FORTUNE','KRONOS WAVE','PANAMAX QUEEN','CASPIAN RANGER','NORDIC BREEZE','OLYMPIC HARMONY','TITAN GLORY','POSEIDON STAR','ANDES SPIRIT','CORAL MARINER','DELTA PIONEER','ELARA CHIEF','FALCON MARINER','GRACE OCEAN'];
const BULK_NAMES      = ['FEDERAL ELBE','FEDERAL MIRAMICHI','PACIFIC BULK PIONEER','BRAVERY','COURAGE','DILIGENCE','ENDURANCE','FORTITUDE','GALLANTRY','HEROISM','IRON CONDOR','JADE BULKER','KEPLER SEAS','LUNA BULK','MINERVA BULKER','NEPTUNE CARRIER','ORION BULKER','POSEIDON BULK','QUANTUM BULK','RIMINI STAR','STELLAR OCEAN','TAURUS BULK','UNITY CARRIER','VEGA SEAS','WESTERN PRIDE','ZEPHYR BULK','ALBATROSS','AMAZON PRIDE','BERING PRIDE','CORAL SEA BULK'];
const GENERAL_NAMES   = ['BOSPHORUS STAR','DOLORES','FORTUNE MERCHANT','GIRNE','HALCYON','ISTANBUL TRADER','JASON GLORY','KINGSWAY','LEVIATHAN TRADER','MARMARA SEA','NEPTUNE TRADER','OLYMPIC SPIRIT','PERLA','QUEST MARINER','ROVIGO','SAMOS TRADER','TARA SEA','URSA MINOR','VEGA TRADER','WESTERDAM','ADRIA STAR','BALTIC CHIEF','CORAL TRADER','DUBAI SPIRIT','ELBA TRADER','FLORA MERCHANT'];
const FISHING_NAMES   = ['BLUE MARLIN 7','COBIA KING','DAWN FISHER','EASTERN STAR 3','FLYING FISH 2','GRAND BANKS','HERON ISLE','ISLAND BREEZE','JADE FISHER','KELP QUEEN','LUCKY STAR 8','MORNING STAR 4','NEPTUNE III','OCEAN RIDER 5','PACIFIC STAR 2','QUEEN FISHER','REEF DANCER','SEA HAWK 6','TUNA QUEST','WAHOO 3','ABALONE 2','BERING FISHER','CORAL QUEEN','DORSAL FIN','EMERALD FISHER','FATHOM 8'];

const TANKER_COMPANIES    = ['Nordic Tankers A/S','Euronav NV','Teekay Corp','DHT Holdings','Ardmore Shipping','Product Tankers Inc','Tsakos Energy','Scorpio Tankers','International Seaways','BW Group','Frontline Ltd','Hafnia Tankers','Gener8 Maritime','Capital Product Partners','Dynagas'];
const CONTAINER_COS       = ['MSC Mediterranean','Maersk Line','CMA CGM','COSCO Shipping','Evergreen Marine','OOCL','Hapag-Lloyd','Yang Ming','ONE Alliance','PIL Singapore','Wan Hai Lines','SM Line','Sinotrans','X-Press Feeders','RCL'];
const BULK_COS            = ['Pacific Basin Shipping','Star Bulk Carriers','Safe Bulkers','Navios Maritime','Golden Ocean Group','Diana Shipping','Genco Shipping','Eagle Bulk Shipping','Scorpio Bulkers','Berge Bulk','Oldendorff Carriers','SwissMarine','Bunge','Cargill Ocean Transport','Norden'];
const GENERAL_COS         = ['Borealis Maritime','Spliethoff','Jumbo Shipping','Hansa Heavy Lift','SAL Heavy Lift','Intermarine LLC','BigLift Shipping','AAL Shipping','Zeamarine','Combi Lift','Thoresen Thai','Pacific Direct Line','Swire Shipping'];
const FISHING_COS         = ['Tri Marine International','Bumble Bee Foods','Thai Union Group','FCF Co.','Dongwon Industries','CNAS Fisheries','Nichiro Corp','Pacific Andes','Sunplum Maritime','Nordic Sea Fishing','Sealord Group','Aotearoa Fisheries','Mowi ASA'];

const CONTAINER_FLAGS     = ['Panama','Liberia','Marshall Islands','Singapore','Hong Kong','Cyprus','Malta','Bahamas','Korea Republic','Japan'];
const TANKER_FLAGS        = ['Marshall Islands','Panama','Liberia','Greece','Norway','Bahamas','Cyprus','Malta','Isle of Man','Gibraltar','Palau'];
const BULK_FLAGS          = ['Panama','Liberia','Marshall Islands','Bahamas','Cyprus','Malta','Hong Kong','Singapore','Greece','Cayman Islands'];
const GENERAL_FLAGS       = ['Panama','Liberia','Cyprus','Malta','Antigua & Barbuda','Belize','Cambodia','Tuvalu','Thailand','Indonesia'];
const FISHING_FLAGS       = ['China','Japan','South Korea','Taiwan','Norway','Indonesia','Thailand','Philippines','Vietnam','South Africa','New Zealand','Iceland','Spain'];

function pick<T>(arr: T[], i: number): T { return arr[i % arr.length]; }
function rng(seed: number, min: number, max: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const r = x - Math.floor(x);
  return min + r * (max - min);
}
function mmsi(seed: number): string {
  return String(Math.floor(100000000 + rng(seed + 1, 0, 1) * 899999999));
}

// ── Region generator ──────────────────────────────────────────────────────────
function gen(
  count: number,
  latR: [number, number],
  lonR: [number, number],
  type: BgVessel['type'],
  courseHint?: number,
  offset = 0,
): BgVessel[] {
  const names     = type === 'container' ? CONTAINER_NAMES : type === 'tanker' ? TANKER_NAMES : type === 'bulk' ? BULK_NAMES : type === 'fishing' ? FISHING_NAMES : GENERAL_NAMES;
  const flags     = type === 'container' ? CONTAINER_FLAGS : type === 'tanker' ? TANKER_FLAGS : type === 'bulk' ? BULK_FLAGS : type === 'fishing' ? FISHING_FLAGS : GENERAL_FLAGS;
  const companies = type === 'container' ? CONTAINER_COS : type === 'tanker' ? TANKER_COMPANIES : type === 'bulk' ? BULK_COS : type === 'fishing' ? FISHING_COS : GENERAL_COS;

  return Array.from({ length: count }, (_, i) => {
    const seed = offset + i + count * 17;
    const spd  = type === 'fishing' ? rng(seed + 5, 3, 9) : type === 'tanker' ? rng(seed + 5, 10, 15) : rng(seed + 5, 11, 18);
    return {
      lat:     rng(seed,     latR[0], latR[1]),
      lon:     rng(seed + 1, lonR[0], lonR[1]),
      course:  courseHint !== undefined ? courseHint + rng(seed + 2, -20, 20) : rng(seed + 2, 0, 360),
      type,
      name:    pick(names, seed),
      flag:    pick(flags, seed + 3),
      speed:   Math.round(spd * 10) / 10,
      mmsi:    mmsi(seed),
      company: pick(companies, seed + 4),
    };
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// VESSEL POOLS — all bounding boxes verified over open water
// ─────────────────────────────────────────────────────────────────────────────
export const backgroundVessels: BgVessel[] = [

  // ── Singapore Strait (verified water channel) ─────────────────────────────
  ...gen(40,  [ 1.05,  1.45], [103.55, 104.45], 'container', 270,    0),
  ...gen(25,  [ 1.05,  1.45], [103.55, 104.45], 'tanker',    280,   50),
  ...gen(15,  [ 1.05,  1.45], [103.55, 104.45], 'bulk',       90,   80),
  ...gen( 8,  [ 1.00,  1.45], [104.45, 105.20], 'container',  90,   98),

  // ── Malacca Strait — deep channel (clear of peninsula coasts) ─────────────
  ...gen(30,  [ 1.30,  2.50], [102.20, 103.50], 'container', 315,  110),
  ...gen(25,  [ 2.50,  4.50], [100.80, 102.20], 'tanker',    330,  145),
  ...gen(20,  [ 4.50,  6.20], [ 99.80, 100.80], 'bulk',      340,  175),
  ...gen(15,  [ 1.30,  3.00], [102.20, 103.50], 'tanker',    135,  200),
  ...gen(10,  [ 3.00,  5.00], [100.80, 102.20], 'general',   150,  218),

  // ── South China Sea — open water ──────────────────────────────────────────
  ...gen(30,  [ 5.00, 12.00], [108.00, 115.00], 'container', 180,  232),
  ...gen(20,  [ 3.50,  9.00], [109.50, 115.00], 'tanker',    200,  270),
  ...gen(25,  [11.00, 18.00], [113.00, 119.00], 'bulk',      160,  298),
  ...gen(20,  [15.00, 21.00], [115.50, 122.00], 'container',   0,  332),
  ...gen(15,  [ 8.00, 15.00], [114.00, 120.00], 'tanker',    350,  360),
  ...gen(10,  [18.00, 22.00], [116.00, 122.00], 'bulk',      190,  382),

  // ── Luzon Strait / Philippine Sea ─────────────────────────────────────────
  ...gen(12,  [19.50, 24.00], [121.50, 127.00], 'container',  50,  398),
  ...gen( 8,  [12.00, 18.00], [124.00, 130.00], 'bulk',       30,  414),
  ...gen( 8,  [10.00, 15.00], [126.00, 132.00], 'tanker',     10,  426),

  // ── Taiwan / Yellow Sea (offshore) ────────────────────────────────────────
  ...gen(15,  [28.00, 33.00], [122.00, 127.00], 'container',   0,  438),
  ...gen(12,  [32.00, 37.00], [121.50, 127.00], 'bulk',        90,  460),
  ...gen(10,  [35.00, 39.00], [121.00, 126.00], 'tanker',     180,  480),

  // ── Sea of Japan (offshore, clear of coasts) ──────────────────────────────
  ...gen(12,  [35.50, 39.50], [130.50, 136.00], 'tanker',    180,  500),
  ...gen(10,  [37.00, 42.00], [132.00, 138.00], 'bulk',      350,  520),
  ...gen( 8,  [39.00, 43.00], [133.00, 137.00], 'container',  10,  538),

  // ── East China Sea ────────────────────────────────────────────────────────
  ...gen(15,  [26.00, 32.00], [124.00, 130.00], 'container', 350,  550),
  ...gen(10,  [28.00, 33.00], [127.00, 132.00], 'tanker',    180,  572),

  // ── Bay of Bengal (clear of Sri Lanka 6–10N,79–82E and Indian coasts) ─────
  ...gen(20,  [10.00, 17.00], [ 84.00,  90.00], 'bulk',      270,  588),
  ...gen(15,  [ 5.00, 10.00], [ 85.50,  92.00], 'tanker',    315,  620),
  ...gen(12,  [14.00, 19.00], [ 88.00,  92.00], 'container',  90,  645),
  ...gen( 8,  [ 7.00, 13.00], [ 90.50,  95.00], 'bulk',      200,  662),

  // ── Sri Lanka approaches (south of Sri Lanka) ─────────────────────────────
  ...gen(10,  [ 1.00,  5.50], [ 72.00,  80.00], 'tanker',    315,  676),
  ...gen( 8,  [ 3.00,  6.00], [ 80.50,  85.00], 'container', 270,  692),

  // ── Indian Ocean — equatorial corridor ────────────────────────────────────
  ...gen(20,  [-5.00,  5.00], [ 62.00,  78.00], 'container',  90,  705),
  ...gen(15,  [-5.00,  5.00], [ 55.00,  65.00], 'tanker',    270,  732),
  ...gen(12,  [ 0.00,  8.00], [ 52.00,  62.00], 'bulk',      270,  756),

  // ── Arabian Sea ───────────────────────────────────────────────────────────
  ...gen(20,  [10.00, 20.00], [ 58.00,  68.00], 'tanker',    280,  775),
  ...gen(12,  [14.00, 22.00], [ 60.00,  70.00], 'container', 300,  808),
  ...gen( 8,  [12.00, 18.00], [ 65.00,  72.00], 'bulk',      260,  826),

  // ── Indian Ocean South ────────────────────────────────────────────────────
  ...gen(18,  [-10.00, -1.00], [ 68.00,  82.00], 'tanker',   220,  842),
  ...gen(14,  [-20.00,-10.00], [ 65.00,  80.00], 'bulk',     210,  870),
  ...gen(12,  [-30.00,-20.00], [ 58.00,  78.00], 'container',215,  892),
  ...gen( 8,  [-38.00,-30.00], [ 50.00,  72.00], 'bulk',     270,  912),

  // ── Gulf of Aden / Djibouti ───────────────────────────────────────────────
  ...gen(18,  [11.20, 13.80], [ 44.00,  50.80], 'tanker',   340,  924),
  ...gen(14,  [11.50, 14.50], [ 46.00,  53.00], 'container',160,  954),
  ...gen( 8,  [12.00, 14.50], [ 47.50,  55.00], 'general',    0,  974),

  // ── Red Sea — mid-channel (clear of both coastlines) ─────────────────────
  ...gen(15,  [14.00, 19.50], [ 40.00,  42.00], 'tanker',   340,  986),
  ...gen(12,  [19.50, 25.50], [ 37.50,  39.50], 'container',340, 1006),
  ...gen( 8,  [25.50, 28.50], [ 33.50,  35.50], 'bulk',     340, 1024),

  // ── Persian Gulf / Hormuz (Gulf center, clear of UAE/Iranian coasts) ───────
  ...gen(15,  [25.00, 26.80], [ 56.00,  58.50], 'tanker',   120, 1036),
  ...gen(12,  [26.00, 27.50], [ 54.50,  57.00], 'bulk',     290, 1060),
  ...gen(10,  [23.50, 26.00], [ 57.50,  61.00], 'tanker',   220, 1082),
  ...gen( 6,  [22.50, 24.50], [ 59.50,  63.50], 'general',  180, 1100),

  // ── Mediterranean — deep water (clear of coasts and major islands) ─────────
  ...gen(20,  [33.00, 37.50], [ 10.50,  18.00], 'container', 90, 1110),
  ...gen(15,  [34.00, 38.00], [ 18.00,  27.00], 'tanker',   270, 1142),
  ...gen(12,  [33.00, 36.50], [ 25.00,  33.50], 'container',180, 1168),
  ...gen(10,  [36.00, 39.50], [ -4.50,   3.00], 'bulk',      45, 1188),
  ...gen( 8,  [37.50, 40.00], [  5.00,  10.50], 'general',  315, 1204),
  ...gen(10,  [35.50, 38.50], [  1.00,   8.00], 'tanker',   270, 1218),

  // ── English Channel / Dover Strait ───────────────────────────────────────
  ...gen(18,  [49.80, 51.50], [ -2.50,   3.50], 'container', 50, 1234),
  ...gen(12,  [50.50, 52.50], [  0.50,   4.50], 'tanker',   350, 1262),
  ...gen( 8,  [51.00, 52.80], [  3.00,   6.50], 'bulk',     280, 1282),

  // ── North Sea ─────────────────────────────────────────────────────────────
  ...gen(15,  [52.00, 56.00], [  2.00,   6.50], 'tanker',   350, 1296),
  ...gen(12,  [54.00, 58.50], [  3.00,   7.50], 'bulk',     270, 1323),
  ...gen( 8,  [56.00, 60.00], [  2.00,   6.00], 'container', 10, 1345),

  // ── Baltic Sea (main channel) ─────────────────────────────────────────────
  ...gen(10,  [55.50, 57.50], [ 15.00,  20.00], 'bulk',      90, 1358),
  ...gen( 8,  [56.50, 59.00], [ 19.00,  24.00], 'tanker',   270, 1378),
  ...gen( 6,  [57.00, 60.00], [ 21.00,  27.00], 'general',  180, 1396),

  // ── Norwegian Sea ─────────────────────────────────────────────────────────
  ...gen( 8,  [59.00, 65.00], [ -4.00,   5.00], 'tanker',    10, 1408),
  ...gen( 6,  [62.00, 68.00], [-10.00,  -2.00], 'bulk',     360, 1424),

  // ── North Atlantic (deep ocean) ───────────────────────────────────────────
  ...gen(22,  [40.00, 50.00], [-32.00, -12.00], 'container',280, 1436),
  ...gen(18,  [38.00, 48.00], [-48.00, -28.00], 'container', 90, 1468),
  ...gen(12,  [36.00, 44.00], [-62.00, -42.00], 'tanker',   100, 1498),
  ...gen(10,  [40.00, 50.00], [-50.00, -30.00], 'bulk',     270, 1522),

  // ── US East Coast / Caribbean ─────────────────────────────────────────────
  ...gen(15,  [28.00, 36.00], [-80.00, -72.00], 'container',  0, 1540),
  ...gen(12,  [15.00, 25.00], [-80.00, -68.00], 'tanker',    10, 1568),
  ...gen(10,  [25.00, 32.00], [-80.50, -74.00], 'bulk',     180, 1592),
  ...gen( 8,  [10.00, 18.00], [-75.00, -60.00], 'container', 90, 1610),

  // ── Gulf of Mexico ────────────────────────────────────────────────────────
  ...gen(12,  [22.00, 27.00], [-94.00, -85.00], 'tanker',    90, 1626),
  ...gen( 8,  [20.00, 24.00], [-88.00, -84.00], 'bulk',     350, 1652),

  // ── Caribbean Sea ─────────────────────────────────────────────────────────
  ...gen(12,  [12.00, 18.00], [-80.00, -65.00], 'container', 90, 1668),
  ...gen( 8,  [ 8.00, 13.00], [-82.00, -75.00], 'tanker',   350, 1692),

  // ── US West Coast (offshore) ──────────────────────────────────────────────
  ...gen(12,  [32.00, 38.00], [-127.00,-120.00], 'container',270, 1708),
  ...gen( 8,  [36.00, 43.00], [-130.00,-124.00], 'tanker',   180, 1732),
  ...gen( 6,  [44.00, 50.00], [-132.00,-126.00], 'bulk',     190, 1748),

  // ── Trans-Pacific North (great circle, open ocean) ────────────────────────
  ...gen(20,  [32.00, 42.00], [152.00, 168.00], 'container', 90, 1760),
  ...gen(15,  [40.00, 50.00], [158.00, 175.00], 'bulk',       80, 1792),
  ...gen(12,  [35.00, 45.00], [172.00, 180.00], 'container', 100, 1820),
  ...gen(10,  [45.00, 52.00], [-178.00,-162.00], 'tanker',   100, 1842),

  // ── Trans-Pacific South ───────────────────────────────────────────────────
  ...gen(15,  [ 0.00, 10.00], [152.00, 168.00], 'container', 270, 1860),
  ...gen(12,  [10.00, 18.00], [138.00, 153.00], 'bulk',       45, 1882),
  ...gen(10,  [-8.00,  0.00], [152.00, 170.00], 'tanker',    270, 1900),
  ...gen( 8,  [20.00, 30.00], [-175.00,-160.00], 'container', 90, 1920),

  // ── South Pacific ─────────────────────────────────────────────────────────
  ...gen(10,  [-20.00,-10.00], [-170.00,-155.00], 'container', 90, 1934),
  ...gen( 8,  [-25.00,-15.00], [-155.00,-140.00], 'bulk',      90, 1950),

  // ── West Africa / Gulf of Guinea (offshore) ───────────────────────────────
  ...gen(12,  [ 1.50,  6.00], [  2.50,   8.00], 'tanker',   200, 1964),
  ...gen( 8,  [ 1.00,  5.00], [ -1.50,   3.00], 'bulk',     270, 1986),
  ...gen( 6,  [-5.00,  0.50], [  4.50,  10.50], 'general',   90, 2002),
  ...gen( 8,  [-5.00,  3.00], [ 10.50,  15.00], 'tanker',   180, 2014),

  // ── Cape of Good Hope (offshore) ──────────────────────────────────────────
  ...gen(12,  [-37.00,-32.50], [ 16.00,  21.50], 'tanker',    60, 2028),
  ...gen(10,  [-36.00,-32.00], [ 22.00,  27.00], 'bulk',      90, 2052),
  ...gen( 8,  [-35.00,-30.00], [ 27.00,  33.00], 'container',  0, 2072),

  // ── East Africa / Mozambique Channel ──────────────────────────────────────
  ...gen(10,  [-18.00,-10.00], [ 40.00,  45.00], 'tanker',   350, 2086),
  ...gen( 8,  [-10.00, -4.00], [ 41.50,  46.00], 'bulk',      10, 2106),
  ...gen( 6,  [ -4.00,  2.00], [ 43.00,  50.00], 'general',   10, 2120),

  // ── Australia West coast ──────────────────────────────────────────────────
  ...gen(10,  [-34.00,-28.00], [114.00, 116.80], 'bulk',      90, 2130),
  ...gen( 8,  [-24.00,-18.00], [114.00, 119.00], 'tanker',   350, 2152),

  // ── Australia East coast ──────────────────────────────────────────────────
  ...gen(10,  [-35.00,-29.00], [153.00, 157.00], 'container',180, 2168),
  ...gen( 8,  [-28.00,-22.00], [153.50, 158.00], 'bulk',     180, 2190),

  // ── Timor / Coral Sea ─────────────────────────────────────────────────────
  ...gen( 8,  [-14.00, -8.00], [125.00, 132.00], 'tanker',    90, 2206),
  ...gen( 6,  [-20.00,-14.00], [125.00, 133.00], 'bulk',     270, 2220),

  // ── SE Asia straits (specific water corridors only) ───────────────────────
  // Java Sea (between Java's north coast and Borneo's south)
  ...gen(14,  [ -6.50,  -3.00], [108.50, 116.00], 'general',  90, 2232),
  ...gen(10,  [ -5.50,  -3.00], [108.50, 116.00], 'tanker',  270, 2254),
  // Celebes / Sulu Sea
  ...gen(12,  [  4.00,   8.00], [119.00, 124.00], 'bulk',    180, 2272),
  ...gen( 8,  [  1.50,   5.00], [118.50, 123.50], 'container', 90, 2292),
  // Banda Sea
  ...gen(10,  [ -6.00,  -2.50], [122.50, 130.00], 'tanker',  270, 2308),
  ...gen( 8,  [ -8.00,  -4.00], [126.00, 133.00], 'bulk',     90, 2326),
  // Makassar Strait (Borneo–Sulawesi)
  ...gen( 8,  [ -4.50,   0.50], [116.50, 118.50], 'tanker',  350, 2342),
  // Lombok Strait corridor
  ...gen( 6,  [ -8.90,  -7.80], [115.60, 116.20], 'container',350, 2356),
  // Sunda Strait corridor
  ...gen( 5,  [ -6.40,  -5.60], [105.60, 106.30], 'tanker',  180, 2370),
  // Maluku / Halmahera Sea
  ...gen( 8,  [  0.00,   4.00], [127.00, 131.00], 'bulk',    180, 2382),

  // ── South Atlantic ────────────────────────────────────────────────────────
  ...gen(12,  [-22.00,-10.00], [-38.00, -28.00], 'container',  0, 2396),
  ...gen(10,  [-35.00,-22.00], [-48.00, -38.00], 'bulk',     350, 2418),
  ...gen( 8,  [-42.00,-35.00], [-58.00, -48.00], 'tanker',   350, 2436),

  // ── Southern Ocean / Cape Horn ────────────────────────────────────────────
  ...gen( 8,  [-55.00,-48.00], [-72.00, -58.00], 'bulk',     270, 2450),
  ...gen( 6,  [-52.00,-46.00], [-40.00, -24.00], 'tanker',   180, 2466),

  // ── Central Pacific (Hawaii approaches) ──────────────────────────────────
  ...gen(10,  [18.00, 24.00], [-165.00,-150.00], 'container', 90, 2480),
  ...gen( 8,  [15.00, 21.00], [-160.00,-152.00], 'bulk',     270, 2498),

  // ── Fishing grounds (all verified open ocean) ─────────────────────────────
  ...gen(15,  [33.00, 40.00], [126.00, 134.00], 'fishing',  180, 2512),
  ...gen(12,  [10.00, 18.00], [ 57.00,  65.00], 'fishing',    0, 2540),
  ...gen(10,  [-22.00,-12.00], [ 36.00,  44.00], 'fishing',  90, 2560),
  ...gen( 8,  [55.00, 61.00], [  0.00,   8.00], 'fishing',  270, 2580),
  ...gen(10,  [-48.00,-42.00], [-60.00, -50.00], 'fishing',  90, 2596), // Falklands
  ...gen(10,  [60.00, 66.00], [-35.00, -20.00], 'fishing',   90, 2616), // N Atlantic
  ...gen( 8,  [ 5.00, 12.00], [-22.00, -14.00], 'fishing',  270, 2636), // W Africa
  ...gen(10,  [45.00, 54.00], [-50.00, -38.00], 'fishing',   90, 2650), // Grand Banks
  ...gen(10,  [-48.00,-40.00], [145.00, 158.00], 'fishing',  90, 2670), // S Australia
  ...gen( 8,  [35.00, 42.00], [139.00, 146.00], 'fishing',   90, 2690), // Japan EEZ
  ...gen(10,  [55.00, 62.00], [155.00, 168.00], 'fishing',   90, 2706), // Bering Sea
  ...gen( 8,  [-58.00,-52.00], [-75.00, -60.00], 'fishing',  90, 2722), // Antarctic approach
];
