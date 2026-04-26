import type { Position } from '../types';

export interface ShippingLane {
  id: string;
  name: string;
  points: Position[];
  color: string;
  dashed?: boolean;
  region: string;
}

export interface CableRoute {
  id: string;
  name: string;
  points: Position[];
  atRisk?: boolean;
  region: string;
}

export interface RiskZone {
  id: string;
  name: string;
  points: Position[];
  color: string;
  risk: 'high' | 'medium' | 'low';
  description: string;
}

export interface InfrastructurePoint {
  id: string;
  name: string;
  type: 'cable_landing' | 'oil_platform' | 'port' | 'anchorage';
  position: Position;
}

// ─────────────────────────────────────────────────────────────────────────────
// SUBMARINE CABLES  (real routes, approximate waypoints from TeleGeography data)
// ─────────────────────────────────────────────────────────────────────────────
export const cableRoutes: CableRoute[] = [
  // ── Asia–Europe corridor ────────────────────────────────────────────────────
  {
    id: 'cable_seamewe5',
    name: 'SEA-ME-WE 5',
    region: 'Asia–Europe',
    atRisk: true,
    points: [
      { lat: 1.26,  lon: 103.82 }, // Singapore
      { lat: 3.52,  lon: 106.42 }, // SCS (at-risk zone)
      { lat: 6.90,  lon: 79.87  }, // Colombo, Sri Lanka
      { lat: 13.08, lon: 80.28  }, // Chennai
      { lat: 18.94, lon: 72.83  }, // Mumbai
      { lat: 24.85, lon: 66.98  }, // Karachi
      { lat: 23.60, lon: 58.59  }, // Muscat
      { lat: 21.49, lon: 39.19  }, // Jeddah
      { lat: 31.26, lon: 32.31  }, // Port Said
      { lat: 36.90, lon: 10.32  }, // Tunis
      { lat: 43.30, lon:  5.37  }, // Marseille
      { lat: 41.37, lon:  2.18  }, // Barcelona
      { lat: 38.71, lon: -9.14  }, // Lisbon
      { lat: 51.50, lon: -0.12  }, // London
    ],
  },
  {
    id: 'cable_seamewe6',
    name: 'SEA-ME-WE 6',
    region: 'Asia–Europe',
    points: [
      { lat: 1.26,  lon: 103.82 },
      { lat: 5.85,  lon: 95.32  }, // Banda Aceh
      { lat: 6.90,  lon: 79.87  }, // Colombo
      { lat: 11.58, lon: 43.14  }, // Djibouti
      { lat: 22.00, lon: 38.00  }, // Red Sea mid
      { lat: 29.97, lon: 32.55  }, // Suez
      { lat: 36.90, lon: 10.32  }, // Tunis
      { lat: 43.30, lon:  5.37  }, // Marseille
      { lat: 48.85, lon:  2.35  }, // Paris/PoP
    ],
  },
  {
    id: 'cable_aae1',
    name: 'AAE-1',
    region: 'Asia–Africa–Europe',
    points: [
      { lat: 22.30, lon: 114.18 }, // Hong Kong
      { lat: 10.78, lon: 106.69 }, // Ho Chi Minh
      { lat:  3.14, lon: 101.69 }, // Kuala Lumpur landing
      { lat:  1.26, lon: 103.82 }, // Singapore
      { lat:  9.93, lon:  76.26 }, // Cochin
      { lat:  6.90, lon:  79.87 }, // Colombo
      { lat: 23.60, lon:  58.59 }, // Muscat
      { lat: 12.79, lon:  44.99 }, // Aden
      { lat: 11.58, lon:  43.14 }, // Djibouti
      { lat: -4.04, lon:  39.67 }, // Mombasa
      { lat: 11.58, lon:  43.14 }, // back north through Red Sea
      { lat: 22.00, lon:  38.00 },
      { lat: 29.97, lon:  32.55 }, // Suez
      { lat: 31.20, lon:  29.92 }, // Alexandria
      { lat: 37.50, lon:  15.09 }, // Sicily
      { lat: 43.30, lon:   5.37 }, // Marseille
    ],
  },
  {
    id: 'cable_peace',
    name: 'PEACE Cable',
    region: 'Asia–Africa–Europe',
    points: [
      { lat: 24.86, lon: 66.98  }, // Karachi
      { lat: 23.60, lon: 58.59  }, // Muscat
      { lat: 11.58, lon: 43.14  }, // Djibouti
      { lat: -4.04, lon: 39.67  }, // Mombasa
      { lat: -4.64, lon: 55.45  }, // Mahé, Seychelles
      { lat: -18.91, lon: 47.54 }, // off Madagascar
      { lat: -34.35, lon: 18.48 }, // Cape Town
    ],
  },
  {
    id: 'cable_2africa',
    name: '2Africa',
    region: 'Africa Circumnavigation',
    points: [
      { lat: 51.50, lon:  -0.12 }, // UK
      { lat: 37.00, lon:  -9.00 }, // Portugal/Morocco coast
      { lat: 14.69, lon: -17.44 }, // Dakar
      { lat:  5.56, lon:  -0.22 }, // Accra
      { lat:  4.05, lon:   9.30 }, // Douala
      { lat: -4.32, lon:  15.32 }, // Pointe-Noire
      { lat:-33.92, lon:  18.42 }, // Cape Town
      { lat:-26.37, lon:  32.89 }, // Maputo
      { lat: -4.04, lon:  39.67 }, // Mombasa
      { lat: 11.58, lon:  43.14 }, // Djibouti
      { lat: 15.55, lon:  32.53 }, // Khartoum landing → Red Sea approach
      { lat: 22.00, lon:  38.00 }, // Red Sea
      { lat: 29.97, lon:  32.55 }, // Suez
      { lat: 31.20, lon:  29.92 }, // Alexandria/Mediterranean
    ],
  },
  {
    id: 'cable_sat3',
    name: 'SAT-3 / WASC / SAFE',
    region: 'West Africa–South Africa',
    points: [
      { lat: 48.39, lon:  -4.49 }, // Brest, France
      { lat: 37.00, lon:  -9.00 }, // Portugal
      { lat: 28.10, lon: -15.43 }, // Las Palmas
      { lat: 14.69, lon: -17.44 }, // Dakar
      { lat:  5.56, lon:  -0.22 }, // Accra
      { lat:  4.05, lon:   9.30 }, // Cameroon
      { lat: -4.32, lon:  15.32 }, // Congo
      { lat:-11.21, lon:  17.87 }, // Angola
      { lat:-22.90, lon:  14.51 }, // Namibia
      { lat:-33.92, lon:  18.42 }, // Cape Town
      { lat:-26.37, lon:  32.89 }, // Mozambique
      { lat: -4.64, lon:  55.45 }, // Seychelles
      { lat: -4.04, lon:  39.67 }, // Mombasa
      { lat: 22.27, lon:  58.20 }, // Muscat branch
    ],
  },
  {
    id: 'cable_seacom',
    name: 'SEACOM / EASSy',
    region: 'East Africa',
    points: [
      { lat: 43.30, lon:  5.37  }, // Marseille
      { lat: 36.90, lon: 10.32  }, // Tunis
      { lat: 31.20, lon: 29.92  }, // Alexandria
      { lat: 22.00, lon: 38.00  }, // Red Sea
      { lat: 11.58, lon: 43.14  }, // Djibouti
      { lat:  2.05, lon: 45.34  }, // Mogadishu
      { lat: -4.04, lon: 39.67  }, // Mombasa
      { lat:-11.70, lon: 40.50  }, // Mozambique (Nacala)
      { lat:-25.97, lon: 32.60  }, // Maputo
      { lat:-29.87, lon: 31.02  }, // Durban
      { lat:-33.92, lon: 18.42  }, // Cape Town
    ],
  },

  // ── Trans-Pacific cables ────────────────────────────────────────────────────
  {
    id: 'cable_faster',
    name: 'FASTER',
    region: 'Trans-Pacific',
    points: [
      { lat: 35.68, lon: 139.69 }, // Tokyo
      { lat: 33.58, lon: 130.40 }, // Fukuoka
      { lat: 26.20, lon: 127.68 }, // Okinawa
      { lat: 22.30, lon: 114.18 }, // Hong Kong
      { lat: 25.00, lon: 155.00 }, // mid-Pacific waypoint
      { lat: 38.00, lon: 175.00 }, // NZ approach lat
      { lat: 37.77, lon:-122.42 }, // San Francisco
      { lat: 45.52, lon:-122.68 }, // Portland
    ],
  },
  {
    id: 'cable_transpacific',
    name: 'Pacific Light Cable Network (PLCN)',
    region: 'Trans-Pacific',
    points: [
      { lat: 22.30, lon: 114.18 }, // Hong Kong
      { lat: 21.31, lon:-157.86 }, // Hawaii
      { lat: 37.77, lon:-122.42 }, // San Francisco
    ],
  },
  {
    id: 'cable_southern_cross',
    name: 'Southern Cross Next',
    region: 'Trans-Pacific South',
    points: [
      { lat:-33.86, lon: 151.21 }, // Sydney
      { lat:-36.85, lon: 174.76 }, // Auckland
      { lat:-20.00, lon:-175.00 }, // Central Pacific
      { lat: 21.31, lon:-157.86 }, // Hawaii
      { lat: 37.77, lon:-122.42 }, // San Francisco
    ],
  },
  {
    id: 'cable_eac_pacific',
    name: 'EAC Pacific / Hawaiki',
    region: 'Trans-Pacific',
    points: [
      { lat:-33.86, lon: 151.21 }, // Sydney
      { lat:-27.47, lon: 153.02 }, // Brisbane
      { lat:-17.73, lon: 168.32 }, // Vanuatu
      { lat:-13.95, lon:-171.94 }, // Samoa
      { lat: 21.31, lon:-157.86 }, // Hawaii
      { lat: 45.52, lon:-122.68 }, // Portland
    ],
  },
  {
    id: 'cable_apcn2',
    name: 'APCN-2 / APG',
    region: 'Asia Pacific',
    atRisk: true,
    points: [
      { lat: 1.26,  lon: 103.82 }, // Singapore
      { lat: 3.52,  lon: 106.42 }, // SCS (at-risk)
      { lat: 7.00,  lon: 109.50 }, // off Vietnam
      { lat: 14.00, lon: 114.50 }, // SCS mid
      { lat: 22.30, lon: 114.18 }, // Hong Kong
      { lat: 25.04, lon: 121.51 }, // Taipei
      { lat: 34.69, lon: 135.19 }, // Osaka
      { lat: 35.68, lon: 139.69 }, // Tokyo
    ],
  },
  {
    id: 'cable_bay_bengal',
    name: 'Bay of Bengal Gateway (BBG)',
    region: 'South Asia',
    points: [
      { lat: 1.26,  lon: 103.82 }, // Singapore
      { lat: 5.85,  lon:  95.32 }, // Banda Aceh
      { lat:  9.00, lon:  80.50 }, // Sri Lanka north
      { lat: 13.08, lon:  80.28 }, // Chennai
      { lat: 22.57, lon:  88.36 }, // Kolkata
      { lat: 23.73, lon:  90.39 }, // Dhaka / Cox's Bazar
    ],
  },
  {
    id: 'cable_indigo',
    name: 'INDIGO Central / West',
    region: 'Australia–SE Asia',
    points: [
      { lat:-31.95, lon: 115.86 }, // Perth
      { lat:-10.00, lon: 114.00 }, // off NW Australia
      { lat: -8.55, lon: 116.08 }, // Lombok Strait
      { lat:  1.26, lon: 103.82 }, // Singapore
    ],
  },
  {
    id: 'cable_australia_sg2',
    name: 'Australia–Singapore Cable (ASC)',
    region: 'Australia–SE Asia',
    points: [
      { lat:-33.86, lon: 151.21 }, // Sydney
      { lat:-28.00, lon: 153.00 }, // off Brisbane
      { lat:-20.00, lon: 148.00 }, // off Queensland
      { lat: -8.55, lon: 131.00 }, // Timor Sea
      { lat:  1.26, lon: 103.82 }, // Singapore
    ],
  },

  // ── Trans-Atlantic cables ───────────────────────────────────────────────────
  {
    id: 'cable_marea',
    name: 'MAREA (Microsoft/Facebook)',
    region: 'Trans-Atlantic',
    points: [
      { lat: 38.71, lon:  -9.14 }, // Lisbon
      { lat: 42.40, lon: -71.06 }, // Boston / Virginia Beach
    ],
  },
  {
    id: 'cable_tat14',
    name: 'TAT-14 / AEConnect',
    region: 'Trans-Atlantic',
    points: [
      { lat: 51.50, lon:  -0.12 }, // UK
      { lat: 50.00, lon: -20.00 }, // mid-Atlantic waypoint
      { lat: 43.65, lon: -39.00 }, // Azores latitude
      { lat: 40.73, lon: -74.01 }, // New York
    ],
  },
  {
    id: 'cable_dunant',
    name: 'Dunant (Google)',
    region: 'Trans-Atlantic',
    points: [
      { lat: 43.30, lon:  5.37  }, // Marseille
      { lat: 38.50, lon: -9.14  }, // Lisbon area
      { lat: 37.00, lon: -25.50 }, // Azores
      { lat: 37.00, lon: -40.00 }, // mid-Atlantic
      { lat: 36.89, lon: -76.30 }, // Virginia Beach
    ],
  },
  {
    id: 'cable_ace',
    name: 'ACE (Africa Coast to Europe)',
    region: 'West Africa',
    points: [
      { lat: 51.50, lon:  -0.12 }, // UK
      { lat: 48.39, lon:  -4.49 }, // Brest
      { lat: 37.00, lon:  -9.00 }, // Portugal
      { lat: 28.10, lon: -15.43 }, // Las Palmas
      { lat: 14.69, lon: -17.44 }, // Dakar
      { lat:  9.54, lon: -13.68 }, // Conakry
      { lat:  5.36, lon:  -4.01 }, // Abidjan
      { lat:  5.56, lon:  -0.22 }, // Accra
      { lat:  6.37, lon:   2.42 }, // Cotonou
      { lat:  4.05, lon:   9.30 }, // Douala
      { lat: -0.39, lon:   9.49 }, // Libreville
      { lat: -4.32, lon:  15.32 }, // Pointe-Noire
      { lat:-33.92, lon:  18.42 }, // Cape Town
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// SHIPPING LANES  (real-world major routes)
// ─────────────────────────────────────────────────────────────────────────────
export const shippingLanes: ShippingLane[] = [
  // ── SE Asia / Malacca ───────────────────────────────────────────────────────
  {
    id: 'lane_malacca_nb',
    name: 'Malacca TSS — Northbound',
    color: '#29B6F6', region: 'SE Asia',
    points: [
      { lat: 1.28,  lon: 103.55 },
      { lat: 2.00,  lon: 102.80 },
      { lat: 3.50,  lon: 101.20 },
      { lat: 5.00,  lon: 100.10 },
      { lat: 6.20,  lon:  99.30 },
    ],
  },
  {
    id: 'lane_malacca_sb',
    name: 'Malacca TSS — Southbound',
    color: '#0288D1', region: 'SE Asia',
    points: [
      { lat: 6.30,  lon:  99.50 },
      { lat: 5.10,  lon: 100.35 },
      { lat: 3.60,  lon: 101.45 },
      { lat: 2.10,  lon: 102.95 },
      { lat: 1.22,  lon: 103.62 },
    ],
  },
  {
    id: 'lane_singapore_strait',
    name: 'Singapore Strait TSS',
    color: '#29B6F6', region: 'SE Asia',
    points: [
      { lat: 1.20,  lon: 103.45 },
      { lat: 1.25,  lon: 103.75 },
      { lat: 1.27,  lon: 104.05 },
      { lat: 1.20,  lon: 104.40 },
    ],
  },
  {
    id: 'lane_scs_main',
    name: 'South China Sea — Main Route',
    color: '#29B6F6', dashed: true, region: 'Asia',
    points: [
      { lat:  1.30, lon: 104.40 },
      { lat:  5.50, lon: 107.50 },
      { lat: 10.50, lon: 111.00 },
      { lat: 16.00, lon: 114.50 },
      { lat: 20.00, lon: 116.50 },
      { lat: 22.30, lon: 114.18 }, // Hong Kong
    ],
  },
  {
    id: 'lane_luzon_strait',
    name: 'Luzon Strait',
    color: '#4DD0E1', dashed: true, region: 'Asia',
    points: [
      { lat: 20.00, lon: 116.50 },
      { lat: 21.00, lon: 121.00 },
      { lat: 24.00, lon: 124.00 },
      { lat: 25.04, lon: 121.51 }, // Taiwan south
    ],
  },
  {
    id: 'lane_lombok',
    name: 'Lombok Strait',
    color: '#4DD0E1', dashed: true, region: 'SE Asia',
    points: [
      { lat:  1.20, lon: 104.50 }, // Singapore east exit
      { lat: -0.50, lon: 107.50 }, // SCS north of Belitung
      { lat: -2.00, lon: 109.00 }, // Karimata Strait
      { lat: -5.50, lon: 112.00 }, // Java Sea
      { lat: -7.50, lon: 115.00 }, // Java Sea east
      { lat: -8.55, lon: 116.08 }, // Lombok Strait
      { lat:-10.50, lon: 117.00 }, // Indian Ocean
      { lat:-15.00, lon: 119.00 }, // Indian Ocean south
    ],
  },
  {
    id: 'lane_sunda',
    name: 'Sunda Strait',
    color: '#4DD0E1', dashed: true, region: 'SE Asia',
    points: [
      { lat:  1.20, lon: 104.50 }, // Singapore east exit
      { lat: -0.50, lon: 107.50 }, // SCS north of Belitung
      { lat: -2.00, lon: 109.00 }, // Karimata Strait
      { lat: -5.00, lon: 108.00 }, // Java Sea west
      { lat: -5.80, lon: 106.80 }, // NW Java Sea
      { lat: -6.00, lon: 105.80 }, // Sunda Strait
      { lat: -8.00, lon: 104.00 }, // Indian Ocean
      { lat:-10.00, lon: 103.00 }, // Indian Ocean west
    ],
  },

  // ── Indian Ocean main ──────────────────────────────────────────────────────
  {
    id: 'lane_indian_ocean_main',
    name: 'Indian Ocean — Asia to Suez',
    color: '#29B6F6', dashed: true, region: 'Indian Ocean',
    points: [
      { lat:  1.28, lon: 103.82 }, // Singapore
      { lat:  4.00, lon: 100.80 }, // Malacca Strait mid
      { lat:  6.00, lon:  99.00 }, // North Malacca / Andaman Sea
      { lat:  5.50, lon:  91.00 }, // Andaman Sea
      { lat:  5.50, lon:  80.00 }, // Sri Lanka west
      { lat:  5.00,  lon:  63.00 }, // Indian Ocean
      { lat:  8.00,  lon:  52.00 }, // Gulf of Aden approach
      { lat: 11.58,  lon:  43.14 }, // Djibouti
      { lat: 12.79,  lon:  44.99 }, // Aden
    ],
  },
  {
    id: 'lane_indian_ocean_cape',
    name: 'Indian Ocean — Cape of Good Hope Route',
    color: '#0097A7', dashed: true, region: 'Indian Ocean',
    points: [
      { lat:  1.28,  lon: 103.82 },
      { lat: -5.00,  lon:  88.00 },
      { lat:-15.00,  lon:  76.00 },
      { lat:-30.00,  lon:  46.00 },
      { lat:-38.00,  lon:  28.00 }, // Southern Ocean approach
      { lat:-34.35,  lon:  18.48 }, // Cape Town
      { lat:-35.00,  lon:  10.00 },
      { lat:-33.00,  lon:  -6.00 }, // South Atlantic
    ],
  },
  {
    id: 'lane_arabian_sea',
    name: 'Arabian Sea Route',
    color: '#4DD0E1', dashed: true, region: 'Indian Ocean',
    points: [
      { lat: 12.79, lon:  44.99 }, // Aden
      { lat: 14.00, lon:  51.00 },
      { lat: 20.00, lon:  59.00 },
      { lat: 23.60, lon:  58.59 }, // Muscat / Hormuz approach
      { lat: 26.50, lon:  56.30 }, // Strait of Hormuz
    ],
  },

  // ── Red Sea / Suez ─────────────────────────────────────────────────────────
  {
    id: 'lane_red_sea_nb',
    name: 'Red Sea — Northbound',
    color: '#F44336', region: 'Red Sea',
    points: [
      { lat: 12.79, lon:  44.99 }, // Aden
      { lat: 13.30, lon:  43.50 }, // Bab-el-Mandeb north
      { lat: 15.00, lon:  42.50 },
      { lat: 18.00, lon:  40.80 },
      { lat: 21.49, lon:  38.80 }, // Jeddah
      { lat: 25.50, lon:  36.80 },
      { lat: 27.92, lon:  34.42 }, // Sharm el-Sheikh
      { lat: 29.97, lon:  32.55 }, // Suez
      { lat: 31.26, lon:  32.31 }, // Port Said
    ],
  },
  {
    id: 'lane_red_sea_sb',
    name: 'Red Sea — Southbound',
    color: '#EF5350', region: 'Red Sea',
    points: [
      { lat: 31.26, lon:  32.31 }, // Port Said
      { lat: 29.97, lon:  32.55 }, // Suez
      { lat: 27.92, lon:  34.42 },
      { lat: 21.49, lon:  39.19 }, // Jeddah
      { lat: 17.00, lon:  41.50 },
      { lat: 13.50, lon:  43.20 }, // Bab-el-Mandeb
      { lat: 12.79, lon:  44.99 }, // Aden
    ],
  },

  // ── Mediterranean ──────────────────────────────────────────────────────────
  {
    id: 'lane_med_main',
    name: 'Mediterranean — Main Route',
    color: '#4FC3F7', dashed: true, region: 'Mediterranean',
    points: [
      { lat: 31.26, lon:  32.31 }, // Suez/Port Said
      { lat: 33.00, lon:  25.00 }, // Eastern Med
      { lat: 35.50, lon:  19.00 }, // Crete south
      { lat: 37.50, lon:  15.09 }, // Sicily Strait
      { lat: 38.00, lon:   9.50 }, // Sardinia south
      { lat: 37.00, lon:   2.00 }, // Balearics area
      { lat: 36.14, lon:  -5.35 }, // Gibraltar
    ],
  },
  {
    id: 'lane_suez_med',
    name: 'Suez Approach / Mediterranean West',
    color: '#29B6F6', dashed: true, region: 'Mediterranean',
    points: [
      { lat: 36.14, lon:  -5.35 }, // Gibraltar
      { lat: 36.50, lon:   4.00 }, // Balearic Sea
      { lat: 37.00, lon:   9.50 }, // Sicilian Channel
      { lat: 36.50, lon:  16.00 }, // Ionian Sea
      { lat: 36.90, lon:  22.00 }, // South Peloponnese
      { lat: 33.00, lon:  29.00 }, // Eastern Mediterranean
      { lat: 31.26, lon:  32.31 }, // Port Said
    ],
  },

  // ── English Channel / North Sea ────────────────────────────────────────────
  {
    id: 'lane_english_channel',
    name: 'English Channel — TSS',
    color: '#7E57C2', region: 'North Europe',
    points: [
      { lat: 49.50, lon:  -5.50 }, // Ushant (Ouessant)
      { lat: 50.50, lon:  -2.00 },
      { lat: 51.00, lon:   1.50 },
      { lat: 51.50, lon:   3.00 }, // Thames Estuary approach
    ],
  },
  {
    id: 'lane_north_sea',
    name: 'North Sea Route',
    color: '#7E57C2', region: 'North Europe',
    points: [
      { lat: 51.50, lon:   3.00 },
      { lat: 53.00, lon:   4.00 },
      { lat: 55.00, lon:   5.00 },
      { lat: 57.00, lon:   5.50 },
      { lat: 59.00, lon:   4.00 }, // Norwegian coast approach
    ],
  },
  {
    id: 'lane_baltic',
    name: 'Baltic Sea — Main Route',
    color: '#5C6BC0', region: 'North Europe',
    points: [
      { lat: 55.70, lon:  12.57 }, // Copenhagen/Øresund
      { lat: 56.50, lon:  16.00 }, // Southern Baltic
      { lat: 57.70, lon:  20.00 }, // Eastern Baltic, west of Gotland
      { lat: 59.50, lon:  23.00 }, // Gulf of Finland entrance
      { lat: 59.93, lon:  30.32 }, // St Petersburg
    ],
  },

  // ── North Atlantic ─────────────────────────────────────────────────────────
  {
    id: 'lane_north_atlantic_wb',
    name: 'North Atlantic — Westbound',
    color: '#26C6DA', dashed: true, region: 'Atlantic',
    points: [
      { lat: 50.00, lon:  -5.00 }, // SW England / Bristol Ch.
      { lat: 50.00, lon: -15.00 },
      { lat: 48.00, lon: -25.00 },
      { lat: 46.00, lon: -40.00 },
      { lat: 43.00, lon: -55.00 },
      { lat: 40.00, lon: -68.00 },
      { lat: 40.73, lon: -74.01 }, // New York
    ],
  },
  {
    id: 'lane_north_atlantic_eb',
    name: 'North Atlantic — Eastbound',
    color: '#00BCD4', dashed: true, region: 'Atlantic',
    points: [
      { lat: 40.73, lon: -74.01 }, // New York
      { lat: 42.00, lon: -60.00 },
      { lat: 45.00, lon: -45.00 },
      { lat: 47.00, lon: -30.00 },
      { lat: 49.00, lon: -16.00 },
      { lat: 51.50, lon:  -5.00 }, // UK
    ],
  },

  // ── Trans-Pacific ──────────────────────────────────────────────────────────
  {
    id: 'lane_trans_pacific_north',
    name: 'Trans-Pacific North (Great Circle)',
    color: '#26C6DA', dashed: true, region: 'Pacific',
    points: [
      { lat: 35.68, lon: 139.69 }, // Tokyo
      { lat: 44.00, lon: 160.00 },
      { lat: 52.00, lon: 175.00 }, // Aleutian latitude
      { lat: 55.00, lon:-165.00 },
      { lat: 49.00, lon:-130.00 },
      { lat: 37.77, lon:-122.42 }, // San Francisco
    ],
  },
  {
    id: 'lane_trans_pacific_south',
    name: 'Trans-Pacific South',
    color: '#0097A7', dashed: true, region: 'Pacific',
    points: [
      { lat:  1.28, lon: 103.82 }, // Singapore
      { lat:  5.00, lon: 120.00 }, // Philippines Sea
      { lat: 10.00, lon: 140.00 },
      { lat: 10.00, lon: 160.00 },
      { lat:  8.00, lon:-172.00 },
      { lat: 10.00, lon:-155.00 },
      { lat: 21.31, lon:-157.86 }, // Hawaii
      { lat: 32.72, lon:-117.17 }, // San Diego
    ],
  },

  // ── US Coasts / Americas ────────────────────────────────────────────────────
  {
    id: 'lane_us_east_coast',
    name: 'US East Coast — Inshore Route',
    color: '#5C6BC0', region: 'Americas',
    points: [
      { lat: 44.64, lon: -63.58 }, // Halifax
      { lat: 40.73, lon: -73.80 }, // New York
      { lat: 36.85, lon: -75.98 }, // Virginia Beach
      { lat: 32.78, lon: -79.93 }, // Charleston
      { lat: 25.80, lon: -80.20 }, // Miami
    ],
  },
  {
    id: 'lane_gulf_mexico',
    name: 'Gulf of Mexico',
    color: '#4DD0E1', dashed: true, region: 'Americas',
    points: [
      { lat: 25.80, lon: -80.20 }, // Miami / Florida Strait
      { lat: 24.50, lon: -82.50 }, // Florida Keys / Florida Strait
      { lat: 23.50, lon: -84.50 }, // Gulf of Mexico, north of Cuba
      { lat: 22.00, lon: -87.00 }, // Yucatan Channel
      { lat: 21.00, lon: -90.00 }, // Gulf center
      { lat: 19.20, lon: -96.13 }, // Veracruz
    ],
  },
  {
    id: 'lane_panama_pacific',
    name: 'Panama Canal — Pacific Approach',
    color: '#26C6DA', dashed: true, region: 'Americas',
    points: [
      { lat: 32.72, lon:-117.17 }, // San Diego
      { lat: 20.00, lon:-110.00 }, // off Mexico
      { lat: 10.00, lon:-100.00 },
      { lat:  8.96, lon: -79.53 }, // Panama Pacific entrance
    ],
  },
  {
    id: 'lane_panama_caribbean',
    name: 'Panama Canal — Caribbean Approach',
    color: '#0097A7', dashed: true, region: 'Americas',
    points: [
      { lat:  9.35, lon: -79.90 }, // Panama Caribbean
      { lat: 12.00, lon: -75.00 },
      { lat: 15.00, lon: -68.00 },
      { lat: 18.00, lon: -65.00 }, // Puerto Rico
      { lat: 23.00, lon: -70.00 },
      { lat: 27.00, lon: -77.00 }, // Bahamas
      { lat: 32.78, lon: -79.93 }, // Charleston
    ],
  },

  // ── South Atlantic ─────────────────────────────────────────────────────────
  {
    id: 'lane_south_atlantic',
    name: 'South Atlantic Route',
    color: '#00BCD4', dashed: true, region: 'Atlantic',
    points: [
      { lat: -33.00, lon:  -6.00 }, // Cape route Atlantic junction
      { lat: -25.00, lon: -20.00 },
      { lat: -15.00, lon: -35.00 },
      { lat:  -5.00, lon: -35.00 }, // Natal, Brazil
      { lat:  -8.08, lon: -34.87 }, // Recife
      { lat: -22.90, lon: -43.18 }, // Rio de Janeiro
      { lat: -34.61, lon: -58.38 }, // Buenos Aires
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// RISK ZONES
// ─────────────────────────────────────────────────────────────────────────────
export const riskZones: RiskZone[] = [
  {
    id: 'zone_malacca_piracy',
    name: 'Malacca Strait — Piracy Risk',
    risk: 'high', color: '#EF5350',
    description: 'High frequency of armed robbery and petty theft incidents. ReCAAP ISC elevated alert.',
    points: [
      { lat: 1.5, lon: 102.8 }, { lat: 4.5, lon: 100.0 },
      { lat: 5.5, lon: 99.0  }, { lat: 6.5, lon: 99.5  },
      { lat: 5.8, lon: 101.2 }, { lat: 3.8, lon: 102.5 },
      { lat: 2.2, lon: 103.5 },
    ],
  },
  {
    id: 'zone_singapore_chokepoint',
    name: 'Singapore Strait Chokepoint',
    risk: 'medium', color: '#FFA726',
    description: 'High traffic density. Collision risk and opportunity for covert operations.',
    points: [
      { lat: 1.1, lon: 103.5 }, { lat: 1.45, lon: 103.5 },
      { lat: 1.45, lon: 104.4 }, { lat: 1.1, lon: 104.4 },
    ],
  },
  {
    id: 'zone_scs_disputed',
    name: 'South China Sea — Disputed Waters',
    risk: 'medium', color: '#FFA726',
    description: 'Overlapping territorial claims. Increased PLA-N and CCG activity.',
    points: [
      { lat:  4.0, lon: 108.0 }, { lat:  4.0, lon: 117.0 },
      { lat: 17.0, lon: 120.0 }, { lat: 20.0, lon: 119.0 },
      { lat: 20.0, lon: 112.0 }, { lat: 14.0, lon: 110.0 },
      { lat:  8.0, lon: 107.0 },
    ],
  },
  {
    id: 'zone_scs_spratly',
    name: 'Spratly Islands — Exclusion Zone',
    risk: 'high', color: '#EF5350',
    description: 'PRC military installations. Commercial vessels subject to challenge and escort.',
    points: [
      { lat:  9.5, lon: 112.0 }, { lat:  9.5, lon: 115.5 },
      { lat: 12.5, lon: 116.0 }, { lat: 12.5, lon: 113.5 },
    ],
  },
  {
    id: 'zone_gulf_aden',
    name: 'Gulf of Aden — Piracy Risk',
    risk: 'high', color: '#EF5350',
    description: 'Somali piracy corridor. BMP5 recommended. High-risk area for armed robbery and hijacking.',
    points: [
      { lat: 11.0, lon: 43.0 }, { lat: 11.0, lon: 55.0 },
      { lat: 15.0, lon: 55.0 }, { lat: 15.0, lon: 43.0 },
    ],
  },
  {
    id: 'zone_red_sea_houthi',
    name: 'Red Sea — Houthi Attack Zone',
    risk: 'high', color: '#B71C1C',
    description: 'Houthi drone and missile attacks on commercial vessels. UKMTO advisory area active.',
    points: [
      { lat: 12.5, lon: 42.0 }, { lat: 12.5, lon: 48.0 },
      { lat: 18.0, lon: 42.0 }, { lat: 18.0, lon: 40.0 },
      { lat: 15.5, lon: 40.0 },
    ],
  },
  {
    id: 'zone_hormuz',
    name: 'Strait of Hormuz — Tension Zone',
    risk: 'high', color: '#EF5350',
    description: 'IRGC vessel harassment. Mine threat. Iran seizure risk for vessels with US/UK/Israeli links.',
    points: [
      { lat: 25.5, lon: 55.5 }, { lat: 25.5, lon: 57.5 },
      { lat: 27.0, lon: 57.5 }, { lat: 27.0, lon: 55.5 },
    ],
  },
  {
    id: 'zone_guinea_piracy',
    name: 'Gulf of Guinea — Piracy Zone',
    risk: 'high', color: '#EF5350',
    description: 'Highest global kidnapping-for-ransom risk. Armed attacks on vessels up to 200nm offshore.',
    points: [
      { lat:  1.0, lon:  0.0 }, { lat:  1.0, lon:  8.0 },
      { lat:  7.0, lon:  8.0 }, { lat:  7.0, lon:  2.0 },
      { lat:  4.0, lon: -2.0 },
    ],
  },
  {
    id: 'zone_taiwan_strait',
    name: 'Taiwan Strait — Military Activity',
    risk: 'medium', color: '#FFA726',
    description: 'PLA military exercises. Cross-strait tension. Rerouting recommended during exercise periods.',
    points: [
      { lat: 22.0, lon: 118.0 }, { lat: 22.0, lon: 121.5 },
      { lat: 25.5, lon: 121.5 }, { lat: 25.5, lon: 119.5 },
    ],
  },
  {
    id: 'zone_black_sea',
    name: 'Black Sea — War Risk Zone',
    risk: 'high', color: '#B71C1C',
    description: 'Russia-Ukraine conflict zone. Mine threat throughout. Ukrainian and Russian naval activity.',
    points: [
      { lat: 41.5, lon: 28.5 }, { lat: 41.5, lon: 41.0 },
      { lat: 46.5, lon: 41.0 }, { lat: 46.5, lon: 28.5 },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// INFRASTRUCTURE POINTS
// ─────────────────────────────────────────────────────────────────────────────
export const infrastructurePoints: InfrastructurePoint[] = [
  // Major ports
  { id: 'port_singapore',   name: 'Port of Singapore',     type: 'port', position: { lat:  1.27, lon: 103.82 } },
  { id: 'port_shanghai',    name: 'Port of Shanghai',       type: 'port', position: { lat: 30.63, lon: 121.70 } },
  { id: 'port_ningbo',      name: 'Ningbo-Zhoushan',        type: 'port', position: { lat: 29.87, lon: 122.10 } },
  { id: 'port_shenzhen',    name: 'Shenzhen / Yantian',     type: 'port', position: { lat: 22.55, lon: 114.26 } },
  { id: 'port_hongkong',    name: 'Hong Kong',              type: 'port', position: { lat: 22.30, lon: 114.18 } },
  { id: 'port_busan',       name: 'Busan',                  type: 'port', position: { lat: 35.10, lon: 129.04 } },
  { id: 'port_klang',       name: 'Port Klang',             type: 'port', position: { lat:  3.00, lon: 101.40 } },
  { id: 'port_tanjung',     name: 'Tanjung Pelepas',        type: 'port', position: { lat:  1.36, lon: 103.55 } },
  { id: 'port_laem',        name: 'Laem Chabang',           type: 'port', position: { lat: 13.08, lon: 100.88 } },
  { id: 'port_colombo',     name: 'Colombo',                type: 'port', position: { lat:  6.92, lon:  79.84 } },
  { id: 'port_dubai',       name: 'Jebel Ali (Dubai)',      type: 'port', position: { lat: 24.98, lon:  55.06 } },
  { id: 'port_jeddah',      name: 'Jeddah Islamic Port',    type: 'port', position: { lat: 21.47, lon:  39.17 } },
  { id: 'port_suez',        name: 'Suez / Port Said',       type: 'port', position: { lat: 31.27, lon:  32.31 } },
  { id: 'port_rotterdam',   name: 'Rotterdam',              type: 'port', position: { lat: 51.93, lon:   4.14 } },
  { id: 'port_hamburg',     name: 'Hamburg',                type: 'port', position: { lat: 53.55, lon:   9.99 } },
  { id: 'port_felixstowe',  name: 'Felixstowe',             type: 'port', position: { lat: 51.96, lon:   1.35 } },
  { id: 'port_algeciras',   name: 'Algeciras',              type: 'port', position: { lat: 36.13, lon:  -5.46 } },
  { id: 'port_newyork',     name: 'Port of New York',       type: 'port', position: { lat: 40.64, lon: -74.02 } },
  { id: 'port_losangeles',  name: 'Los Angeles / Long Beach',type: 'port',position: { lat: 33.75, lon:-118.22 } },
  { id: 'port_sydney',      name: 'Sydney (Port Botany)',   type: 'port', position: { lat:-33.97, lon: 151.19 } },
  { id: 'port_durban',      name: 'Durban',                 type: 'port', position: { lat:-29.87, lon:  31.02 } },
  // Cable landings
  { id: 'cable_sg1',  name: 'Cable Landing — Changi',   type: 'cable_landing', position: { lat:  1.36, lon: 104.00 } },
  { id: 'cable_sg2',  name: 'Cable Landing — Tuas',     type: 'cable_landing', position: { lat:  1.32, lon: 103.64 } },
  { id: 'cable_hk1',  name: 'Cable Landing — Tseung Kwan O', type: 'cable_landing', position: { lat: 22.32, lon: 114.26 } },
  { id: 'cable_uk1',  name: 'Cable Landing — Bude',     type: 'cable_landing', position: { lat: 50.83, lon:  -4.56 } },
  { id: 'cable_us1',  name: 'Cable Landing — Morro Bay', type: 'cable_landing', position: { lat: 35.37, lon:-120.84 } },
  { id: 'cable_us2',  name: 'Cable Landing — Virginia Beach', type: 'cable_landing', position: { lat: 36.85, lon: -75.98 } },
  { id: 'cable_dji',  name: 'Cable Landing — Djibouti', type: 'cable_landing', position: { lat: 11.59, lon:  43.15 } },
  { id: 'cable_per',  name: 'Cable Landing — Perth',    type: 'cable_landing', position: { lat:-31.95, lon: 115.86 } },
];

// ─────────────────────────────────────────────────────────────────────────────
// REFERENCE POINTS
// ─────────────────────────────────────────────────────────────────────────────
export const hormuzStrait = {
  center: { lat: 26.5, lon: 56.3 },
  zone: [
    { lat: 25.5, lon: 55.5 }, { lat: 25.5, lon: 57.5 },
    { lat: 27.5, lon: 57.5 }, { lat: 27.5, lon: 55.5 },
  ],
};
