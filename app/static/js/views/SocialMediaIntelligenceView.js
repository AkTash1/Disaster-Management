// Disaster Intelligence Platform — Screen SMI-01: Social Media Intelligence
// Calm, airy, scrollable editorial layout:
// - Open header + single-line Priority Alert Callout + borderless 4-metric stat strip
// - Clean minimal underline tabs: Live Feed | Hotspots & Dispatch | Rumor Watch
// - Single-column editorial Live Feed + Slide-Over Detail Drawer (zero box-in-box nesting)
// - Generous vertical scroll flow for Hotspots & Dispatch (map, corridor list, activity & topics)
// - Side-by-side Claim vs. Verified Official Fact editorial Rumor Watch
// - Full RBAC gating for all 6 SRS roles + calm Citizen Public Portal
// - Leaflet hotspot map with ResizeObserver & clean tab-aware lifecycle

(function() {
  const React = window.React;
  const { useState, useEffect, useRef, useMemo } = React;

  // Lightweight inline SVG icons
  const LockIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );

  const PinIcon = ({ size = 14 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );

  const SearchIcon = ({ size = 16 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );

  const CloseIcon = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );

  const SlidersIcon = ({ size = 15 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="21" x2="4" y2="14" />
      <line x1="4" y1="10" x2="4" y2="3" />
      <line x1="12" y1="21" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12" y2="3" />
      <line x1="20" y1="21" x2="20" y2="16" />
      <line x1="20" y1="12" x2="20" y2="3" />
      <line x1="1" y1="14" x2="7" y2="14" />
      <line x1="9" y1="8" x2="15" y2="8" />
      <line x1="17" y1="16" x2="23" y2="16" />
    </svg>
  );

  const normalizeRoleId = (rawRole) => {
    const val = String(rawRole || '').trim().toLowerCase();
    if (val === 'response' || val.includes('response') || val.includes('sdrf')) return 'response';
    if (val === 'authority' || val.includes('authorit') || val.includes('executive')) return 'authority';
    if (val === 'analyst' || val.includes('analyst') || val.includes('hazard')) return 'analyst';
    if (val === 'researcher' || val.includes('research')) return 'researcher';
    if (val === 'data-admin' || val.includes('admin') || val.includes('pipeline')) return 'data-admin';
    if (val === 'citizen' || val.includes('citizen') || val.includes('public')) return 'citizen';
    return 'response';
  };

  const SRS_ROLES = {
    response: { shortLabel: 'Emergency Response Teams', authorityLevel: 'Level 4 · Tactical Dispatch' },
    authority: { shortLabel: 'Disaster Management Authorities', authorityLevel: 'Level 5 · Executive Command' },
    analyst: { shortLabel: 'Hazard Analysts', authorityLevel: 'Level 4 · Scientific Calibration' },
    researcher: { shortLabel: 'Researchers', authorityLevel: 'Level 3 · Research Sandbox' },
    'data-admin': { shortLabel: 'Data Administrators', authorityLevel: 'Level 5 · Pipeline Admin' },
    citizen: { shortLabel: 'Common Citizens', authorityLevel: 'Level 1 · Public Portal' }
  };

  const HOTSPOT_CLUSTERS = [
    {
      id: 'CL-RUD-01',
      name: 'Basukedar - Kund Sector (NH-107)',
      corridor: 'Rudraprayag / Kedarnath',
      highway: 'NH-107',
      lat: 30.4392,
      lon: 79.0563,
      radiusMeters: 9500,
      urgency: 'Urgent SOS / Trapped',
      severityBadge: 'Critical SOS',
      severityColor: '#DC2626',
      postCount: 184,
      sosCount: 22,
      burstRate: '+46/hr',
      blockedStretch: 'KM 48+200 · 1.4 km boulder zone',
      dominantNeed: 'Boulder Slide Entrapment & Pilgrim Evacuation (40 Yatris)',
      roadStatus: 'NH-107 Blocked at KM 48+200 (BRO 752 BRTF Clearing)',
      nearestTeam: 'SDRF Unit Augastyamuni (4.2 km · ETA 14 mins)',
      linkedEventId: 'EV-LSD-2026-10-09-001',
      verifiedRatio: 91
    },
    {
      id: 'CL-DEV-02',
      name: 'Byasi - Devprayag Gorge (NH-58)',
      corridor: 'Tehri / Devprayag',
      highway: 'NH-58',
      lat: 30.1469,
      lon: 78.5982,
      radiusMeters: 8800,
      urgency: 'Urgent SOS / Trapped',
      severityBadge: 'Critical SOS',
      severityColor: '#DC2626',
      postCount: 148,
      sosCount: 18,
      burstRate: '+38/hr',
      blockedStretch: 'KM 31 · 2.2 km active rockfall',
      dominantNeed: 'Shooting Stones & 15 Stranded Vehicles (3 Pilgrim Buses)',
      roadStatus: 'NH-58 Halted Both Ways near Byasi Checkpost',
      nearestTeam: 'SDRF Post Kaudiyala & Police EOC (3.1 km · ETA 11 mins)',
      linkedEventId: 'EV-2026-0814-LSD',
      verifiedRatio: 94
    },
    {
      id: 'CL-CHM-03',
      name: 'Joshimath - Govindghat Corridor (NH-58)',
      corridor: 'Chamoli / NH-58',
      highway: 'NH-58',
      lat: 30.5562,
      lon: 79.5644,
      radiusMeters: 10500,
      urgency: 'Road Block / NH Closure',
      severityBadge: 'Road Closed',
      severityColor: '#EA580C',
      postCount: 162,
      sosCount: 6,
      burstRate: '+29/hr',
      blockedStretch: 'Lambagarh – Helang · 3.5 km mudflow',
      dominantNeed: 'Alaknanda Surge & Marwari Culvert Washout',
      roadStatus: 'NH-58 Restricted · Heavy Vehicles Halted at Helang',
      nearestTeam: 'NDRF 15th Bn Joshimath Detachment (2.5 km · On Site)',
      linkedEventId: 'EV-2026-0814-FLD',
      verifiedRatio: 88
    },
    {
      id: 'CL-UTK-04',
      name: 'Dharasu Bend - Bhatwari Stretch (NH-34)',
      corridor: 'Uttarkashi / Gangotri',
      highway: 'NH-34',
      lat: 30.6865,
      lon: 78.3614,
      radiusMeters: 9000,
      urgency: 'Medical / Shelter Need',
      severityBadge: 'Medical Watch',
      severityColor: '#D97706',
      postCount: 112,
      sosCount: 9,
      burstRate: '+21/hr',
      blockedStretch: 'Dharasu Slip Zone · 0.8 km single-lane',
      dominantNeed: 'Insulin, Drinking Water & Night Shelter for 65 Yatris',
      roadStatus: 'NH-34 Single-Lane Intermittent at Dharasu Slip Zone',
      nearestTeam: 'SDRF Uttarkashi HQ & 108 Ambulance (6.0 km · ETA 18 mins)',
      linkedEventId: 'EV-WTH-2026-10-09-004',
      verifiedRatio: 84
    },
    {
      id: 'CL-PIT-05',
      name: 'Munsyari - Dharchula Gori Ganga Valley',
      corridor: 'Pithoragarh',
      highway: 'Tawaghat Rd',
      lat: 29.8485,
      lon: 80.5461,
      radiusMeters: 11000,
      urgency: 'Infrastructure Damage',
      severityBadge: 'Infra Alert',
      severityColor: '#2563EB',
      postCount: 94,
      sosCount: 4,
      burstRate: '+17/hr',
      blockedStretch: 'Lakhanpur – Madkot · 1.9 km erosion',
      dominantNeed: 'Footbridge Approach Damage & 33kV Power Feeder Outage',
      roadStatus: 'Tawaghat-Lipulekh Road Blocked near Lakhanpur',
      nearestTeam: 'SSB & SDRF Dharchula Company (5.4 km · Deployed)',
      linkedEventId: 'EV-FLD-2026-10-09-003',
      verifiedRatio: 82
    },
    {
      id: 'CL-HRD-06',
      name: 'Rishikesh - Srinagar Dam Rumor Zone',
      corridor: 'Tehri / Devprayag',
      highway: 'All Open',
      lat: 30.2225,
      lon: 78.7836,
      radiusMeters: 8000,
      urgency: 'Quarantined Rumor',
      severityBadge: 'Rumor Zone',
      severityColor: '#7C3AED',
      postCount: 142,
      sosCount: 0,
      burstRate: 'Quarantined',
      blockedStretch: 'No blockage · All ghats & bridges open',
      dominantNeed: 'Counter-Messaging Against Fake Dam Gate Failure Video',
      roadStatus: 'All Bridges & Ghats Open (Routine High-Water Alert Only)',
      nearestTeam: 'SEOC Cyber & PIB Fact-Check Unit (Active Quarantine)',
      linkedEventId: 'EV-FLD-2026-10-09-003',
      verifiedRatio: 16
    }
  ];

  const INITIAL_POSTS = [
    {
      id: 'SMI-POST-9041',
      clusterId: 'CL-DEV-02',
      eventId: 'EV-2026-0814-LSD',
      author: '@pahadi_yatayat_uk',
      authorRole: 'Local Taxi Union Driver · Verified Caller',
      platform: 'X / Twitter',
      timestamp: '4m ago · 23:31 IST',
      shortTime: '4m ago',
      language: 'Hindi (हिन्दी)',
      corridor: 'Tehri / Devprayag',
      location: 'Byasi - Kaudiyala Stretch (NH-58, KM 31)',
      coords: '30.1469° N, 78.5982° E',
      urgency: 'Urgent SOS / Trapped',
      categoryLabel: 'Urgent SOS',
      verificationStatus: 'Verified Corroborated',
      confidence: 94,
      lineage: 'LIVE-INGESTION',
      isVerified: true,
      isFlaggedRumor: false,
      corroborationCount: 14,
      peopleImpact: '3 pilgrim buses & 12 vehicles trapped; elderly & children on board',
      responseStatus: 'SDRF Kaudiyala alerted (3.1 km · ETA 11 min)',
      mediaAttached: 'Geotagged Photo + 18s Dashcam Clip',
      originalText: 'SOS! ब्यासी और देवप्रयाग के बीच NH-58 पर पहाड़ी से भारी चट्टान गिरी है। 3 यात्री बसें और 12 गाड़ियां दोनों तरफ फंसी हैं, ऊपर से अभी भी पत्थर गिर रहे हैं। बुजुर्ग और बच्चे साथ हैं, तुरंत SDRF भेजें!',
      translatedText: 'SOS! Massive boulder slide from hill on NH-58 between Byasi and Devprayag. 3 pilgrim buses and 12 vehicles are trapped on both sides, shooting stones still falling from above. Elderly and children on board, send SDRF immediately!',
      summary: 'NH-58 Byasi Boulder Slide — 15 Vehicles & 3 Buses Trapped',
      keywords: ['चट्टान गिरी', 'गाड़ियां फंसी', 'SOS', 'NH58']
    },
    {
      id: 'SMI-POST-9042',
      clusterId: 'CL-RUD-01',
      eventId: 'EV-LSD-2026-10-09-001',
      author: 'Caller #1070-UK-882',
      authorRole: 'Garhwali Gram Pradhan · Basukedar',
      platform: 'Helpline 1070',
      timestamp: '9m ago · 23:26 IST',
      shortTime: '9m ago',
      language: 'Garhwali / Kumaoni',
      corridor: 'Rudraprayag / Kedarnath',
      location: 'Basukedar Market & Gadhera Bridge, Rudraprayag',
      coords: '30.4392° N, 79.0563° E',
      urgency: 'Urgent SOS / Trapped',
      categoryLabel: 'Urgent SOS',
      verificationStatus: 'Verified Corroborated',
      confidence: 96,
      lineage: 'LIVE-INGESTION',
      isVerified: true,
      isFlaggedRumor: false,
      corroborationCount: 19,
      peopleImpact: '40 Kedarnath pilgrims stranded on dharamshala roof; culvert washed away',
      responseStatus: 'SDRF Augastyamuni dispatched (4.2 km · ETA 14 min)',
      mediaAttached: '1070 Voice Transcript + Field Lat/Lon',
      originalText: 'बसुकेदार गदेरा में बादल फटणा जणी बरखा होणी च, पाणी दुकानों मां घुसी ग्याई। केदारनाथ जाणा वाला 40 यात्री धर्मशाला की छत पर छन, पुलिया टूटी ग्याई। जल्दी रस्सी अर बोट भेजो!',
      translatedText: 'Cloudburst-like torrential rain in Basukedar stream (gadhera), water has entered shops. 40 Kedarnath-bound pilgrims are stranded on the dharamshala roof as the approach culvert washed away. Send ropes and rescue team urgently!',
      summary: 'Basukedar Flash Flood Surge — 40 Pilgrims Stranded on Roof',
      keywords: ['बसुकेदार_SOS', 'केदारनाथ_हाईवे', '#SDRFRescue', 'बादल_फटा']
    },
    {
      id: 'SMI-POST-9043',
      clusterId: 'CL-CHM-03',
      eventId: 'EV-2026-0814-FLD',
      author: '@chamoli_weather_watch',
      authorRole: 'Community Flood Volunteer',
      platform: 'Telegram SEOC',
      timestamp: '16m ago · 23:19 IST',
      shortTime: '16m ago',
      language: 'English',
      corridor: 'Chamoli / NH-58',
      location: 'Marwari Bridge & Govindghat Sector, Chamoli',
      coords: '30.5562° N, 79.5644° E',
      urgency: 'Road Block / NH Closure',
      categoryLabel: 'Road Closure',
      verificationStatus: 'AI Triaged',
      confidence: 87,
      lineage: 'AI-ESTIMATED',
      isVerified: false,
      isFlaggedRumor: false,
      corroborationCount: 8,
      peopleImpact: 'Badrinath highway traffic halted; Alaknanda above warning mark',
      responseStatus: 'BRO JCBs staged at Lambagarh · NDRF on site',
      mediaAttached: 'Telegram Video Stream (CWC Gauge View)',
      originalText: 'Urgent update from Joshimath-Govindghat NH-58: Alaknanda river level has crossed warning mark near Vishnuprayag confluence. Debris mudflow at Lambagarh slide zone has blocked highway traffic; BRO JCBs waiting for rain to subside.',
      translatedText: 'Urgent update from Joshimath-Govindghat NH-58: Alaknanda river level has crossed warning mark near Vishnuprayag confluence. Debris mudflow at Lambagarh slide zone has blocked highway traffic; BRO JCBs waiting for rain to subside.',
      summary: 'NH-58 Lambagarh Debris Mudflow & Alaknanda High Stage Warning',
      keywords: ['#ChamoliCloudburst', 'NH58', 'मंदाकिनी_जलस्तर', '#BROClearance']
    },
    {
      id: 'SMI-POST-9044',
      clusterId: 'CL-UTK-04',
      eventId: 'EV-WTH-2026-10-09-004',
      author: '@gangotri_yatra_seva',
      authorRole: 'Char Dham Pilgrim Group Coordinator',
      platform: 'Facebook Local',
      timestamp: '24m ago · 23:11 IST',
      shortTime: '24m ago',
      language: 'Hindi (हिन्दी)',
      corridor: 'Uttarkashi / Gangotri',
      location: 'Dharasu Bend Relief Halt, NH-34, Uttarkashi',
      coords: '30.6865° N, 78.3614° E',
      urgency: 'Medical / Shelter Need',
      categoryLabel: 'Medical Need',
      verificationStatus: 'Unverified Citizen',
      confidence: 78,
      lineage: 'UNVERIFIED-CITIZEN',
      isVerified: false,
      isFlaggedRumor: false,
      corroborationCount: 5,
      peopleImpact: '65 pilgrims halted since 6 PM; 2 diabetic patients need insulin',
      responseStatus: 'Awaiting SEOC review · 108 Ambulance on standby',
      mediaAttached: 'Location Check-in + Group List',
      originalText: 'धरासू बैंड पर लैंडस्लाइड के कारण शाम 6 बजे से 65 तीर्थयात्री रुके हुए हैं। दो डायबिटीज मरीजों के लिए इंसुलिन और बच्चों के लिए पीने का पानी व गर्म कंबल चाहिए। जिला प्रशासन उत्तरकाशी कृपया मदद करे।',
      translatedText: '65 pilgrims have been halted at Dharasu Bend since 6 PM due to landslide blockage. Two diabetic patients urgently need insulin, along with drinking water and warm blankets for children. District Administration Uttarkashi please assist.',
      summary: 'Dharasu Bend NH-34 — 65 Yatris Need Insulin, Water & Shelter',
      keywords: ['धरासू_लैंडस्लाइड', '1070_Helpline', 'MedicalNeed', 'NH34']
    },
    {
      id: 'SMI-POST-9045',
      clusterId: 'CL-PIT-05',
      eventId: 'EV-FLD-2026-10-09-003',
      author: '@kumaon_border_updates',
      authorRole: 'Dharchula Local Reporter',
      platform: 'X / Twitter',
      timestamp: '31m ago · 23:04 IST',
      shortTime: '31m ago',
      language: 'Garhwali / Kumaoni',
      corridor: 'Pithoragarh',
      location: 'Madkot - Munsyari Gori Ganga Bank, Pithoragarh',
      coords: '29.8485° N, 80.5461° E',
      urgency: 'Infrastructure Damage',
      categoryLabel: 'Infrastructure',
      verificationStatus: 'AI Triaged',
      confidence: 83,
      lineage: 'AI-ESTIMATED',
      isVerified: false,
      isFlaggedRumor: false,
      corroborationCount: 6,
      peopleImpact: '18 villages in blackout; footbridge retaining abutment eroded',
      responseStatus: 'UPCL repair crew & SSB Dharchula notified',
      mediaAttached: '2 High-Res Photos of Substation & Bridge',
      originalText: 'गोरी गंगा को रौद्र रूप देखण लायक छ, मवानी दवानी के पास झूला पुल को पुश्ता कटी ग्यो और 33KV बिजली लाइन का दो खंभा नदी में समा गया। 18 गांवों में अंधेरा छ, UPCL टीम भेजो।',
      translatedText: 'Fierce surge in Gori Ganga river; retaining abutment of the suspension bridge near Mawani-Dawani has eroded and two 33KV power transmission poles collapsed into the river. 18 villages are in blackout, send UPCL repair squad.',
      summary: 'Gori Ganga Bridge Erosion & 33kV Power Outage in 18 Villages',
      keywords: ['गोरी_गंगा', 'InfrastructureDamage', 'Pithoragarh', '#PowerOutage']
    },
    {
      id: 'SMI-POST-9046',
      clusterId: 'CL-HRD-06',
      eventId: 'EV-FLD-2026-10-09-003',
      author: '@viral_breaking_24x7_bot',
      authorRole: 'Flagged Suspicious Account (Recycled 2021 Video)',
      platform: 'X / Twitter',
      timestamp: '38m ago · 22:57 IST',
      shortTime: '38m ago',
      language: 'Hindi (हिन्दी)',
      corridor: 'Tehri / Devprayag',
      location: 'Claimed: Srinagar & Tehri Dam / Alaknanda Valley',
      coords: '30.2225° N, 78.7836° E',
      urgency: 'Quarantined Rumor',
      categoryLabel: 'Debunked Rumor',
      verificationStatus: 'Debunked / Fact-Checked',
      confidence: 14,
      lineage: 'FACT-CHECKED',
      isVerified: false,
      isFlaggedRumor: true,
      corroborationCount: 0,
      peopleImpact: 'No real damage — 4,820 panic forwards intercepted',
      responseStatus: 'Quarantined · CAP SMS counter-advisory issued',
      mediaAttached: 'Manipulated Old Clip (Hash Match: Nepal 2021)',
      originalText: 'ब्रेकिंग: श्रीनगर डैम के सारे गेट टूटे! ऋषिकेश और हरिद्वार में 2 घंटे में 50 फीट ऊंची लहर आएगी, तुरंत घर छोड़कर पहाड़ों पर भागें! #UttarakhandFlood',
      translatedText: 'BREAKING: All gates of Srinagar Dam have broken! A 50-foot wave will hit Rishikesh and Haridwar in 2 hours, abandon homes immediately and run to the hills! #UttarakhandFlood',
      summary: 'Debunked Rumor: Fake Srinagar & Tehri Dam Gate Failure Video',
      keywords: ['FakeDamVideo', 'QuarantinedRumor', '#FactCheckUK']
    }
  ];

  const KEYWORD_CLOUD = [
    { term: 'NH58', translation: 'Badrinath Highway', count: 419 },
    { term: 'चट्टान गिरी', translation: 'Boulder Fell', count: 312 },
    { term: 'केदारनाथ_हाईवे', translation: 'Kedarnath NH-107', count: 289 },
    { term: 'गाड़ियां फंसी', translation: 'Vehicles Trapped', count: 278 },
    { term: 'SOS', translation: 'Distress Call', count: 246 },
    { term: 'बसुकेदार_SOS', translation: 'Basukedar SOS', count: 215 },
    { term: '#ChamoliCloudburst', translation: 'Chamoli Cloudburst', count: 198 },
    { term: 'मंदाकिनी_जलस्तर', translation: 'Mandakini Water Level', count: 173 },
    { term: 'धरासू_लैंडस्लाइड', translation: 'Dharasu Landslide', count: 164 },
    { term: '1070_Helpline', translation: 'SEOC Helpline', count: 152 },
    { term: 'FakeDamVideo', translation: 'Debunked Dam Claim', count: 142 },
    { term: 'गोरी_गंगा', translation: 'Gori Ganga Surge', count: 118 }
  ];

  const HOURLY_BURST = [
    { hour: '12:00', verifiedSos: 12, roadBlock: 18, rumors: 4 },
    { hour: '13:00', verifiedSos: 15, roadBlock: 22, rumors: 5 },
    { hour: '14:00', verifiedSos: 19, roadBlock: 25, rumors: 6 },
    { hour: '15:00', verifiedSos: 24, roadBlock: 31, rumors: 8 },
    { hour: '16:00', verifiedSos: 32, roadBlock: 44, rumors: 11 },
    { hour: '17:00', verifiedSos: 48, roadBlock: 58, rumors: 14 },
    { hour: '18:00', verifiedSos: 74, roadBlock: 82, rumors: 22 },
    { hour: '19:00', verifiedSos: 112, roadBlock: 118, rumors: 35 },
    { hour: '20:00', verifiedSos: 168, roadBlock: 149, rumors: 48 },
    { hour: '21:00', verifiedSos: 214, roadBlock: 182, rumors: 64 },
    { hour: '22:00', verifiedSos: 256, roadBlock: 205, rumors: 52 },
    { hour: '23:00', verifiedSos: 289, roadBlock: 228, rumors: 38 }
  ];

  const QUARANTINED_RUMORS = [
    {
      id: 'QRM-2026-01',
      verdictTitle: 'Srinagar & Tehri Dam gates are safe — viral flood video is false',
      viralClaim: '“All gates of Srinagar & Tehri Hydroelectric Dams have ruptured; 50-ft flood wave approaching Rishikesh & Haridwar in 2 hours.”',
      platform: 'X / Twitter & WhatsApp Groups',
      viralShares: '4,820 shares blocked',
      nlpScore: '14% credibility · Bot pattern + recycled 2021 video hash',
      officialEvidence: 'CWC & Alaknanda Hydro Power Co. (AHPCL) Telemetry Bulletin #19 confirms all 6 spillway radial gates and Tehri reservoir outflows are operating normally at controlled discharge (1,420 cumecs). Viral clip is from Melamchi, Nepal (June 2021).',
      verifyingAgency: 'USDMA SEOC & PIB Fact Check',
      status: 'Counter-Bulletin Issued',
      linkedEventId: 'EV-FLD-2026-10-09-003'
    },
    {
      id: 'QRM-2026-02',
      verdictTitle: 'Kedarnath Temple complex is safe — no glacial lake breach',
      viralClaim: '“Kedarnath Temple complex flooded by Chorabari glacial lake outburst; helicopter services permanently suspended.”',
      platform: 'YouTube Shorts & Telegram',
      viralShares: '2,310 views flagged',
      nlpScore: '9% credibility · Synthetic audio + recycled 2013 clip',
      officialEvidence: 'ISRO Bhoonidhi RISAT-2B SAR Pass (21:40 IST) & Rudraprayag DM Control Room confirm zero glacial lake breach in upper Mandakini; heavy rain is confined to lower Basukedar valley.',
      verifyingAgency: 'DM Rudraprayag & GSI',
      status: 'CAP SMS Dispatched',
      linkedEventId: 'EV-LSD-2026-10-09-001'
    },
    {
      id: 'QRM-2026-03',
      verdictTitle: 'Karnaprayag NH-58 steel bridge is intact and open to emergency traffic',
      viralClaim: '“Badrinath Highway (NH-58) bridge at Karnaprayag has collapsed into Alaknanda confluence; garment market washed away.”',
      platform: 'Facebook Local Pages',
      viralShares: '1,190 forwards blocked',
      nlpScore: '22% credibility · Unverified single source',
      officialEvidence: 'BRO Project Shivalik Chief Engineer & Chamoli Police CCTV live feed at 23:15 IST confirm Karnaprayag steel bridge is structurally intact and open to emergency traffic.',
      verifyingAgency: 'Uttarakhand Police EOC & BRO',
      status: 'Quarantined & Fact-Checked',
      linkedEventId: 'EV-2026-0814-FLD'
    }
  ];

  const SocialMediaIntelligenceView = ({
    onNavigate,
    drillContext,
    activeRoleId = 'response',
    selectedRegion = null,
    globalSearch = ''
  }) => {
    const activeRole = normalizeRoleId(activeRoleId || 'response');
    const currentRoleInfo = SRS_ROLES[activeRole] || SRS_ROLES.response;
    const canExecuteTactical = activeRole === 'response' || activeRole === 'authority';
    const isDataAdmin = activeRole === 'data-admin';
    const isResearchOrAnalyst = activeRole === 'researcher' || activeRole === 'analyst';
    const isCitizen = activeRole === 'citizen';

    // Progressive disclosure tab: 'feed' | 'hotspots' | 'rumors'
    const [activeTab, setActiveTab] = useState('feed');

    // Quick filter tab: 'all' | 'urgent-sos' | 'road-blocked' | 'needs-review'
    const [quickFilter, setQuickFilter] = useState('all');

    // Detailed filter state
    const [searchQuery, setSearchQuery] = useState('');
    const [urgencyFilter, setUrgencyFilter] = useState('All Signals');
    const [languageFilter, setLanguageFilter] = useState('All Languages');
    const [verificationFilter, setVerificationFilter] = useState('All Status');
    const [corridorFilter, setCorridorFilter] = useState('All Corridors');
    const [activeKeyword, setActiveKeyword] = useState(null);
    const [showMoreFilters, setShowMoreFilters] = useState(false);

    // Selection & slide-over drawer state
    const [selectedClusterId, setSelectedClusterId] = useState(null);
    const [drawerPostId, setDrawerPostId] = useState(null);

    // Live operational state
    const [posts, setPosts] = useState(INITIAL_POSTS);
    const [apiSyncStatus, setApiSyncStatus] = useState('Live Stream Active');
    const [copiedRumorId, setCopiedRumorId] = useState(null);
    const [statusNotice, setStatusNotice] = useState(null);

    // Tactical / Admin / Research / Citizen counters
    const [dispatchedSdrfCount, setDispatchedSdrfCount] = useState(4);
    const [deployedBroCount, setDeployedBroCount] = useState(3);
    const [counterAdvisoriesSent, setCounterAdvisoriesSent] = useState(3);
    const [nlpQueueDepth, setNlpQueueDepth] = useState(148);
    const [nlpLatencyMs, setNlpLatencyMs] = useState(118);
    const [quarantinedBotCount, setQuarantinedBotCount] = useState(19);
    const [rateLimiterActive, setRateLimiterActive] = useState(true);
    const [citizenSosCorridor, setCitizenSosCorridor] = useState('Rudraprayag / Kedarnath (NH-107)');
    const [citizenSosType, setCitizenSosType] = useState('Highway Boulder Blockage / Stranded Vehicle');
    const [citizenSosMessage, setCitizenSosMessage] = useState(
      'Reporting active rockfall and 4 halted pilgrim vehicles near Basukedar culvert on NH-107. Requesting BRO clearance update.'
    );
    const [citizenSubmittedReports, setCitizenSubmittedReports] = useState([
      {
        id: 'CIT-SOS-701',
        corridor: 'Tehri / Devprayag (NH-58)',
        time: '23:18 IST',
        status: 'Acknowledged by SEOC 1070'
      }
    ]);

    // Leaflet & UI scroll refs
    const mapContainerRef = useRef(null);
    const mapSectionRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const clusterLayerRef = useRef(null);
    const feedbackBannerRef = useRef(null);
    const [noticeTick, setNoticeTick] = useState(0);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

    const notify = (msg) => {
      setStatusNotice(msg);
      setNoticeTick((c) => c + 1);
    };

    // Whenever any action triggers the green confirmation banner, smoothly scroll to it so the user immediately sees the result
    useEffect(() => {
      if (!statusNotice || noticeTick === 0) return;
      const t = setTimeout(() => {
        if (feedbackBannerRef.current && feedbackBannerRef.current.scrollIntoView) {
          feedbackBannerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
      return () => clearTimeout(t);
    }, [noticeTick]);

    // Dismiss mobile drawer on Escape key
    useEffect(() => {
      if (!mobileDrawerOpen) return;
      const onKeyDown = (e) => {
        if (e.key === 'Escape') setMobileDrawerOpen(false);
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [mobileDrawerOpen]);

    // Sync incoming drillContext & optional selectedRegion
    useEffect(() => {
      if (!drillContext) return;
      if (drillContext.corridor) setCorridorFilter(drillContext.corridor);
      if (drillContext.clusterId) {
        setSelectedClusterId(drillContext.clusterId);
        setActiveTab('hotspots');
      }
    }, [drillContext]);

    useEffect(() => {
      if (!selectedRegion) return;
      const match = HOTSPOT_CLUSTERS.find((c) =>
        c.corridor.toLowerCase().includes(String(selectedRegion).toLowerCase())
      );
      if (match) setCorridorFilter(match.corridor);
    }, [selectedRegion]);

    // Live API observation sync
    useEffect(() => {
      let isMounted = true;
      const loadSocialObservations = async () => {
        try {
          const res = await fetch('/api/v1/observations?modality=social&limit=25');
          if (!res.ok) return;
          const data = await res.json();
          if (!isMounted) return;
          const items = Array.isArray(data) ? data : (data.observations || data.items || []);
          if (items.length > 0) {
            setApiSyncStatus(`Synced · ${items.length + INITIAL_POSTS.length} streams`);
          }
        } catch (err) {
          // Deterministic fallback
        }
      };
      loadSocialObservations();
      return () => { isMounted = false; };
    }, []);

    // Initialize Leaflet Hotspot Map only when Hotspots tab is visible (and non-citizen)
    useEffect(() => {
      if (isCitizen || activeTab !== 'hotspots') {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          clusterLayerRef.current = null;
        }
        return;
      }
      if (!mapContainerRef.current || typeof window.L === 'undefined') return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = window.L.map(mapContainerRef.current, {
        center: [30.32, 79.15],
        zoom: 8,
        zoomControl: false,
        attributionControl: true
      });

      window.L.control.zoom({ position: 'bottomright' }).addTo(map);
      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap · Uttarakhand SEOC',
        maxZoom: 18
      }).addTo(map);

      clusterLayerRef.current = window.L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      const ro = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
          })
        : null;
      if (ro && mapContainerRef.current) ro.observe(mapContainerRef.current);

      const t = setTimeout(() => {
        if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
      }, 150);

      return () => {
        clearTimeout(t);
        if (ro) ro.disconnect();
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          clusterLayerRef.current = null;
        }
      };
    }, [activeTab, isCitizen]);

    // Render hotspot markers on Leaflet map
    useEffect(() => {
      if (!mapInstanceRef.current || !clusterLayerRef.current || typeof window.L === 'undefined') return;
      clusterLayerRef.current.clearLayers();

      HOTSPOT_CLUSTERS.forEach((cluster) => {
        const isSelected = selectedClusterId === cluster.id;
        const matchesCorridor = corridorFilter === 'All Corridors' || cluster.corridor === corridorFilter;
        if (!matchesCorridor) return;

        const outerCircle = window.L.circle([cluster.lat, cluster.lon], {
          radius: isSelected ? cluster.radiusMeters * 1.25 : cluster.radiusMeters,
          color: cluster.severityColor,
          weight: isSelected ? 2.5 : 1.5,
          fillColor: cluster.severityColor,
          fillOpacity: isSelected ? 0.24 : 0.14,
          dashArray: cluster.urgency === 'Quarantined Rumor' ? '5, 5' : null
        });

        const beaconIcon = window.L.divIcon({
          className: 'smi-cluster-beacon',
          html: `
            <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
              <span style="position:absolute;inset:0;border-radius:9999px;background:${cluster.severityColor};opacity:0.22;"></span>
              <div style="position:relative;z-index:2;width:${isSelected ? '32px' : '28px'};height:${isSelected ? '32px' : '28px'};border-radius:9999px;background:${cluster.severityColor};color:#FFF;font-family:var(--font-sans);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;border:2px solid #FFF;box-shadow:0 2px 6px rgba(15,23,42,0.22);">
                ${cluster.postCount}
              </div>
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18]
        });

        const tooltipHtml = `<div style="font-size:12px;line-height:1.45;font-family:var(--font-sans);"><strong>${cluster.name}</strong><br/>${cluster.postCount} reports &bull; ${cluster.blockedStretch}</div>`;
        const marker = window.L.marker([cluster.lat, cluster.lon], { icon: beaconIcon });
        marker.bindTooltip(tooltipHtml, { sticky: true });
        outerCircle.bindTooltip(tooltipHtml, { sticky: true });

        const handleSelect = () => setSelectedClusterId((prev) => (prev === cluster.id ? null : cluster.id));
        marker.on('click', handleSelect);
        outerCircle.on('click', handleSelect);

        clusterLayerRef.current.addLayer(outerCircle);
        clusterLayerRef.current.addLayer(marker);
      });
    }, [selectedClusterId, corridorFilter, activeTab, isCitizen]);

    // Smooth pan when a cluster is picked on the Hotspots tab
    useEffect(() => {
      if (!mapInstanceRef.current || !selectedClusterId || activeTab !== 'hotspots') return;
      const target = HOTSPOT_CLUSTERS.find((c) => c.id === selectedClusterId);
      if (target) {
        mapInstanceRef.current.panTo([target.lat, target.lon], { animate: true });
      }
    }, [selectedClusterId, activeTab]);

    const effectiveSearch = (searchQuery || globalSearch || '').trim().toLowerCase();

    const quickFilterCounts = useMemo(() => ({
      all: posts.length,
      urgentSos: posts.filter((p) => p.urgency === 'Urgent SOS / Trapped').length,
      roadBlocked: posts.filter((p) => p.urgency === 'Road Block / NH Closure').length,
      needsReview: posts.filter((p) => !p.isVerified && !p.isFlaggedRumor).length
    }), [posts]);

    const filteredPosts = useMemo(() => {
      return posts.filter((post) => {
        if (selectedClusterId && post.clusterId !== selectedClusterId) return false;
        if (quickFilter === 'urgent-sos' && post.urgency !== 'Urgent SOS / Trapped') return false;
        if (quickFilter === 'road-blocked' && post.urgency !== 'Road Block / NH Closure') return false;
        if (quickFilter === 'needs-review' && (post.isVerified || post.isFlaggedRumor)) return false;
        if (urgencyFilter !== 'All Signals' && post.urgency !== urgencyFilter) return false;
        if (languageFilter !== 'All Languages' && post.language !== languageFilter) return false;
        if (verificationFilter !== 'All Status' && post.verificationStatus !== verificationFilter) return false;
        if (corridorFilter !== 'All Corridors' && post.corridor !== corridorFilter) return false;
        if (activeKeyword && !(post.keywords || []).includes(activeKeyword)) return false;
        if (effectiveSearch) {
          const hay = `${post.author} ${post.location} ${post.translatedText} ${post.originalText} ${post.summary} ${post.corridor} ${post.peopleImpact || ''}`.toLowerCase();
          if (!hay.includes(effectiveSearch)) return false;
        }
        return true;
      });
    }, [posts, selectedClusterId, quickFilter, urgencyFilter, languageFilter, verificationFilter, corridorFilter, activeKeyword, effectiveSearch]);

    const drawerPost = useMemo(
      () => posts.find((p) => p.id === drawerPostId) || filteredPosts[0] || posts[0] || null,
      [posts, filteredPosts, drawerPostId]
    );

    const topUrgentPost = useMemo(
      () => posts.find((p) => p.urgency === 'Urgent SOS / Trapped' && p.isVerified) || posts[0],
      [posts]
    );

    const verifiedSosCount = useMemo(() => {
      const extraVerified = posts.filter((p) => p.isVerified).length - 2;
      return 48 + Math.max(0, extraVerified);
    }, [posts]);

    const secondaryFilterCount = [
      corridorFilter !== 'All Corridors',
      languageFilter !== 'All Languages',
      verificationFilter !== 'All Status',
      urgencyFilter !== 'All Signals'
    ].filter(Boolean).length;

    const hasActiveFilters = Boolean(
      searchQuery ||
      quickFilter !== 'all' ||
      secondaryFilterCount > 0 ||
      selectedClusterId ||
      activeKeyword
    );

    const resetAllFilters = () => {
      setSearchQuery('');
      setQuickFilter('all');
      setUrgencyFilter('All Signals');
      setLanguageFilter('All Languages');
      setVerificationFilter('All Status');
      setCorridorFilter('All Corridors');
      setSelectedClusterId(null);
      setActiveKeyword(null);
    };

    const handleSelectQuickFilter = (tabId) => {
      setQuickFilter(tabId);
      setUrgencyFilter('All Signals');
      setVerificationFilter('All Status');
    };

    const handleInspectPost = (post) => {
      if (!post) return;
      setDrawerPostId(post.id);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileDrawerOpen(true);
      }
    };

    const handleJumpToUrgentPost = (post) => {
      if (!post) return;
      resetAllFilters();
      setActiveTab('feed');
      setDrawerPostId(post.id);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileDrawerOpen(true);
      }
    };

    const handleFocusClusterOnMap = (clusterId) => {
      setSelectedClusterId(clusterId);
      if (mapSectionRef.current && mapSectionRef.current.scrollIntoView) {
        mapSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    // Action handlers
    const navMei = (extra = {}) =>
      onNavigate &&
      onNavigate('multimodal-intelligence', { focusModality: 'social', fromScreen: 'SMI-01', ...extra });

    const handleDispatchSdrfUnit = (targetLabel) => {
      if (!canExecuteTactical) return;
      setDispatchedSdrfCount((c) => c + 1);
      notify(`SDRF rescue unit dispatched to ${targetLabel}.`);
    };

    const handleDeployBroClearance = (targetLabel) => {
      if (!canExecuteTactical) return;
      setDeployedBroCount((c) => c + 1);
      notify(`BRO highway clearance ordered for ${targetLabel}.`);
    };

    const handleBroadcastCounterRumor = (rumorId) => {
      if (!canExecuteTactical) return;
      setCounterAdvisoriesSent((c) => c + 1);
      setCopiedRumorId(rumorId);
      notify(`Counter-rumor advisory (${rumorId}) broadcast via CAP SMS gateway.`);
    };

    const handleToggleVerifyPost = (postId) => {
      if (!canExecuteTactical) return;
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const nextVerified = !p.isVerified;
          return {
            ...p,
            isVerified: nextVerified,
            isFlaggedRumor: nextVerified ? false : p.isFlaggedRumor,
            verificationStatus: nextVerified ? 'Verified Corroborated' : 'AI Triaged',
            confidence: nextVerified ? Math.max(p.confidence, 92) : p.confidence,
            lineage: nextVerified ? 'LIVE-INGESTION' : p.lineage,
            responseStatus: nextVerified ? 'Verified by SEOC · Cleared for dispatch' : p.responseStatus
          };
        })
      );
      notify(`Updated verification status for ${postId}.`);
    };

    const handleFlagRumor = (postId) => {
      if (!canExecuteTactical) return;
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p;
          const nextFlagged = !p.isFlaggedRumor;
          return {
            ...p,
            isFlaggedRumor: nextFlagged,
            isVerified: nextFlagged ? false : p.isVerified,
            urgency: nextFlagged ? 'Quarantined Rumor' : p.urgency,
            categoryLabel: nextFlagged ? 'Debunked Rumor' : p.categoryLabel,
            verificationStatus: nextFlagged ? 'Debunked / Fact-Checked' : 'AI Triaged',
            lineage: nextFlagged ? 'FACT-CHECKED' : p.lineage,
            responseStatus: nextFlagged ? 'Quarantined · Do not dispatch' : p.responseStatus
          };
        })
      );
      notify(`Updated rumor quarantine status for ${postId}.`);
    };

    const handleLinkToDossier = (post) => {
      setDrawerPostId(null);
      navMei({
        eventId: post.eventId,
        postId: post.id,
        clusterLocation: post.location,
        title: post.summary
      });
    };

    const handleFlushNlpQueue = () => {
      if (!isDataAdmin) return;
      setNlpQueueDepth(0);
      setNlpLatencyMs(42);
      notify('NLP translation queue flushed (0 backlog, 42ms latency).');
    };

    const handleQuarantineBots = () => {
      if (!isDataAdmin) return;
      setQuarantinedBotCount((c) => c + 7);
      notify('Quarantined 7 suspicious bot accounts & recycled flood clips.');
    };

    const handleToggleRateLimiter = () => {
      if (!isDataAdmin) return;
      setRateLimiterActive((prev) => {
        const next = !prev;
        notify(`Crawler rate limiter set to ${next ? 'Priority Burst Filtering' : 'Unthrottled Emergency Ingest'}.`);
        return next;
      });
    };

    const handleExportCorpus = (fmt) => {
      if (!isResearchOrAnalyst && !canExecuteTactical) return;
      notify(`Annotated bilingual crisis corpus (${fmt.toUpperCase()} · ${posts.length} records) ready.`);
    };

    const handleCitizenSosSubmit = (e) => {
      e.preventDefault();
      if (!citizenSosMessage.trim()) return;
      const newReport = {
        id: `CIT-SOS-${Math.floor(702 + citizenSubmittedReports.length)}`,
        corridor: citizenSosCorridor,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
        status: 'Queued for SEOC 1070 Verification'
      };
      setCitizenSubmittedReports((prev) => [newReport, ...prev]);
      notify(`Report ${newReport.id} submitted to SEOC 1070 Desk.`);
    };

    // Subtle colored indicator dot + text color (replaces heavy bordered pill spam)
    const categoryMeta = (urgency) => {
      if (urgency === 'Urgent SOS / Trapped') return { dot: 'bg-red-600', text: 'text-red-700' };
      if (urgency === 'Road Block / NH Closure') return { dot: 'bg-orange-600', text: 'text-orange-700' };
      if (urgency === 'Medical / Shelter Need') return { dot: 'bg-amber-600', text: 'text-amber-700' };
      if (urgency === 'Infrastructure Damage') return { dot: 'bg-blue-600', text: 'text-blue-700' };
      return { dot: 'bg-purple-600', text: 'text-purple-700' };
    };

    const lockTip = 'Requires Emergency Response or Authority role';
    const accessLabel = isCitizen || isDataAdmin ? 'Restricted' : (isResearchOrAnalyst ? 'Read-Only' : null);

    const SELECT_CLS = 'bg-white text-slate-800 border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium focus:outline-none focus:border-sky-600';

    /* ---------- SHARED EDITORIAL PAGE HEADER ---------- */
    const pageHeader = (
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
              {apiSyncStatus}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>{currentRoleInfo.authorityLevel}</span>
            {accessLabel && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                  <LockIcon />
                  {accessLabel}
                </span>
              </>
            )}
          </div>
          <h1 className="!text-[28px] !font-bold !tracking-tight !text-slate-900 !leading-tight">
            Social Intelligence
          </h1>
          <p className="!text-[15px] !font-normal !text-slate-500 !leading-relaxed max-w-2xl">
            {isCitizen
              ? 'Verified highway advisories, emergency helplines, official fact-checks, and direct SOS reporting to Uttarakhand SEOC.'
              : 'Live ground truth from citizen distress calls, bilingual social streams, highway closures, and rapid rumor fact-checking.'}
          </p>
        </div>

        {!isCitizen && (
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {isResearchOrAnalyst && (
              <>
                <button
                  type="button"
                  onClick={() => handleExportCorpus('json')}
                  className="text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => handleExportCorpus('csv')}
                  className="text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Export CSV
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('hazard-monitoring')}
              className="text-[14px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              Hazard Monitor
            </button>
            <button
              type="button"
              onClick={() => navMei()}
              className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[14px] font-semibold transition-colors"
            >
              Multimodal Dossier &rarr;
            </button>
          </div>
        )}
      </header>
    );

    const feedbackBanner = statusNotice && (
      <div
        ref={feedbackBannerRef}
        role="status"
        className="flex items-center justify-between gap-4 py-3.5 px-4 rounded-xl bg-emerald-50 border border-emerald-200 ring-2 ring-emerald-200/70 text-[13px] font-medium text-emerald-900 transition-all"
      >
        <span>&#10003; {statusNotice}</span>
        <button
          type="button"
          onClick={() => setStatusNotice(null)}
          className="text-emerald-900 hover:underline font-semibold shrink-0"
        >
          Dismiss
        </button>
      </div>
    );

    /* ---------- CITIZEN PUBLIC PORTAL ---------- */
    if (isCitizen) {
      return (
        <div className="px-6 sm:px-10 py-8 sm:py-10 max-w-[1160px] mx-auto space-y-10">
          {pageHeader}
          {feedbackBanner}

          {/* Calm 1-Line Public Safety Summary */}
          <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-[14px] text-slate-700 leading-snug">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-slate-900">Public Safety Update:</strong>{' '}
                NH-107 halted at Basukedar &middot; NH-58 diverted via Chamba&ndash;Tehri &middot; Srinagar &amp; Tehri Dam gates are safe
              </span>
            </div>
            <span className="text-[13px] font-medium text-emerald-700 shrink-0">
              Confirmed by USDMA SEOC &amp; BRO
            </span>
          </div>

          {/* Borderless 3-Metric Emergency Helpline Strip */}
          <section aria-label="24x7 Emergency Helplines" className="border-y border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
              <div className="py-5 sm:pr-6 space-y-1">
                <div className="text-[13px] font-medium text-slate-500">Uttarakhand SEOC Disaster Helpline</div>
                <div className="text-[30px] font-bold tracking-tight text-red-600 tabular-nums leading-tight">1070</div>
                <div className="text-[13px] text-slate-500">Toll-free 24&times;7 · Hindi, Garhwali, Kumaoni, English</div>
              </div>
              <div className="py-5 sm:px-6 space-y-1">
                <div className="text-[13px] font-medium text-slate-500">Police &amp; SDRF Rescue</div>
                <div className="text-[30px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight">112</div>
                <div className="text-[13px] text-slate-500">Immediate field evacuation &amp; stranded vehicle dispatch</div>
              </div>
              <div className="py-5 sm:pl-6 space-y-1">
                <div className="text-[13px] font-medium text-slate-500">Emergency Ambulance</div>
                <div className="text-[30px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight">108</div>
                <div className="text-[13px] text-slate-500">Medical aid &amp; pilgrim relief camp support</div>
              </div>
            </div>
          </section>

          {/* Generous Vertical Scroll Sections */}
          <div className="max-w-4xl space-y-12">
            {/* Official Highway Advisories */}
            <section className="space-y-4">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Official highway &amp; travel advisories
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Verified ground status from Uttarakhand SEOC and Border Roads Organisation.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-200">
                <div className="p-6 sm:px-7 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-slate-900">NH-107 &middot; Rudraprayag &ndash; Kedarnath</h3>
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-red-700">
                      <span className="w-2 h-2 rounded-full bg-red-600" aria-hidden="true" />
                      Halted at KM-48
                    </span>
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    Blocked near Basukedar due to active boulder slide. Avoid night travel; hot meals and shelter are open at Syalsaur and Augustmuni relief camps.
                  </p>
                </div>

                <div className="p-6 sm:px-7 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-slate-900">NH-58 &middot; Rishikesh &ndash; Badrinath</h3>
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-amber-700">
                      <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                      Diverted
                    </span>
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    Byasi stretch is under active BRO clearance. Light vehicles are diverted via Narendra Nagar &ndash; Chamba &ndash; Tehri &ndash; Srinagar.
                  </p>
                </div>

                <div className="p-6 sm:px-7 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-[16px] font-semibold text-slate-900">NH-34 &middot; Uttarkashi &ndash; Gangotri</h3>
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-600" aria-hidden="true" />
                      Single-lane open
                    </span>
                  </div>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    Intermittent single-lane convoy movement near Dharasu Bend. Drinking water and medical aid desk are active on site.
                  </p>
                </div>
              </div>
            </section>

            {/* Report SOS or Roadblock */}
            <section className="space-y-4">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Report a roadblock or request assistance
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Submissions route directly to the Uttarakhand SEOC 1070 triage desk.
                </p>
              </div>

              <form onSubmit={handleCitizenSosSubmit} className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-slate-700">Highway or corridor</label>
                    <select value={citizenSosCorridor} onChange={(e) => setCitizenSosCorridor(e.target.value)} className={`w-full ${SELECT_CLS}`}>
                      <option value="Rudraprayag / Kedarnath (NH-107)">Rudraprayag / Kedarnath (NH-107)</option>
                      <option value="Tehri / Devprayag (NH-58)">Tehri / Devprayag (NH-58)</option>
                      <option value="Chamoli / Joshimath (NH-58)">Chamoli / Joshimath (NH-58)</option>
                      <option value="Uttarkashi / Dharasu (NH-34)">Uttarkashi / Dharasu (NH-34)</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[13px] font-medium text-slate-700">Report type</label>
                    <select value={citizenSosType} onChange={(e) => setCitizenSosType(e.target.value)} className={`w-full ${SELECT_CLS}`}>
                      <option value="Highway Boulder Blockage / Stranded Vehicle">Boulder blockage / stranded vehicle</option>
                      <option value="Urgent Medical / Relief Shelter Request">Medical / shelter request</option>
                      <option value="Flash Flood / Water Ingress Alert">Flash flood / water ingress</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[13px] font-medium text-slate-700">Situation details</label>
                  <textarea
                    rows={3}
                    value={citizenSosMessage}
                    onChange={(e) => setCitizenSosMessage(e.target.value)}
                    className="w-full bg-white text-slate-900 border border-slate-200 rounded-lg px-3.5 py-2.5 text-[14px] leading-relaxed focus:outline-none focus:border-sky-600"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <span className="text-[13px] text-slate-500">
                    Life-threatening emergency? Call <strong className="font-semibold text-red-700 tabular-nums">1070</strong> or <strong className="font-semibold text-red-700 tabular-nums">112</strong> immediately.
                  </span>
                  <button type="submit" className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[14px] font-semibold transition-colors">
                    Submit Report
                  </button>
                </div>

                {citizenSubmittedReports.length > 0 && (
                  <div className="pt-5 border-t border-slate-200 space-y-2.5">
                    <div className="text-[13px] font-medium text-slate-500">Your recent submissions</div>
                    <div className="divide-y divide-slate-100">
                      {citizenSubmittedReports.slice(0, 3).map((rep) => (
                        <div key={rep.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <span className="text-slate-700">
                            <strong className="font-semibold text-slate-900 tabular-nums">{rep.id}</strong> &middot; {rep.corridor} &middot; {rep.time}
                          </span>
                          <span className="font-medium text-emerald-700">{rep.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            </section>

            {/* Verified Rumor Fact-Checks */}
            <section className="space-y-6">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Rumor fact-checks — verify before forwarding
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Official ground truth from CWC telemetry, ISRO imagery, and Uttarakhand Police EOC.
                </p>
              </div>

              <div className="space-y-8">
                {QUARANTINED_RUMORS.map((item) => (
                  <article key={item.id} className="pb-8 border-b border-slate-200 last:border-b-0 space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-[16px] font-semibold text-slate-900 leading-snug">{item.verdictTitle}</h3>
                      <div className="text-[13px] text-slate-500">
                        {item.verifyingAgency} &middot; {item.status}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div className="rounded-xl bg-slate-100/90 p-5 space-y-2">
                        <div className="text-[13px] font-semibold text-red-700">
                          False claim &middot; {item.platform}
                        </div>
                        <p className="text-[15px] text-slate-700 leading-relaxed">{item.viralClaim}</p>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-200/80 border-t-2 border-t-emerald-600 p-5 space-y-2">
                        <div className="text-[13px] font-semibold text-emerald-700">
                          Verified official fact
                        </div>
                        <p className="text-[15px] text-slate-800 leading-relaxed">{item.officialEvidence}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </div>
      );
    }

    /* ---------- STAFF OPERATIONAL VIEW ---------- */
    const feedFilterTabs = [
      { id: 'all', label: 'All', count: quickFilterCounts.all },
      { id: 'urgent-sos', label: 'Urgent SOS', count: quickFilterCounts.urgentSos },
      { id: 'road-blocked', label: 'Road Blocked', count: quickFilterCounts.roadBlocked },
      { id: 'needs-review', label: 'Needs Review', count: quickFilterCounts.needsReview }
    ];

    const mainTabs = [
      { id: 'feed', label: 'Live Feed', count: filteredPosts.length },
      { id: 'hotspots', label: 'Hotspots & Dispatch', count: HOTSPOT_CLUSTERS.length },
      { id: 'rumors', label: 'Rumor Watch', count: QUARANTINED_RUMORS.length }
    ];

    return (
      <div className="px-6 sm:px-10 py-8 sm:py-10 max-w-[1280px] mx-auto space-y-8">
        {pageHeader}
        {feedbackBanner}

        {/* Optional Drill Context Notice */}
        {drillContext && (
          <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-xl bg-sky-50 border border-sky-200 text-[13px] text-sky-900">
            <span>
              Filtered from <strong className="font-semibold">{drillContext.fromScreen || 'linked screen'}</strong>
              {drillContext.eventId ? ` · ${drillContext.eventId}` : ''}
              {drillContext.title ? ` · ${drillContext.title}` : ''}
            </span>
            <button type="button" onClick={resetAllFilters} className="font-semibold text-sky-800 hover:underline">
              Clear context
            </button>
          </div>
        )}

        {/* Data Admin Pipeline Strip (shown only for data-admin role) */}
        {isDataAdmin && (
          <div className="border-y border-slate-200 py-3.5 flex flex-wrap items-center justify-between gap-4 text-[13px]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-900">Pipeline Controls</span>
              <button type="button" onClick={handleFlushNlpQueue} className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-medium transition-colors">
                Flush NLP Queue
              </button>
              <button type="button" onClick={handleQuarantineBots} className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium transition-colors">
                Quarantine Bots
              </button>
              <button type="button" onClick={handleToggleRateLimiter} className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium transition-colors">
                Rate Limiter: {rateLimiterActive ? 'Priority' : 'Open'}
              </button>
            </div>
            <div className="flex items-center gap-4 text-slate-500 tabular-nums">
              <span>Queue <strong className="text-slate-900">{nlpQueueDepth}</strong></span>
              <span>&middot;</span>
              <span>Latency <strong className="text-slate-900">{nlpLatencyMs}ms</strong></span>
              <span>&middot;</span>
              <span>Quarantined <strong className="text-slate-900">{quarantinedBotCount}</strong></span>
            </div>
          </div>
        )}

        {/* 1. SINGLE CLEAN 1-LINE PRIORITY ALERT CALLOUT */}
        <section aria-label="Priority situation summary">
          <div className="bg-white rounded-xl border border-slate-200/80 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" aria-hidden="true" />
              <p className="text-[14px] text-slate-700 leading-snug">
                <strong className="font-semibold text-slate-900">Urgent:</strong>{' '}
                NH-58 Byasi boulder slide — 15 vehicles trapped &middot; 3 highways affected (NH-58, NH-107, NH-34) &middot; Tehri Dam viral rumor debunked
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleJumpToUrgentPost(topUrgentPost)}
              className="text-[14px] font-semibold text-sky-700 hover:text-sky-900 shrink-0 transition-colors"
            >
              Inspect urgent SOS &rarr;
            </button>
          </div>
        </section>

        {/* 2. SINGLE CLEAN BORDERLESS 4-METRIC STAT STRIP */}
        <section aria-label="Key social intelligence metrics" className="border-y border-slate-200">
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <button
              type="button"
              onClick={() => { resetAllFilters(); setActiveTab('feed'); }}
              className="py-5 pr-5 lg:pl-0 text-left hover:bg-white/60 transition-colors space-y-1 focus:outline-none"
            >
              <div className="text-[13px] font-medium text-slate-500">Incoming Signals</div>
              <div className="text-[30px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight">1,842</div>
              <div className="text-[13px] text-slate-500 tabular-nums">+310 last hour &middot; 4 languages</div>
            </button>

            <button
              type="button"
              onClick={() => { resetAllFilters(); setQuickFilter('urgent-sos'); setActiveTab('feed'); }}
              className="py-5 px-0 sm:px-5 text-left hover:bg-white/60 transition-colors space-y-1 focus:outline-none"
            >
              <div className="text-[13px] font-medium text-slate-500">Verified SOS</div>
              <div className="text-[30px] font-bold tracking-tight text-red-600 tabular-nums leading-tight">{verifiedSosCount}</div>
              <div className="text-[13px] text-slate-500 tabular-nums">91% corroborated &middot; {dispatchedSdrfCount} SDRF units</div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('hotspots')}
              className="py-5 pr-5 lg:px-5 text-left hover:bg-white/60 transition-colors space-y-1 focus:outline-none"
            >
              <div className="text-[13px] font-medium text-slate-500">Blocked Highways</div>
              <div className="text-[30px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight">126</div>
              <div className="text-[13px] text-slate-500 tabular-nums">NH-58, NH-107, NH-34 &middot; {deployedBroCount} BRO crews</div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('rumors')}
              className="py-5 pl-0 sm:pl-5 text-left hover:bg-white/60 transition-colors space-y-1 focus:outline-none"
            >
              <div className="text-[13px] font-medium text-slate-500">Rumors Stopped</div>
              <div className="text-[30px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight">{quarantinedBotCount}</div>
              <div className="text-[13px] text-slate-500 tabular-nums">{counterAdvisoriesSent} advisories sent &middot; PIB &amp; SEOC</div>
            </button>
          </div>
        </section>

        {/* 3. CLEAN MINIMAL UNDERLINE TABS */}
        <nav aria-label="Social intelligence views" className="border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-7 -mb-px">
            {mainTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3.5 text-[14px] border-b-2 transition-colors flex items-center gap-2 ${
                    active
                      ? 'border-sky-600 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-800 font-medium'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-[13px] tabular-nums ${active ? 'text-sky-700' : 'text-slate-400'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {canExecuteTactical && (
            <div className="pb-3.5 text-[13px] text-slate-500 tabular-nums">
              Active dispatch: <span className="font-medium text-slate-800">{dispatchedSdrfCount} SDRF</span> &middot;{' '}
              <span className="font-medium text-slate-800">{deployedBroCount} BRO</span> &middot;{' '}
              <span className="font-medium text-slate-800">{counterAdvisoriesSent} CAP</span>
            </div>
          )}
        </nav>

        {/* ==================== TAB 1: LIVE FEED + STICKY RIGHT DETAIL PANEL ==================== */}
        {activeTab === 'feed' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: Search + Filters + Spacious Editorial SOS Stream */}
            <div className="lg:col-span-7 space-y-6">
              {/* Minimal Search + 4 Clean Text Filter Tabs + Collapsible Filters */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                      <SearchIcon size={16} />
                    </span>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search highways, locations, stranded groups, Hindi or English..."
                      className="w-full bg-white text-slate-900 border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-[14px] placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowMoreFilters((v) => !v)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-[13px] font-medium transition-colors ${
                      showMoreFilters || secondaryFilterCount > 0
                        ? 'bg-sky-50 text-sky-800 border-sky-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <SlidersIcon size={15} />
                    <span>Filters{secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}</span>
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="text-[13px] font-medium text-sky-700 hover:text-sky-900 px-1"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* 4 Clean Text Filter Tabs */}
                <div className="flex flex-wrap items-center gap-6">
                  {feedFilterTabs.map((tab) => {
                    const isActive = quickFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleSelectQuickFilter(tab.id)}
                        className={`text-[14px] pb-1 border-b-2 transition-colors tabular-nums ${
                          isActive
                            ? 'border-slate-900 text-slate-900 font-semibold'
                            : 'border-transparent text-slate-500 hover:text-slate-800 font-medium'
                        }`}
                      >
                        {tab.label} <span className="text-[13px] text-slate-400 ml-1">{tab.count}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Collapsible Secondary Filters (Corridor / Language / Verification) */}
                {showMoreFilters && (
                  <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="block text-[12px] font-medium text-slate-500">Corridor</label>
                      <select value={corridorFilter} onChange={(e) => setCorridorFilter(e.target.value)} className={`w-full ${SELECT_CLS}`} aria-label="Corridor filter">
                        <option value="All Corridors">All Corridors</option>
                        <option value="Rudraprayag / Kedarnath">Rudraprayag / Kedarnath</option>
                        <option value="Chamoli / NH-58">Chamoli / NH-58</option>
                        <option value="Uttarkashi / Gangotri">Uttarkashi / Gangotri</option>
                        <option value="Tehri / Devprayag">Tehri / Devprayag</option>
                        <option value="Pithoragarh">Pithoragarh</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[12px] font-medium text-slate-500">Language</label>
                      <select value={languageFilter} onChange={(e) => setLanguageFilter(e.target.value)} className={`w-full ${SELECT_CLS}`} aria-label="Language filter">
                        <option value="All Languages">All Languages</option>
                        <option value="Hindi (हिन्दी)">Hindi (हिन्दी)</option>
                        <option value="Garhwali / Kumaoni">Garhwali / Kumaoni</option>
                        <option value="English">English</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[12px] font-medium text-slate-500">Verification</label>
                      <select value={verificationFilter} onChange={(e) => { setVerificationFilter(e.target.value); setQuickFilter('all'); }} className={`w-full ${SELECT_CLS}`} aria-label="Verification filter">
                        <option value="All Status">All Status</option>
                        <option value="Verified Corroborated">Verified Corroborated</option>
                        <option value="AI Triaged">AI Triaged</option>
                        <option value="Unverified Citizen">Unverified Citizen</option>
                        <option value="Debunked / Fact-Checked">Debunked / Fact-Checked</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Active Cluster / Topic Tag Dismiss */}
                {(selectedClusterId || activeKeyword) && (
                  <div className="flex flex-wrap items-center gap-3 text-[13px] text-slate-600">
                    <span>Active scope:</span>
                    {selectedClusterId && (
                      <button
                        type="button"
                        onClick={() => setSelectedClusterId(null)}
                        className="inline-flex items-center gap-1.5 text-sky-700 font-medium hover:underline"
                      >
                        Cluster {selectedClusterId} &times;
                      </button>
                    )}
                    {activeKeyword && (
                      <button
                        type="button"
                        onClick={() => setActiveKeyword(null)}
                        className="inline-flex items-center gap-1.5 text-sky-700 font-medium hover:underline"
                      >
                        Topic &ldquo;{activeKeyword}&rdquo; &times;
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Spacious Editorial Feed */}
              {filteredPosts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/80 py-14 px-6 text-center space-y-3">
                  <h3 className="text-[16px] font-semibold text-slate-900">No social reports match your current filters</h3>
                  <p className="text-[14px] text-slate-500">Try switching filter tabs or clearing your search query.</p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[14px] font-medium transition-colors"
                    >
                      Show all reports
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-200">
                  {filteredPosts.map((post) => {
                    const isLowConfidence = post.confidence < 40 || post.isFlaggedRumor;
                    const isSelected = drawerPost && drawerPost.id === post.id;
                    const meta = categoryMeta(post.urgency);
                    const verificationText = post.isVerified
                      ? `${post.confidence}% verified`
                      : isLowConfidence
                        ? `${post.confidence}% credibility · Do not dispatch`
                        : `${post.confidence}% · Needs review`;

                    return (
                      <article
                        key={post.id}
                        onClick={() => handleInspectPost(post)}
                        className={`group px-6 py-6 cursor-pointer transition-colors space-y-3 first:rounded-t-2xl last:rounded-b-2xl ${
                          isSelected ? 'bg-sky-50/45' : 'hover:bg-slate-50/70'
                        }`}
                      >
                        {/* Clean Metadata Line */}
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.text}`}>
                            <span className={`w-2 h-2 rounded-full ${meta.dot}`} aria-hidden="true" />
                            {post.categoryLabel || post.urgency}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span>{post.platform}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span>{post.corridor}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="tabular-nums">{post.shortTime || post.timestamp}</span>
                          <span aria-hidden="true">&middot;</span>
                          <span className={`tabular-nums ${post.isVerified ? 'text-emerald-700 font-medium' : isLowConfidence ? 'text-red-700 font-medium' : 'text-slate-600'}`}>
                            {verificationText}
                          </span>
                        </div>

                        {/* Bold Editorial Headline */}
                        <h3 className={`text-[16px] font-semibold leading-snug transition-colors ${
                          isSelected ? 'text-sky-800' : 'text-slate-900 group-hover:text-sky-700'
                        }`}>
                          {post.summary}
                        </h3>

                        {/* Clean, Spacious Message Copy */}
                        <p className="text-[15px] font-normal text-slate-700 leading-relaxed">
                          {post.translatedText}
                        </p>

                        {/* Quiet Footer: Location + 1-Click Primary Action */}
                        <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
                            <PinIcon size={14} />
                            <span>{post.location}</span>
                            {post.language !== 'English' && (
                              <>
                                <span aria-hidden="true">&middot;</span>
                                <span>Translated from {post.language}</span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-4 shrink-0" onClick={(e) => e.stopPropagation()}>
                            {canExecuteTactical && !isLowConfidence && !post.isVerified && (
                              <button
                                type="button"
                                onClick={() => handleToggleVerifyPost(post.id)}
                                className="text-[13px] font-medium text-slate-600 hover:text-emerald-700 transition-colors"
                              >
                                Verify
                              </button>
                            )}
                            {canExecuteTactical && post.urgency === 'Urgent SOS / Trapped' && !isLowConfidence && (
                              <button
                                type="button"
                                onClick={() => handleDispatchSdrfUnit(`${post.id} · ${post.location}`)}
                                className="text-[13px] font-semibold text-red-700 hover:text-red-800 transition-colors"
                              >
                                Dispatch SDRF
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleInspectPost(post)}
                              className="text-[13px] font-semibold text-sky-700 hover:text-sky-900 transition-colors"
                            >
                              {isSelected ? 'Viewing →' : 'Inspect & Act →'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: STICKY SOCIAL INTELLIGENCE REPORT DETAIL (FIXED WHILE SCROLLING) */}
            {drawerPost && (
              <aside
                aria-label="Social intelligence report detail"
                className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6"
              >
                <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 max-h-[calc(100vh-3.5rem)] overflow-y-auto flex flex-col justify-between gap-7">
                  <div className="space-y-5">
                    {/* Detail Header */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
                        <span className={`inline-flex items-center gap-1.5 font-semibold ${categoryMeta(drawerPost.urgency).text}`}>
                          <span className={`w-2 h-2 rounded-full ${categoryMeta(drawerPost.urgency).dot}`} aria-hidden="true" />
                          {drawerPost.categoryLabel || drawerPost.urgency}
                        </span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="tabular-nums">{drawerPost.id}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="tabular-nums">{drawerPost.timestamp}</span>
                      </div>
                      <h2 className="text-[19px] font-bold tracking-tight text-slate-900 leading-snug">
                        {drawerPost.summary}
                      </h2>
                      <div className="text-[13px] text-slate-500">
                        {drawerPost.author} &middot; {drawerPost.authorRole} &middot; {drawerPost.platform}
                      </div>
                    </div>

                    {/* Clean Key-Value Rows (Zero Nested Sub-Boxes) */}
                    <dl className="divide-y divide-slate-100 border-y border-slate-200 text-[14px]">
                      <div className="py-3 grid grid-cols-3 gap-3">
                        <dt className="text-[13px] font-medium text-slate-500">Location</dt>
                        <dd className="col-span-2 text-slate-900">
                          <div className="font-medium">{drawerPost.location}</div>
                          <div className="text-[12px] text-slate-500 tabular-nums mt-0.5">
                            {drawerPost.corridor} &middot; {drawerPost.coords}
                          </div>
                        </dd>
                      </div>

                      <div className="py-3 grid grid-cols-3 gap-3">
                        <dt className="text-[13px] font-medium text-slate-500">Impact</dt>
                        <dd className="col-span-2 text-slate-900 leading-relaxed">{drawerPost.peopleImpact}</dd>
                      </div>

                      <div className="py-3 grid grid-cols-3 gap-3">
                        <dt className="text-[13px] font-medium text-slate-500">Verification</dt>
                        <dd className="col-span-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[13px] tabular-nums">
                            <span className="font-semibold text-slate-900">{drawerPost.confidence}% confidence</span>
                            <span className="text-slate-500">{drawerPost.corroborationCount} reports</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${drawerPost.confidence}%`,
                                backgroundColor: drawerPost.confidence >= 80 ? '#059669' : drawerPost.confidence >= 50 ? '#D97706' : '#DC2626'
                              }}
                            />
                          </div>
                          <div className="text-[12px] text-slate-500">{drawerPost.verificationStatus}</div>
                        </dd>
                      </div>

                      <div className="py-3 grid grid-cols-3 gap-3">
                        <dt className="text-[13px] font-medium text-slate-500">Status</dt>
                        <dd className={`col-span-2 font-medium leading-relaxed ${
                          drawerPost.isFlaggedRumor ? 'text-purple-700' : drawerPost.isVerified ? 'text-emerald-700' : 'text-amber-700'
                        }`}>
                          {drawerPost.responseStatus}
                        </dd>
                      </div>

                      <div className="py-3 grid grid-cols-3 gap-3">
                        <dt className="text-[13px] font-medium text-slate-500">Media attached</dt>
                        <dd className="col-span-2 text-slate-700">{drawerPost.mediaAttached}</dd>
                      </div>
                    </dl>

                    {/* Crisp English Summary */}
                    <div className="space-y-1.5">
                      <h3 className="text-[14px] font-semibold text-slate-900">English summary</h3>
                      <p className="text-[14px] text-slate-700 leading-relaxed">
                        {drawerPost.translatedText}
                      </p>
                    </div>

                    {/* Collapsible Original Local Script */}
                    {drawerPost.language !== 'English' && (
                      <details className="group border-t border-slate-200 pt-3.5">
                        <summary className="cursor-pointer text-[13px] font-medium text-sky-700 hover:text-sky-900 select-none">
                          Original local script ({drawerPost.language})
                        </summary>
                        <p className="mt-2.5 pl-3.5 border-l-2 border-slate-300 text-[14px] text-slate-700 leading-relaxed">
                          {drawerPost.originalText}
                        </p>
                      </details>
                    )}

                    {/* Quiet Topic Filters */}
                    {(drawerPost.keywords || []).length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-[13px]">
                        <span className="text-slate-500">Topics:</span>
                        {drawerPost.keywords.map((kw) => (
                          <button
                            key={kw}
                            type="button"
                            onClick={() => setActiveKeyword(activeKeyword === kw ? null : kw)}
                            className="text-sky-700 hover:text-sky-900 hover:underline font-medium"
                          >
                            {kw}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Sticky Detail Action Footer */}
                  <div className="pt-5 border-t border-slate-200 space-y-3">
                    {canExecuteTactical ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleVerifyPost(drawerPost.id)}
                          className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold border transition-colors ${
                            drawerPost.isVerified
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                          }`}
                        >
                          {drawerPost.isVerified ? '✓ Verified' : 'Verify Report'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFlagRumor(drawerPost.id)}
                          className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold border transition-colors ${
                            drawerPost.isFlaggedRumor
                              ? 'bg-purple-700 text-white border-purple-700'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                          }`}
                        >
                          {drawerPost.isFlaggedRumor ? 'Flagged Rumor' : 'Flag Rumor'}
                        </button>
                        {!drawerPost.isFlaggedRumor && (
                          <button
                            type="button"
                            onClick={() => handleDispatchSdrfUnit(`${drawerPost.id} · ${drawerPost.location}`)}
                            className="ml-auto px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold transition-colors"
                          >
                            Dispatch SDRF
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-[13px] text-slate-500" title={lockTip}>
                        <LockIcon />
                        <span>Tactical dispatch requires Emergency Response or Authority role.</span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleLinkToDossier(drawerPost)}
                      className="w-full px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[14px] font-semibold transition-colors"
                    >
                      Open Event Dossier ({drawerPost.eventId}) &rarr;
                    </button>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}

        {/* ==================== TAB 2: HOTSPOTS & DISPATCH ==================== */}
        {activeTab === 'hotspots' && (
          <div className="space-y-12">
            {/* Section A: Spacious Full-Width Leaflet Hotspot Map */}
            <section ref={mapSectionRef} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    Distress hotspot map
                  </h2>
                  <p className="text-[13px] text-slate-500 mt-1">
                    Click any beacon to focus its corridor and inspect verified ground reports across Uttarakhand.
                  </p>
                </div>
                {selectedClusterId && (
                  <button
                    type="button"
                    onClick={() => setSelectedClusterId(null)}
                    className="text-[13px] font-semibold text-sky-700 hover:text-sky-900"
                  >
                    Show all corridors
                  </button>
                )}
              </div>

              <div className="relative h-[440px] w-full rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-100">
                <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />
                <div className="absolute bottom-3.5 left-3.5 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200/80 rounded-lg px-3.5 py-2 text-[12px] font-medium text-slate-700 pointer-events-none flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />Urgent SOS</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" />Roadblock</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" />Medical</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />Infrastructure</span>
                  <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#7C3AED]" />Rumor</span>
                </div>
              </div>
            </section>

            {/* Section B: Airy Corridor Status Hairline List */}
            <section className="space-y-4">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Corridor status &amp; field dispatch
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Active road blockages, stranded counts, nearest response units, and one-click dispatch actions.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-200">
                {HOTSPOT_CLUSTERS.map((c) => {
                  const isFocused = selectedClusterId === c.id;
                  const isRumorZone = c.urgency === 'Quarantined Rumor';
                  const meta = categoryMeta(c.urgency);

                  return (
                    <div
                      key={c.id}
                      className={`px-6 sm:px-8 py-6 transition-colors ${isFocused ? 'bg-sky-50/40' : 'hover:bg-slate-50/60'}`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                        <div className="space-y-2 max-w-3xl">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500 tabular-nums">
                            <span className={`inline-flex items-center gap-1.5 font-semibold ${meta.text}`}>
                              <span className={`w-2 h-2 rounded-full ${meta.dot}`} aria-hidden="true" />
                              {c.severityBadge}
                            </span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{c.corridor}</span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{c.sosCount} SOS</span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{c.postCount} reports ({c.burstRate})</span>
                            <span aria-hidden="true">&middot;</span>
                            <span>{c.verifiedRatio}% verified</span>
                          </div>

                          <h3 className="text-[16px] font-semibold text-slate-900 leading-snug">
                            {c.name}
                          </h3>

                          <p className="text-[15px] text-slate-700 leading-relaxed">
                            {c.dominantNeed}. <span className="text-slate-600">{c.roadStatus}.</span>
                          </p>

                          <div className="text-[13px] text-slate-500">
                            <span className="font-medium text-slate-700">Nearest team:</span> {c.nearestTeam} &middot; {c.blockedStretch}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0 lg:pt-1">
                          <button
                            type="button"
                            onClick={() => handleFocusClusterOnMap(c.id)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-medium text-slate-700 transition-colors"
                          >
                            Focus Map
                          </button>
                          <button
                            type="button"
                            onClick={() => { setSelectedClusterId(c.id); setActiveTab('feed'); }}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[13px] font-medium text-slate-700 transition-colors"
                          >
                            View Posts
                          </button>
                          {canExecuteTactical && !isRumorZone && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeployBroClearance(c.name)}
                                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[13px] font-semibold text-amber-800 transition-colors"
                              >
                                Deploy BRO
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDispatchSdrfUnit(c.name)}
                                className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold transition-colors"
                              >
                                Dispatch SDRF
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              navMei({
                                eventId: c.linkedEventId,
                                clusterLocation: c.name,
                                title: c.dominantNeed
                              })
                            }
                            className="text-[13px] font-semibold text-sky-700 hover:text-sky-900 pl-1 transition-colors"
                          >
                            Dossier &rarr;
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section C: Signal Activity & Trending Topics */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-2">
              {/* 12-Hour Signal Velocity */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                      12-hour signal activity
                    </h2>
                    <p className="text-[13px] text-slate-500 mt-1">
                      Peak SOS surge at 23:00 IST (+240% vs noon) &middot; Rumor containment 94.2%
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[13px] text-slate-600">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-600" />SOS</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />Roadblocks</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-purple-600" />Rumors</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 px-5 pt-6 pb-4">
                  <div className="grid grid-cols-12 gap-2 items-end h-48">
                    {(() => {
                      const maxVal = Math.max(1, ...HOURLY_BURST.map((s) => Math.max(s.verifiedSos, s.roadBlock, s.rumors)));
                      return HOURLY_BURST.map((slot, idx) => {
                        const sosH = Math.max(6, Math.round((slot.verifiedSos / maxVal) * 116));
                        const roadH = Math.max(6, Math.round((slot.roadBlock / maxVal) * 116));
                        const rumorH = Math.max(4, Math.round((slot.rumors / maxVal) * 116));
                        const showCount = idx % 2 === 1 || idx === 0;
                        return (
                          <div
                            key={slot.hour}
                            className="flex flex-col items-center gap-2 min-w-0"
                            title={`${slot.hour} IST — SOS: ${slot.verifiedSos}, Roadblocks: ${slot.roadBlock}, Rumors: ${slot.rumors}`}
                          >
                            <div className="text-[12px] text-slate-400 tabular-nums h-4 leading-none">
                              {showCount ? slot.verifiedSos + slot.roadBlock : ''}
                            </div>
                            <div className="flex items-end gap-1 h-32">
                              <div className="w-2 rounded-t bg-red-600" style={{ height: `${sosH}px` }} />
                              <div className="w-2 rounded-t bg-amber-500" style={{ height: `${roadH}px` }} />
                              <div className="w-1.5 rounded-t bg-purple-600" style={{ height: `${rumorH}px` }} />
                            </div>
                            <div className="text-[12px] text-slate-500 tabular-nums pt-1 border-t border-slate-100 w-full text-center">
                              {slot.hour.slice(0, 2)}h
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>

              {/* Trending Topics List */}
              <div className="lg:col-span-5 space-y-5">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    Trending crisis topics
                  </h2>
                  <p className="text-[13px] text-slate-500 mt-1">
                    Select any bilingual term to filter the Live Feed.
                  </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100">
                  {KEYWORD_CLOUD.slice(0, 8).map((kw) => {
                    const isSelected = activeKeyword === kw.term;
                    return (
                      <button
                        key={kw.term}
                        type="button"
                        onClick={() => {
                          setActiveKeyword(isSelected ? null : kw.term);
                          setActiveTab('feed');
                        }}
                        className={`w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          isSelected ? 'bg-sky-50 text-sky-900' : 'hover:bg-slate-50 text-slate-900'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-[14px] font-semibold">{kw.term}</span>
                          <span className="text-[13px] text-slate-500 ml-2">{kw.translation}</span>
                        </div>
                        <span className="text-[13px] font-medium text-slate-500 tabular-nums shrink-0">
                          {kw.count} mentions
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ==================== TAB 3: RUMOR WATCH ==================== */}
        {activeTab === 'rumors' && (
          <div className="max-w-4xl space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Rumor watch — viral claims vs. verified facts
                </h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Cross-checked against CWC telemetry, ISRO SAR passes, and Uttarakhand Police control rooms &middot; 8,320 panic shares blocked.
                </p>
              </div>
            </div>

            <div className="space-y-8">
              {QUARANTINED_RUMORS.map((item) => (
                <article key={item.id} className="pb-8 border-b border-slate-200 last:border-b-0 space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[18px] font-semibold tracking-tight text-slate-900 leading-snug">
                      {item.verdictTitle}
                    </h3>
                    <span className="text-[13px] text-slate-500 tabular-nums">
                      {item.id} &middot; {item.viralShares}
                    </span>
                  </div>

                  {/* Clean Side-by-Side Comparison: Muted Claim vs Crisp Official Fact */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-2xl bg-slate-100/90 p-6 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="text-[13px] font-semibold text-red-700">
                          Viral claim &middot; {item.platform}
                        </div>
                        <p className="text-[15px] text-slate-700 leading-relaxed">
                          {item.viralClaim}
                        </p>
                      </div>
                      <div className="text-[13px] text-slate-500 pt-3 border-t border-slate-200/80">
                        {item.nlpScore}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white border border-slate-200/80 border-t-2 border-t-emerald-600 p-6 flex flex-col justify-between gap-4">
                      <div className="space-y-2.5">
                        <div className="text-[13px] font-semibold text-emerald-700">
                          Verified official fact &middot; {item.verifyingAgency}
                        </div>
                        <p className="text-[15px] text-slate-800 leading-relaxed">
                          {item.officialEvidence}
                        </p>
                      </div>
                      <div className="text-[13px] font-medium text-emerald-700 pt-3 border-t border-slate-100">
                        Status: {item.status}
                      </div>
                    </div>
                  </div>

                  {/* Clean 1-Click Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-4">
                    {canExecuteTactical ? (
                      <button
                        type="button"
                        onClick={() => handleBroadcastCounterRumor(item.id)}
                        className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors"
                      >
                        {copiedRumorId === item.id ? '✓ Advisory Broadcast Sent' : 'Broadcast Advisory'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-500" title={lockTip}>
                        <LockIcon /> Broadcast requires Response or Authority role
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => navMei({ eventId: item.linkedEventId, title: `Fact-Check Dossier: ${item.id}` })}
                      className="text-[14px] font-semibold text-sky-700 hover:text-sky-900 transition-colors"
                    >
                      Ground Truth &rarr;
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ==================== MOBILE SLIDE-OVER DETAIL DRAWER (< lg) ==================== */}
        {mobileDrawerOpen && drawerPost && (
          <div
            className="lg:hidden fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
            aria-label="Social intelligence report detail"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <div
              className="w-full max-w-xl h-full bg-white shadow-2xl border-l border-slate-200 overflow-y-auto p-7 sm:p-8 flex flex-col justify-between gap-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-6">
                {/* Drawer Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
                      <span className={`inline-flex items-center gap-1.5 font-semibold ${categoryMeta(drawerPost.urgency).text}`}>
                        <span className={`w-2 h-2 rounded-full ${categoryMeta(drawerPost.urgency).dot}`} aria-hidden="true" />
                        {drawerPost.categoryLabel || drawerPost.urgency}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="tabular-nums">{drawerPost.id}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="tabular-nums">{drawerPost.timestamp}</span>
                    </div>
                    <h2 className="text-[20px] font-bold tracking-tight text-slate-900 leading-snug">
                      {drawerPost.summary}
                    </h2>
                    <div className="text-[13px] text-slate-500">
                      {drawerPost.author} &middot; {drawerPost.authorRole} &middot; {drawerPost.platform}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(false)}
                    aria-label="Close detail drawer"
                    className="p-2 -mr-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                  >
                    <CloseIcon size={18} />
                  </button>
                </div>

                {/* Clean Key-Value Rows (Zero Nested Sub-Boxes) */}
                <dl className="divide-y divide-slate-100 border-y border-slate-200 text-[14px]">
                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-[13px] font-medium text-slate-500">Location</dt>
                    <dd className="sm:col-span-2 text-slate-900">
                      <div className="font-medium">{drawerPost.location}</div>
                      <div className="text-[13px] text-slate-500 tabular-nums mt-0.5">
                        {drawerPost.corridor} &middot; {drawerPost.coords}
                      </div>
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-[13px] font-medium text-slate-500">Impact</dt>
                    <dd className="sm:col-span-2 text-slate-900 leading-relaxed">{drawerPost.peopleImpact}</dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-[13px] font-medium text-slate-500">Verification</dt>
                    <dd className="sm:col-span-2 space-y-2">
                      <div className="flex items-center justify-between text-[13px] tabular-nums">
                        <span className="font-semibold text-slate-900">{drawerPost.confidence}% confidence</span>
                        <span className="text-slate-500">{drawerPost.corroborationCount} matching reports</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${drawerPost.confidence}%`,
                            backgroundColor: drawerPost.confidence >= 80 ? '#059669' : drawerPost.confidence >= 50 ? '#D97706' : '#DC2626'
                          }}
                        />
                      </div>
                      <div className="text-[13px] text-slate-500">{drawerPost.verificationStatus}</div>
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-[13px] font-medium text-slate-500">Status</dt>
                    <dd className={`sm:col-span-2 font-medium leading-relaxed ${
                      drawerPost.isFlaggedRumor ? 'text-purple-700' : drawerPost.isVerified ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      {drawerPost.responseStatus}
                    </dd>
                  </div>

                  <div className="py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                    <dt className="text-[13px] font-medium text-slate-500">Media attached</dt>
                    <dd className="sm:col-span-2 text-slate-700">{drawerPost.mediaAttached}</dd>
                  </div>
                </dl>

                {/* Crisp English Summary */}
                <div className="space-y-2">
                  <h3 className="text-[14px] font-semibold text-slate-900">English summary</h3>
                  <p className="text-[15px] text-slate-700 leading-relaxed">
                    {drawerPost.translatedText}
                  </p>
                </div>

                {/* Collapsible Original Local Script */}
                {drawerPost.language !== 'English' && (
                  <details className="group border-t border-slate-200 pt-4">
                    <summary className="cursor-pointer text-[14px] font-medium text-sky-700 hover:text-sky-900 select-none">
                      Original local script ({drawerPost.language})
                    </summary>
                    <p className="mt-3 pl-4 border-l-2 border-slate-300 text-[15px] text-slate-700 leading-relaxed">
                      {drawerPost.originalText}
                    </p>
                  </details>
                )}

                {/* Quiet Topic Filters */}
                {(drawerPost.keywords || []).length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-2 text-[13px]">
                    <span className="text-slate-500">Topics:</span>
                    {drawerPost.keywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => {
                          setActiveKeyword(activeKeyword === kw ? null : kw);
                          setDrawerPostId(null);
                        }}
                        className="text-sky-700 hover:text-sky-900 hover:underline font-medium"
                      >
                        {kw}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Drawer Action Footer */}
              <div className="pt-6 border-t border-slate-200 space-y-3">
                {canExecuteTactical ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleVerifyPost(drawerPost.id)}
                      className={`px-4 py-2 rounded-lg text-[13px] font-semibold border transition-colors ${
                        drawerPost.isVerified
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300'
                      }`}
                    >
                      {drawerPost.isVerified ? '✓ Verified' : 'Verify Report'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFlagRumor(drawerPost.id)}
                      className={`px-4 py-2 rounded-lg text-[13px] font-semibold border transition-colors ${
                        drawerPost.isFlaggedRumor
                          ? 'bg-purple-700 text-white border-purple-700'
                          : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {drawerPost.isFlaggedRumor ? 'Flagged Rumor' : 'Flag Rumor'}
                    </button>
                    {!drawerPost.isFlaggedRumor && (
                      <button
                        type="button"
                        onClick={() => handleDispatchSdrfUnit(`${drawerPost.id} · ${drawerPost.location}`)}
                        className="ml-auto px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold transition-colors"
                      >
                        Dispatch SDRF
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[13px] text-slate-500" title={lockTip}>
                    <LockIcon />
                    <span>Tactical dispatch requires Emergency Response or Authority role.</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleLinkToDossier(drawerPost)}
                  className="w-full px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[14px] font-semibold transition-colors"
                >
                  Open Event Dossier ({drawerPost.eventId}) &rarr;
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  window.DisasterViews = window.DisasterViews || {};
  window.DisasterViews.SocialMediaIntelligenceView = SocialMediaIntelligenceView;
  window.SocialMediaIntelligenceView = SocialMediaIntelligenceView;
})();
