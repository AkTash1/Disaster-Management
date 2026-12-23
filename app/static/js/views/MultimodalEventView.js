// Disaster Intelligence Platform — Screen MEI-01: Multimodal Event Dossier
// Clean, airy, scrollable editorial incident briefing:
// - Single-row Event Selector bar + open borderless editorial hero & 4-metric stat strip
// - 4 minimal underline tabs: Overview, Evidence (5), Causal Graph, SITREP Export
// - Preserves 6-role RBAC governance (including Citizen Public Safety Briefing), HM-01 / SMI-01 drillContext handshake,
//   live /api/v1/events merge, InSAR calibration accordion, multi-layer Leaflet map, interactive SVG causal graph, and SITREP export.

(function() {
  const React = window.React;
  const { useState, useEffect, useRef, useMemo } = React;

  const asText = (val, fallback = "") => {
    if (val === null || val === undefined) return fallback;
    if (typeof val === "string") return val;
    if (typeof val === "number" || typeof val === "boolean") return String(val);
    if (Array.isArray(val)) return val.map(v => asText(v, "")).filter(Boolean).join(", ") || fallback;
    if (typeof val === "object") {
      return val.name || val.title || val.label || val.code || val.hazard_name || val.district_name || val.summary || val.id || fallback;
    }
    return fallback;
  };

  const LINEAGE_LABELS = {
    "LIVE-SENSOR": "Live Sensor",
    "OFFICIAL-GROUND-TRUTH": "Official Ground Truth",
    "OFFICIAL-SYNTHESIS": "Official Synthesis",
    "REMOTE-SENSED": "Satellite SAR",
    "AI-SYNTHESIS": "AI Synthesis",
    "AI-ESTIMATED": "AI Verified",
    "FORECAST": "Forecast",
    "HISTORICAL-ARCHIVE": "Historical Archive",
    "SIMULATED": "Simulated",
    "UNVERIFIED-CITIZEN": "Citizen Feed"
  };

  const formatLineageLabel = (type = "OFFICIAL-GROUND-TRUTH") => {
    const key = String(type).replace(/^\[|\]$/g, "").toUpperCase();
    return LINEAGE_LABELS[key] || key;
  };

  const getSeverityTone = (severity) => {
    const sev = String(severity || "").toLowerCase();
    if (sev === "critical" || sev === "red") {
      return { dot: "bg-red-600", text: "text-red-700" };
    }
    if (sev === "high" || sev === "orange") {
      return { dot: "bg-orange-600", text: "text-orange-700" };
    }
    if (sev === "moderate" || sev === "medium" || sev === "yellow") {
      return { dot: "bg-amber-600", text: "text-amber-700" };
    }
    return { dot: "bg-emerald-600", text: "text-emerald-700" };
  };

  const getHeroToneText = (tone) => {
    if (tone === "crit") return "text-red-700";
    if (tone === "high") return "text-orange-700";
    if (tone === "amber") return "text-amber-700";
    if (tone === "purple") return "text-purple-700";
    return "text-emerald-700";
  };

  const getHeroToneDot = (tone) => {
    if (tone === "crit") return "bg-red-600";
    if (tone === "high") return "bg-orange-600";
    if (tone === "amber") return "bg-amber-600";
    if (tone === "purple") return "bg-purple-600";
    return "bg-emerald-600";
  };

  const normalizeRoleId = (rawRole) => {
    const val = String(rawRole || "").trim().toLowerCase();
    if (val === "authority" || val.includes("authorit") || val.includes("executive")) return "authority";
    if (val === "analyst" || val.includes("analyst") || val.includes("hazard")) return "analyst";
    if (val === "response" || val.includes("response") || val.includes("sdrf")) return "response";
    if (val === "researcher" || val.includes("research")) return "researcher";
    if (val === "data-admin" || val.includes("admin") || val.includes("pipeline")) return "data-admin";
    if (val === "citizen" || val.includes("citizen") || val.includes("public")) return "citizen";
    return "authority";
  };

  // 6-Role Decision & Governance Matrix (RBAC)
  const ROLE_MATRIX = [
    {
      id: "authority",
      displayTitle: "Disaster Management Authorities",
      shortLabel: "Authorities (SEOC / DM)",
      authorityLevel: "Level 5 · Executive Command",
      streamAccess: { rainfall: "Full Command", hydrology: "Full Command", satellite: "Full Command", social: "Full Command", terrain: "Full Command", sitrep: "Sign-Off", infrastructure: "Full Command" },
      decisions: [
        { id: "ACT-AUTH-01", label: "Authorize Red Alert & Tehsil Evacuation Order", target: "Ukhimath, Sonprayag & Mandakini Hamlets (420+ residents)", lineage: "OFFICIAL-GROUND-TRUTH" },
        { id: "ACT-AUTH-02", label: "Mobilize SDRF & NDRF Rescue Battalions", target: "2 SDRF Companies + 1 NDRF Air-Lifted Team to Rudraprayag", lineage: "OFFICIAL-GROUND-TRUTH" },
        { id: "ACT-AUTH-03", label: "Request IAF Mi-17 Air-Recon & Relief Sortie", target: "Cut-off Upper Valley Panchayats above KM-24 Blockage", lineage: "AI-SYNTHESIS" }
      ]
    },
    {
      id: "analyst",
      displayTitle: "Hazard Analysts",
      shortLabel: "Hazard Analysts (IMD / CWC / GSI)",
      authorityLevel: "Level 4 · Scientific Calibration",
      streamAccess: { rainfall: "Calibration", hydrology: "Calibration", satellite: "SAR Weights", social: "Read-Only", terrain: "Slope Audit", sitrep: "Read-Only", infrastructure: "Read-Only" },
      decisions: [
        { id: "ACT-ANA-01", label: "Validate Rainfall Threshold Breach (>64.5 mm/hr)", target: "Station UK-RUD-04 (82.4 mm/hr cloudburst trigger)", lineage: "LIVE-SENSOR" },
        { id: "ACT-ANA-02", label: "Verify EOS-04 SAR Coherence Loss on Scarp", target: "NH-58 / NH-107 Banswara Cut-Slope (InSAR Δγ = -0.41)", lineage: "REMOTE-SENSED" },
        { id: "ACT-ANA-03", label: "Calibrate 24h Catchment Runoff & Flood Peak", target: "Mandakini–Alaknanda Hydrodynamic Ensemble", lineage: "FORECAST" }
      ]
    },
    {
      id: "response",
      displayTitle: "Emergency Response Teams",
      shortLabel: "Response Teams (SDRF / BRO)",
      authorityLevel: "Level 4 · Tactical Dispatch",
      streamAccess: { rainfall: "Read-Only", hydrology: "Read-Only", satellite: "Read-Only", social: "SOS Triage", terrain: "Field Dispatch", sitrep: "Field Recon", infrastructure: "Dispatch" },
      decisions: [
        { id: "ACT-RES-01", label: "Dispatch BRO Excavators to Highway Block", target: "NH-107 KM-24 Banswara & NH-58 Byasi (140m debris span)", lineage: "OFFICIAL-GROUND-TRUTH" },
        { id: "ACT-RES-02", label: "Deploy SDRF Rescue & Triage to SOS Cluster", target: "185 Stranded Pilgrims / 42 Vehicles along corridor", lineage: "AI-ESTIMATED" },
        { id: "ACT-RES-03", label: "Enforce Traffic Halt & Alternate Route Diversion", target: "Sonprayag, Kund & Devprayag Sangam Checkpoints", lineage: "LIVE-SENSOR" }
      ]
    },
    {
      id: "researcher",
      displayTitle: "Researchers",
      shortLabel: "Researchers (AI / Climate)",
      authorityLevel: "Level 3 · Research Sandbox",
      streamAccess: { rainfall: "Read & Export", hydrology: "Read & Export", satellite: "Tensor Export", social: "Anonymized", terrain: "Read & Export", sitrep: "Read-Only", infrastructure: "Read-Only" },
      decisions: [
        { id: "ACT-RSH-01", label: "Benchmark Multimodal Fusion vs. Ground Truth", target: "5-Stream Alignment (F1 = 0.942, Lead Time +75m)", lineage: "AI-SYNTHESIS" },
        { id: "ACT-RSH-02", label: "Compare 10-Year Monsoon Return Period Anomaly", target: "Mandakini Basin 2016–2026 Extreme Precipitation", lineage: "HISTORICAL-ARCHIVE" },
        { id: "ACT-RSH-03", label: "Export Aligned Multimodal Feature Package", target: "AWS + CWC + EOS-04 SAR + Verified Hindi Corpus", lineage: "OFFICIAL-GROUND-TRUTH" }
      ]
    },
    {
      id: "data-admin",
      displayTitle: "Data Administrators",
      shortLabel: "Data Admins (IoT / MLOps)",
      authorityLevel: "Level 5 · System & Pipeline Admin",
      streamAccess: { rainfall: "Pipeline Admin", hydrology: "Pipeline Admin", satellite: "Ingestion Admin", social: "Bot Quarantine", terrain: "Sync Admin", sitrep: "Audit Read", infrastructure: "Sync Admin" },
      decisions: [
        { id: "ACT-ADM-01", label: "Verify Telemetry Health & Station Drop-Offs", target: "142/146 Active Gauges (97.3% Uptime · 180ms Latency)", lineage: "LIVE-SENSOR" },
        { id: "ACT-ADM-02", label: "Quarantine Unverified Rumor Streams", target: "Social NLP Queue (3 Recycled Videos Flagged)", lineage: "UNVERIFIED-CITIZEN" },
        { id: "ACT-ADM-03", label: "Audit Fusion Worker & Spatial Cache Latency", target: "FastAPI Event Fusion Worker across 5 streams", lineage: "SIMULATED" }
      ]
    },
    {
      id: "citizen",
      displayTitle: "Common Citizens",
      shortLabel: "Common Citizens (Public)",
      authorityLevel: "Level 1 · Public Access",
      streamAccess: { rainfall: "Public Summary", hydrology: "Public Summary", satellite: "Restricted", social: "Verified Advisories", terrain: "Safe Routes", sitrep: "Restricted", infrastructure: "Safe Routes" },
      decisions: []
    }
  ];

  // Canonical Uttarakhand Multimodal Dossiers (merged with live /api/v1/events)
  const CANONICAL_DOSSIERS = [
    {
      id: "EV-2026-0814-FLD",
      code: "EV-2026-0814-FLD",
      shortTitle: "Mandakini Cloudburst & Flash Flood",
      title: "Mandakini Catchment Cloudburst & Flash Flood Surge",
      hazard: "Flash Flood / Cloudburst",
      severity: "Critical",
      status: "Active",
      epistemic: "Observed Ground Truth",
      confidence: 0.96,
      catchment: "Mandakini Basin (Rudraprayag – Sonprayag – Gaurikund)",
      district: "Rudraprayag, Uttarakhand",
      timestamp: "14:30 IST",
      fullTimestamp: "2026-08-14 14:30 IST",
      coordinates: [30.2849, 78.9867],
      zoom: 10,
      elevation: "1,380 m MSL",
      affectedArea: "38.5 sq km",
      evacuatedStat: "420 Safe",
      evacuatedSub: "Sheltered (0 fatalities)",
      cascadeRiskPct: 89,
      cascadeRiskSub: "Secondary slope watch · 8–12h road ETA",
      triggerSensorId: "UK-RUD-04",
      triggerPostId: "SOS-RUD-104",
      bluf: "An extreme cloudburst (82.4 mm/hr) pushed the Mandakini river 0.95m above danger level and cut NH-107 at Banswara. All 420 riverside residents are safely sheltered across three relief camps with zero fatalities.",
      executiveSummary:
        "Extreme convective cloudburst at IMD AWS UK-RUD-04 (82.4 mm/hr peak; 134 mm in 3h) triggered rapid Mandakini river surge (+0.95m above Danger Mark) and slope instability along NH-107. ISRO EOS-04 C-Band SAR confirms 38.5 sq km valley inundation with soil saturation at 94.2%. 420 riverbank residents have been safely evacuated across 3 relief camps.",
      groundImpactPoints: [
        { label: "People & safety", value: "420 evacuated · 0 fatalities", detail: "Sheltered across GMVN Syalsaur (180), GIC Augustmuni (150), and Kund Hall (90)." },
        { label: "Road corridors", value: "NH-107 blocked at KM-24", detail: "140m boulder debris at Banswara; 6 BRO excavators active (8–12h single-lane ETA)." },
        { label: "Utilities & health", value: "Hospital 100% · 5 villages on DG", detail: "District Hospital Rudraprayag fully operational; UPCL power backup running." },
        { label: "Active forces", value: "2 SDRF + 1 NDRF + 6 BRO Units", detail: "SDRF 4K UAV confirmed clear river channel with no landslide damming." }
      ],
      publicSafety: {
        whatHappened: "Heavy cloudburst rain pushed the Mandakini river above the danger mark near Sonprayag and blocked NH-107 at Banswara. All riverside residents are safely sheltered.",
        doNow: [
          "Stay at least 100 meters away from the Mandakini riverbank and low-lying ghats.",
          "Do not travel on NH-107 between Rudraprayag and Sonprayag until BRO clears KM-24.",
          "Move to the nearest open GMVN or school relief camp if water enters ground floors."
        ],
        detourRoute: "Use the open Chamba – Tehri – Srinagar alternate highway corridor.",
        shelters: "GMVN Syalsaur (70 beds open) · GIC Augustmuni (150 beds open) · Kund Hall (110 beds open)."
      },
      proofBar: [
        { key: "rainfall", label: "Rainfall Sensor", agency: "IMD AWS", finding: "82.4 mm/hr peak", detail: "Cloudburst threshold breached (+27.8%)", confidence: 98, dotCls: "bg-sky-600" },
        { key: "hydrology", label: "River Gauge", agency: "CWC Gauge", finding: "+0.95m above danger", detail: "628.45m MSL · 1,480 cumecs discharge", confidence: 98, dotCls: "bg-blue-700" },
        { key: "satellite", label: "Satellite SAR", agency: "ISRO EOS-04", finding: "38.5 sq km flooded", detail: "Cloud-penetrating C-band swath", confidence: 95, dotCls: "bg-purple-600" },
        { key: "social", label: "Citizen SOS", agency: "NLP Triage", finding: "42 verified SOS", detail: "14 videos matched · 3 rumors blocked", confidence: 94, dotCls: "bg-red-600" },
        { key: "terrain", label: "Terrain & Ops", agency: "GSI / UAV", finding: "94.2% wet slope", detail: "NH-107 cut · 420 safely sheltered", confidence: 99, dotCls: "bg-emerald-600" }
      ],
      cascadeRisks: [
        { label: "Secondary slope & wedge failure (24h)", prob: 89, level: "Critical", barCls: "bg-red-600", consequence: "High pore-water pressure (94.2%) on NH-107 cut-slopes could trigger fresh rockfalls if night rain exceeds 25 mm/hr." },
        { label: "Downstream riverbank surge", prob: 76, level: "High", barCls: "bg-orange-600", consequence: "~5,000 downstream residents on watch; Srinagar Dam sluices actively regulating flood peak." },
        { label: "Highway corridor isolation (>12h)", prob: 64, level: "Watch", barCls: "bg-amber-500", consequence: "Upper valley hamlets rely on Chamba bypass while 6 BRO excavators clear 140m debris fan." },
        { label: "Rural power & telecom micro-outage", prob: 42, level: "Moderate", barCls: "bg-sky-600", consequence: "DG backup active across 5 Gram Panchayats; mobile towers holding at 94% uptime." }
      ],
      evidenceCards: [
        {
          key: "rainfall",
          category: "Rainfall",
          title: "Rainfall & Convective Weather Sensors (IMD AWS)",
          badge: "LIVE-SENSOR",
          reliability: 98,
          confidence: "98%",
          stationId: "UK-RUD-04 (Ukhimath AWS)",
          updatedAt: "14:30 IST",
          heroValue: "82.4 mm/hr",
          heroStatus: "Cloudburst Breach",
          heroTone: "crit",
          takeaway: "Extreme rainfall exceeded India's 64.5 mm/hr heavy-cloudburst trigger by 27.8%, dumping 134 mm in just 3 hours.",
          primaryMetric: "82.4 mm/hr Peak Rain · 134 mm in 3h",
          highlights: [
            "IMD AWS UK-RUD-04 logged peak intensity of 82.4 mm/hr at 13:55 IST",
            "Doppler radar shows convective monsoon cell stalling over upper Mandakini ridge",
            "Nocturnal rain forecast remains 20–30 mm/hr through 02:00 IST"
          ]
        },
        {
          key: "hydrology",
          category: "Hydrology",
          title: "River Stage & Catchment Discharge (CWC Gauges)",
          badge: "LIVE-SENSOR",
          reliability: 98,
          confidence: "98%",
          stationId: "CWC-SON-01 / CWC-RUD-02",
          updatedAt: "14:30 IST",
          heroValue: "+0.95 m",
          heroStatus: "Above Danger Mark",
          heroTone: "crit",
          takeaway: "Mandakini river surged to 628.45 m MSL at Sonprayag with 1,480 cumecs discharge, rising +0.35 m/hr.",
          primaryMetric: "628.45m River Stage (+0.95m Danger) · 1,480 cumecs",
          highlights: [
            "CWC Sonprayag Gauge: 628.45 m MSL vs. 627.50 m official Danger Level",
            "Rudraprayag Sangam Gauge at 619.20 m (+0.40 m Warning Watch)",
            "Srinagar Hydro Barrage notified 75 minutes ahead for controlled attenuation"
          ]
        },
        {
          key: "satellite",
          category: "Satellite SAR",
          title: "Cloud-Penetrating Satellite Radar (ISRO EOS-04 SAR)",
          badge: "REMOTE-SENSED",
          reliability: 95,
          confidence: "95%",
          stationId: "EOS04-C-SAR-20260814-0750Z",
          updatedAt: "13:50 IST Pass",
          heroValue: "38.5 sq km",
          heroStatus: "Confirmed Flood Mask",
          heroTone: "purple",
          takeaway: "EOS-04 C-Band radar pierced dense monsoon clouds to map 38.5 sq km of valley flooding and unstable cut-slopes.",
          primaryMetric: "38.5 sq km Flood Mask · InSAR Δγ = -0.41 Slope Scarp",
          highlights: [
            "ISRO EOS-04 C-Band SAR (8m resolution) captured full valley footprint through storm cover",
            "Flooded riparian buffer widened 35–60m across 4.8 km in Syalsaur & Chandrapuri",
            "Sentinel-2 pre/post NDWI delta +0.52 moisture surge across 5 Gram Panchayats"
          ]
        },
        {
          key: "social",
          category: "Social SOS",
          title: "Verified Citizen SOS & Social Intelligence",
          badge: "AI-ESTIMATED",
          reliability: 94,
          confidence: "94%",
          stationId: "CLUSTER-RUD-NH107",
          updatedAt: "14:28 IST Stream",
          heroValue: "42 Verified",
          heroStatus: "3 Rumors Blocked",
          heroTone: "high",
          takeaway: "14 independent citizen videos matched on-ground landmarks along NH-107 while AI blocked a viral fake 2021 dam video.",
          primaryMetric: "42 Verified SOS Posts · 3 Rumors Quarantined",
          highlights: [
            "Hindi/Garhwali NLP triage: 'सोनप्रयाग और बांसवाड़ा में मंदाकिनी नदी खतरे के निशान से ऊपर'",
            "pHash & EXIF verification achieved 94% corroboration across 14 citizen videos",
            "Quarantined recycled 2021 video falsely claiming Srinagar Dam gate collapse"
          ]
        },
        {
          key: "terrain",
          category: "Terrain",
          title: "Terrain Slope, UAV Recon & Infrastructure (GSI / USDMA / BRO)",
          badge: "OFFICIAL-GROUND-TRUTH",
          reliability: 99,
          confidence: "99%",
          stationId: "GSI-SLOPE-04 / USDMA-SITREP-04",
          updatedAt: "14:32 IST Sync",
          heroValue: "94.2% Wet",
          heroStatus: "420 Evacuated · 0 Fatalities",
          heroTone: "ok",
          takeaway: "Saturated slopes (pore-water index 0.94) caused a 140m debris slide at NH-107 KM-24, but UAV flights confirm no river damming.",
          primaryMetric: "94.2% Soil Saturation · NH-107 KM-24 Halted · 420 Evacuated",
          highlights: [
            "USDMA Bulletin #4 & SDRF 4K UAV sweep confirm unobstructed river channel and zero fatalities",
            "NH-107 obstructed at KM-24 Banswara (140m toe-erosion & boulder fan); 6 BRO excavators active",
            "Shelters active: GMVN Syalsaur (180/250), GIC Augustmuni (150/300), Kund Hall (90/200)"
          ]
        }
      ],
      streams: {
        hydrology: {
          title: "Environmental Sensors (IMD / CWC / GSI)",
          badge: "LIVE-SENSOR",
          confidence: "98%",
          primaryMetric: "82.4 mm/hr Peak Rain · 628.45m River Stage (+0.95m Danger)",
          stationId: "UK-RUD-04 / CWC-SON-01",
          updatedAt: "14:30 IST",
          highlights: [
            "IMD AWS UK-RUD-04 (Ukhimath): 82.4 mm/hr (+27.8% above cloudburst threshold)",
            "CWC Sonprayag Gauge: 628.45 m MSL (+0.95 m above Danger Level 627.50 m)",
            "Discharge velocity 1,480 cumecs (rising +0.35 m/hr); GSI Pore-Water Index 0.94"
          ]
        },
        satellite: {
          title: "Satellite Remote Sensing (ISRO EOS-04 SAR)",
          badge: "REMOTE-SENSED",
          confidence: "95%",
          primaryMetric: "38.5 sq km Flood Mask · InSAR Δγ = -0.41 Slope Scarp",
          stationId: "EOS04-C-SAR-20260814-0750Z",
          updatedAt: "13:50 IST Pass",
          highlights: [
            "ISRO EOS-04 C-Band SAR (8m resolution) penetrated dense monsoon cloud cover",
            "Flooded riparian buffer widened 35–60m across 4.8 km in Syalsaur & Chandrapuri",
            "Sentinel-2 pre/post NDWI delta +0.52 moisture surge across 5 Gram Panchayats"
          ]
        },
        social: {
          title: "Citizen & Social Intelligence (SOS Clusters)",
          badge: "AI-ESTIMATED",
          confidence: "94%",
          primaryMetric: "42 Verified SOS Posts · 3 Rumors Quarantined",
          stationId: "CLUSTER-RUD-NH107",
          updatedAt: "14:28 IST Stream",
          highlights: [
            "Hindi/Garhwali NLP triage: 'सोनप्रयाग और बांसवाड़ा में मंदाकिनी नदी खतरे के निशान से ऊपर'",
            "pHash & EXIF verification: 94% corroboration across 14 independent citizen videos",
            "Quarantined recycled 2021 video falsely claiming Srinagar Dam gate collapse"
          ]
        },
        sitrep: {
          title: "Official SITREPs & UAV Recon (USDMA / SDRF)",
          badge: "OFFICIAL-GROUND-TRUTH",
          confidence: "99%",
          primaryMetric: "USDMA Bulletin #4 · 6 SDRF 4K UAV Ortho Frames",
          stationId: "USDMA-SEOC-SITREP-04",
          updatedAt: "14:25 IST Signed",
          highlights: [
            "USDMA Bulletin #4 confirms zero fatalities and 420 preventive evacuations",
            "SDRF UAV flight (80m AGL) confirms unobstructed river channel without damming",
            "BRO Project Shivalik staged 6 excavators at Banswara & Kund checkposts"
          ]
        },
        infrastructure: {
          title: "Infrastructure & Human Impact",
          badge: "OFFICIAL-GROUND-TRUTH",
          confidence: "97%",
          primaryMetric: "3,500 Exposed · 420 Evacuated · NH-107 KM-24 Halted",
          stationId: "INFRA-LGD-058",
          updatedAt: "14:32 IST Sync",
          highlights: [
            "NH-107 obstructed at KM-24 Banswara (140m toe-erosion & boulder fan); 2 footbridges closed",
            "Shelters: GMVN Syalsaur (180/250), GIC Augustmuni (150/300), Kund Hall (90/200)",
            "UPCL 11kV feeder on DG backup in 5 villages; District Hospital Rudraprayag 100% operational"
          ]
        }
      },
      mapLayers: {
        epicenter: { lat: 30.2849, lon: 78.9867, radiusKm: 6.5, label: "Mandakini Cloudburst & Surge Core" },
        sarPolygon: [[30.36, 78.92], [30.39, 79.06], [30.24, 79.09], [30.20, 78.94]],
        sensors: [
          { id: "UK-RUD-04", name: "IMD AWS Ukhimath", lat: 30.331, lon: 79.025, reading: "82.4 mm/hr (Extreme)", status: "Danger Breach", color: "#B42318" },
          { id: "CWC-SON-01", name: "CWC River Gauge Sonprayag", lat: 30.308, lon: 78.998, reading: "628.45 m (+0.95m Danger)", status: "Danger Breach", color: "#B42318" },
          { id: "CWC-RUD-02", name: "CWC Sangam Gauge Rudraprayag", lat: 30.284, lon: 78.981, reading: "619.20 m (+0.40m Watch)", status: "Warning Watch", color: "#D97706" }
        ],
        sosClusters: [
          { id: "SOS-RUD-104", name: "Banswara Pilgrim Transit SOS (28 Posts)", lat: 30.312, lon: 79.012, verified: "94% Corroborated", count: 28 },
          { id: "SOS-RUD-108", name: "Syalsaur Riverbank Water Ingress (14 Posts)", lat: 30.295, lon: 78.992, verified: "91% Corroborated", count: 14 }
        ],
        sheltersAndBlocks: [
          { id: "BLK-NH107-24", kind: "roadblock", name: "NH-107 KM-24 Banswara Blockage", lat: 30.316, lon: 79.015, detail: "6 BRO Excavators Active · Est. 8h Clearance" },
          { id: "SHL-GMVN-01", kind: "shelter", name: "GMVN Syalsaur Relief Camp", lat: 30.291, lon: 78.989, detail: "180 / 250 Occupants · Medical Team On-Site" },
          { id: "SHL-GIC-02", kind: "shelter", name: "GIC Augustmuni Relief Shelter", lat: 30.302, lon: 79.005, detail: "150 / 300 Occupants · 1,200 Meal Packets" }
        ]
      }
    },
    {
      id: "EV-2026-0814-LSD",
      code: "EV-2026-0814-LSD",
      shortTitle: "NH-58 Devprayag–Byasi Landslide",
      title: "NH-58 Devprayag–Byasi Landslide & Corridor Entrapment",
      hazard: "Landslide / Slope Failure",
      severity: "Critical",
      status: "Active",
      epistemic: "Observed Ground Truth",
      confidence: 0.94,
      catchment: "Alaknanda–Bhagirathi Confluence Corridor (Devprayag – Byasi)",
      district: "Tehri / Pauri Garhwal, Uttarakhand",
      timestamp: "15:10 IST",
      fullTimestamp: "2026-08-14 15:10 IST",
      coordinates: [30.146, 78.598],
      zoom: 10,
      elevation: "895 m MSL",
      affectedArea: "18.2 sq km",
      evacuatedStat: "185 Escorted",
      evacuatedSub: "42 vehicles cleared (0 casualties)",
      cascadeRiskPct: 84,
      cascadeRiskSub: "Overhanging rock blocks · 8–10h clearance",
      triggerSensorId: "GSI-DEV-02",
      triggerPostId: "SOS-BYA-201",
      bluf: "A 14,500 m³ quartzite rockslide blocked 140m of NH-58 between Byasi and Devprayag. All 42 trapped vehicles and 185 passengers were safely escorted out while the Chamba bypass remains open.",
      executiveSummary:
        "Fractured quartzite and phyllite wedge failure along NH-58 between Byasi and Devprayag deposited ~14,500 m³ of boulder debris across 140m of highway. Corroborated by 38 geotagged citizen SOS posts. BRO Project Shivalik and SDRF units have escorted all 42 stranded vehicles with zero casualties.",
      groundImpactPoints: [
        { label: "People & safety", value: "185 escorted · 0 trapped", detail: "UAV thermal sweep confirmed zero vehicles under debris; holding camps active." },
        { label: "Road corridors", value: "NH-58 closed (8–10h)", detail: "140m boulder cone at KM-118; Narendra Nagar–Chamba–Srinagar bypass open." },
        { label: "Utilities & telecom", value: "BSNL fiber intact · 1 pole fixed", detail: "UPCL restored roadside LT line; uninterrupted emergency communications." },
        { label: "Active forces", value: "4 BRO Rock Breakers + SDRF", detail: "Controlled rock-breaking running simultaneously from both Rishikesh & Devprayag ends." }
      ],
      publicSafety: {
        whatHappened: "A major rockslide covered 140 meters of NH-58 near Byasi–Devprayag. All stranded commuters have been safely escorted to relief camps.",
        doNow: [
          "Avoid NH-58 between Kaudiyala and Devprayag while rock-breaking is underway.",
          "Take the Narendra Nagar – Chamba – Srinagar bypass route.",
          "Do not park or wait near steep hillside overhangs during rain."
        ],
        detourRoute: "Narendra Nagar – Chamba – Tehri – Srinagar bypass is open for all light vehicles.",
        shelters: "Kaudiyala Holding Camp (110 sheltered) · GMVN Devprayag Transit Shelter (75 sheltered)."
      },
      proofBar: [
        { key: "rainfall", label: "Rainfall Sensor", agency: "IMD AWS", finding: "96.5 mm / 6h", detail: "Saturated phyllite rock joints", confidence: 96, dotCls: "bg-sky-600" },
        { key: "hydrology", label: "River Gauge", agency: "CWC Sangam", finding: "0.25m below danger", detail: "Alaknanda gorge unobstructed", confidence: 97, dotCls: "bg-blue-700" },
        { key: "satellite", label: "Satellite SAR", agency: "ISRO EOS-04", finding: "140m debris fan", detail: "1.8 Ha crown scarp mapped", confidence: 95, dotCls: "bg-purple-600" },
        { key: "social", label: "Citizen SOS", agency: "NH-58 Triage", finding: "38 verified SOS", detail: "6 dashcam clips matched KM-118", confidence: 94, dotCls: "bg-red-600" },
        { key: "terrain", label: "Terrain & Ops", agency: "GSI / BRO", finding: "14.2mm shear", detail: "FoS 0.88 · 42 vehicles safe", confidence: 99, dotCls: "bg-emerald-600" }
      ],
      cascadeRisks: [
        { label: "Overhanging rock block release (24h)", prob: 84, level: "Critical", barCls: "bg-red-600", consequence: "2 fractured quartzite blocks 65m above the bench require controlled BRO scaling before reopening." },
        { label: "Highway blockage extension (>10h)", prob: 68, level: "High", barCls: "bg-orange-600", consequence: "Additional loose scree may delay full two-lane clearance; Chamba bypass absorbing traffic." },
        { label: "Secondary cut-slope slip at Kaudiyala", prob: 51, level: "Watch", barCls: "bg-amber-500", consequence: "Wet phyllite bedding along adjacent 4 km stretch under continuous GSI inclinometer watch." },
        { label: "Downstream river choking risk", prob: 18, level: "Low", barCls: "bg-emerald-600", consequence: "EOS-04 SAR & UAV sweeps confirm Alaknanda gorge below retaining wall is completely clear." }
      ],
      evidenceCards: [
        {
          key: "rainfall",
          category: "Rainfall",
          title: "Antecedent Ridge Rainfall (IMD AWS Devprayag)",
          badge: "LIVE-SENSOR",
          reliability: 96,
          confidence: "96%",
          stationId: "UK-TEH-07 (Devprayag Ridge)",
          updatedAt: "15:10 IST",
          heroValue: "96.5 mm",
          heroStatus: "6-Hour Saturation",
          heroTone: "high",
          takeaway: "Six hours of sustained mountain rainfall infiltrated fractured phyllite joints, lowering slope stability below safe limits.",
          primaryMetric: "96.5 mm / 6h Cumulative Rainfall",
          highlights: [
            "IMD AWS Devprayag logged 96.5 mm over 6 hours preceding wedge failure",
            "Peak 1h burst reached 41.0 mm/hr immediately before crown cracking",
            "Light intermittent showers expected over next 12 hours"
          ]
        },
        {
          key: "hydrology",
          category: "Hydrology",
          title: "Confluence River Clearance Gauge (CWC Devprayag)",
          badge: "LIVE-SENSOR",
          reliability: 97,
          confidence: "97%",
          stationId: "CWC-DEV-SANGAM",
          updatedAt: "15:10 IST",
          heroValue: "-0.25 m",
          heroStatus: "Below Danger Mark",
          heroTone: "ok",
          takeaway: "River level at Devprayag Sangam remains safely below danger level, proving debris did not dam the Alaknanda gorge.",
          primaryMetric: "0.25m Below Danger · Free Gorge Flow",
          highlights: [
            "CWC Devprayag Sangam Gauge shows normal steady hydrograph without sudden dip",
            "Zero river damming detected below the NH-58 retaining wall",
            "Continuous discharge telemetry monitored every 5 minutes"
          ]
        },
        {
          key: "satellite",
          category: "Satellite SAR",
          title: "Slope Scarp & Debris Mapping (ISRO EOS-04 SAR)",
          badge: "REMOTE-SENSED",
          reliability: 95,
          confidence: "95%",
          stationId: "EOS04-INSAR-20260814-0810Z",
          updatedAt: "14:40 IST Pass",
          heroValue: "140m × 45m",
          heroStatus: "Debris Fan Mapped",
          heroTone: "purple",
          takeaway: "Radar change detection outlined the exact 140m highway debris cone and flagged 2 hanging rock blocks 65m upslope.",
          primaryMetric: "140m Highway Debris Fan · 1.8 Ha Crown Scarp",
          highlights: [
            "EOS-04 SAR change detection delineated a 140m x 45m debris cone across NH-58",
            "2 overhanging fractured rock blocks flagged 65m above the highway bench",
            "Alaknanda gorge below retaining wall verified completely unobstructed"
          ]
        },
        {
          key: "social",
          category: "Social SOS",
          title: "Commuter Dashcam & SOS Triage (NH-58 Cluster)",
          badge: "AI-ESTIMATED",
          reliability: 94,
          confidence: "94%",
          stationId: "CLUSTER-NH58-BYASI",
          updatedAt: "15:08 IST Stream",
          heroValue: "38 Verified",
          heroStatus: "6 Dashcam Matches",
          heroTone: "high",
          takeaway: "38 geotagged commuter posts and 6 dashcam videos pinpointed KM-118 within 4 minutes, triggering immediate BRO dispatch.",
          primaryMetric: "38 Distress Posts · 94% Corroboration Score",
          highlights: [
            "Verified Hindi/English cluster: 'चट्टान गिरी', 'गाड़ियां फंसी', 'NH-58 Byasi Blocked'",
            "6 dashcam & mobile videos visually matched milepost KM-118",
            "SDRF dispatcher linked cluster directly to BRO heavy rock-breaker dispatch"
          ]
        },
        {
          key: "terrain",
          category: "Terrain",
          title: "GSI Borehole Inclinometer & BRO Field Ops",
          badge: "OFFICIAL-GROUND-TRUTH",
          reliability: 99,
          confidence: "99%",
          stationId: "GSI-DEV-02 / BRO-SITREP-09",
          updatedAt: "15:12 IST Sync",
          heroValue: "14.2 mm",
          heroStatus: "Shear · FoS 0.88",
          heroTone: "crit",
          takeaway: "GSI borehole inclinometer recorded 14.2 mm subsurface shear (Factor of Safety 0.88); BRO & SDRF cleared all 42 stranded vehicles.",
          primaryMetric: "14.2mm Shear · 14,500 m³ Debris · 42 Vehicles Escorted",
          highlights: [
            "GSI Borehole Inclinometer GSI-DEV-02 logged 14.2 mm shear at 6.5m depth pre-failure",
            "UAV thermal sweep confirmed zero vehicles trapped under debris fan",
            "Traffic cleanly diverted via Narendra Nagar–Chamba–Srinagar bypass"
          ]
        }
      ],
      streams: {
        hydrology: {
          title: "Environmental Sensors (GSI / IMD AWS)",
          badge: "LIVE-SENSOR",
          confidence: "96%",
          primaryMetric: "14.2mm Shear Displacement · FoS 0.88",
          stationId: "GSI-DEV-02 / UK-TEH-07",
          updatedAt: "15:10 IST",
          highlights: [
            "GSI Borehole Inclinometer GSI-DEV-02 logged 14.2 mm shear at 6.5m depth pre-failure",
            "IMD AWS Devprayag (UK-TEH-07): 96.5 mm cumulative 6h rainfall saturated phyllite joints",
            "CWC Devprayag Sangam Gauge remains 0.25m below danger mark"
          ]
        },
        satellite: {
          title: "Satellite Remote Sensing (EOS-04 SAR)",
          badge: "REMOTE-SENSED",
          confidence: "95%",
          primaryMetric: "140m Highway Debris Fan · 1.8 Ha Crown Scarp",
          stationId: "EOS04-INSAR-20260814-0810Z",
          updatedAt: "14:40 IST Pass",
          highlights: [
            "EOS-04 SAR change detection delineated a 140m x 45m debris cone across NH-58",
            "2 overhanging fractured rock blocks flagged 65m above the highway bench",
            "Alaknanda gorge below retaining wall remains completely unobstructed"
          ]
        },
        social: {
          title: "Citizen & Social Intelligence (NH-58 SOS)",
          badge: "AI-ESTIMATED",
          confidence: "94%",
          primaryMetric: "38 Distress Posts · 94% Corroboration Score",
          stationId: "CLUSTER-NH58-BYASI",
          updatedAt: "15:08 IST Stream",
          highlights: [
            "Verified Hindi/English cluster: 'चट्टान गिरी', 'गाड़ियां फंसी', 'NH-58 Byasi Blocked'",
            "6 dashcam & mobile videos visually matched milepost KM-118",
            "SDRF dispatcher linked cluster directly to BRO heavy rock-breaker dispatch"
          ]
        },
        sitrep: {
          title: "Official SITREPs & UAV Recon (BRO / SDRF)",
          badge: "OFFICIAL-GROUND-TRUTH",
          confidence: "99%",
          primaryMetric: "BRO Task Force On-Site · 42 Vehicles Escorted",
          stationId: "BRO-SHIVALIK-SITREP-09",
          updatedAt: "15:05 IST Signed",
          highlights: [
            "Controlled rock-breaking underway from both Rishikesh and Devprayag ends",
            "185 stranded passengers escorted to Byasi GMVN & Kaudiyala holding camps",
            "UAV thermal sweep confirmed zero vehicles trapped under debris fan"
          ]
        },
        infrastructure: {
          title: "Infrastructure & Human Impact",
          badge: "OFFICIAL-GROUND-TRUTH",
          confidence: "98%",
          primaryMetric: "NH-58 Closed (8–10h) · Chamba–Tehri Bypass Open",
          stationId: "INFRA-LGD-059",
          updatedAt: "15:12 IST Sync",
          highlights: [
            "Traffic diverted cleanly via Narendra Nagar–Chamba–Srinagar bypass",
            "BSNL fiber duct intact; 1 roadside LT power pole replaced by UPCL",
            "Kaudiyala (110) & Devprayag Rest House (75) holding camps fully supplied"
          ]
        }
      },
      mapLayers: {
        epicenter: { lat: 30.146, lon: 78.598, radiusKm: 4.5, label: "NH-58 Devprayag–Byasi Landslide Scarp" },
        sarPolygon: [[30.18, 78.55], [30.19, 78.64], [30.11, 78.65], [30.10, 78.56]],
        sensors: [
          { id: "GSI-DEV-02", name: "GSI Slope Inclinometer Byasi", lat: 30.148, lon: 78.595, reading: "14.2mm Shear (FoS 0.88)", status: "Danger Breach", color: "#B42318" },
          { id: "UK-TEH-07", name: "IMD AWS Devprayag Ridge", lat: 30.155, lon: 78.608, reading: "96.5 mm / 6h", status: "Warning Watch", color: "#D97706" }
        ],
        sosClusters: [
          { id: "SOS-BYA-201", name: "Devprayag–Byasi NH-58 SOS (38 Posts)", lat: 30.143, lon: 78.592, verified: "94% Corroborated", count: 38 }
        ],
        sheltersAndBlocks: [
          { id: "BLK-NH58-118", kind: "roadblock", name: "NH-58 KM-118 Byasi Boulder Failure", lat: 30.146, lon: 78.598, detail: "140m Debris Span · 4 BRO Rock Breakers Active" },
          { id: "SHL-DEV-01", kind: "shelter", name: "GMVN Devprayag Transit Shelter", lat: 30.149, lon: 78.604, detail: "75 Pilgrims Sheltered · Medical & Food" },
          { id: "SHL-KAU-02", kind: "shelter", name: "Kaudiyala Holding Relief Camp", lat: 30.132, lon: 78.575, detail: "110 Passengers Assisted · Police Escort" }
        ]
      }
    },
    {
      id: "EV-2026-0815-GLF",
      code: "EV-2026-0815-GLF",
      shortTitle: "Alaknanda Glacial & Debris Watch",
      title: "Alaknanda Upper Basin Glacial Moraine & Debris Watch",
      hazard: "Glacial / High-Altitude Flood Watch",
      severity: "High",
      status: "Active",
      epistemic: "Multi-Sensor Corroborated",
      confidence: 0.91,
      catchment: "Upper Alaknanda & Dhauliganga Basin (Joshimath – Tapovan)",
      district: "Chamoli, Uttarakhand",
      timestamp: "09:20 IST",
      fullTimestamp: "2026-08-15 09:20 IST",
      coordinates: [30.5506, 79.566],
      zoom: 10,
      elevation: "1,890 m MSL",
      affectedArea: "29.0 sq km",
      evacuatedStat: "350 Beds Ready",
      evacuatedSub: "Ghats closed (0 lake breaches)",
      cascadeRiskPct: 62,
      cascadeRiskSub: "Debris chutes active · Convoy open",
      triggerSensorId: "CWC-JOS-03",
      triggerPostId: "SOS-CHM-302",
      bluf: "High-altitude rain and snowmelt raised river silt and stage at Joshimath (+0.42m Warning). Satellite passes confirm all glacial lakes are intact—no GLOF breach—while river ghats are closed as a precaution.",
      executiveSummary:
        "High-altitude rainfall and accelerated snowmelt in the Dhauliganga–Alaknanda catchment elevated river turbidity and stage at Joshimath (CWC-JOS-03). ISRO EOS-04 SAR and Resourcesat-2A passes confirm moraine lakes are intact (no breach) while flagging localized debris-flow susceptibility at Pipalkhoti and Tangni.",
      groundImpactPoints: [
        { label: "Glacial lake status", value: "Intact · 0 breaches", detail: "Resourcesat-2A & EOS-04 SAR verified stable moraine dams; 4 panic rumors debunked." },
        { label: "Road corridors", value: "NH-58 single-lane open", detail: "Regulated police convoy running through Pipalkhoti; 2 BRO loaders staged." },
        { label: "Hydro & river ghats", value: "Sluices open · Ghats closed", detail: "Vishnuprayag & Tapovan barrages desilting per SOP; riverbanks cleared." },
        { label: "Readiness", value: "ITBP Patrol + 350 Shelter Beds", detail: "Joshimath municipal shelter and SDRF Gauchar base on standby." }
      ],
      publicSafety: {
        whatHappened: "Heavy high-altitude rain made the Alaknanda river muddy and high near Joshimath, but satellites confirm glacial lakes are completely safe (no burst).",
        doNow: [
          "Ignore viral rumors about a glacial lake burst—ISRO satellites and ITBP patrols confirmed lakes are intact.",
          "Stay away from Alaknanda river ghats between Vishnuprayag and Karnaprayag.",
          "Follow single-lane police convoy timings when crossing Pipalkhoti on NH-58."
        ],
        detourRoute: "NH-58 remains open with single-lane regulated convoy through Pipalkhoti.",
        shelters: "Joshimath Municipal Shelter (350 beds on standby) · SDRF Gauchar Support Post."
      },
      proofBar: [
        { key: "rainfall", label: "Rainfall Sensor", agency: "IMD / DGRE", finding: "54.2 mm/hr rain", detail: "Melt line up to 4,850m MSL", confidence: 95, dotCls: "bg-sky-600" },
        { key: "hydrology", label: "River Gauge", agency: "CWC Joshimath", finding: "+0.42m warning", detail: "1,850 NTU silt · 0.65m safe", confidence: 95, dotCls: "bg-blue-700" },
        { key: "satellite", label: "Satellite SAR", agency: "EOS-04 / RS2A", finding: "0 lake breaches", detail: "Moraine lakes verified intact", confidence: 96, dotCls: "bg-purple-600" },
        { key: "social", label: "Citizen SOS", agency: "Chamoli Feed", finding: "19 field reports", detail: "4 GLOF rumors debunked", confidence: 89, dotCls: "bg-red-600" },
        { key: "terrain", label: "Terrain & Ops", agency: "ITBP / BRO", finding: "2 active gullies", detail: "NH-58 convoy · ghats closed", confidence: 98, dotCls: "bg-emerald-600" }
      ],
      cascadeRisks: [
        { label: "Debris chute washout at Pipalkhoti (24h)", prob: 62, level: "High", barCls: "bg-orange-600", consequence: "Localized scree wash at Tangni and Pipalkhoti may pause single-lane NH-58 convoys for 2–4 hours." },
        { label: "Turbidity spike at hydropower intakes", prob: 58, level: "Watch", barCls: "bg-amber-500", consequence: "1,850 NTU sediment load requires continued desilting sluice operation at Vishnuprayag & Tapovan." },
        { label: "Riverbank erosion near Vishnuprayag", prob: 44, level: "Moderate", barCls: "bg-sky-600", consequence: "Precautionary ghat closures protect pilgrims and riverside shops until stage drops below warning." },
        { label: "Glacial moraine lake breach (GLOF)", prob: 12, level: "Low", barCls: "bg-emerald-600", consequence: "EOS-04 SAR and Resourcesat-2A imagery confirm moraine walls remain structurally intact." }
      ],
      evidenceCards: [
        {
          key: "rainfall",
          category: "Rainfall",
          title: "High-Altitude Weather & Snowmelt (IMD / DGRE)",
          badge: "LIVE-SENSOR",
          reliability: 95,
          confidence: "95%",
          stationId: "AWS-TAP-01 (Tapovan)",
          updatedAt: "09:20 IST",
          heroValue: "54.2 mm/hr",
          heroStatus: "Warm Melt Line",
          heroTone: "high",
          takeaway: "Heavy rain paired with a higher zero-degree freezing line (4,850m) accelerated snowmelt runoff into upper gullies.",
          primaryMetric: "54.2 mm/hr Rain · 4,850m Freezing Line",
          highlights: [
            "DGRE Tapovan AWS recorded freezing isotherm rise to 4,850 m MSL",
            "Sustained precipitation driving sediment wash from high moraine valleys",
            "Rainfall expected to ease by late afternoon"
          ]
        },
        {
          key: "hydrology",
          category: "Hydrology",
          title: "Alaknanda Stage & Turbidity Gauge (CWC Joshimath)",
          badge: "LIVE-SENSOR",
          reliability: 95,
          confidence: "95%",
          stationId: "CWC-JOS-03",
          updatedAt: "09:20 IST",
          heroValue: "+0.42 m",
          heroStatus: "Warning Watch",
          heroTone: "amber",
          takeaway: "River rose into Warning Watch (+0.42m) with muddy silt (1,850 NTU) but remains a safe 0.65m below Danger Level.",
          primaryMetric: "+0.42m Warning · 1,850 NTU Silt",
          highlights: [
            "CWC Joshimath Gauge: +0.42 m above Warning Mark, 0.65 m below Danger Mark",
            "Turbidity spiked to 1,850 NTU indicating upper gully sediment wash",
            "Vishnuprayag & Tapovan hydropower projects opened desilting gates per SOP"
          ]
        },
        {
          key: "satellite",
          category: "Satellite SAR",
          title: "Glacial Lake Verification (EOS-04 & Resourcesat-2A)",
          badge: "REMOTE-SENSED",
          reliability: 96,
          confidence: "96%",
          stationId: "RS2A-LISS4-20260815-0530Z",
          updatedAt: "08:45 IST Pass",
          heroValue: "0 Breaches",
          heroStatus: "Lakes Intact",
          heroTone: "ok",
          takeaway: "Dual ISRO satellite passes confirmed moraine lakes are completely intact, ruling out a glacial burst while flagging 2 loose gullies.",
          primaryMetric: "0 Glacial Lake Breaches · 2 Active Debris Gullies",
          highlights: [
            "Resourcesat-2A LISS-IV (5.8m) & EOS-04 SAR confirm moraine lakes are stable",
            "InSAR localized slope creep flagged at Tangni and Pipalkhoti chutes",
            "Automated NDWI water area change remains within seasonal bounds (+2.1%)"
          ]
        },
        {
          key: "social",
          category: "Social SOS",
          title: "Chamoli Field Reports & Rumor Verification",
          badge: "AI-ESTIMATED",
          reliability: 89,
          confidence: "89%",
          stationId: "CLUSTER-CHM-JOSHIMATH",
          updatedAt: "09:15 IST Stream",
          heroValue: "4 Debunked",
          heroStatus: "19 Verified Reports",
          heroTone: "amber",
          takeaway: "AI fact-checking stopped 4 viral false GLOF panic posts within 8 minutes while verifying muddy water reports at Vishnuprayag.",
          primaryMetric: "19 Field Reports · 4 Breach Rumors Debunked",
          highlights: [
            "Citizen reports confirm muddy surge at Vishnuprayag and single-lane Pipalkhoti traffic",
            "AI Fact-Checker quarantined 4 panic posts falsely claiming a GLOF burst",
            "Chamoli Police & DDMA issued verified bilingual clarification within 8 minutes"
          ]
        },
        {
          key: "terrain",
          category: "Terrain",
          title: "ITBP Patrols, Debris Chutes & Corridor Status",
          badge: "OFFICIAL-GROUND-TRUTH",
          reliability: 98,
          confidence: "98%",
          stationId: "DDMA-CHM-SITREP-02",
          updatedAt: "09:18 IST Sync",
          heroValue: "Single-Lane",
          heroStatus: "Convoy Open · ITBP Verified",
          heroTone: "ok",
          takeaway: "ITBP forward patrols confirmed normal channel flow at Raini; NH-58 remains open via controlled convoy with 2 BRO loaders staged.",
          primaryMetric: "ITBP Verified · NH-58 Single-Lane Open · 350 Beds Ready",
          highlights: [
            "ITBP & SDRF patrol confirmed normal channel flow at Raini and Tapovan barrage",
            "Precautionary closure of Alaknanda riverbank ghats from Vishnuprayag to Karnaprayag",
            "2 BRO loaders stationed at Pipalkhoti and Lambagad slide zones"
          ]
        }
      ],
      streams: {
        hydrology: {
          title: "Environmental Sensors (CWC / DGRE / IMD)",
          badge: "LIVE-SENSOR",
          confidence: "95%",
          primaryMetric: "54.2 mm/hr Rain · +0.42m Above Warning Mark",
          stationId: "CWC-JOS-03 / AWS-TAP-01",
          updatedAt: "09:20 IST",
          highlights: [
            "CWC Joshimath Gauge: +0.42m above Warning Mark, 0.65m below Danger Mark",
            "Turbidity spiked to 1,850 NTU indicating upper gully sediment wash",
            "DGRE Tapovan AWS: Zero-degree isotherm rose to 4,850m MSL"
          ]
        },
        satellite: {
          title: "Satellite Remote Sensing (EOS-04 & Resourcesat-2A)",
          badge: "REMOTE-SENSED",
          confidence: "96%",
          primaryMetric: "0 Glacial Lake Breaches · 2 Active Debris Gullies",
          stationId: "RS2A-LISS4-20260815-0530Z",
          updatedAt: "08:45 IST Pass",
          highlights: [
            "Resourcesat-2A LISS-IV (5.8m) & EOS-04 SAR confirm moraine lakes are stable",
            "InSAR localized slope creep flagged at Tangni and Pipalkhoti chutes",
            "Automated NDWI water area change remains within seasonal bounds (+2.1%)"
          ]
        },
        social: {
          title: "Citizen & Social Intelligence (Chamoli Feed)",
          badge: "AI-ESTIMATED",
          confidence: "89%",
          primaryMetric: "19 Field Reports · 4 Breach Rumors Debunked",
          stationId: "CLUSTER-CHM-JOSHIMATH",
          updatedAt: "09:15 IST Stream",
          highlights: [
            "Citizen reports confirm muddy surge at Vishnuprayag and single-lane Pipalkhoti traffic",
            "AI Fact-Checker quarantined 4 panic posts falsely claiming a GLOF burst",
            "Chamoli Police & DDMA issued verified bilingual clarification within 8 minutes"
          ]
        },
        sitrep: {
          title: "Official SITREPs & Patrols (DDMA / ITBP)",
          badge: "OFFICIAL-GROUND-TRUTH",
          confidence: "98%",
          primaryMetric: "ITBP Forward Post Verified · River Ghats Closed",
          stationId: "DDMA-CHM-SITREP-02",
          updatedAt: "09:10 IST Signed",
          highlights: [
            "ITBP & SDRF patrol confirmed normal channel flow at Raini and Tapovan barrage",
            "Precautionary closure of Alaknanda riverbank ghats from Vishnuprayag to Karnaprayag",
            "2 BRO loaders stationed at Pipalkhoti and Lambagad slide zones"
          ]
        },
        infrastructure: {
          title: "Infrastructure & Human Impact",
          badge: "OFFICIAL-GROUND-TRUTH",
          confidence: "96%",
          primaryMetric: "NH-58 Single-Lane Open · Desilting Sluices Open",
          stationId: "INFRA-LGD-057",
          updatedAt: "09:18 IST Sync",
          highlights: [
            "Vishnuprayag & Tapovan hydropower projects opened desilting gates per SOP",
            "NH-58 open with regulated single-lane convoy movement through Pipalkhoti",
            "SDRF Gauchar base and Joshimath shelter (350 beds) on standby readiness"
          ]
        }
      },
      mapLayers: {
        epicenter: { lat: 30.5506, lon: 79.566, radiusKm: 5.5, label: "Upper Alaknanda / Joshimath Watch Zone" },
        sarPolygon: [[30.61, 79.48], [30.62, 79.64], [30.48, 79.65], [30.47, 79.49]],
        sensors: [
          { id: "CWC-JOS-03", name: "CWC Gauge Joshimath", lat: 30.558, lon: 79.572, reading: "+0.42m Warning Mark", status: "Warning Watch", color: "#D97706" },
          { id: "AWS-TAP-01", name: "IMD/DGRE AWS Tapovan", lat: 30.492, lon: 79.625, reading: "54.2 mm/hr · 1,850 NTU", status: "Warning Watch", color: "#D97706" }
        ],
        sosClusters: [
          { id: "SOS-CHM-302", name: "Pipalkhoti NH-58 Reports (19 Posts)", lat: 30.432, lon: 79.428, verified: "89% Corroborated", count: 19 }
        ],
        sheltersAndBlocks: [
          { id: "BLK-NH58-PIP", kind: "roadblock", name: "NH-58 Pipalkhoti Single-Lane", lat: 30.435, lon: 79.431, detail: "2 BRO Loaders Staged · Convoy Active" },
          { id: "SHL-JOS-01", kind: "shelter", name: "Joshimath Municipal Shelter", lat: 30.552, lon: 79.561, detail: "Standby 350 Beds · SDRF Unit Ready" }
        ]
      }
    }
  ];

  // 4-Stage Causal Cascade Graph: Trigger -> Secondary Hazard -> Impact -> Response (viewBox 0 0 920 360)
  const buildKnowledgeGraph = (dossier) => {
    const isLsd = dossier.code.includes("LSD");
    const isGlf = dossier.code.includes("GLF");
    return {
      stages: [
        { id: "trigger", label: "1. Trigger", x: 16, w: 204, fill: "#F8FAFC", stroke: "#E2E8F0", textColor: "#0369A1" },
        { id: "hazard", label: "2. Hazard & Proof", x: 244, w: 204, fill: "#FEF2F2", stroke: "#FECACA", textColor: "#B91C1C" },
        { id: "impact", label: "3. Ground Impact", x: 472, w: 204, fill: "#FFF7ED", stroke: "#FED7AA", textColor: "#C2410C" },
        { id: "response", label: "4. Response", x: 700, w: 204, fill: "#ECFDF5", stroke: "#A7F3D0", textColor: "#047857" }
      ],
      nodes: [
        {
          id: "KG-CATCHMENT", stage: "Trigger", stageTag: "Trigger", modality: "rainfall", x: 118, y: 122, color: "#0284C7", confidence: "98%",
          label: isLsd ? "96.5mm Rain" : isGlf ? "54.2mm + Melt" : "82.4mm Rain",
          subtitle: `${dossier.district} · ${dossier.elevation}`,
          lineage: "LIVE-SENSOR",
          plainEnglish: isLsd
            ? "Six hours of sustained rainfall saturated steep fractured phyllite joints above NH-58."
            : isGlf
            ? "High-altitude rainfall combined with a warmer 4,850m melt line accelerated upper-valley runoff."
            : "Stalled monsoon cloudburst dumped 134 mm in 3 hours, saturating Mandakini catchment slopes to 94.2%.",
          metrics: dossier.streams.hydrology.primaryMetric,
          connections: ["KG-SENSOR", "KG-EVENT"]
        },
        {
          id: "KG-SENSOR", stage: "Trigger", stageTag: "Sensor", modality: "hydrology", x: 118, y: 256, color: "#2563EB", confidence: "98%",
          label: dossier.triggerSensorId,
          subtitle: dossier.streams.hydrology.stationId,
          lineage: "LIVE-SENSOR",
          plainEnglish: "Automated telemetry gauge detected threshold breach and sent real-time alert to SEOC fusion engine.",
          metrics: dossier.streams.hydrology.primaryMetric,
          connections: ["KG-CATCHMENT", "KG-EVENT"]
        },
        {
          id: "KG-EVENT", stage: "Secondary Hazard", stageTag: "Hazard", modality: "terrain", x: 346, y: 122, color: "#DC2626", confidence: `${Math.round(dossier.confidence * 100)}%`,
          label: isLsd ? "Wedge Rockslide" : isGlf ? "Silt & Surge" : "Flash Flood",
          subtitle: `${dossier.code} · ${dossier.title}`,
          lineage: "OFFICIAL-GROUND-TRUTH",
          plainEnglish: dossier.bluf,
          metrics: `${dossier.severity} · ${Math.round(dossier.confidence * 100)}% Confidence · ${dossier.affectedArea}`,
          connections: ["KG-CATCHMENT", "KG-SENSOR", "KG-SAR", "KG-HIGHWAY", "KG-SOCIAL"]
        },
        {
          id: "KG-SAR", stage: "Secondary Hazard", stageTag: "SAR Proof", modality: "satellite", x: 346, y: 256, color: "#7C3AED", confidence: "95%",
          label: "EOS-04 SAR",
          subtitle: dossier.streams.satellite.stationId,
          lineage: "REMOTE-SENSED",
          plainEnglish: "ISRO C-Band radar penetrated thick monsoon cloud cover to independently confirm spatial extent.",
          metrics: dossier.streams.satellite.primaryMetric,
          connections: ["KG-EVENT", "KG-HIGHWAY"]
        },
        {
          id: "KG-HIGHWAY", stage: "Impact", stageTag: "Impact", modality: "terrain", x: 574, y: 122, color: "#EA580C", confidence: "98%",
          label: isLsd ? "NH-58 KM-118" : isGlf ? "NH-58 Convoy" : "NH-107 KM-24",
          subtitle: "BRO Project Shivalik Corridor",
          lineage: "OFFICIAL-GROUND-TRUTH",
          plainEnglish: isLsd
            ? "140m boulder cone halted main NH-58 corridor; traffic smoothly routed via Chamba–Tehri bypass."
            : isGlf
            ? "Debris wash narrowed NH-58 at Pipalkhoti; police convoy maintains steady single-lane transit."
            : "140m boulder debris fan cut NH-107 at Banswara while power in 5 villages shifted to DG backup.",
          metrics: dossier.streams.infrastructure.primaryMetric,
          connections: ["KG-EVENT", "KG-SAR", "KG-SOCIAL", "KG-SHELTER"]
        },
        {
          id: "KG-SOCIAL", stage: "Impact", stageTag: "SOS Feed", modality: "social", x: 574, y: 256, color: "#D97706", confidence: "94%",
          label: dossier.triggerPostId,
          subtitle: dossier.streams.social.stationId,
          lineage: "AI-ESTIMATED",
          plainEnglish: "Geotagged citizen videos corroborated road disruption on the ground while AI quarantined false panic videos.",
          metrics: dossier.streams.social.primaryMetric,
          connections: ["KG-EVENT", "KG-HIGHWAY", "KG-SHELTER"]
        },
        {
          id: "KG-SHELTER", stage: "Response", stageTag: "Response", modality: "terrain", x: 802, y: 189, color: "#059669", confidence: "99%",
          label: isLsd ? "185 Escorted" : isGlf ? "350 Beds Ready" : "420 Evacuated",
          subtitle: "SDRF · BRO · District Relief Camps",
          lineage: "OFFICIAL-GROUND-TRUTH",
          plainEnglish: "Coordinated SDRF, BRO, and district teams secured affected residents and opened alternate routes with zero casualties.",
          metrics: `${dossier.evacuatedStat} · ${dossier.evacuatedSub}`,
          connections: ["KG-HIGHWAY", "KG-SOCIAL"]
        }
      ],
      edges: [
        { from: "KG-CATCHMENT", to: "KG-EVENT", relation: "Triggered primary hazard" },
        { from: "KG-SENSOR", to: "KG-EVENT", relation: "Logged live threshold breach" },
        { from: "KG-SAR", to: "KG-EVENT", relation: "Confirmed spatial footprint" },
        { from: "KG-EVENT", to: "KG-HIGHWAY", relation: "Impacted highway corridor" },
        { from: "KG-SAR", to: "KG-HIGHWAY", relation: "Mapped debris & flood extent" },
        { from: "KG-SOCIAL", to: "KG-HIGHWAY", relation: "Corroborated ground disruption" },
        { from: "KG-HIGHWAY", to: "KG-SHELTER", relation: "Triggered evacuation & bypass" },
        { from: "KG-SOCIAL", to: "KG-SHELTER", relation: "Guided SDRF rescue dispatch" }
      ]
    };
  };

  const buildTimeline = (dossier) => {
    const isLsd = dossier.code.includes("LSD");
    const isGlf = dossier.code.includes("GLF");
    return [
      {
        id: "TL-01", window: "T-24h", time: "05:40 IST", stream: "rainfall", stageLabel: "Early signal",
        agency: "IMD Doppler Radar & AWS", lineage: "LIVE-SENSOR", dotCls: "bg-sky-600",
        title: `Heavy Monsoon Rain Builds Over ${dossier.district}`,
        detail: isLsd
          ? "IMD AWS Devprayag logged steady rain reaching 96.5 mm over 6 hours, saturating steep phyllite slopes above NH-58."
          : isGlf
          ? "High-altitude rainfall (54.2 mm/hr) paired with a 4,850m melt line raised runoff into upper Dhauliganga gullies."
          : `Station ${dossier.triggerSensorId} logged intense cloudburst rain crossing 42 mm/hr and climbing toward 82.4 mm/hr.`,
        metricChip: dossier.proofBar[0].finding,
        rawPayload: { station_id: dossier.triggerSensorId, intensity_peak: dossier.proofBar[0].finding, qa_flag: "VALIDATED" }
      },
      {
        id: "TL-02", window: "T-6h", time: "07:50 IST", stream: "satellite", stageLabel: "Satellite proof",
        agency: "ISRO NRSC Bhoonidhi (EOS-04)", lineage: "REMOTE-SENSED", dotCls: "bg-purple-600",
        title: `EOS-04 SAR Satellite Confirms ${dossier.affectedArea} Footprint`,
        detail: "Cloud-penetrating C-band radar captured the hazard zone through monsoon clouds and flagged unstable slope scarps.",
        metricChip: dossier.proofBar[2].finding,
        rawPayload: { scene_id: dossier.streams.satellite.stationId, resolution_m: 8.0, affected_area: dossier.affectedArea }
      },
      {
        id: "TL-03", window: "T-0", time: "08:20 IST", stream: "social", stageLabel: "Ground corroboration",
        agency: "Multilingual Social NLP Triage", lineage: "AI-ESTIMATED", dotCls: "bg-red-600",
        title: `Citizen Videos & SOS Cluster (${dossier.triggerPostId}) Verified`,
        detail: "Geotagged Hindi/English commuter and villager reports matched corridor landmarks while AI blocked recycled panic clips.",
        metricChip: dossier.proofBar[3].finding,
        rawPayload: { cluster_id: dossier.triggerPostId, summary: dossier.streams.social.primaryMetric, confidence: 0.94 }
      },
      {
        id: "TL-04", window: "T+12h", time: "08:55 IST", stream: "terrain", stageLabel: "Active response",
        agency: "USDMA SEOC · SDRF · BRO", lineage: "OFFICIAL-GROUND-TRUTH", dotCls: "bg-emerald-600",
        title: `UAV Sweep Verified & ${dossier.evacuatedStat} Secured`,
        detail: "Field patrols and 4K UAV flights verified unobstructed river flow while SDRF and BRO units cleared commuters and opened bypasses.",
        metricChip: dossier.evacuatedStat,
        rawPayload: { bulletin_id: dossier.streams.sitrep.stationId, status: dossier.evacuatedStat, fatalities: 0 }
      },
      {
        id: "TL-05", window: "T+24h", time: "Next 24–48h", stream: "hydrology", stageLabel: "Outlook",
        agency: "SEOC Cascade Risk Engine", lineage: "FORECAST", dotCls: "bg-amber-600",
        title: `${dossier.cascadeRiskPct}% Next-24h Secondary Cascade Watch`,
        detail: dossier.cascadeRisks[0].consequence,
        metricChip: `${dossier.cascadeRiskPct}% Risk`,
        rawPayload: { model: "MEI-CASCADE-V3.2", top_risk_prob: dossier.cascadeRiskPct / 100, status: dossier.cascadeRiskSub }
      }
    ];
  };

  const EVIDENCE_FILTERS = [
    { id: "all", label: "All" },
    { id: "rainfall", label: "Rainfall" },
    { id: "hydrology", label: "Hydrology" },
    { id: "satellite", label: "Satellite SAR" },
    { id: "social", label: "Social SOS" },
    { id: "terrain", label: "Terrain" }
  ];

  const TABS = [
    { id: "summary", label: "Overview" },
    { id: "evidence", label: "Evidence (5)" },
    { id: "graph", label: "Causal Graph" },
    { id: "sitrep", label: "SITREP Export" }
  ];

  const MultimodalEventView = ({ onNavigate, drillContext, activeRoleId = "authority", selectedRegion = null, globalSearch = "" }) => {
    const normalizedDrill = useMemo(() => {
      if (!drillContext) return null;
      const p = drillContext.params || drillContext;
      return {
        fromScreen: p.fromScreen || drillContext.fromScreen || (p.sensorId ? "HM-01" : p.postId || p.evidenceSource === "social" ? "SMI-01" : "HM-01"),
        eventId: p.eventId || drillContext.eventId || "EV-2026-0814-FLD",
        focusModality: p.focusModality || p.evidenceSource || drillContext.focusModality || "hydrology",
        sensorId: p.sensorId || drillContext.sensorId || null,
        postId: p.postId || p.clusterLocation || drillContext.postId || null,
        highlightTimestamp: p.highlightTimestamp || "2026-08-14T14:30:00Z"
      };
    }, [drillContext]);

    const selectedRoleId = normalizeRoleId(activeRoleId || "authority");
    const [activeTab, setActiveTab] = useState("summary");
    const [handshakeBanner, setHandshakeBanner] = useState(normalizedDrill);
    const [selectedEventId, setSelectedEventId] = useState((normalizedDrill && normalizedDrill.eventId) || "EV-2026-0814-FLD");
    const [focusedStream, setFocusedStream] = useState("all");
    const [scrubberWindow, setScrubberWindow] = useState("ALL");
    const [selectedKgNodeId, setSelectedKgNodeId] = useState("KG-EVENT");
    const [executedActions, setExecutedActions] = useState({});
    const [alertBroadcasted, setAlertBroadcasted] = useState(false);
    const [sitRepFormat, setSitRepFormat] = useState("preview");
    const [copiedSitRep, setCopiedSitRep] = useState(false);
    const [inspectedEvidence, setInspectedEvidence] = useState(null);
    const [sarCoherenceWeight, setSarCoherenceWeight] = useState(0.41);
    const [liveApiEvents, setLiveApiEvents] = useState([]);
    const [executionAuditLog, setExecutionAuditLog] = useState([
      { id: "AUDIT-01", time: "14:31 IST", signer: "A. Kanojia", action: "Authorized Red Alert & Tehsil Evacuation Order (EV-2026-0814-FLD)" },
      { id: "AUDIT-02", time: "14:28 IST", signer: "A. Kanojia", action: "Validated EOS-04 SAR Coherence Loss (Δγ = -0.41) & UK-RUD-04 Trigger" }
    ]);

    // Leaflet refs & controls (Main Map + Floating Picture-in-Picture Mini-Map)
    const mapSectionRef = useRef(null);
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const layerGroupRef = useRef(null);
    const tileLayerRef = useRef(null);
    const pipMapContainerRef = useRef(null);
    const pipMapInstanceRef = useRef(null);
    const pipLayerGroupRef = useRef(null);
    const pipTileLayerRef = useRef(null);
    const pipBoxRef = useRef(null);
    const pipDragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origLeft: 0, origTop: 0, w: 268, h: 168 });
    const actionBannerRef = useRef(null);
    const [isMainMapVisible, setIsMainMapVisible] = useState(false);
    const [pipDismissed, setPipDismissed] = useState(false);
    const [pipPos, setPipPos] = useState(null);
    const [isDraggingPip, setIsDraggingPip] = useState(false);
    const [actionFeedback, setActionFeedback] = useState(null);
    const [actionFeedbackTick, setActionFeedbackTick] = useState(0);
    const [basemapKey, setBasemapKey] = useState("topo");
    const [mapLayersVisible, setMapLayersVisible] = useState({
      epicenter: true, sensors: true, sarFootprint: true, socialClusters: true, sheltersAndBlocks: true
    });

    const clampPipPos = (x, y, w, h) => {
      const margin = 12;
      const maxX = Math.max(margin, (typeof window !== "undefined" ? window.innerWidth : 1280) - w - margin);
      const maxY = Math.max(margin, (typeof window !== "undefined" ? window.innerHeight : 800) - h - margin);
      return {
        x: Math.min(Math.max(margin, x), maxX),
        y: Math.min(Math.max(margin, y), maxY)
      };
    };

    const handlePipPointerDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest("button")) return;
      if (!pipBoxRef.current) return;
      const rect = pipBoxRef.current.getBoundingClientRect();
      pipDragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        w: rect.width || 268,
        h: rect.height || 168
      };

      const onPointerMove = (moveEvent) => {
        const d = pipDragRef.current;
        if (!d.active) return;
        const dx = moveEvent.clientX - d.startX;
        const dy = moveEvent.clientY - d.startY;
        if (!d.moved && Math.hypot(dx, dy) >= 4) {
          d.moved = true;
          setIsDraggingPip(true);
        }
        if (d.moved) {
          setPipPos(clampPipPos(d.origLeft + dx, d.origTop + dy, d.w, d.h));
        }
      };

      const onPointerUp = () => {
        pipDragRef.current.active = false;
        setIsDraggingPip(false);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerUp);
        setTimeout(() => { pipDragRef.current.moved = false; }, 0);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerUp);
    };

    // Keep dragged PiP clamped inside viewport on window resize
    useEffect(() => {
      if (!pipPos) return;
      const onResize = () => {
        const rect = pipBoxRef.current ? pipBoxRef.current.getBoundingClientRect() : { width: 268, height: 168 };
        setPipPos(prev => (prev ? clampPipPos(prev.x, prev.y, rect.width || 268, rect.height || 168) : prev));
      };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }, [Boolean(pipPos)]);

    const triggerActionNotice = (message) => {
      setActionFeedback(message);
      setActionFeedbackTick(c => c + 1);
    };

    // Scroll smoothly to the green action confirmation strip whenever a tool/action executes
    useEffect(() => {
      if (!actionFeedback || actionFeedbackTick === 0) return;
      const t = setTimeout(() => {
        if (actionBannerRef.current && actionBannerRef.current.scrollIntoView) {
          actionBannerRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 60);
      return () => clearTimeout(t);
    }, [actionFeedbackTick]);

    // Close Evidence Inspector drawer on Escape key
    useEffect(() => {
      if (!inspectedEvidence) return;
      const handleKeyDown = (e) => {
        if (e.key === "Escape") setInspectedEvidence(null);
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [inspectedEvidence]);

    // React to incoming drillContext from HM-01 or SMI-01
    useEffect(() => {
      if (!normalizedDrill) return;
      setHandshakeBanner(normalizedDrill);
      if (normalizedDrill.eventId) setSelectedEventId(normalizedDrill.eventId);
      const mod = String(normalizedDrill.focusModality || "").toLowerCase();
      if (mod.includes("rain") || mod.includes("weather")) {
        setFocusedStream("rainfall");
        setSelectedKgNodeId("KG-CATCHMENT");
      } else if (mod.includes("hydro") || mod.includes("sensor")) {
        setFocusedStream("hydrology");
        setSelectedKgNodeId("KG-SENSOR");
      } else if (mod.includes("social") || mod.includes("news") || mod.includes("citizen")) {
        setFocusedStream("social");
        setSelectedKgNodeId("KG-SOCIAL");
      } else if (mod.includes("sat") || mod.includes("sar")) {
        setFocusedStream("satellite");
        setSelectedKgNodeId("KG-SAR");
      } else if (mod.includes("terrain") || mod.includes("slope") || mod.includes("infra")) {
        setFocusedStream("terrain");
        setSelectedKgNodeId("KG-HIGHWAY");
      }
    }, [normalizedDrill]);

    // Fetch live backend events and merge safely with canonical dossiers
    useEffect(() => {
      let mounted = true;
      fetch("/api/v1/events?limit=15")
        .then(res => (res.ok ? res.json() : null))
        .then(data => {
          if (!mounted || !data) return;
          const items = Array.isArray(data) ? data : data.events || [];
          const normalized = items.slice(0, 6).map((item, idx) => {
            const rawId = asText(item.event_code || item.event_id || item.id, `EV-API-${idx + 1}`);
            const hazardStr = asText(item.hazard_name || item.hazard, "Landslide / Flood");
            const template =
              CANONICAL_DOSSIERS.find(d => d.id === rawId) ||
              (hazardStr.toLowerCase().includes("landslide") ? CANONICAL_DOSSIERS[1] : CANONICAL_DOSSIERS[0]);
            const resolvedTitle = asText(item.title || item.event_title || item.name, template.title);
            return {
              ...template,
              id: rawId,
              code: rawId,
              title: resolvedTitle,
              shortTitle: resolvedTitle.length > 34 ? `${resolvedTitle.slice(0, 32)}…` : resolvedTitle,
              hazard: hazardStr,
              severity: asText(item.severity, template.severity),
              status: asText(item.status, template.status),
              district: asText(item.location || item.location_name || item.district_name || item.district, template.district)
            };
          });
          setLiveApiEvents(normalized);
        })
        .catch(() => {});
      return () => { mounted = false; };
    }, []);

    const allDossiers = useMemo(() => {
      const map = new Map();
      CANONICAL_DOSSIERS.forEach(d => map.set(d.id, d));
      liveApiEvents.forEach(d => { if (!map.has(d.id)) map.set(d.id, d); });
      const list = Array.from(map.values());
      const q = String(globalSearch || "").trim().toLowerCase();
      if (!q && !selectedRegion) return list;
      const filtered = list.filter(d => {
        const hay = `${d.code} ${d.title} ${d.district} ${d.hazard}`.toLowerCase();
        const matchQ = !q || hay.includes(q);
        const matchReg = !selectedRegion || hay.includes(String(selectedRegion).toLowerCase());
        return matchQ && matchReg;
      });
      return filtered.length > 0 ? filtered : list;
    }, [liveApiEvents, globalSearch, selectedRegion]);

    const activeDossier = useMemo(() => {
      return allDossiers.find(d => d.id === selectedEventId || d.code === selectedEventId) || allDossiers[0] || CANONICAL_DOSSIERS[0];
    }, [allDossiers, selectedEventId]);

    const activeRole = useMemo(() => ROLE_MATRIX.find(r => r.id === selectedRoleId) || ROLE_MATRIX[0], [selectedRoleId]);
    const isCitizenRole = selectedRoleId === "citizen";
    const canBroadcastFlashAlert = selectedRoleId === "authority" || selectedRoleId === "response";
    const canTuneSarWeights = selectedRoleId === "analyst" || selectedRoleId === "authority" || selectedRoleId === "data-admin";
    const severityTone = useMemo(() => getSeverityTone(activeDossier.severity), [activeDossier.severity]);

    const knowledgeGraph = useMemo(() => buildKnowledgeGraph(activeDossier), [activeDossier]);
    const selectedKgNode = useMemo(
      () => knowledgeGraph.nodes.find(n => n.id === selectedKgNodeId) || knowledgeGraph.nodes[0],
      [knowledgeGraph, selectedKgNodeId]
    );

    const timelineItems = useMemo(() => {
      return buildTimeline(activeDossier).filter(item => {
        return scrubberWindow === "ALL" || item.window === scrubberWindow;
      });
    }, [activeDossier, scrubberWindow]);

    // Initialize & cleanup Leaflet map when Overview tab is active
    useEffect(() => {
      if (isCitizenRole || activeTab !== "summary" || !mapContainerRef.current || typeof window.L === "undefined") {
        return;
      }
      const map = window.L.map(mapContainerRef.current, {
        center: activeDossier.coordinates || [30.2849, 78.9867],
        zoom: activeDossier.zoom || 10,
        zoomControl: false
      });
      window.L.control.zoom({ position: "bottomright" }).addTo(map);
      layerGroupRef.current = window.L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      const ro = typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => { if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize(); })
        : null;
      if (ro && mapContainerRef.current) ro.observe(mapContainerRef.current);

      return () => {
        if (ro) ro.disconnect();
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
          layerGroupRef.current = null;
          tileLayerRef.current = null;
        }
      };
    }, [activeTab, isCitizenRole]);

    // Update basemap tile layer
    useEffect(() => {
      if (!mapInstanceRef.current || typeof window.L === "undefined") return;
      if (tileLayerRef.current) mapInstanceRef.current.removeLayer(tileLayerRef.current);
      const urls = {
        light: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        topo: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        satellite: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      };
      const tile = window.L.tileLayer(urls[basemapKey] || urls.topo, {
        maxZoom: 18,
        attribution: "&copy; OpenStreetMap / Esri / ISRO Bhuvan"
      }).addTo(mapInstanceRef.current);
      if (tile.bringToBack) tile.bringToBack();
      tileLayerRef.current = tile;
    }, [basemapKey, activeTab, isCitizenRole]);

    // Render multi-layer geospatial features
    useEffect(() => {
      if (!mapInstanceRef.current || !layerGroupRef.current || typeof window.L === "undefined") return;
      const L = window.L;
      const group = layerGroupRef.current;
      group.clearLayers();
      const ml = activeDossier.mapLayers;
      if (!ml) return;

      mapInstanceRef.current.setView(activeDossier.coordinates || [30.2849, 78.9867], activeDossier.zoom || 10);

      if (mapLayersVisible.sarFootprint && ml.sarPolygon) {
        L.polygon(ml.sarPolygon, { color: "#7C3AED", weight: 2, dashArray: "5, 5", fillColor: "#8B5CF6", fillOpacity: 0.14 })
          .bindPopup(`<div style="font-size:12px;line-height:1.45;font-family:var(--font-sans);"><b>ISRO EOS-04 SAR Swath</b><br/>${activeDossier.streams.satellite.stationId}<br/>Extent: ${activeDossier.affectedArea}</div>`)
          .addTo(group);
      }

      if (mapLayersVisible.epicenter && ml.epicenter) {
        L.circle([ml.epicenter.lat, ml.epicenter.lon], {
          radius: (ml.epicenter.radiusKm || 5) * 1000, color: "#B42318", weight: 2, fillColor: "#EF4444", fillOpacity: 0.14
        }).addTo(group);
        const epiIcon = L.divIcon({
          className: "",
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#B42318;border:2px solid #fff;box-shadow:0 0 0 3px rgba(180,35,24,0.3);"></div>`,
          iconSize: [14, 14], iconAnchor: [7, 7]
        });
        L.marker([ml.epicenter.lat, ml.epicenter.lon], { icon: epiIcon })
          .bindPopup(`<div style="font-size:12px;line-height:1.45;font-family:var(--font-sans);"><b>${activeDossier.code}</b><br/>${ml.epicenter.label}</div>`)
          .addTo(group);
      }

      if (mapLayersVisible.sensors && ml.sensors) {
        ml.sensors.forEach(s => {
          const icon = L.divIcon({
            className: "",
            html: `<div style="width:12px;height:12px;border-radius:2px;background:${s.color || "#0284C7"};border:2px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,0.35);"></div>`,
            iconSize: [12, 12], iconAnchor: [6, 6]
          });
          L.marker([s.lat, s.lon], { icon })
            .bindPopup(`<div style="font-size:12px;line-height:1.45;font-family:var(--font-sans);"><b>${s.id}</b> · ${s.name}<br/>${s.reading}</div>`)
            .addTo(group);
        });
      }

      if (mapLayersVisible.socialClusters && ml.sosClusters) {
        ml.sosClusters.forEach(c => {
          const icon = L.divIcon({
            className: "",
            html: `<div style="padding:2px 7px;border-radius:10px;background:#DC2626;color:#fff;font-size:12px;font-weight:700;font-family:var(--font-sans);border:1.5px solid #fff;white-space:nowrap;">SOS (${c.count})</div>`,
            iconSize: [64, 22], iconAnchor: [32, 11]
          });
          L.marker([c.lat, c.lon], { icon })
            .bindPopup(`<div style="font-size:12px;line-height:1.45;font-family:var(--font-sans);"><b>${c.id}</b><br/>${c.name}<br/>${c.verified}</div>`)
            .addTo(group);
        });
      }

      if (mapLayersVisible.sheltersAndBlocks && ml.sheltersAndBlocks) {
        ml.sheltersAndBlocks.forEach(item => {
          const isBlock = item.kind === "roadblock";
          const icon = L.divIcon({
            className: "",
            html: isBlock
              ? `<div style="width:12px;height:12px;transform:rotate(45deg);background:#EA580C;border:2px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,0.35);"></div>`
              : `<div style="width:12px;height:12px;border-radius:50%;background:#059669;border:2px solid #fff;box-shadow:0 1px 2px rgba(0,0,0,0.35);"></div>`,
            iconSize: [12, 12], iconAnchor: [6, 6]
          });
          L.marker([item.lat, item.lon], { icon })
            .bindPopup(`<div style="font-size:12px;line-height:1.45;font-family:var(--font-sans);"><b>${item.name}</b><br/>${item.detail}</div>`)
            .addTo(group);
        });
      }
    }, [activeDossier, mapLayersVisible, activeTab, isCitizenRole]);

    // Observe main Event Spatial Footprint map visibility so the floating PiP dissolves automatically when user scrolls to the map
    useEffect(() => {
      if (isCitizenRole || activeTab !== "summary" || !mapSectionRef.current) {
        setIsMainMapVisible(false);
        return;
      }
      if (typeof IntersectionObserver === "undefined") {
        setIsMainMapVisible(false);
        return;
      }
      const el = mapSectionRef.current;
      const io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          setIsMainMapVisible(Boolean(entry && entry.isIntersecting));
        },
        { threshold: 0.15 }
      );
      io.observe(el);
      return () => io.disconnect();
    }, [activeTab, isCitizenRole, selectedEventId]);

    const showPipMap = !isCitizenRole && !isMainMapVisible && !pipDismissed;

    // Initialize & maintain lightweight Picture-in-Picture mini-map when main map is off-screen
    useEffect(() => {
      if (isCitizenRole || !pipMapContainerRef.current || typeof window.L === "undefined") {
        return;
      }
      if (!pipMapInstanceRef.current) {
        const pip = window.L.map(pipMapContainerRef.current, {
          center: activeDossier.coordinates || [30.2849, 78.9867],
          zoom: Math.max(8, (activeDossier.zoom || 10) - 1),
          zoomControl: false,
          attributionControl: false,
          dragging: false,
          scrollWheelZoom: false,
          doubleClickZoom: false,
          boxZoom: false,
          keyboard: false,
          tap: false
        });
        pipLayerGroupRef.current = window.L.layerGroup().addTo(pip);
        pipMapInstanceRef.current = pip;
      }
      return () => {
        if (pipMapInstanceRef.current) {
          pipMapInstanceRef.current.remove();
          pipMapInstanceRef.current = null;
          pipLayerGroupRef.current = null;
          pipTileLayerRef.current = null;
        }
      };
    }, [isCitizenRole]);

    useEffect(() => {
      const pip = pipMapInstanceRef.current;
      if (!pip || typeof window.L === "undefined") return;
      if (pipTileLayerRef.current) pip.removeLayer(pipTileLayerRef.current);
      const urls = {
        light: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        topo: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        satellite: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
      };
      const tile = window.L.tileLayer(urls[basemapKey] || urls.topo, { maxZoom: 18 }).addTo(pip);
      if (tile.bringToBack) tile.bringToBack();
      pipTileLayerRef.current = tile;
    }, [basemapKey, isCitizenRole]);

    useEffect(() => {
      const pip = pipMapInstanceRef.current;
      const group = pipLayerGroupRef.current;
      if (!pip || !group || typeof window.L === "undefined") return;
      const L = window.L;
      group.clearLayers();
      const ml = activeDossier.mapLayers;
      pip.setView(activeDossier.coordinates || [30.2849, 78.9867], Math.max(8, (activeDossier.zoom || 10) - 1));
      if (ml && ml.sarPolygon) {
        L.polygon(ml.sarPolygon, { color: "#7C3AED", weight: 1.5, dashArray: "4, 4", fillColor: "#8B5CF6", fillOpacity: 0.16 }).addTo(group);
      }
      if (ml && ml.epicenter) {
        L.circle([ml.epicenter.lat, ml.epicenter.lon], {
          radius: (ml.epicenter.radiusKm || 5) * 1000, color: "#B42318", weight: 1.5, fillColor: "#EF4444", fillOpacity: 0.18
        }).addTo(group);
        const epiIcon = L.divIcon({
          className: "",
          html: `<div style="width:10px;height:10px;border-radius:50%;background:#B42318;border:2px solid #fff;box-shadow:0 0 0 3px rgba(180,35,24,0.3);"></div>`,
          iconSize: [10, 10], iconAnchor: [5, 5]
        });
        L.marker([ml.epicenter.lat, ml.epicenter.lon], { icon: epiIcon }).addTo(group);
      }
      if (showPipMap) {
        setTimeout(() => {
          if (pipMapInstanceRef.current) pipMapInstanceRef.current.invalidateSize();
        }, 120);
      }
    }, [activeDossier, showPipMap, isCitizenRole]);

    const handleScrollToMainMap = () => {
      if (activeTab !== "summary") {
        setActiveTab("summary");
        setTimeout(() => {
          if (mapSectionRef.current && mapSectionRef.current.scrollIntoView) {
            mapSectionRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 140);
      } else if (mapSectionRef.current && mapSectionRef.current.scrollIntoView) {
        mapSectionRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };

    const handleExecuteDecision = (decision) => {
      const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setExecutedActions(prev => ({ ...prev, [decision.id]: nowTime }));
      setExecutionAuditLog(prev => [
        { id: `AUDIT-${decision.id}-${Date.now().toString().slice(-4)}`, time: `${nowTime} IST`, signer: "A. Kanojia", action: `${decision.label} — ${decision.target}` },
        ...prev.slice(0, 7)
      ]);
      triggerActionNotice(`Action executed: ${decision.label} (${decision.target}) · Signed by A. Kanojia at ${nowTime} IST.`);
    };

    const handleJumpToProof = (modalityKey) => {
      setFocusedStream(modalityKey);
      setActiveTab("evidence");
    };

    const sitRepMarkdown = useMemo(() => {
      return [
        `# UTTARAKHAND SEOC — MULTIMODAL SITREP (${activeDossier.code})`,
        `**Severity:** ${activeDossier.severity} | **Status:** ${activeDossier.epistemic} | **Confidence:** ${Math.round(activeDossier.confidence * 100)}%`,
        `**Authorized By:** A. Kanojia (${activeRole.displayTitle})`,
        `**Location:** ${activeDossier.district} — ${activeDossier.catchment}`,
        `**Timestamp:** ${activeDossier.fullTimestamp || activeDossier.timestamp}`,
        ``,
        `## Executive Assessment`,
        activeDossier.bluf,
        ``,
        activeDossier.executiveSummary,
        ``,
        `## 5-Source Multimodal Evidence Proof`,
        ...activeDossier.evidenceCards.map(ev => `- **${ev.category} (${ev.stationId}):** ${ev.heroValue} (${ev.heroStatus}) — ${ev.takeaway}`),
        ``,
        `## Current Ground Impact`,
        ...activeDossier.groundImpactPoints.map(pt => `- **${pt.label}:** ${pt.value} — ${pt.detail}`),
        ``,
        `## 24–48h Cascade Risk Forecast`,
        ...activeDossier.cascadeRisks.map(r => `- **${r.label}:** ${r.prob}% (${r.level}) — ${r.consequence}`)
      ].join("\n");
    }, [activeDossier, activeRole]);

    const sitRepJson = useMemo(() => {
      return JSON.stringify({
        document_ref: `SITREP-${activeDossier.code}`,
        signed_by: "A. Kanojia",
        authorizing_role: activeRole.displayTitle,
        authority_level: activeRole.authorityLevel,
        event: {
          event_id: activeDossier.code,
          title: activeDossier.title,
          hazard: activeDossier.hazard,
          severity: activeDossier.severity,
          confidence: activeDossier.confidence,
          district: activeDossier.district,
          affected_area: activeDossier.affectedArea,
          evacuated_status: activeDossier.evacuatedStat,
          coordinates: activeDossier.coordinates
        },
        multimodal_streams: activeDossier.streams,
        cascade_forecast_24_48h: activeDossier.cascadeRisks.map(r => ({
          hazard: r.label,
          probability_pct: r.prob,
          level: r.level,
          consequence: r.consequence
        }))
      }, null, 2);
    }, [activeDossier, activeRole]);

    const activeSitRepText = sitRepFormat === "json" ? sitRepJson : sitRepMarkdown;

    const handleCopySitRep = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(activeSitRepText).catch(() => {});
      }
      setCopiedSitRep(true);
      setTimeout(() => setCopiedSitRep(false), 2000);
    };

    const handleDownloadSitRep = () => {
      const isJson = sitRepFormat === "json";
      const ext = isJson ? "json" : "md";
      const mime = isJson ? "application/json" : "text/markdown";
      const blob = new Blob([activeSitRepText], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `SITREP-${activeDossier.code}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const visibleEvidenceCards = useMemo(() => {
      const cards = activeDossier.evidenceCards || [];
      return focusedStream === "all" ? cards : cards.filter(c => c.key === focusedStream);
    }, [activeDossier, focusedStream]);

    const mapLayerCounts = useMemo(() => {
      const ml = activeDossier.mapLayers || {};
      return {
        epicenter: ml.epicenter ? `${ml.epicenter.radiusKm} km` : "1",
        sensors: (ml.sensors || []).length,
        sarFootprint: activeDossier.affectedArea,
        socialClusters: (ml.sosClusters || []).length,
        sheltersAndBlocks: (ml.sheltersAndBlocks || []).length
      };
    }, [activeDossier]);

    // Single-row clean top utility bar: Event Selector + minimal navigation & primary actions
    const renderTopUtilityBar = () => (
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <select
              value={activeDossier.id}
              onChange={e => setSelectedEventId(e.target.value)}
              aria-label="Event"
              className="bg-white text-slate-900 border border-slate-300 rounded-lg px-3.5 py-2 text-[14px] font-semibold focus:outline-none focus:border-sky-600 max-w-full sm:max-w-[520px]"
            >
              {allDossiers.map(d => (
                <option key={d.id} value={d.id}>
                  {`${d.code} — ${asText(d.shortTitle || d.title)}`}
                </option>
              ))}
            </select>
            <span className="text-[13px] font-normal text-slate-500 whitespace-nowrap">
              {allDossiers.length} active incidents
            </span>
          </div>

          {!isCitizenRole && (
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("hazard-monitoring", { eventId: activeDossier.code, sensorId: activeDossier.triggerSensorId, fromScreen: "MEI-01" })}
                  className="text-[13px] font-semibold text-slate-600 hover:text-slate-900 px-2 py-1.5 transition-colors"
                >
                  Hazards
                </button>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate("social-intelligence", { eventId: activeDossier.code, postId: activeDossier.triggerPostId, fromScreen: "MEI-01" })}
                  className="text-[13px] font-semibold text-slate-600 hover:text-slate-900 px-2 py-1.5 transition-colors"
                >
                  Social Intel
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab("sitrep")}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-[13px] font-semibold transition-colors"
              >
                Export SITREP
              </button>
              {canBroadcastFlashAlert ? (
                <button
                  type="button"
                  onClick={() => {
                    setAlertBroadcasted(true);
                    handleExecuteDecision({
                      id: "ACT-FLASH-CAP",
                      label: `Broadcast CAP Flash Warning (${activeDossier.code})`,
                      target: activeDossier.district,
                      lineage: "OFFICIAL-GROUND-TRUTH"
                    });
                  }}
                  className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold transition-colors"
                >
                  {alertBroadcasted ? "Flash Alert Sent ✓" : "Flash Warning"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  title="Requires Authority or Response role"
                  className="px-3.5 py-2 rounded-lg bg-slate-100 text-slate-400 text-[13px] font-semibold cursor-not-allowed"
                >
                  Flash Warning (Locked)
                </button>
              )}
            </div>
          )}
        </div>

        {/* Optional Cross-Dashboard Handshake Notice */}
        {handshakeBanner && (
          <div className="border-l-2 border-sky-600 pl-4 py-1 flex flex-wrap items-center justify-between gap-3 text-[13px] text-slate-700">
            <span>
              Correlated from <strong className="font-semibold text-slate-900">{handshakeBanner.fromScreen}</strong> trigger{" "}
              <strong className="font-semibold text-slate-900">{handshakeBanner.sensorId || handshakeBanner.postId || activeDossier.triggerSensorId}</strong>
            </span>
            <div className="flex items-center gap-4">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(
                      handshakeBanner.fromScreen === "SMI-01" ? "social-intelligence" : "hazard-monitoring",
                      { eventId: activeDossier.code, fromScreen: "MEI-01" }
                    )
                  }
                  className="font-semibold text-sky-700 hover:underline"
                >
                  &larr; Back to {handshakeBanner.fromScreen}
                </button>
              )}
              <button
                type="button"
                onClick={() => setHandshakeBanner(null)}
                aria-label="Dismiss"
                className="text-slate-500 hover:text-slate-900 font-semibold"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Action & Flash Alert Confirmation Notice */}
        {(actionFeedback || alertBroadcasted) && (
          <div
            ref={actionBannerRef}
            role="status"
            className="rounded-xl bg-emerald-50 border border-emerald-200 ring-2 ring-emerald-200/70 px-4 py-3 flex items-center justify-between gap-3 text-[13px] text-emerald-900 font-medium transition-all"
          >
            <span>
              &#10003; {actionFeedback || `CAP Flash Warning broadcast for ${activeDossier.code} (${activeDossier.district}) · Signed by A. Kanojia`}
            </span>
            <button
              type="button"
              onClick={() => { setActionFeedback(null); setAlertBroadcasted(false); }}
              className="font-semibold text-emerald-900 hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    );

    // =========================================================================
    // PUBLIC CITIZEN VIEW (Airy, Calm, Box-Free Editorial Public Safety Briefing)
    // =========================================================================
    if (isCitizenRole) {
      const pub = activeDossier.publicSafety || CANONICAL_DOSSIERS[0].publicSafety;
      return (
        <div className="max-w-[1040px] mx-auto px-6 sm:px-10 py-8 sm:py-10 text-slate-900">
          {renderTopUtilityBar()}

          <article className="mt-8 space-y-12 max-w-3xl">
            {/* Editorial Header */}
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500">
                <span className={`inline-flex items-center gap-1.5 font-semibold ${severityTone.text}`}>
                  <span className={`w-2 h-2 rounded-full ${severityTone.dot}`} aria-hidden="true" />
                  {activeDossier.severity}
                </span>
                <span aria-hidden="true">&middot;</span>
                <span>{activeDossier.district}</span>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">Updated {activeDossier.timestamp}</span>
                <span aria-hidden="true">&middot;</span>
                <span className="text-emerald-700 font-medium">Verified public advisory</span>
              </div>

              <div role="heading" aria-level="1" className="text-[28px] sm:text-[32px] font-bold tracking-tight text-slate-900 leading-tight">
                {activeDossier.title}
              </div>
            </header>

            {/* What Happened */}
            <section className="space-y-3">
              <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">What happened</h2>
              <p className="text-[15px] font-normal text-slate-700 leading-relaxed">
                {pub.whatHappened}
              </p>
            </section>

            {/* What You Should Do */}
            <section className="border-l-4 border-amber-500 pl-6 py-1 space-y-3">
              <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">What you should do</h2>
              <ul className="space-y-2.5 text-[15px] font-normal text-slate-800 leading-relaxed list-disc pl-5">
                {pub.doNow.map((step, i) => <li key={i}>{step}</li>)}
              </ul>
            </section>

            {/* Open Relief Shelters & Safe Routes */}
            <section className="border-t border-slate-200 pt-10 space-y-6">
              <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">Open relief shelters &amp; safe routes</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-emerald-700">Nearest open relief shelters</div>
                  <div className="text-[16px] font-semibold text-slate-900">
                    {activeDossier.evacuatedStat} &middot; {activeDossier.evacuatedSub}
                  </div>
                  <p className="text-[15px] font-normal text-slate-600 leading-relaxed">{pub.shelters}</p>
                </div>

                <div className="space-y-2">
                  <div className="text-[13px] font-medium text-amber-700">Safe corridors &amp; detours</div>
                  <div className="text-[16px] font-semibold text-slate-900">
                    {activeDossier.streams.infrastructure.primaryMetric}
                  </div>
                  <p className="text-[15px] font-normal text-slate-600 leading-relaxed">{pub.detourRoute}</p>
                </div>
              </div>
            </section>

            {/* 24x7 Helplines */}
            <section className="border-t border-slate-200 pt-10 space-y-5">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">24&times;7 Helplines</h2>
                <p className="text-[13px] text-slate-500 mt-1">
                  Free 24-hour assistance for evacuation, medical aid, and missing traveler inquiries.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 border-y border-slate-200 sm:divide-x divide-slate-200 py-5 gap-6 sm:gap-0">
                <div className="sm:pr-6">
                  <div className="text-[13px] text-slate-500">Uttarakhand SEOC</div>
                  <div className="text-[28px] font-bold tracking-tight text-red-700 tabular-nums mt-1">1070</div>
                </div>
                <div className="sm:px-6">
                  <div className="text-[13px] text-slate-500">Police &amp; SDRF Rescue</div>
                  <div className="text-[28px] font-bold tracking-tight text-red-700 tabular-nums mt-1">112</div>
                </div>
                <div className="sm:pl-6">
                  <div className="text-[13px] text-slate-500">Emergency Medical</div>
                  <div className="text-[28px] font-bold tracking-tight text-sky-700 tabular-nums mt-1">108</div>
                </div>
              </div>
            </section>
          </article>
        </div>
      );
    }

    // Lookup helper for SVG graph node coordinates
    const nodeById = {};
    knowledgeGraph.nodes.forEach(n => { nodeById[n.id] = n; });

    // Compute clean curved SVG paths between node edges
    const computeEdgePath = (a, b) => {
      const halfW = 86;
      const halfH = 34;
      if (Math.abs(a.x - b.x) < 10) {
        const y1 = a.y < b.y ? a.y + halfH : a.y - halfH;
        const y2 = a.y < b.y ? b.y - halfH - 5 : b.y + halfH + 5;
        return `M ${a.x} ${y1} L ${b.x} ${y2}`;
      }
      const x1 = a.x < b.x ? a.x + halfW : a.x - halfW;
      const x2 = a.x < b.x ? b.x - halfW - 5 : b.x + halfW + 5;
      const midX = (x1 + x2) / 2;
      return `M ${x1} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${x2} ${b.y}`;
    };

    const cascadeRiskTextCls =
      activeDossier.cascadeRiskPct >= 80
        ? "text-red-700"
        : activeDossier.cascadeRiskPct >= 60
        ? "text-orange-700"
        : "text-slate-900";

    return (
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 py-8 sm:py-10 text-slate-900">
        {renderTopUtilityBar()}

        {/* ================================================================= */}
        {/* OPEN EDITORIAL HERO (Directly on Page Canvas — Zero Nested Boxes) */}
        {/* ================================================================= */}
        <header aria-label="Hero incident briefing" className="pt-8 space-y-4">
          {/* Status Dot + Muted Location & Timestamp */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-normal text-slate-500">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${severityTone.text}`}>
              <span className={`w-2 h-2 rounded-full ${severityTone.dot}`} aria-hidden="true" />
              {activeDossier.severity}
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>{activeDossier.district}</span>
            <span aria-hidden="true">&middot;</span>
            <span className="tabular-nums">Updated {activeDossier.timestamp}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{activeRole.shortLabel}</span>
          </div>

          {/* Confident Event Headline */}
          <div role="heading" aria-level="1" className="text-[28px] sm:text-[32px] font-bold tracking-tight text-slate-900 leading-tight max-w-4xl">
            {activeDossier.title}
          </div>

          {/* Calm 2-Line Plain-English Summary */}
          <p className="text-[15px] font-normal text-slate-600 leading-relaxed max-w-3xl">
            {activeDossier.bluf}
          </p>

          {/* Single Borderless 4-Metric Stat Strip */}
          <div className="pt-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 border-y border-slate-200 lg:divide-x divide-slate-200 py-5 gap-y-6 lg:gap-y-0">
              <div className="pr-4 lg:pr-6">
                <div className="text-[13px] font-normal text-slate-500">Affected Area</div>
                <div className="text-[26px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight mt-1">
                  {activeDossier.affectedArea}
                </div>
                <div className="text-[13px] font-normal text-slate-500 mt-1 truncate">
                  {activeDossier.catchment.split("(")[0].trim()}
                </div>
              </div>

              <div className="pr-4 lg:px-6">
                <div className="text-[13px] font-normal text-slate-500">People &amp; Safety</div>
                <div className="text-[26px] font-bold tracking-tight text-emerald-700 tabular-nums leading-tight mt-1">
                  {activeDossier.evacuatedStat}
                </div>
                <div className="text-[13px] font-normal text-slate-500 mt-1 truncate">
                  {activeDossier.evacuatedSub}
                </div>
              </div>

              <div className="pr-4 lg:px-6">
                <div className="text-[13px] font-normal text-slate-500">Fusion Confidence</div>
                <div className="text-[26px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight mt-1">
                  {Math.round(activeDossier.confidence * 100)}%
                </div>
                <div className="text-[13px] font-normal text-slate-500 mt-1 truncate">
                  5 independent sources agree
                </div>
              </div>

              <div className="lg:pl-6">
                <div className="text-[13px] font-normal text-slate-500">Next-24h Risk</div>
                <div className={`text-[26px] font-bold tracking-tight tabular-nums leading-tight mt-1 ${cascadeRiskTextCls}`}>
                  {activeDossier.cascadeRiskPct}%
                </div>
                <div className="text-[13px] font-normal text-slate-500 mt-1 truncate">
                  {activeDossier.cascadeRiskSub}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Minimal Underline Tabs */}
        <nav
          className="mt-8 mb-8 border-b border-slate-200 flex flex-wrap items-center gap-8"
          role="tablist"
          aria-label="Dossier sections"
        >
          {TABS.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 text-[14px] font-semibold border-b-2 transition-colors -mb-px ${
                  isActive
                    ? "border-sky-600 text-slate-900"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* ================================================================= */}
        {/* TAB 1: OVERVIEW (Generous Vertical Scroll, 1 Focal Section / Time)*/}
        {/* ================================================================= */}
        {activeTab === "summary" && (
          <div className="space-y-12 pb-12">
            {/* Section 1: Cross-Modal Verification (Clean Borderless Hairline List) */}
            <section className="space-y-4">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Cross-modal verification
                </h2>
                <p className="text-[13px] font-normal text-slate-500 mt-1">
                  Five independent data streams confirm this incident. Select any row to inspect its filtered evidence.
                </p>
              </div>

              <div className="border-y border-slate-200 divide-y divide-slate-200">
                {(activeDossier.proofBar || []).map(src => (
                  <button
                    key={src.key}
                    type="button"
                    onClick={() => handleJumpToProof(src.key)}
                    className="w-full text-left py-4 px-2 rounded-lg hover:bg-white/80 transition-colors grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4 group"
                  >
                    <div className="sm:col-span-4 flex items-center gap-3 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${src.dotCls}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <span className="text-[15px] font-semibold text-slate-900">{src.label}</span>
                        <span className="text-[13px] font-normal text-slate-500 ml-2">{src.agency}</span>
                      </div>
                    </div>

                    <div className="sm:col-span-5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
                      <span className="text-[15px] font-semibold text-slate-900 tabular-nums">{src.finding}</span>
                      <span className="text-[13px] font-normal text-slate-500 truncate">{src.detail}</span>
                    </div>

                    <div className="sm:col-span-1 text-[14px] font-semibold text-slate-700 tabular-nums sm:text-right">
                      {src.confidence}%
                    </div>

                    <div className="sm:col-span-2 text-[13px] font-semibold text-sky-700 group-hover:text-sky-900 sm:text-right">
                      Inspect &rarr;
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Section 2: Event Spatial Footprint Map (Full-Width Spacious Canvas) */}
            <section ref={mapSectionRef} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    Event spatial footprint
                  </h2>
                  <p className="text-[13px] font-normal text-slate-500 mt-1">
                    {activeDossier.catchment} &middot; {activeDossier.elevation}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1" role="group" aria-label="Basemap style">
                    {["light", "topo", "satellite"].map(bm => (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => setBasemapKey(bm)}
                        className={`px-3 py-1.5 rounded-md text-[13px] font-semibold capitalize transition-colors ${
                          basemapKey === bm
                            ? "bg-slate-900 text-white"
                            : "text-slate-600 hover:text-slate-900 hover:bg-white"
                        }`}
                      >
                        {bm}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (mapInstanceRef.current) {
                        mapInstanceRef.current.setView(activeDossier.coordinates || [30.2849, 78.9867], activeDossier.zoom || 10);
                      }
                    }}
                    className="text-[13px] font-semibold text-sky-700 hover:underline"
                  >
                    Recenter map
                  </button>
                </div>
              </div>

              {/* Minimal Layer Toggle Pills */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "epicenter", label: `Epicenter (${mapLayerCounts.epicenter})`, shape: "rounded-full bg-red-600" },
                  { key: "sensors", label: `Sensors (${mapLayerCounts.sensors})`, shape: "rounded-sm bg-sky-600" },
                  { key: "sarFootprint", label: `SAR Swath (${mapLayerCounts.sarFootprint})`, shape: "rounded-sm bg-purple-600" },
                  { key: "socialClusters", label: `SOS (${mapLayerCounts.socialClusters})`, shape: "rounded-full bg-red-600" },
                  { key: "sheltersAndBlocks", label: `Roads & Camps (${mapLayerCounts.sheltersAndBlocks})`, shape: "rounded-full bg-emerald-600" }
                ].map(layer => (
                  <button
                    key={layer.key}
                    type="button"
                    onClick={() => setMapLayersVisible(prev => ({ ...prev, [layer.key]: !prev[layer.key] }))}
                    className={`px-3 py-1.5 rounded-full text-[13px] font-medium inline-flex items-center gap-2 border transition-colors ${
                      mapLayersVisible[layer.key]
                        ? "bg-white border-slate-300 text-slate-800"
                        : "bg-transparent border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    <span className={`w-2 h-2 shrink-0 ${layer.shape}`} aria-hidden="true" />
                    <span>{layer.label}</span>
                  </button>
                ))}
              </div>

              {/* Full-Width Leaflet Frame */}
              <div className="relative h-[440px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />
              </div>

              {/* Quiet Single-Line Map Key Notes */}
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-slate-600">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                  {(activeDossier.mapLayers?.sheltersAndBlocks || []).slice(0, 2).map(item => (
                    <span key={item.id} className="inline-flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${item.kind === "roadblock" ? "bg-orange-600" : "bg-emerald-600"}`}
                        aria-hidden="true"
                      />
                      <strong className="font-semibold text-slate-900">{item.name}</strong>
                      <span className="text-slate-500">&mdash; {item.detail}</span>
                    </span>
                  ))}
                </div>
                <span className="text-slate-500 tabular-nums">
                  Trigger {activeDossier.triggerSensorId}
                </span>
              </div>
            </section>

            {/* Section 3: Situation Analysis & 24–48h Forecast */}
            <section className="border-t border-slate-200 pt-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
              {/* Left 7 Cols: What Happened & Ground Impact */}
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    What happened &amp; ground impact
                  </h2>
                  <p className="text-[15px] font-normal text-slate-700 leading-relaxed max-w-prose mt-3">
                    {activeDossier.executiveSummary}
                  </p>
                </div>

                <div className="border-t border-slate-200 divide-y divide-slate-200">
                  {(activeDossier.groundImpactPoints || []).map((pt, idx) => (
                    <div key={idx} className="py-4 space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-[15px] font-semibold text-slate-900">{pt.value}</span>
                        <span className="text-[13px] font-normal text-slate-500">{pt.label}</span>
                      </div>
                      <p className="text-[15px] font-normal text-slate-600 leading-relaxed max-w-prose">
                        {pt.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 5 Cols: What's Next in 24–48h */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    What&apos;s next in 24–48 hours
                  </h2>
                  <p className="text-[13px] font-normal text-slate-500 mt-1">
                    Modeled secondary hazard outlook and operational consequences.
                  </p>
                </div>

                <div className="border-t border-slate-200 divide-y divide-slate-200">
                  {(activeDossier.cascadeRisks || []).map((item, idx) => {
                    const probTextCls =
                      item.prob >= 80
                        ? "text-red-700"
                        : item.prob >= 60
                        ? "text-orange-700"
                        : item.prob >= 40
                        ? "text-amber-700"
                        : "text-emerald-700";
                    return (
                      <div key={idx} className="py-4 space-y-2.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-[15px] font-semibold text-slate-900">{item.label}</span>
                          <span className={`text-[14px] font-semibold tabular-nums shrink-0 ${probTextCls}`}>
                            {item.prob}% &middot; {item.level}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${item.barCls}`} style={{ width: `${item.prob}%` }} />
                        </div>
                        <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                          {item.consequence}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Section 4: Operational Actions & Progressive Disclosure Controls */}
            <section className="border-t border-slate-200 pt-10 space-y-6">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Operational actions
                </h2>
                <p className="text-[13px] font-normal text-slate-500 mt-1">
                  {activeRole.displayTitle} &middot; {activeRole.authorityLevel}
                </p>
              </div>

              <div className="border-y border-slate-200 divide-y divide-slate-200">
                {activeRole.decisions.map(dec => {
                  const doneAt = executedActions[dec.id];
                  return (
                    <div key={dec.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="text-[15px] sm:text-[16px] font-semibold text-slate-900">
                          {dec.label}
                        </div>
                        <div className="text-[14px] font-normal text-slate-600 leading-relaxed">
                          {dec.target}
                          <span className="text-[13px] text-slate-400 ml-2">&middot; {formatLineageLabel(dec.lineage)}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleExecuteDecision(dec)}
                        className={`px-4 py-2 rounded-lg text-[13px] font-semibold shrink-0 transition-colors ${
                          doneAt
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : "bg-slate-900 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {doneAt ? `Executed · ${doneAt}` : "Execute Action"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Progressive Disclosure: InSAR Calibration & Audit Trail */}
              <details className="group pt-2">
                <summary className="cursor-pointer list-none flex items-center justify-between py-3 text-[14px] font-semibold text-slate-700 hover:text-slate-900 select-none">
                  <span>InSAR &Delta;&gamma; Calibration &amp; Signed Audit Trail ({executionAuditLog.length} entries)</span>
                  <span className="text-[13px] font-medium text-sky-700 group-open:hidden">Expand</span>
                  <span className="text-[13px] font-medium text-slate-500 hidden group-open:inline">Hide</span>
                </summary>

                <div className="pt-4 pb-2 space-y-6 border-t border-slate-200">
                  {canTuneSarWeights && (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-[15px] font-semibold text-slate-900">InSAR coherence loss threshold (&Delta;&gamma;)</div>
                        <div className="text-[13px] text-slate-500 mt-0.5">
                          Adjust slope scarp sensitivity for {activeDossier.streams.satellite.stationId}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[14px] font-semibold text-slate-900 tabular-nums">
                          -{sarCoherenceWeight.toFixed(2)}
                        </span>
                        <input
                          type="range"
                          min="0.20"
                          max="0.65"
                          step="0.01"
                          value={sarCoherenceWeight}
                          onChange={e => setSarCoherenceWeight(Number(e.target.value))}
                          aria-label="InSAR coherence threshold"
                          className="w-32 accent-sky-600"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleExecuteDecision({
                              id: "ACT-SAR-TUNE",
                              label: `Calibrated InSAR Threshold (Δγ = -${sarCoherenceWeight.toFixed(2)})`,
                              target: activeDossier.streams.satellite.stationId,
                              lineage: "REMOTE-SENSED"
                            })
                          }
                          className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-semibold"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="text-[14px] font-semibold text-slate-900 mb-2">Recent signed action log</div>
                    <div className="divide-y divide-slate-200 border-t border-slate-200 text-[13px]">
                      {executionAuditLog.slice(0, 5).map(item => (
                        <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 flex items-baseline gap-3">
                            <span className="tabular-nums text-slate-500 shrink-0">{item.time}</span>
                            <span className="text-slate-800">{item.action}</span>
                          </div>
                          <span className="text-emerald-700 font-semibold shrink-0">
                            Signed &middot; {item.signer}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </details>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: EVIDENCE (5) (Clean Text Filter Pills + Airy Hairline List)*/}
        {/* ================================================================= */}
        {activeTab === "evidence" && (
          <div className="space-y-8 pb-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Corroborated evidence
                </h2>
                <p className="text-[13px] font-normal text-slate-500 mt-1">
                  Filter by modality to inspect key readings, plain-English findings, and full source records.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Evidence modality filters">
                {EVIDENCE_FILTERS.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFocusedStream(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors ${
                      focusedStream === tab.id
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 divide-y divide-slate-200">
              {visibleEvidenceCards.map(card => {
                const accessLabel = (activeRole.streamAccess && activeRole.streamAccess[card.key]) || "Read-Only";
                return (
                  <article key={card.key} className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Source Identity */}
                    <div className="lg:col-span-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-[13px] text-slate-500">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${getHeroToneDot(card.heroTone)}`} aria-hidden="true" />
                        <span className="font-semibold text-slate-700">{card.category}</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="tabular-nums">{card.reliability}% reliability</span>
                      </div>
                      <h3 className="text-[16px] font-semibold text-slate-900 leading-snug">
                        {card.title}
                      </h3>
                      <div className="text-[13px] text-slate-500 tabular-nums">
                        {card.stationId} &middot; Updated {card.updatedAt}
                      </div>
                      <div className="text-[13px] text-slate-500">
                        Role access: {accessLabel}
                      </div>
                    </div>

                    {/* Key Numeric Reading */}
                    <div className="lg:col-span-3 space-y-1">
                      <div className="text-[26px] font-bold tracking-tight text-slate-900 tabular-nums leading-tight">
                        {card.heroValue}
                      </div>
                      <div className={`text-[13px] font-semibold ${getHeroToneText(card.heroTone)}`}>
                        {card.heroStatus}
                      </div>
                    </div>

                    {/* Plain-English Finding + Inspect Link */}
                    <div className="lg:col-span-5 space-y-3">
                      <p className="text-[15px] font-normal text-slate-700 leading-relaxed">
                        {card.takeaway}
                      </p>
                      <button
                        type="button"
                        onClick={() => setInspectedEvidence({ streamKey: card.key, ...card, eventCode: activeDossier.code })}
                        className="text-[14px] font-semibold text-sky-700 hover:text-sky-900 hover:underline inline-flex items-center gap-1"
                      >
                        Inspect Full Record &rarr;
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: CAUSAL GRAPH (Full-Width SVG + Airy Hour-by-Hour Timeline) */}
        {/* ================================================================= */}
        {activeTab === "graph" && (
          <div className="pb-12">
            {/* Full-Width Causal Cascade Graph */}
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    Causal cascade graph
                  </h2>
                  <p className="text-[13px] font-normal text-slate-500 mt-1">
                    How the event unfolded from initial trigger to field response. Click any node to inspect its evidence.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[13px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-sky-600" />Trigger</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-600" />Hazard</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-orange-600" />Impact</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-600" />Response</span>
                </div>
              </div>

              {/* Generous Full-Width SVG Canvas */}
              <div className="rounded-xl bg-white border border-slate-200 p-7 overflow-x-auto">
                <svg viewBox="0 0 920 350" className="w-full h-auto min-w-[740px]" role="img" aria-label="Four-stage causal cascade graph">
                  <defs>
                    <marker id="mei-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#94A3B8" />
                    </marker>
                    <marker id="mei-arrow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7" />
                    </marker>
                  </defs>

                  {/* 4 Stage Columns */}
                  {knowledgeGraph.stages.map(st => (
                    <g key={st.id}>
                      <rect
                        x={st.x}
                        y="12"
                        width={st.w}
                        height="324"
                        rx="12"
                        fill={st.fill}
                        stroke={st.stroke}
                        strokeWidth="1"
                      />
                      <text
                        x={st.x + st.w / 2}
                        y="40"
                        textAnchor="middle"
                        fontSize="13"
                        fontWeight="600"
                        fontFamily="var(--font-sans)"
                        fill={st.textColor}
                      >
                        {st.label}
                      </text>
                    </g>
                  ))}

                  {/* Curved Directed Edges */}
                  {knowledgeGraph.edges.map((edge, idx) => {
                    const a = nodeById[edge.from];
                    const b = nodeById[edge.to];
                    if (!a || !b) return null;
                    const active = edge.from === selectedKgNode.id || edge.to === selectedKgNode.id;
                    return (
                      <path
                        key={idx}
                        d={computeEdgePath(a, b)}
                        fill="none"
                        stroke={active ? "#0284C7" : "#94A3B8"}
                        strokeWidth={active ? 2.4 : 1.5}
                        strokeOpacity={active ? 1 : 0.7}
                        markerEnd={active ? "url(#mei-arrow-active)" : "url(#mei-arrow)"}
                      />
                    );
                  })}

                  {/* Interactive Stage Nodes */}
                  {knowledgeGraph.nodes.map(node => {
                    const isSelected = node.id === selectedKgNode.id;
                    const isLinked = selectedKgNode.connections.includes(node.id);
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x}, ${node.y})`}
                        onClick={() => setSelectedKgNodeId(node.id)}
                        style={{ cursor: "pointer" }}
                      >
                        <rect
                          x="-86"
                          y="-34"
                          width="172"
                          height="68"
                          rx="10"
                          fill="#FFFFFF"
                          stroke={isSelected ? "#0284C7" : isLinked ? node.color : "#CBD5E1"}
                          strokeWidth={isSelected ? 2.6 : 1.4}
                        />
                        <rect x="-86" y="-34" width="5" height="68" rx="2.5" fill={node.color} />
                        <text x="-70" y="-10" fontSize="12" fontWeight="600" fontFamily="var(--font-sans)" fill="#64748B">
                          {node.stageTag}
                        </text>
                        <text x="74" y="-10" textAnchor="end" fontSize="12" fontWeight="600" fontFamily="var(--font-sans)" fill={node.color}>
                          {node.confidence}
                        </text>
                        <text x="-70" y="15" fontSize="14" fontWeight="700" fontFamily="var(--font-sans)" fill="#0F172A">
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Clean Borderless Selected Node Inspector Panel */}
              <div className="pt-6 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-2.5">
                  <div className="text-[13px] font-normal text-slate-500">
                    {selectedKgNode.stage} &middot; {selectedKgNode.confidence} confidence &middot; {formatLineageLabel(selectedKgNode.lineage)}
                  </div>
                  <h3 className="text-[16px] font-semibold text-slate-900">{selectedKgNode.label}</h3>
                  <p className="text-[15px] font-normal text-slate-700 leading-relaxed max-w-prose">
                    {selectedKgNode.plainEnglish}
                  </p>
                  <div className="text-[14px] font-semibold text-slate-900 tabular-nums pt-1">
                    {selectedKgNode.metrics}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-slate-900">Causal links</span>
                    <button
                      type="button"
                      onClick={() => handleJumpToProof(selectedKgNode.modality || "all")}
                      className="text-[13px] font-semibold text-sky-700 hover:underline"
                    >
                      View source evidence &rarr;
                    </button>
                  </div>
                  <div className="space-y-2">
                    {knowledgeGraph.edges
                      .filter(e => e.from === selectedKgNode.id || e.to === selectedKgNode.id)
                      .map((e, i) => (
                        <div key={i} className="text-[13px] text-slate-600 flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedKgNodeId(e.from)}
                            className="font-semibold text-slate-900 hover:text-sky-700 hover:underline"
                          >
                            {nodeById[e.from]?.label}
                          </button>
                          <span className="text-slate-400">&rarr; {e.relation} &rarr;</span>
                          <button
                            type="button"
                            onClick={() => setSelectedKgNodeId(e.to)}
                            className="font-semibold text-sky-700 hover:underline"
                          >
                            {nodeById[e.to]?.label}
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Airy Vertical Hour-by-Hour Timeline */}
            <section className="mt-10 pt-10 border-t border-slate-200 space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    Hour-by-hour timeline
                  </h2>
                  <p className="text-[13px] font-normal text-slate-500 mt-1">
                    Chronological progression from initial signal through verified response and 24-hour outlook.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Timeline window filters">
                  {["ALL", "T-24h", "T-6h", "T-0", "T+12h", "T+24h"].map(win => (
                    <button
                      key={win}
                      type="button"
                      onClick={() => setScrubberWindow(win)}
                      className={`px-3 py-1.5 rounded-full text-[13px] font-semibold tabular-nums transition-colors ${
                        scrubberWindow === win
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:text-slate-900 hover:bg-white"
                      }`}
                    >
                      {win === "ALL" ? "All" : win}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative pl-8 space-y-8 before:content-[''] before:absolute before:left-[6px] before:top-2 before:bottom-2 before:w-px before:bg-slate-300 max-w-3xl">
                {timelineItems.map(step => (
                  <div key={step.id} className="relative space-y-1.5">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[31px] top-1.5 w-3 h-3 rounded-full ring-4 ring-[#F4F6F9] ${step.dotCls}`}
                    />
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[13px] text-slate-500 tabular-nums">
                      <span className="font-semibold text-slate-900">{step.window}</span>
                      <span>{step.time}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{step.stageLabel}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{step.agency}</span>
                    </div>

                    <h3 className="text-[16px] font-semibold text-slate-900 leading-snug">
                      {step.title}
                    </h3>

                    <p className="text-[15px] font-normal text-slate-700 leading-relaxed">
                      {step.detail}
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-4 text-[13px]">
                      <span className="font-semibold text-slate-900 tabular-nums">{step.metricChip}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setInspectedEvidence({
                            title: step.title,
                            badge: step.lineage,
                            stationId: step.id,
                            primaryMetric: `${step.window} (${step.time}) — ${step.agency}`,
                            highlights: [step.detail, JSON.stringify(step.rawPayload, null, 2)],
                            confidence: "96%"
                          })
                        }
                        className="font-semibold text-sky-700 hover:underline"
                      >
                        Inspect payload &rarr;
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: SITREP EXPORT (Calm Editorial Briefing Document)           */}
        {/* ================================================================= */}
        {activeTab === "sitrep" && (
          <div className="max-w-3xl space-y-8 pb-12">
            {/* Clean Format & Export Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="flex items-center gap-1" role="group" aria-label="SITREP format">
                {[
                  { id: "preview", label: "Briefing" },
                  { id: "markdown", label: "Markdown" },
                  { id: "json", label: "JSON" }
                ].map(fmt => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setSitRepFormat(fmt.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors ${
                      sitRepFormat === fmt.id
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white"
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopySitRep}
                  className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[13px] font-semibold text-slate-900 transition-colors"
                >
                  {copiedSitRep ? "Copied ✓" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSitRep}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[13px] font-semibold transition-colors"
                >
                  Download ({sitRepFormat === "json" ? ".json" : ".md"})
                </button>
              </div>
            </div>

            {sitRepFormat === "preview" ? (
              <article className="space-y-10">
                {/* Editorial Document Header */}
                <header className="space-y-2 pb-6 border-b border-slate-200">
                  <div className="text-[13px] font-medium text-slate-500">
                    Uttarakhand State Emergency Operations Centre (USDMA / SEOC)
                  </div>
                  <h2 className="text-[24px] font-bold tracking-tight text-slate-900">
                    Situation Report &mdash; {activeDossier.code}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500 tabular-nums">
                    <span className={`font-semibold ${severityTone.text}`}>{activeDossier.severity}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>{activeDossier.district}</span>
                    <span aria-hidden="true">&middot;</span>
                    <span>Issued {activeDossier.fullTimestamp || activeDossier.timestamp}</span>
                  </div>
                </header>

                {/* Borderless Key Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-slate-200 sm:divide-x divide-slate-200 py-4 gap-y-4 sm:gap-y-0">
                  <div className="sm:pr-4">
                    <div className="text-[13px] text-slate-500">Affected area</div>
                    <div className="text-[16px] font-bold text-slate-900 tabular-nums mt-0.5">{activeDossier.affectedArea}</div>
                  </div>
                  <div className="sm:px-4">
                    <div className="text-[13px] text-slate-500">Human safety</div>
                    <div className="text-[16px] font-bold text-emerald-700 tabular-nums mt-0.5">{activeDossier.evacuatedStat}</div>
                  </div>
                  <div className="sm:px-4">
                    <div className="text-[13px] text-slate-500">Fusion confidence</div>
                    <div className="text-[16px] font-bold text-slate-900 tabular-nums mt-0.5">{Math.round(activeDossier.confidence * 100)}%</div>
                  </div>
                  <div className="sm:pl-4">
                    <div className="text-[13px] text-slate-500">Next-24h risk</div>
                    <div className={`text-[16px] font-bold tabular-nums mt-0.5 ${cascadeRiskTextCls}`}>{activeDossier.cascadeRiskPct}%</div>
                  </div>
                </div>

                {/* Assessment */}
                <section className="space-y-3">
                  <h3 className="text-[18px] font-semibold tracking-tight text-slate-900">1. Executive assessment</h3>
                  <p className="text-[15px] font-normal text-slate-800 leading-relaxed">{activeDossier.bluf}</p>
                  <p className="text-[15px] font-normal text-slate-600 leading-relaxed">{activeDossier.executiveSummary}</p>
                </section>

                {/* Corroborated Evidence Table */}
                <section className="space-y-3">
                  <h3 className="text-[18px] font-semibold tracking-tight text-slate-900">2. Corroborated evidence summary</h3>
                  <div className="overflow-x-auto border-y border-slate-200">
                    <table className="w-full text-left text-[14px] border-collapse">
                      <thead className="border-b border-slate-200 text-[13px] text-slate-500">
                        <tr>
                          <th className="py-3 pr-4 font-semibold">Modality</th>
                          <th className="py-3 px-4 font-semibold">Station / Scene</th>
                          <th className="py-3 px-4 font-semibold">Key finding</th>
                          <th className="py-3 pl-4 font-semibold text-right">Reliability</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(activeDossier.evidenceCards || []).map(ev => (
                          <tr key={ev.key}>
                            <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">{ev.category}</td>
                            <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">{ev.stationId}</td>
                            <td className="py-3 px-4 text-slate-700">{ev.heroValue} &mdash; {ev.heroStatus}</td>
                            <td className="py-3 pl-4 font-semibold text-emerald-700 tabular-nums text-right">{ev.reliability}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 24-48h Outlook */}
                <section className="space-y-3">
                  <h3 className="text-[18px] font-semibold tracking-tight text-slate-900">3. Next 24–48h priority watch</h3>
                  <ul className="space-y-2.5 text-[15px] font-normal text-slate-700 list-disc pl-5 leading-relaxed">
                    {(activeDossier.cascadeRisks || []).map((r, i) => (
                      <li key={i}>
                        <strong className="font-semibold text-slate-900">{r.label} ({r.prob}%):</strong> {r.consequence}
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Authorization Footer */}
                <footer className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-[13px] text-slate-500">
                  <span>
                    Authorized &amp; digitally signed: <strong className="font-semibold text-slate-900">A. Kanojia</strong> ({activeRole.displayTitle})
                  </span>
                  <span className="tabular-nums">Ref: SITREP-{activeDossier.code}</span>
                </footer>
              </article>
            ) : (
              <pre className="p-6 rounded-xl bg-white border border-slate-200 text-[13px] text-slate-800 overflow-x-auto max-h-[560px] whitespace-pre-wrap leading-relaxed">
                {activeSitRepText}
              </pre>
            )}
          </div>
        )}

        {/* Clean Slide-Over Evidence Inspector Drawer */}
        {inspectedEvidence && (
          <div
            className="fixed inset-0 z-[999] bg-slate-900/35 flex justify-end"
            onClick={() => setInspectedEvidence(null)}
          >
            <div
              className="bg-white w-full max-w-lg h-full overflow-y-auto p-8 shadow-2xl space-y-6"
              onClick={e => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="Evidence record inspector"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div className="space-y-1 min-w-0">
                  <div className="text-[13px] font-medium text-slate-500">
                    {formatLineageLabel(inspectedEvidence.badge || "OFFICIAL-GROUND-TRUTH")}
                  </div>
                  <h3 className="text-[18px] font-semibold tracking-tight text-slate-900 leading-snug">
                    {inspectedEvidence.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedEvidence(null)}
                  className="text-[13px] font-semibold text-slate-500 hover:text-slate-900 shrink-0 px-2 py-1"
                >
                  Close
                </button>
              </div>

              <dl className="divide-y divide-slate-200 border-b border-slate-200 text-[14px]">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Source ID</dt>
                  <dd className="font-semibold text-slate-900 tabular-nums text-right">{inspectedEvidence.stationId}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Primary reading</dt>
                  <dd className="font-semibold text-sky-700 text-right">{inspectedEvidence.primaryMetric}</dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-slate-500">Confidence</dt>
                  <dd className="font-semibold text-emerald-700 tabular-nums text-right">{inspectedEvidence.confidence}</dd>
                </div>
              </dl>

              {inspectedEvidence.takeaway && (
                <p className="text-[15px] font-normal text-slate-700 leading-relaxed">
                  {inspectedEvidence.takeaway}
                </p>
              )}

              <div className="space-y-3">
                <div className="text-[14px] font-semibold text-slate-900">Source log &amp; supporting observations</div>
                <div className="space-y-3">
                  {(inspectedEvidence.highlights || []).map((line, i) => (
                    line.trim().startsWith("{") ? (
                      <pre key={i} className="p-4 rounded-lg bg-slate-50 border border-slate-200 whitespace-pre-wrap leading-relaxed text-[13px] text-slate-800 overflow-x-auto">
                        {line}
                      </pre>
                    ) : (
                      <p key={i} className="text-[14px] text-slate-700 leading-relaxed pl-3 border-l-2 border-slate-200">
                        {line}
                      </p>
                    )
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FLOATING DRAGGABLE PICTURE-IN-PICTURE MINI-MAP (Auto-dissolves when main Event Spatial Footprint map is visible) */}
        {!isCitizenRole && (
          <div
            ref={pipBoxRef}
            onPointerDown={handlePipPointerDown}
            aria-label="Floating event map preview"
            aria-hidden={!showPipMap}
            style={pipPos ? { left: `${pipPos.x}px`, top: `${pipPos.y}px`, right: "auto", bottom: "auto", touchAction: "none" } : { touchAction: "none" }}
            className={`fixed ${pipPos ? "" : "bottom-5 right-5"} z-40 w-[268px] rounded-xl bg-white/95 backdrop-blur-sm border ${
              isDraggingPip ? "border-sky-400 shadow-2xl transition-none" : "border-slate-200/90 shadow-lg transition-all duration-300"
            } overflow-hidden select-none ${
              showPipMap
                ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                : "opacity-0 translate-y-3 scale-95 pointer-events-none"
            }`}
          >
            <div
              className="px-3 py-2 border-b border-slate-200/70 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing"
              title="Drag to move mini-map anywhere on screen"
            >
              <div className="flex items-center gap-2 min-w-0">
                <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" className="text-slate-400 shrink-0" aria-hidden="true">
                  <circle cx="2.5" cy="2.5" r="1.2" /><circle cx="7.5" cy="2.5" r="1.2" />
                  <circle cx="2.5" cy="7" r="1.2" /><circle cx="7.5" cy="7" r="1.2" />
                  <circle cx="2.5" cy="11.5" r="1.2" /><circle cx="7.5" cy="11.5" r="1.2" />
                </svg>
                <span className={`w-2 h-2 rounded-full shrink-0 ${severityTone.dot}`} aria-hidden="true" />
                <span className="text-[12px] font-semibold text-slate-900 truncate">
                  {activeDossier.district}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleScrollToMainMap}
                  className="text-[12px] font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Open map
                </button>
                <button
                  type="button"
                  onClick={() => setPipDismissed(true)}
                  aria-label="Hide floating map"
                  className="text-slate-400 hover:text-slate-700 text-[13px] font-semibold leading-none px-1 cursor-pointer"
                >
                  &times;
                </button>
              </div>
            </div>
            <div
              onClick={() => {
                if (!pipDragRef.current.moved) handleScrollToMainMap();
              }}
              className="relative h-[132px] w-full bg-slate-100 cursor-grab active:cursor-grabbing"
              title="Drag to move, or click to jump to full map"
            >
              <div ref={pipMapContainerRef} className="absolute inset-0 w-full h-full z-0 pointer-events-none" />
              <div className="absolute bottom-2 left-2 z-[400] bg-white/90 border border-slate-200/80 rounded-md px-2 py-0.5 text-[12px] font-medium text-slate-700 tabular-nums pointer-events-none">
                {activeDossier.affectedArea} &middot; {activeDossier.code}
              </div>
            </div>
          </div>
        )}

        {/* Tiny restore pill if user manually closed the PiP while map is still off-screen */}
        {!isCitizenRole && !isMainMapVisible && pipDismissed && (
          <button
            type="button"
            onClick={() => setPipDismissed(false)}
            className="fixed bottom-5 right-5 z-40 px-3.5 py-2 rounded-full bg-white/95 border border-slate-200 shadow-md text-[12px] font-semibold text-slate-800 hover:text-sky-700 transition-colors"
          >
            Show mini map
          </button>
        )}
      </div>
    );
  };

  window.DisasterViews = window.DisasterViews || {};
  window.DisasterViews.MultimodalEventView = MultimodalEventView;
  window.MultimodalEventView = MultimodalEventView;
})();
