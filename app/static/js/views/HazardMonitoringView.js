// Disaster Intelligence Multimodal Platform — Screen HM-01: Hazard Monitoring
// Clean, Airy, Scrollable Editorial Interface:
// - Calm Page Header + Editorial Alert Summary Strip + Borderless 4-Metric Stat Strip
// - Minimal Underline Tabs (Map & Hydrograph | Alerts & Risk | Thresholds & Actions) + Collapsible Filters
// - Full-Width Catchment Map -> Spacious Station Deep-Dive (Flood-Mark Bar + Hydrograph) -> Collapsible 7-Station Table
// - Full RBAC support for all 6 roles (Zero-Node React 18 + Babel Standalone IIFE)

(function() {
  const React = window.React;
  const { useState, useEffect, useRef, useMemo } = React;

  const SRS_ROLES = [
    {
      roleId: "analyst",
      roleTitle: "Hazard Analyst",
      authorityLevel: "Level 4",
      readOnly: false,
      guidance: "Calibrate rainfall triggers and river gauge offsets, and sign off flash-flood escalations for SEOC."
    },
    {
      roleId: "authority",
      roleTitle: "Disaster Management Authority",
      authorityLevel: "Level 5",
      readOnly: false,
      guidance: "Authorize basin-wide Red Alerts, mandatory floodplain evacuations, and bilingual CAP citizen broadcasts."
    },
    {
      roleId: "response",
      roleTitle: "Emergency Response Team",
      authorityLevel: "Level 4",
      readOnly: false,
      guidance: "Stage SDRF flood rescue boats, dispatch BRO excavators to landslide corridors, and cordon low bridges."
    },
    {
      roleId: "researcher",
      roleTitle: "Disaster Researcher",
      authorityLevel: "Level 3",
      readOnly: true,
      guidance: "Inspect model accuracy, compare satellite vs. ground rainfall bias, and export calibrated hydrographs."
    },
    {
      roleId: "data-admin",
      roleTitle: "Data Administrator",
      authorityLevel: "Level 5",
      readOnly: false,
      guidance: "Monitor sensor network uptime, quarantine drifting gauges, and maintain telemetry ingestion workers."
    },
    {
      roleId: "citizen",
      roleTitle: "Common Citizen",
      authorityLevel: "Public",
      readOnly: true,
      guidance: "Verified river safety alerts, live highway status, and 24x7 Uttarakhand emergency helplines."
    }
  ];

  const ROLE_ID_LOOKUP = {
    "analyst": "analyst", "Hazard Analysts": "analyst", "Hazard Analyst": "analyst",
    "authority": "authority", "Disaster Management Authorities": "authority", "Disaster Management Authority": "authority",
    "response": "response", "Emergency Response Teams": "response", "Emergency Response Team": "response",
    "researcher": "researcher", "Researchers": "researcher", "Disaster Researcher": "researcher",
    "data-admin": "data-admin", "Data Administrators": "data-admin", "Data Administrator": "data-admin",
    "citizen": "citizen", "Common Citizens": "citizen", "Common Citizen": "citizen"
  };

  const normalizeRoleId = (val) => ROLE_ID_LOOKUP[val] || "analyst";

  const LINEAGE_LABELS = {
    "LIVE-SENSOR": "Live Sensor",
    "HISTORICAL": "Historical",
    "FORECAST": "Forecast",
    "AI-ESTIMATED": "AI Estimate",
    "REMOTE-SENSED": "Satellite",
    "SIMULATED": "Simulated"
  };

  const TELEMETRY_STATIONS = [
    {
      stationId: "UK-RUD-04",
      shortName: "Basukedar",
      name: "Basukedar / Kedarnath AWS-CWC",
      riverName: "Mandakini River",
      district: "Rudraprayag",
      catchment: "Mandakini",
      hazardType: "Cloudburst",
      source: "IMD AWS",
      lat: 30.4392,
      lon: 79.0563,
      status: "Danger Breach",
      pinColor: "red",
      rainfall1h: 82.4,
      rainfall24h: 214.6,
      waterLevelM: 628.2,
      warningLevelM: 625.0,
      dangerLevelM: 626.0,
      dischargeCumecs: 1840,
      trendDelta: "+1.85m / 3h",
      downstreamLead: "Flash-flood crest moving toward Agastyamuni & Rudraprayag (~75 mins).",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-FLD",
      lastUpdated: "2m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [18.2, 26.5, 42.0, 68.4, 82.4, 64.0, 48.5, 36.2],
      hourlyStage: [623.8, 624.3, 625.1, 626.4, 627.6, 628.2, 627.9, 627.4]
    },
    {
      stationId: "UK-CHM-02",
      shortName: "Joshimath",
      name: "Joshimath / Vishnuprayag Barrage Gauge",
      riverName: "Alaknanda River",
      district: "Chamoli",
      catchment: "Alaknanda",
      hazardType: "Flash Flood",
      source: "CWC Telemetry",
      lat: 30.5565,
      lon: 79.5660,
      status: "Danger Breach",
      pinColor: "red",
      rainfall1h: 68.5,
      rainfall24h: 178.2,
      waterLevelM: 1384.6,
      warningLevelM: 1382.0,
      dangerLevelM: 1383.5,
      dischargeCumecs: 2190,
      trendDelta: "+1.42m / 3h",
      downstreamLead: "Fast current eroding riverbanks along NH-58 near Lambagarh.",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-LSD",
      lastUpdated: "1m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [14.0, 22.8, 39.5, 58.0, 68.5, 52.4, 41.0, 29.5],
      hourlyStage: [1381.1, 1381.6, 1382.3, 1383.2, 1384.1, 1384.6, 1384.4, 1384.0]
    },
    {
      stationId: "UK-TEH-07",
      shortName: "Devprayag",
      name: "Devprayag Sangam CWC Master Gauge",
      riverName: "Alaknanda–Bhagirathi Sangam",
      district: "Tehri Garhwal",
      catchment: "Alaknanda",
      hazardType: "Riverine Flood",
      source: "CWC Telemetry",
      lat: 30.1469,
      lon: 78.5992,
      status: "Danger Breach",
      pinColor: "red",
      rainfall1h: 54.8,
      rainfall24h: 146.0,
      waterLevelM: 463.9,
      warningLevelM: 462.0,
      dangerLevelM: 463.0,
      dischargeCumecs: 3420,
      trendDelta: "+1.15m / 3h",
      downstreamLead: "Combined river inflow surging downstream toward Rishikesh & Haridwar.",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-FLD",
      lastUpdated: "3m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [12.5, 19.0, 31.2, 44.6, 54.8, 49.2, 38.0, 27.4],
      hourlyStage: [460.8, 461.4, 462.1, 462.8, 463.4, 463.9, 463.8, 463.5]
    },
    {
      stationId: "UK-UTK-01",
      shortName: "Bhatwari",
      name: "Bhatwari / Uttarkashi Gorge Sensor",
      riverName: "Bhagirathi River",
      district: "Uttarkashi",
      catchment: "Bhagirathi",
      hazardType: "Landslide",
      source: "MOSDAC INSAT-3D",
      lat: 30.8081,
      lon: 78.6186,
      status: "Watch",
      pinColor: "amber",
      rainfall1h: 52.0,
      rainfall24h: 132.4,
      waterLevelM: 1121.8,
      warningLevelM: 1121.0,
      dangerLevelM: 1122.5,
      dischargeCumecs: 1190,
      trendDelta: "+0.65m / 3h",
      downstreamLead: "Saturated hillslopes showing early movement along Gangotri Highway (NH-34).",
      lineage: "FORECAST",
      eventId: "EV-2026-0814-LSD",
      lastUpdated: "4m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [10.0, 18.4, 29.0, 41.2, 52.0, 44.8, 33.0, 24.0],
      hourlyStage: [1119.9, 1120.3, 1120.8, 1121.2, 1121.6, 1121.8, 1121.7, 1121.4]
    },
    {
      stationId: "UK-PIT-03",
      shortName: "Dharchula",
      name: "Dharchula / Jauljibi Border Gauge",
      riverName: "Kali River",
      district: "Pithoragarh",
      catchment: "Kali / Sharda",
      hazardType: "Flash Flood",
      source: "GPM / ERA5",
      lat: 29.8475,
      lon: 80.5453,
      status: "Watch",
      pinColor: "amber",
      rainfall1h: 49.6,
      rainfall24h: 124.8,
      waterLevelM: 890.4,
      warningLevelM: 889.8,
      dangerLevelM: 891.5,
      dischargeCumecs: 1510,
      trendDelta: "+0.54m / 3h",
      downstreamLead: "Forecast projects +1.1m additional rise along Dharchula–Jauljibi over 4 hours.",
      lineage: "AI-ESTIMATED",
      eventId: "EV-2026-0814-FLD",
      lastUpdated: "5m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [9.5, 16.0, 27.4, 38.2, 49.6, 42.0, 31.5, 22.8],
      hourlyStage: [888.9, 889.2, 889.6, 890.0, 890.3, 890.4, 890.2, 889.9]
    },
    {
      stationId: "UK-HRD-09",
      shortName: "Haridwar",
      name: "Haridwar Bhimgoda Barrage Telemetry",
      riverName: "Ganga (Bhimgoda Barrage)",
      district: "Haridwar",
      catchment: "Alaknanda",
      hazardType: "Riverine Flood",
      source: "CWC Telemetry",
      lat: 29.9560,
      lon: 78.1790,
      status: "Normal",
      pinColor: "green",
      rainfall1h: 24.8,
      rainfall24h: 68.0,
      waterLevelM: 292.7,
      warningLevelM: 293.0,
      dangerLevelM: 294.0,
      dischargeCumecs: 2890,
      trendDelta: "+0.22m / 3h",
      downstreamLead: "Currently below warning mark; barrage gates monitoring upstream Devprayag surge.",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-FLD",
      lastUpdated: "2m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [6.0, 9.2, 14.5, 19.8, 24.8, 21.0, 16.4, 12.0],
      hourlyStage: [291.8, 292.0, 292.2, 292.4, 292.6, 292.7, 292.7, 292.6]
    },
    {
      stationId: "UK-DDN-05",
      shortName: "Dakpathar",
      name: "Dakpathar / Barkot Yamuna Basin AWS",
      riverName: "Upper Yamuna River",
      district: "Dehradun / Uttarkashi",
      catchment: "Yamuna",
      hazardType: "Landslide",
      source: "Bhoonidhi SAR",
      lat: 30.5112,
      lon: 77.7950,
      status: "Normal",
      pinColor: "green",
      rainfall1h: 19.4,
      rainfall24h: 54.2,
      waterLevelM: 454.2,
      warningLevelM: 455.0,
      dangerLevelM: 456.0,
      dischargeCumecs: 640,
      trendDelta: "+0.10m / 3h",
      downstreamLead: "Water levels safely below warning mark with light steady rain.",
      lineage: "HISTORICAL",
      eventId: "EV-2026-0814-LSD",
      lastUpdated: "6m ago",
      hourlyLabels: ["18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
      hourlyRain: [4.2, 7.0, 11.4, 15.8, 19.4, 16.2, 12.5, 9.0],
      hourlyStage: [453.6, 453.7, 453.9, 454.0, 454.1, 454.2, 454.1, 454.0]
    }
  ];

  const CATCHMENT_POLYGONS = [
    {
      id: "Mandakini",
      name: "Mandakini Catchment (Rudraprayag)",
      status: "Critical Alert",
      color: "#DC2626",
      fillOpacity: 0.14,
      coords: [[30.78, 78.90], [30.80, 79.22], [30.35, 79.20], [30.26, 78.92]]
    },
    {
      id: "Alaknanda",
      name: "Alaknanda Basin (Chamoli / Devprayag)",
      status: "Danger Breach",
      color: "#EA580C",
      fillOpacity: 0.12,
      coords: [[30.76, 79.24], [30.82, 79.85], [30.18, 79.48], [30.10, 78.55], [30.32, 78.88]]
    },
    {
      id: "Bhagirathi",
      name: "Bhagirathi Basin (Uttarkashi / Tehri)",
      status: "Orange Watch",
      color: "#D97706",
      fillOpacity: 0.10,
      coords: [[31.05, 78.35], [31.08, 79.05], [30.42, 78.88], [30.30, 78.32]]
    },
    {
      id: "Kali / Sharda",
      name: "Kali / Sharda Basin (Pithoragarh)",
      status: "Orange Watch",
      color: "#D97706",
      fillOpacity: 0.10,
      coords: [[30.30, 80.05], [30.35, 80.75], [29.45, 80.45], [29.50, 79.90]]
    },
    {
      id: "Yamuna",
      name: "Upper Yamuna Catchment (Barkot)",
      status: "Normal",
      color: "#059669",
      fillOpacity: 0.08,
      coords: [[31.02, 77.75], [31.00, 78.32], [30.42, 78.28], [30.40, 77.70]]
    }
  ];

  const DEFAULT_ANOMALIES = [
    {
      id: "ANOM-HM-01",
      stationId: "UK-RUD-04",
      stationName: "Basukedar / Kedarnath AWS",
      catchment: "Mandakini",
      hazardType: "Cloudburst",
      source: "IMD AWS",
      title: "Extreme cloudburst and river danger breach at Basukedar",
      metricReading: "82.4 mm/hr · +2.2m above danger",
      severity: "Critical",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-FLD",
      timestamp: "23:32 IST",
      whatHappening: "Cloudburst rainfall (82.4 mm/hr) has pushed the Mandakini River 2.2m above its Danger Mark (628.2m vs. 626.0m).",
      whereImpact: "Basukedar to Agastyamuni & Rudraprayag riverfront · ~75 min flood crest arrival.",
      recommendedAction: "Evacuate low-lying riverbanks immediately, keep NH-107 closed near Sonprayag, and alert downstream ghats.",
      impactSummary: "Flash-flood wave moving toward Agastyamuni and Rudraprayag within 75 minutes."
    },
    {
      id: "ANOM-HM-02",
      stationId: "UK-CHM-02",
      stationName: "Joshimath / Vishnuprayag CWC",
      catchment: "Alaknanda",
      hazardType: "Flash Flood",
      source: "CWC Telemetry",
      title: "Alaknanda River above danger mark at Joshimath",
      metricReading: "1,384.6m (+1.1m) · 2,190 m³/s",
      severity: "Critical",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-LSD",
      timestamp: "23:28 IST",
      whatHappening: "Heavy runoff (68.5 mm/hr) drove river discharge to 2,190 m³/s, breaching Danger Mark by 1.1m.",
      whereImpact: "Vishnuprayag–Lambagarh stretch of NH-58 (Badrinath Highway) in Chamoli district.",
      recommendedAction: "Halt traffic near Lambagarh slide zone and pre-position BRO excavators for rapid debris clearance.",
      impactSummary: "Toe erosion along NH-58 near Lambagarh with elevated debris slide risk."
    },
    {
      id: "ANOM-HM-03",
      stationId: "UK-TEH-07",
      stationName: "Devprayag Sangam Master Gauge",
      catchment: "Alaknanda",
      hazardType: "Riverine Flood",
      source: "CWC Telemetry",
      title: "Confluence surge above danger mark at Devprayag",
      metricReading: "463.9m (+0.9m) · 3,420 m³/s",
      severity: "High",
      lineage: "LIVE-SENSOR",
      eventId: "EV-2026-0814-FLD",
      timestamp: "23:20 IST",
      whatHappening: "Combined Alaknanda and Bhagirathi flows surged to 3,420 m³/s, crossing the 463.0m Danger Mark.",
      whereImpact: "Devprayag ghats and downstream Rishikesh & Haridwar barrage reaches (2–4 hr wave).",
      recommendedAction: "Clear riverside bathing ghats and coordinate controlled gate operations at Bhimgoda Barrage.",
      impactSummary: "Combined inflow surging downstream; Rishikesh and Haridwar barrages on high alert."
    },
    {
      id: "ANOM-HM-04",
      stationId: "UK-UTK-01",
      stationName: "Bhatwari / Uttarkashi Gorge",
      catchment: "Bhagirathi",
      hazardType: "Landslide",
      source: "Bhoonidhi SAR",
      title: "Hillslope saturation and ground creep near Bhatwari",
      metricReading: "52.0 mm/hr · 18mm slope shift",
      severity: "High",
      lineage: "AI-ESTIMATED",
      eventId: "EV-2026-0814-LSD",
      timestamp: "23:12 IST",
      whatHappening: "Satellite radar detected 18mm hillside movement after 132mm of rain soaked fractured rock slopes.",
      whereImpact: "Gangotri Highway (NH-34) gorge corridor near Bhatwari, Uttarkashi.",
      recommendedAction: "Issue daytime-only travel caution on NH-34 and station road-clearance teams at Bhatwari.",
      impactSummary: "Sentinel-1 pass detects 18mm slope creep along Gangotri highway (NH-34)."
    },
    {
      id: "ANOM-HM-05",
      stationId: "UK-PIT-03",
      stationName: "Dharchula / Kali River Gauge",
      catchment: "Kali / Sharda",
      hazardType: "Flash Flood",
      source: "GPM / ERA5",
      title: "Kali River above warning mark at Dharchula",
      metricReading: "49.6 mm/hr · +0.6m over warning",
      severity: "Moderate",
      lineage: "FORECAST",
      eventId: "EV-2026-0814-FLD",
      timestamp: "22:55 IST",
      whatHappening: "Steady rain pushed the Kali River 0.6m above its Warning Mark; forecast shows +1.1m rise over 4h.",
      whereImpact: "Dharchula and Jauljibi border settlements along the Kali riverfront.",
      recommendedAction: "Keep riverside settlements on alert and monitor hourly gauge updates for Danger Mark approach.",
      impactSummary: "Nowcast projects +1.1m additional river rise over the next 4 hours."
    }
  ];

  const PREDICTIVE_GAUGES = [
    {
      id: "flash-flood-prob",
      label: "Flash flood likelihood",
      catchmentFocus: "Mandakini & Alaknanda valleys",
      timeframe: "Next 90 mins",
      score: 89,
      level: "Critical",
      tone: "crit",
      barColor: "#DC2626",
      lineage: "AI-ESTIMATED",
      plainTrigger: "Driven by 82.4 mm/hr cloudburst rain plus 3 gauges already 0.9m to 2.2m above Danger Mark.",
      watchAreas: "Tilwara, Agastyamuni, Srinagar, and Devprayag riverfronts."
    },
    {
      id: "slope-saturation",
      label: "Landslide & debris risk",
      catchmentFocus: "NH-107, NH-58 & NH-34 corridors",
      timeframe: "Next 3 hours",
      score: 78,
      level: "High",
      tone: "high",
      barColor: "#EA580C",
      lineage: "AI-ESTIMATED",
      plainTrigger: "Over 180mm of 24-hour rainfall has saturated steep highway cut-slopes, with satellite-detected creep.",
      watchAreas: "Sonprayag (NH-107), Lambagarh (NH-58), and Bhatwari (NH-34)."
    },
    {
      id: "glof-risk",
      label: "Glacial lake outburst risk",
      catchmentFocus: "Upper Mandakini & Vasudhara",
      timeframe: "Next 6 hours",
      score: 42,
      level: "Moderate",
      tone: "warn",
      barColor: "#D97706",
      lineage: "FORECAST",
      plainTrigger: "Warm high-altitude rain increases snowmelt inflow, while moraine lake walls remain structurally stable.",
      watchAreas: "Upper Kedarnath valley and high-altitude glacier streams."
    }
  ];

  const getSeverityDot = (s) => {
    const k = String(s).toLowerCase();
    if (k === "critical") return { dot: "bg-red-600", text: "text-red-700" };
    if (k === "high") return { dot: "bg-orange-600", text: "text-orange-700" };
    if (k === "moderate") return { dot: "bg-amber-600", text: "text-amber-800" };
    return { dot: "bg-emerald-600", text: "text-emerald-700" };
  };

  const getStageDeltaInfo = (station, offsetM = 0) => {
    const effectiveStage = Number((station.waterLevelM + offsetM).toFixed(2));
    const diffDanger = Number((effectiveStage - station.dangerLevelM).toFixed(1));
    const diffWarn = Number((effectiveStage - station.warningLevelM).toFixed(1));

    if (effectiveStage >= station.dangerLevelM) {
      return {
        effectiveStage,
        tier: "danger",
        shortDelta: `+${Math.abs(diffDanger).toFixed(1)}m danger`,
        headline: `${Math.abs(diffDanger).toFixed(1)}m above Danger Mark`,
        textClass: "text-red-700",
        dotClass: "bg-red-600"
      };
    }
    if (effectiveStage >= station.warningLevelM) {
      const belowDanger = Number((station.dangerLevelM - effectiveStage).toFixed(1));
      return {
        effectiveStage,
        tier: "watch",
        shortDelta: `+${Math.abs(diffWarn).toFixed(1)}m watch`,
        headline: `${Math.abs(diffWarn).toFixed(1)}m above Warning (${belowDanger.toFixed(1)}m to Danger)`,
        textClass: "text-amber-800",
        dotClass: "bg-amber-600"
      };
    }
    const belowWarn = Number((station.warningLevelM - effectiveStage).toFixed(1));
    return {
      effectiveStage,
      tier: "normal",
      shortDelta: `${belowWarn.toFixed(1)}m safe`,
      headline: `${belowWarn.toFixed(1)}m below Warning Mark`,
      textClass: "text-emerald-700",
      dotClass: "bg-emerald-600"
    };
  };

  const getRainDescriptor = (mmHr, dangerMark) => {
    if (mmHr >= dangerMark) return "Cloudburst";
    if (mmHr >= 45) return "Very heavy";
    if (mmHr >= 20) return "Moderate";
    return "Light";
  };

  const HazardMonitoringView = ({
    onNavigate,
    drillContext,
    activeRoleId = "analyst",
    selectedRegion = "",
    globalSearch = ""
  }) => {
    const activeRole = normalizeRoleId(activeRoleId);
    const currentRoleObj = useMemo(
      () => SRS_ROLES.find(r => r.roleId === activeRole) || SRS_ROLES[0],
      [activeRole]
    );

    // Primary underline navigation tabs
    const [activeTab, setActiveTab] = useState("map");

    // Collapsible UI states (clean defaults)
    const [showFilters, setShowFilters] = useState(false);
    const [showAllStations, setShowAllStations] = useState(false);
    const [expandedAlertId, setExpandedAlertId] = useState(null);

    // Filters
    const [catchmentFilter, setCatchmentFilter] = useState("All Catchments");
    const [hazardFilter, setHazardFilter] = useState("All Hazards");
    const [timeRange, setTimeRange] = useState("Last 24h");
    const [sourceFilter, setSourceFilter] = useState("All Sources");

    // Map & station selection
    const [selectedStationId, setSelectedStationId] = useState("UK-RUD-04");
    const [basemapStyle, setBasemapStyle] = useState("terrain");
    const [showCatchmentPolygons, setShowCatchmentPolygons] = useState(true);
    const [showIsohyetOverlay, setShowIsohyetOverlay] = useState(false);

    // Role control states
    const [rainfallDangerThreshold, setRainfallDangerThreshold] = useState(65);
    const [sensorCalibrationOffsetM, setSensorCalibrationOffsetM] = useState(0.0);
    const [quarantinedSensors, setQuarantinedSensors] = useState([]);
    const [workerLatencyMs, setWorkerLatencyMs] = useState(240);
    const [packetDropRate, setPacketDropRate] = useState("0.04%");
    const [activeBiasComparison, setActiveBiasComparison] = useState("IMD_VS_GPM");
    const [exportedDatasetFormat, setExportedDatasetFormat] = useState(null);
    const [catchmentRedAlertDeclared, setCatchmentRedAlertDeclared] = useState(false);
    const [evacuationOrdered, setEvacuationOrdered] = useState(false);
    const [capBroadcastApproved, setCapBroadcastApproved] = useState(false);
    const [sdrfBoatsStaged, setSdrfBoatsStaged] = useState(false);
    const [broExcavatorsDispatched, setBroExcavatorsDispatched] = useState(false);
    const [bridgeCordonConfirmed, setBridgeCordonConfirmed] = useState(false);
    const [flashFloodSignedOff, setFlashFloodSignedOff] = useState(false);
    const [actionFeedbackBanner, setActionFeedbackBanner] = useState(null);
    const [actionFeedbackTick, setActionFeedbackTick] = useState(0);
    const [decisionExecutionLog, setDecisionExecutionLog] = useState([
      {
        id: "DEC-HM-INIT-01",
        timestamp: "23:34 IST",
        officer: "Hazard Analyst",
        actionTitle: "Validated extreme cloudburst crossing (82.4 mm/hr at UK-RUD-04)",
        target: "Mandakini Basin · UK-RUD-04",
        status: "Verified"
      },
      {
        id: "DEC-HM-INIT-02",
        timestamp: "23:36 IST",
        officer: "Disaster Management Authority",
        actionTitle: "Placed Rudraprayag & Chamoli downstream tehsils on standby",
        target: "Mandakini & Alaknanda",
        status: "Signed off"
      }
    ]);

    // Live telemetry summary
    const [liveEventsCount, setLiveEventsCount] = useState(34);
    const [liveModalityCount, setLiveModalityCount] = useState(142);
    const [lastSyncTime, setLastSyncTime] = useState("23:38 IST");
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Refs for Leaflet Map, Chart.js Canvas & Station Deep-Dive scroll target
    const mapContainerRef = useRef(null);
    const mapInstanceRef = useRef(null);
    const tileLayerRef = useRef(null);
    const polygonsLayerRef = useRef(null);
    const stationsLayerRef = useRef(null);
    const hydroChartCanvasRef = useRef(null);
    const hydroChartInstanceRef = useRef(null);
    const stationDetailRef = useRef(null);
    const actionBannerRef = useRef(null);

    // Smoothly scroll to the green action confirmation banner whenever a tool/action executes
    useEffect(() => {
      if (!actionFeedbackBanner || actionFeedbackTick === 0) return;
      const t = setTimeout(() => {
        if (actionBannerRef.current && actionBannerRef.current.scrollIntoView) {
          actionBannerRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 60);
      return () => clearTimeout(t);
    }, [actionFeedbackTick]);

    // Apply drillContext if navigated from another screen
    useEffect(() => {
      if (drillContext && drillContext.sensorId) {
        const found = TELEMETRY_STATIONS.find(s => s.stationId === drillContext.sensorId);
        if (found) setSelectedStationId(found.stationId);
      }
      if (drillContext && drillContext.catchment) {
        setCatchmentFilter(drillContext.catchment);
      }
    }, [drillContext]);

    const fetchLiveTelemetry = async () => {
      setIsRefreshing(true);
      try {
        const [evRes, modRes] = await Promise.all([
          fetch("/api/v1/events?limit=25").then(r => (r.ok ? r.json() : null)).catch(() => null),
          fetch("/api/v1/modalities/events?limit=25").then(r => (r.ok ? r.json() : null)).catch(() => null)
        ]);
        if (evRes) {
          const evArr = Array.isArray(evRes) ? evRes : (evRes.events || []);
          if (evArr.length > 0) setLiveEventsCount(evArr.length);
        }
        if (modRes) {
          const modArr = Array.isArray(modRes) ? modRes : (modRes.modality_events || modRes.events || []);
          if (modRes.kpis && modRes.kpis.total) {
            setLiveModalityCount(modRes.kpis.total);
          } else if (modArr.length > 0) {
            setLiveModalityCount(Math.max(142, modArr.length));
          }
        }
        const now = new Date();
        setLastSyncTime(
          `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} IST`
        );
      } catch (err) {
        console.warn("Using deterministic Uttarakhand telemetry fallback:", err);
      } finally {
        setIsRefreshing(false);
      }
    };

    useEffect(() => {
      fetchLiveTelemetry();
    }, [timeRange]);

    // Filter stations & anomalies
    const searchQuery = String(globalSearch || "").trim().toLowerCase();
    const regionQuery = String(selectedRegion || "").trim().toLowerCase();

    const filteredStations = useMemo(() => {
      return TELEMETRY_STATIONS.filter(st => {
        if (catchmentFilter !== "All Catchments" && st.catchment !== catchmentFilter) return false;
        if (hazardFilter !== "All Hazards" && st.hazardType !== hazardFilter) return false;
        if (sourceFilter !== "All Sources" && st.source !== sourceFilter) return false;
        if (regionQuery && regionQuery !== "all" && regionQuery !== "uttarakhand") {
          const hay = `${st.district} ${st.catchment} ${st.name}`.toLowerCase();
          if (!hay.includes(regionQuery)) return false;
        }
        if (searchQuery) {
          const hay = `${st.stationId} ${st.name} ${st.district} ${st.catchment} ${st.hazardType}`.toLowerCase();
          if (!hay.includes(searchQuery)) return false;
        }
        return true;
      });
    }, [catchmentFilter, hazardFilter, sourceFilter, regionQuery, searchQuery]);

    const activeStation = useMemo(() => {
      const fromFiltered = filteredStations.find(s => s.stationId === selectedStationId);
      if (fromFiltered) return fromFiltered;
      if (filteredStations.length > 0) return filteredStations[0];
      return TELEMETRY_STATIONS[0];
    }, [filteredStations, selectedStationId]);

    const filteredAnomalies = useMemo(() => {
      return DEFAULT_ANOMALIES.filter(anom => {
        if (catchmentFilter !== "All Catchments" && anom.catchment !== catchmentFilter) return false;
        if (hazardFilter !== "All Hazards" && anom.hazardType !== hazardFilter) return false;
        if (sourceFilter !== "All Sources" && anom.source !== sourceFilter) return false;
        if (searchQuery) {
          const hay = `${anom.stationId} ${anom.stationName} ${anom.catchment} ${anom.title}`.toLowerCase();
          if (!hay.includes(searchQuery)) return false;
        }
        return true;
      });
    }, [catchmentFilter, hazardFilter, sourceFilter, searchQuery]);

    // Dynamic Situation Summary derived from current view & filters
    const situationSummary = useMemo(() => {
      const pool = filteredStations.length > 0 ? filteredStations : TELEMETRY_STATIONS;
      const dangerStations = pool.filter(s => s.waterLevelM >= s.dangerLevelM);
      const watchStations = pool.filter(s => s.waterLevelM >= s.warningLevelM && s.waterLevelM < s.dangerLevelM);

      const worstStation = [...pool].sort((a, b) => {
        const aBreach = a.waterLevelM - a.dangerLevelM;
        const bBreach = b.waterLevelM - b.dangerLevelM;
        if (bBreach !== aBreach) return bBreach - aBreach;
        return b.rainfall1h - a.rainfall1h;
      })[0];

      const peakRainStation = [...pool].sort((a, b) => b.rainfall1h - a.rainfall1h)[0];
      const affectedBasins = Array.from(
        new Set(pool.filter(s => s.pinColor !== "green").map(s => s.catchment))
      );

      if (dangerStations.length > 0) {
        const breachM = (worstStation.waterLevelM - worstStation.dangerLevelM).toFixed(1);
        const otherDanger = dangerStations.filter(s => s.stationId !== worstStation.stationId);
        const secondaryText = otherDanger.length > 0
          ? `${worstStation.downstreamLead} Also above danger: ${otherDanger.map(s => `${s.shortName} (+${(s.waterLevelM - s.dangerLevelM).toFixed(1)}m)`).join(", ")}.`
          : worstStation.downstreamLead;

        return {
          level: "critical",
          statusText: `Red Alert · ${dangerStations.length} ${dangerStations.length === 1 ? "river" : "rivers"} above danger`,
          headline: `${worstStation.riverName} at ${worstStation.shortName} is +${breachM}m above Danger Mark (${worstStation.rainfall1h} mm/hr ${getRainDescriptor(worstStation.rainfall1h, rainfallDangerThreshold).toLowerCase()})`,
          detail: secondaryText,
          affectedBasins,
          worstStation,
          peakRainStation,
          dangerCount: dangerStations.length,
          watchCount: watchStations.length,
          totalCount: pool.length
        };
      }

      if (watchStations.length > 0) {
        const aboveWarnM = (worstStation.waterLevelM - worstStation.warningLevelM).toFixed(1);
        return {
          level: "watch",
          statusText: `Orange Watch · ${watchStations.length} ${watchStations.length === 1 ? "gauge" : "gauges"} above warning`,
          headline: `${worstStation.riverName} at ${worstStation.shortName} is +${aboveWarnM}m above Warning Mark (${worstStation.rainfall1h} mm/hr rain)`,
          detail: worstStation.downstreamLead,
          affectedBasins,
          worstStation,
          peakRainStation,
          dangerCount: 0,
          watchCount: watchStations.length,
          totalCount: pool.length
        };
      }

      const marginM = (worstStation.dangerLevelM - worstStation.waterLevelM).toFixed(1);
      return {
        level: "normal",
        statusText: "Normal · All shown gauges within safe limits",
        headline: `${worstStation.riverName} at ${worstStation.shortName} is ${marginM}m below Danger Mark`,
        detail: worstStation.downstreamLead,
        affectedBasins: [],
        worstStation,
        peakRainStation,
        dangerCount: 0,
        watchCount: 0,
        totalCount: pool.length
      };
    }, [filteredStations, rainfallDangerThreshold]);

    const activeFilterCount = [
      catchmentFilter !== "All Catchments",
      hazardFilter !== "All Hazards",
      sourceFilter !== "All Sources",
      timeRange !== "Last 24h"
    ].filter(Boolean).length;

    const hasActiveFilters = activeFilterCount > 0;

    const selectStationAndFocus = (station, switchToMap = false, scrollToDetail = false) => {
      if (!station) return;
      setSelectedStationId(station.stationId);
      if (switchToMap) setActiveTab("map");
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([station.lat, station.lon], 10);
      }
      if (scrollToDetail) {
        setTimeout(() => {
          if (stationDetailRef.current && stationDetailRef.current.scrollIntoView) {
            stationDetailRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }, 80);
      }
    };

    const handleResetFilters = () => {
      setCatchmentFilter("All Catchments");
      setHazardFilter("All Hazards");
      setTimeRange("Last 24h");
      setSourceFilter("All Sources");
      setSelectedStationId("UK-RUD-04");
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([30.38, 79.12], 8);
      }
    };

    const handleExecuteRoleDecision = (actionTitle, target, customExtraFn) => {
      const now = new Date();
      const ts = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} IST`;
      const signedBy = currentRoleObj.roleTitle;
      const newEntry = {
        id: `DEC-HM-${Date.now()}`,
        timestamp: ts,
        officer: signedBy,
        actionTitle,
        target: target || `${activeStation.catchment} · ${activeStation.stationId}`,
        status: "Executed"
      };
      if (typeof customExtraFn === "function") customExtraFn();
      setDecisionExecutionLog(prev => [newEntry, ...prev.slice(0, 9)]);
      setActionFeedbackBanner({
        signedBy,
        actionTitle,
        target: newEntry.target,
        timestamp: ts
      });
      setActionFeedbackTick(c => c + 1);
    };

    const handleInvestigateTrigger = (anomaly) => {
      if (onNavigate) {
        onNavigate("multimodal-intelligence", {
          eventId: anomaly.eventId,
          focusModality: "hydrology",
          sensorId: anomaly.stationId,
          title: anomaly.title,
          fromScreen: "HM-01"
        });
      }
    };

    // Initialize Leaflet Map when on "map" tab (with ResizeObserver & cleanup)
    useEffect(() => {
      if (activeTab !== "map") return;
      if (!mapContainerRef.current || typeof window.L === "undefined") return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = window.L.map(mapContainerRef.current, {
        center: [30.38, 79.12],
        zoom: 8,
        zoomControl: false,
        attributionControl: true
      });

      window.L.control.zoom({ position: "bottomright" }).addTo(map);

      const tileUrl = basemapStyle === "terrain"
        ? "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
        : basemapStyle === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

      tileLayerRef.current = window.L.tileLayer(tileUrl, {
        maxZoom: 18,
        attribution: "&copy; OpenStreetMap / OpenTopoMap / Esri"
      }).addTo(map);

      polygonsLayerRef.current = window.L.layerGroup().addTo(map);
      stationsLayerRef.current = window.L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      const ro = typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
          })
        : null;

      if (ro && mapContainerRef.current) ro.observe(mapContainerRef.current);

      const timer = setTimeout(() => {
        if (mapInstanceRef.current) mapInstanceRef.current.invalidateSize();
      }, 150);

      return () => {
        clearTimeout(timer);
        if (ro) ro.disconnect();
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }
      };
    }, [activeTab]);

    // Update Basemap Tiles
    useEffect(() => {
      if (activeTab !== "map" || !mapInstanceRef.current || typeof window.L === "undefined") return;
      if (tileLayerRef.current) {
        mapInstanceRef.current.removeLayer(tileLayerRef.current);
      }
      const tileUrl = basemapStyle === "terrain"
        ? "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
        : basemapStyle === "satellite"
        ? "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

      const tiles = window.L.tileLayer(tileUrl, {
        maxZoom: 18,
        attribution: "&copy; OpenStreetMap / OpenTopoMap / Esri"
      }).addTo(mapInstanceRef.current);
      if (tiles.bringToBack) tiles.bringToBack();
      tileLayerRef.current = tiles;
    }, [basemapStyle, activeTab]);

    // Render Catchment Polygons & Sensor Pins
    useEffect(() => {
      if (activeTab !== "map" || !mapInstanceRef.current || typeof window.L === "undefined") return;

      if (polygonsLayerRef.current) {
        polygonsLayerRef.current.clearLayers();
        if (showCatchmentPolygons) {
          CATCHMENT_POLYGONS.forEach(poly => {
            if (catchmentFilter !== "All Catchments" && poly.id !== catchmentFilter) return;
            const leafletPoly = window.L.polygon(poly.coords, {
              color: poly.color,
              weight: 1.5,
              fillColor: poly.color,
              fillOpacity: poly.fillOpacity,
              dashArray: poly.status.toLowerCase().includes("watch") ? "4, 4" : null
            });
            leafletPoly.bindTooltip(
              `<div style="font-size:12px;line-height:1.4;font-family:var(--font-sans);"><strong>${poly.name}</strong><br/>Status: ${poly.status}</div>`,
              { sticky: true }
            );
            leafletPoly.on("click", () => setCatchmentFilter(poly.id));
            polygonsLayerRef.current.addLayer(leafletPoly);
          });
        }
        if (showIsohyetOverlay) {
          filteredStations.forEach(st => {
            if (st.rainfall1h >= 45) {
              const isoCircle = window.L.circle([st.lat, st.lon], {
                radius: st.rainfall1h * 160,
                color: st.pinColor === "red" ? "#DC2626" : "#0284C7",
                weight: 1,
                fillColor: st.pinColor === "red" ? "#DC2626" : "#0284C7",
                fillOpacity: 0.12
              });
              polygonsLayerRef.current.addLayer(isoCircle);
            }
          });
        }
      }

      if (stationsLayerRef.current) {
        stationsLayerRef.current.clearLayers();
        filteredStations.forEach(st => {
          const isSelected = st.stationId === activeStation.stationId;
          const bgHex = st.pinColor === "red" ? "#DC2626" : st.pinColor === "amber" ? "#D97706" : "#059669";
          const sizePx = isSelected ? 18 : 14;
          const ringStyle = isSelected
            ? "box-shadow: 0 0 0 4px rgba(2, 132, 199, 0.45), 0 0 10px rgba(220, 38, 38, 0.55);"
            : st.pinColor === "red"
            ? "box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.25);"
            : "box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);";

          const icon = window.L.divIcon({
            className: "hm-sensor-pin",
            html: `<div style="width:${sizePx}px;height:${sizePx}px;border-radius:9999px;background-color:${bgHex};border:2px solid #FFFFFF;${ringStyle}cursor:pointer;"></div>`,
            iconSize: [sizePx, sizePx],
            iconAnchor: [sizePx / 2, sizePx / 2]
          });

          const marker = window.L.marker([st.lat, st.lon], { icon });
          marker.bindTooltip(
            `<div style="font-size:12px;line-height:1.4;font-family:var(--font-sans);"><strong>${st.shortName} · ${st.riverName}</strong><br/>Rain: <b>${st.rainfall1h} mm/hr</b> | Stage: <b>${st.waterLevelM}m</b> (${st.status})</div>`,
            { direction: "top", offset: [0, -8] }
          );
          marker.on("click", () => setSelectedStationId(st.stationId));
          stationsLayerRef.current.addLayer(marker);
        });
      }
    }, [activeTab, filteredStations, activeStation, catchmentFilter, showCatchmentPolygons, showIsohyetOverlay]);

    // Render Dual-Axis Hydrograph (Chart.js) when on "map" tab
    useEffect(() => {
      if (activeTab !== "map") return;
      if (!hydroChartCanvasRef.current || typeof window.Chart === "undefined" || !activeStation) return;

      if (hydroChartInstanceRef.current) {
        hydroChartInstanceRef.current.destroy();
        hydroChartInstanceRef.current = null;
      }

      const ctx = hydroChartCanvasRef.current.getContext("2d");
      const labels = activeStation.hourlyLabels;

      try {
        hydroChartInstanceRef.current = new window.Chart(ctx, {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                type: "bar",
                label: "Rainfall (mm/hr)",
                data: activeStation.hourlyRain,
                backgroundColor: "rgba(2, 132, 199, 0.65)",
                borderColor: "#0284C7",
                borderWidth: 1,
                borderRadius: 4,
                yAxisID: "yRain",
                order: 3
              },
              {
                type: "line",
                label: "River Stage (m)",
                data: activeStation.hourlyStage.map(v => Number((v + sensorCalibrationOffsetM).toFixed(2))),
                borderColor: "#0F172A",
                backgroundColor: "#0F172A",
                borderWidth: 2.5,
                pointRadius: 3.5,
                tension: 0.25,
                yAxisID: "yStage",
                order: 1
              },
              {
                type: "line",
                label: `Danger (${activeStation.dangerLevelM}m)`,
                data: labels.map(() => activeStation.dangerLevelM),
                borderColor: "#DC2626",
                borderWidth: 1.5,
                borderDash: [6, 4],
                pointRadius: 0,
                fill: false,
                yAxisID: "yStage",
                order: 2
              },
              {
                type: "line",
                label: `Warning (${activeStation.warningLevelM}m)`,
                data: labels.map(() => activeStation.warningLevelM),
                borderColor: "#D97706",
                borderWidth: 1.5,
                borderDash: [4, 4],
                pointRadius: 0,
                fill: false,
                yAxisID: "yStage",
                order: 2
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
              legend: {
                position: "bottom",
                labels: {
                  color: "#475569",
                  font: { size: 12, weight: "500", family: "'Plus Jakarta Sans', system-ui, sans-serif" },
                  boxWidth: 10,
                  padding: 16
                }
              },
              tooltip: {
                backgroundColor: "#0F172A",
                titleColor: "#FFFFFF",
                bodyColor: "#F8FAFC",
                titleFont: { size: 12, weight: "600", family: "'Plus Jakarta Sans', system-ui, sans-serif" },
                bodyFont: { size: 12, weight: "400", family: "'Plus Jakarta Sans', system-ui, sans-serif" },
                padding: 10,
                cornerRadius: 6
              }
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: { color: "#64748B", font: { size: 12, weight: "400", family: "'Plus Jakarta Sans', system-ui, sans-serif" } }
              },
              yRain: {
                type: "linear",
                position: "left",
                beginAtZero: true,
                suggestedMax: 100,
                title: { display: true, text: "Rainfall (mm/hr)", color: "#0369A1", font: { size: 12, weight: "500", family: "'Plus Jakarta Sans', system-ui, sans-serif" } },
                grid: { color: "#F1F5F9" },
                ticks: { color: "#64748B", font: { size: 12, weight: "400", family: "'Plus Jakarta Sans', system-ui, sans-serif" } }
              },
              yStage: {
                type: "linear",
                position: "right",
                min: Math.floor(activeStation.warningLevelM - 2.5),
                max: Math.ceil(Math.max(activeStation.dangerLevelM + 3.0, activeStation.waterLevelM + sensorCalibrationOffsetM + 1.0)),
                title: { display: true, text: "Stage (m ASL)", color: "#0F172A", font: { size: 12, weight: "500", family: "'Plus Jakarta Sans', system-ui, sans-serif" } },
                grid: { drawOnChartArea: false },
                ticks: { color: "#334155", font: { size: 12, weight: "400", family: "'Plus Jakarta Sans', system-ui, sans-serif" } }
              }
            }
          }
        });
      } catch (err) {
        console.error("Error rendering HM-01 hydrograph:", err);
      }

      return () => {
        if (hydroChartInstanceRef.current) {
          hydroChartInstanceRef.current.destroy();
          hydroChartInstanceRef.current = null;
        }
      };
    }, [activeTab, activeStation, sensorCalibrationOffsetM]);

    // Top 4 clean stat strip values
    const peakRainVal = situationSummary.peakRainStation.rainfall1h;
    const totalDangerStations = TELEMETRY_STATIONS.filter(s => s.waterLevelM >= s.dangerLevelM);
    const totalWatchStations = TELEMETRY_STATIONS.filter(s => s.waterLevelM >= s.warningLevelM && s.waterLevelM < s.dangerLevelM);
    const uptimePct = Math.min(100, Math.round((liveModalityCount / 144) * 1000) / 10);

    const statStripItems = [
      {
        label: "Peak rainfall",
        value: `${peakRainVal} mm/hr`,
        subtext: `${situationSummary.peakRainStation.shortName} · ${getRainDescriptor(peakRainVal, rainfallDangerThreshold)}`,
        valueTone: peakRainVal >= rainfallDangerThreshold ? "text-red-700" : "text-slate-900",
        onClick: () => selectStationAndFocus(situationSummary.peakRainStation, true, true)
      },
      {
        label: "Rivers above danger",
        value: `${totalDangerStations.length} of ${TELEMETRY_STATIONS.length}`,
        subtext: totalDangerStations.length > 0
          ? `${totalDangerStations.map(s => s.shortName).join(", ")}`
          : "All monitored gauges safe",
        valueTone: "text-slate-900",
        onClick: () => selectStationAndFocus(totalDangerStations[0] || TELEMETRY_STATIONS[0], true, true)
      },
      {
        label: "Basins in alert",
        value: "4 of 5",
        subtext: `2 red alert · ${totalWatchStations.length} watch · ${liveEventsCount} warnings`,
        valueTone: "text-slate-900",
        onClick: () => setActiveTab("alerts")
      },
      {
        label: "Active gauges",
        value: `${liveModalityCount} / 144`,
        subtext: `${uptimePct}% online · IMD & CWC network`,
        valueTone: "text-slate-900",
        onClick: () => setActiveTab("controls")
      }
    ];

    const controlsTabLabel = activeRole === "citizen"
      ? "Public Safety & Helplines"
      : activeRole === "researcher"
      ? "Research & Export"
      : activeRole === "data-admin"
      ? "Pipeline & Log"
      : "Thresholds & Actions";

    // Quick-jump critical & watch stations (3–4 calm text chips)
    const quickJumpStations = useMemo(() => {
      const pool = filteredStations.length > 0 ? filteredStations : TELEMETRY_STATIONS;
      const priority = pool.filter(s => s.pinColor === "red" || s.pinColor === "amber").slice(0, 4);
      return priority.length > 0 ? priority : pool.slice(0, 3);
    }, [filteredStations]);

    // River Stage Level Bar geometry for activeStation
    const activeStageInfo = getStageDeltaInfo(activeStation, sensorCalibrationOffsetM);
    const stageBarMetrics = useMemo(() => {
      const span = Math.max(1, activeStation.dangerLevelM - activeStation.warningLevelM);
      const minScale = activeStation.warningLevelM - span * 2.0;
      const maxScale = Math.max(activeStation.dangerLevelM + span * 2.6, activeStageInfo.effectiveStage + span * 0.45);
      const totalRange = Math.max(0.1, maxScale - minScale);
      const toPct = (val) => Math.max(3, Math.min(97, ((val - minScale) / totalRange) * 100));
      return {
        warnPct: toPct(activeStation.warningLevelM),
        dangerPct: toPct(activeStation.dangerLevelM),
        currentPct: toPct(activeStageInfo.effectiveStage)
      };
    }, [activeStation, activeStageInfo.effectiveStage]);

    const stationsExceedingThreshold = useMemo(
      () => TELEMETRY_STATIONS.filter(s => s.rainfall1h >= rainfallDangerThreshold),
      [rainfallDangerThreshold]
    );

    const summaryTint = situationSummary.level === "critical"
      ? { bg: "bg-red-50/70", dot: "bg-red-600", label: "text-red-800", link: "text-red-700 hover:text-red-900" }
      : situationSummary.level === "watch"
      ? { bg: "bg-amber-50/70", dot: "bg-amber-600", label: "text-amber-800", link: "text-amber-800 hover:text-amber-950" }
      : { bg: "bg-emerald-50/70", dot: "bg-emerald-600", label: "text-emerald-800", link: "text-emerald-800 hover:text-emerald-950" };

    const roleSectionHeading = activeRole === "citizen"
      ? "Public safety & travel guide"
      : activeRole === "analyst"
      ? "Scientific calibration & alert thresholds"
      : activeRole === "authority"
      ? "Executive alert & evacuation sign-off"
      : activeRole === "response"
      ? "Tactical field dispatch"
      : activeRole === "researcher"
      ? "Research sandbox & data export"
      : "Telemetry pipeline & sensor health";

    return (
      <div className="max-w-[1280px] mx-auto px-6 sm:px-8 py-8 space-y-8">
        {/* 1. CLEAN PAGE HEADER */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="!text-[28px] !font-bold tracking-tight text-slate-900 leading-tight">
                Hazard Monitoring
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[13px] font-normal text-slate-500 tabular-nums">
                <span className="live-dot" />
                Live · {lastSyncTime}
                {currentRoleObj.readOnly && (
                  <span>· {activeRole === "citizen" ? "Public Safety View" : "Read-Only Research"}</span>
                )}
              </span>
            </div>
            <p className="text-[15px] font-normal text-slate-500 leading-relaxed mt-1.5">
              Real-time river levels, cloudburst rainfall, and flood risk across Uttarakhand catchments.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={fetchLiveTelemetry}
              className="px-3 py-2 text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              {isRefreshing ? "Syncing..." : "Refresh"}
            </button>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate("multimodal-intelligence", {
                eventId: activeStation.eventId,
                focusModality: "hydrology",
                sensorId: activeStation.stationId,
                title: `${activeStation.name} Telemetry Trigger`,
                fromScreen: "HM-01"
              })}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold leading-tight transition-colors"
            >
              Open Event Dossier &rarr;
            </button>
          </div>
        </header>

        {/* 2. EDITORIAL ALERT SUMMARY STRIP */}
        {activeRole === "citizen" ? (
          <section className="rounded-xl bg-red-50/70 px-6 py-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2 text-[13px] font-medium text-red-800">
                  <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" />
                  <span>Public safety advisory · Mandakini &amp; Alaknanda valleys · Updated {lastSyncTime}</span>
                </div>
                <div className="text-[16px] font-semibold text-slate-900 leading-snug">
                  Stay away from Mandakini and Alaknanda riverbanks — heavy cloudburst and rising water levels
                </div>
                <p className="text-[14px] sm:text-[15px] font-normal text-slate-600 leading-relaxed">
                  Three river gauges are above Danger Mark. Avoid ghats, footbridges, and landslide-prone highway stretches until water recedes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("controls")}
                className="text-[14px] font-semibold text-red-700 hover:text-red-900 whitespace-nowrap shrink-0 self-start md:self-center transition-colors"
              >
                Road status &amp; helplines &rarr;
              </button>
            </div>

            <div className="pt-3.5 border-t border-red-200/60 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-[13px] text-slate-600">
              <span>
                Highways: <strong className="font-semibold text-slate-800">NH-107 closed</strong> (Sonprayag) · <strong className="font-semibold text-slate-800">NH-58 restricted</strong> (Lambagarh) · Dehradun–Haridwar open
              </span>
              <span className="tabular-nums">
                24×7 Helplines:{" "}
                <strong className="font-semibold text-red-700">1070</strong> (USDMA) ·{" "}
                <strong className="font-semibold text-red-700">112</strong> (Emergency) ·{" "}
                <strong className="font-semibold text-red-700">1077</strong> (District)
              </span>
            </div>
          </section>
        ) : (
          <section className={`rounded-xl px-6 py-5 ${summaryTint.bg}`}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1 max-w-3xl">
                <div className={`flex flex-wrap items-center gap-2 text-[13px] font-medium ${summaryTint.label}`}>
                  <span className={`w-2 h-2 rounded-full shrink-0 ${summaryTint.dot}`} />
                  <span>{situationSummary.statusText}</span>
                  {situationSummary.affectedBasins.length > 0 && (
                    <span className="text-slate-600 font-normal">
                      · {situationSummary.affectedBasins.join(", ")}
                    </span>
                  )}
                  {hasActiveFilters && (
                    <span className="text-slate-500 font-normal">· Filtered view</span>
                  )}
                </div>
                <div className="text-[16px] font-semibold text-slate-900 leading-snug">
                  {situationSummary.headline}
                </div>
                <p className="text-[14px] sm:text-[15px] font-normal text-slate-600 leading-relaxed">
                  {situationSummary.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectStationAndFocus(situationSummary.worstStation, true, true)}
                className={`text-[14px] font-semibold whitespace-nowrap shrink-0 self-start md:self-center transition-colors ${summaryTint.link}`}
              >
                Inspect {situationSummary.worstStation.shortName} &rarr;
              </button>
            </div>
          </section>
        )}

        {/* Action Feedback Confirmation Strip */}
        {actionFeedbackBanner && (
          <div
            ref={actionBannerRef}
            role="status"
            className="rounded-xl bg-emerald-50/90 border border-emerald-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px] transition-all"
          >
            <div className="flex flex-wrap items-center gap-2 text-emerald-900">
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
              <span className="font-semibold text-emerald-950">&#10003; {actionFeedbackBanner.actionTitle}</span>
              <span className="text-emerald-800/80 tabular-nums">
                · {actionFeedbackBanner.target} ({actionFeedbackBanner.timestamp})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActionFeedbackBanner(null)}
              className="text-[13px] font-semibold text-emerald-900 hover:underline transition-colors"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 3. SINGLE CLEAN 4-METRIC BORDERLESS STAT STRIP */}
        <div className="border-y border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
          {statStripItems.map((item, idx) => (
            <button
              key={idx}
              type="button"
              onClick={item.onClick}
              className="text-left py-5 px-5 lg:first:pl-2 lg:last:pr-2 hover:bg-white/70 transition-colors focus:outline-none"
            >
              <div className="text-[13px] font-normal text-slate-500">
                {item.label}
              </div>
              <div className={`text-[30px] font-bold tracking-tight tabular-nums leading-none mt-2 ${item.valueTone}`}>
                {item.value}
              </div>
              <div className="text-[13px] font-normal text-slate-500 mt-2 truncate">
                {item.subtext}
              </div>
            </button>
          ))}
        </div>

        {/* 4. MINIMAL UNDERLINE TABS + COLLAPSIBLE FILTERS TOGGLE */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80">
            <div className="flex flex-wrap items-center gap-7" role="tablist">
              {[
                { id: "map", label: "Map & Hydrograph" },
                { id: "alerts", label: `Alerts & Risk (${filteredAnomalies.length})` },
                { id: "controls", label: controlsTabLabel }
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`pb-3.5 text-[14px] leading-tight border-b-2 -mb-px transition-colors ${
                    activeTab === tab.id
                      ? "font-semibold text-slate-900 border-slate-900"
                      : "font-medium text-slate-500 hover:text-slate-800 border-transparent"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab !== "controls" && (
              <div className="pb-2.5 flex items-center gap-3">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-[13px] font-medium text-sky-700 hover:text-sky-900 transition-colors"
                  >
                    Reset filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowFilters(v => !v)}
                  aria-expanded={showFilters}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
                    showFilters || hasActiveFilters
                      ? "bg-white text-slate-900 border-slate-300"
                      : "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-white/70 border-slate-200/80"
                  }`}
                >
                  <span>Filters</span>
                  {hasActiveFilters && (
                    <span className="text-[12px] font-semibold text-sky-700 tabular-nums">
                      ({activeFilterCount})
                    </span>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Collapsible Filter Drawer (hidden by default) */}
          {activeTab !== "controls" && showFilters && (
            <div className="bg-white rounded-xl border border-slate-200/70 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5">Catchment</label>
                <select
                  aria-label="Filter by catchment"
                  value={catchmentFilter}
                  onChange={(e) => setCatchmentFilter(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium focus:outline-none focus:border-sky-600"
                >
                  <option value="All Catchments">All Catchments</option>
                  <option value="Mandakini">Mandakini</option>
                  <option value="Alaknanda">Alaknanda</option>
                  <option value="Bhagirathi">Bhagirathi</option>
                  <option value="Kali / Sharda">Kali / Sharda</option>
                  <option value="Yamuna">Yamuna</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5">Hazard type</label>
                <select
                  aria-label="Filter by hazard"
                  value={hazardFilter}
                  onChange={(e) => setHazardFilter(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium focus:outline-none focus:border-sky-600"
                >
                  <option value="All Hazards">All Hazards</option>
                  <option value="Cloudburst">Cloudburst</option>
                  <option value="Flash Flood">Flash Flood</option>
                  <option value="Riverine Flood">Riverine Flood</option>
                  <option value="Landslide">Landslide</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5">Time window</label>
                <select
                  aria-label="Filter by time range"
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium focus:outline-none focus:border-sky-600"
                >
                  <option value="Last 6h">Last 6h</option>
                  <option value="Last 24h">Last 24h</option>
                  <option value="Last 48h">Last 48h</option>
                  <option value="7 Days">7 Days</option>
                </select>
              </div>

              <div>
                <label className="block text-[13px] font-medium text-slate-600 mb-1.5">Data source</label>
                <select
                  aria-label="Filter by data source"
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-3 py-2 text-[13px] font-medium focus:outline-none focus:border-sky-600"
                >
                  <option value="All Sources">All Sources</option>
                  <option value="IMD AWS">IMD AWS</option>
                  <option value="CWC Telemetry">CWC Telemetry</option>
                  <option value="MOSDAC INSAT-3D">MOSDAC INSAT-3D</option>
                  <option value="GPM / ERA5">GPM / ERA5</option>
                  <option value="Bhoonidhi SAR">Bhoonidhi SAR</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* ================================================================= */}
        {/* TAB 1: MAP & HYDROGRAPH (SIDE-BY-SIDE COMPARISON + STATION TABLE) */}
        {/* ================================================================= */}
        {activeTab === "map" && (
          <div className="space-y-10">
            {/* SIDE-BY-SIDE MAP & STATION HYDROGRAPH COMPARISON */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              {/* LEFT: CATCHMENT & GAUGE MAP (STICKY ON DESKTOP FOR EASY COMPARISON) */}
              <section className="xl:col-span-6 xl:sticky xl:top-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                      Catchment &amp; gauge map
                    </h2>
                    <p className="text-[13px] font-normal text-slate-500 mt-0.5">
                      Select any gauge pin to compare its hydrograph side by side, or click a basin polygon to filter.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[13px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowCatchmentPolygons(v => !v)}
                      className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                        showCatchmentPolygons
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 hover:text-slate-900 border-slate-200/80"
                      }`}
                    >
                      Basins
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowIsohyetOverlay(v => !v)}
                      className={`px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                        showIsohyetOverlay
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 hover:text-slate-900 border-slate-200/80"
                      }`}
                    >
                      Rain radar
                    </button>
                    <select
                      aria-label="Basemap style"
                      value={basemapStyle}
                      onChange={(e) => setBasemapStyle(e.target.value)}
                      className="bg-white text-slate-700 border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-[13px] font-medium"
                    >
                      <option value="terrain">Topo</option>
                      <option value="light">Street</option>
                      <option value="satellite">Satellite</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => mapInstanceRef.current && mapInstanceRef.current.setView([30.38, 79.12], 8)}
                      className="px-2 py-1.5 text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="relative w-full h-[440px] xl:h-[620px] rounded-xl overflow-hidden border border-slate-200/80 bg-slate-100">
                  <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />
                  <div className="absolute bottom-3 left-3 z-[400] bg-white/95 border border-slate-200/80 rounded-lg px-3.5 py-2 text-[12px] font-medium text-slate-600 flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-red-600 inline-block" /> Danger
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-600 inline-block" /> Watch
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" /> Normal
                    </span>
                  </div>
                </div>
              </section>

              {/* RIGHT: SELECTED STATION DEEP-DIVE & HYDROGRAPH (SIDE BY SIDE) */}
              <section
                ref={stationDetailRef}
                className="xl:col-span-6 bg-white rounded-xl border border-slate-200/70 p-6 sm:p-7 space-y-6"
              >
                {/* Station Header & Clean Selector */}
                <div className="space-y-4 pb-5 border-b border-slate-200/70">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500 tabular-nums">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${activeStageInfo.dotClass}`} />
                      <span className={`font-medium ${activeStageInfo.textClass}`}>{activeStation.status}</span>
                      <span>· {activeStation.district}</span>
                      <span>· {activeStation.source} ({LINEAGE_LABELS[activeStation.lineage] || activeStation.lineage})</span>
                      <span>· Updated {activeStation.lastUpdated}</span>
                    </div>
                    <h2 className="text-[20px] font-semibold tracking-tight text-slate-900 leading-snug">
                      {activeStation.riverName} — {activeStation.shortName}
                    </h2>
                    <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                      {activeStation.downstreamLead}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <select
                      aria-label="Select telemetry station"
                      value={activeStation.stationId}
                      onChange={(e) => {
                        const st = TELEMETRY_STATIONS.find(s => s.stationId === e.target.value);
                        if (st) selectStationAndFocus(st, false, false);
                      }}
                      className="w-full bg-slate-50 text-slate-900 border border-slate-200 rounded-lg px-3.5 py-2 text-[13px] font-medium focus:outline-none focus:border-sky-600"
                    >
                      {(filteredStations.length > 0 ? filteredStations : TELEMETRY_STATIONS).map(st => (
                        <option key={st.stationId} value={st.stationId}>
                          {st.shortName} — {st.riverName} ({st.status})
                        </option>
                      ))}
                    </select>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px]">
                      <span className="text-slate-500">Priority stations:</span>
                      {quickJumpStations.map(st => {
                        const isSel = st.stationId === activeStation.stationId;
                        const dotColor = st.pinColor === "red" ? "bg-red-600" : st.pinColor === "amber" ? "bg-amber-600" : "bg-emerald-600";
                        return (
                          <button
                            key={st.stationId}
                            type="button"
                            onClick={() => selectStationAndFocus(st, false, false)}
                            className={`inline-flex items-center gap-1.5 transition-colors ${
                              isSel
                                ? "font-semibold text-slate-900 underline underline-offset-4"
                                : "font-normal text-slate-500 hover:text-slate-900"
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                            <span>{st.shortName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Clean River Stage Flood-Mark Bar (No nested sub-box) */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                      River stage vs. flood marks
                    </h3>
                    <span className={`text-[14px] font-semibold tabular-nums ${activeStageInfo.textClass}`}>
                      {activeStageInfo.headline}
                    </span>
                  </div>

                  <div className="relative pt-2 pb-1">
                    <div className="relative h-2.5 w-full rounded-full overflow-hidden flex bg-slate-100">
                      <div
                        className="h-full bg-emerald-200/80"
                        style={{ width: `${stageBarMetrics.warnPct}%` }}
                        title={`Normal zone (below ${activeStation.warningLevelM}m)`}
                      />
                      <div
                        className="h-full bg-amber-200/90"
                        style={{ width: `${Math.max(4, stageBarMetrics.dangerPct - stageBarMetrics.warnPct)}%` }}
                        title={`Warning zone (${activeStation.warningLevelM}m – ${activeStation.dangerLevelM}m)`}
                      />
                      <div
                        className="h-full bg-red-200/90 flex-1"
                        title={`Danger zone (above ${activeStation.dangerLevelM}m)`}
                      />
                    </div>

                    {/* Warning & Danger Tick Guides */}
                    <div
                      className="absolute top-1 bottom-0 w-0.5 bg-amber-600 pointer-events-none"
                      style={{ left: `${stageBarMetrics.warnPct}%` }}
                    />
                    <div
                      className="absolute top-1 bottom-0 w-0.5 bg-red-600 pointer-events-none"
                      style={{ left: `${stageBarMetrics.dangerPct}%` }}
                    />

                    {/* Current Level Marker */}
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white ${activeStageInfo.dotClass}`}
                      style={{ left: `${stageBarMetrics.currentPct}%`, marginTop: "2px" }}
                      title={`Current Level: ${activeStageInfo.effectiveStage}m`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-500 tabular-nums pt-0.5">
                    <span>
                      Warning: <strong className="font-semibold text-amber-800">{activeStation.warningLevelM} m</strong>
                    </span>
                    <span>
                      Danger: <strong className="font-semibold text-red-700">{activeStation.dangerLevelM} m</strong>
                    </span>
                    <span>
                      Current: <strong className={`font-semibold ${activeStageInfo.textClass}`}>{activeStageInfo.effectiveStage} m</strong>
                    </span>
                  </div>
                </div>

                {/* Clean Borderless 4-Stat Inline Readout Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-slate-200/70">
                  <div>
                    <div className="text-[13px] font-normal text-slate-500">1-hour rain</div>
                    <div className="text-[20px] font-bold tracking-tight text-slate-900 tabular-nums mt-1">
                      {activeStation.rainfall1h} mm/hr
                    </div>
                    <div className="text-[12px] font-normal text-slate-500 mt-0.5">
                      {getRainDescriptor(activeStation.rainfall1h, rainfallDangerThreshold)}
                    </div>
                  </div>

                  <div>
                    <div className="text-[13px] font-normal text-slate-500">24-hour rain</div>
                    <div className="text-[20px] font-bold tracking-tight text-slate-900 tabular-nums mt-1">
                      {activeStation.rainfall24h} mm
                    </div>
                    <div className="text-[12px] font-normal text-slate-500 mt-0.5">
                      Cumulative
                    </div>
                  </div>

                  <div>
                    <div className="text-[13px] font-normal text-slate-500">Discharge</div>
                    <div className="text-[20px] font-bold tracking-tight text-slate-900 tabular-nums mt-1">
                      {activeStation.dischargeCumecs.toLocaleString()} m³/s
                    </div>
                    <div className="text-[12px] font-normal text-slate-500 mt-0.5">
                      Current flow
                    </div>
                  </div>

                  <div>
                    <div className="text-[13px] font-normal text-slate-500">3-hr change</div>
                    <div className={`text-[20px] font-bold tracking-tight tabular-nums mt-1 ${activeStageInfo.textClass}`}>
                      {activeStation.trendDelta}
                    </div>
                    <div className="text-[12px] font-normal text-slate-500 mt-0.5">
                      Rising trend
                    </div>
                  </div>
                </div>

                {/* Dual-Axis Hydrograph */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                      Rainfall vs. river stage ({timeRange})
                    </h3>
                    <span className="text-[12px] font-normal text-slate-500">
                      Bars: rainfall · Line: river stage
                    </span>
                  </div>
                  <div className="relative w-full h-[240px]">
                    <canvas ref={hydroChartCanvasRef} />
                  </div>
                </div>

                {/* Clean Footer */}
                <div className="pt-4 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[13px] font-normal text-slate-500 tabular-nums">
                    {activeStation.stationId} · {activeStation.eventId} · {activeStation.hazardType}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate && onNavigate("multimodal-intelligence", {
                      eventId: activeStation.eventId,
                      focusModality: "hydrology",
                      sensorId: activeStation.stationId,
                      title: `${activeStation.name} Hydrograph Breach`,
                      fromScreen: "HM-01"
                    })}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold leading-tight transition-colors"
                  >
                    Investigate Station &rarr;
                  </button>
                </div>
              </section>
            </div>

            {/* SECTION C: COLLAPSIBLE ACCORDION — VIEW ALL MONITORED STATIONS */}
            <section className="border-t border-slate-200/80 pt-6">
              <button
                type="button"
                onClick={() => setShowAllStations(v => !v)}
                aria-expanded={showAllStations}
                className="w-full flex flex-wrap items-center justify-between gap-4 py-2 text-left group"
              >
                <div>
                  <div className="text-[16px] font-semibold text-slate-900 group-hover:text-sky-700 transition-colors">
                    View All {filteredStations.length} Monitored Stations
                  </div>
                  <div className="text-[13px] font-normal text-slate-500 mt-0.5 tabular-nums">
                    {filteredStations.filter(s => s.pinColor === "red").length} danger ·{" "}
                    {filteredStations.filter(s => s.pinColor === "amber").length} watch ·{" "}
                    {filteredStations.filter(s => s.pinColor === "green").length} normal
                  </div>
                </div>
                <span className="text-[13px] font-medium text-slate-600 group-hover:text-slate-900 transition-colors">
                  {showAllStations ? "Hide table" : "Expand table"}
                </span>
              </button>

              {showAllStations && (
                <div className="mt-4 bg-white rounded-xl border border-slate-200/70 overflow-hidden">
                  {filteredStations.length === 0 ? (
                    <div className="py-10 px-6 text-center space-y-2">
                      <div className="text-[15px] font-semibold text-slate-900">
                        No stations match the active filters
                      </div>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="text-[13px] font-semibold text-sky-700 hover:text-sky-900"
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[13px]">
                        <thead className="border-b border-slate-200/80 text-slate-500">
                          <tr>
                            <th className="py-3.5 px-5 font-medium">Station &amp; river</th>
                            <th className="py-3.5 px-5 font-medium">Basin</th>
                            <th className="py-3.5 px-5 font-medium">1h rain</th>
                            <th className="py-3.5 px-5 font-medium">River stage</th>
                            <th className="py-3.5 px-5 font-medium">Status</th>
                            <th className="py-3.5 px-5 text-right font-medium">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70">
                          {filteredStations.map(st => {
                            const delta = getStageDeltaInfo(st, st.stationId === activeStation.stationId ? sensorCalibrationOffsetM : 0);
                            const isSel = st.stationId === activeStation.stationId;
                            return (
                              <tr
                                key={st.stationId}
                                className={isSel ? "bg-sky-50/50" : "hover:bg-slate-50/80 transition-colors"}
                              >
                                <td className="py-4 px-5">
                                  <div className="font-semibold text-slate-900">{st.shortName} · {st.riverName}</div>
                                  <div className="text-slate-500 tabular-nums mt-0.5">{st.stationId} · {st.district}</div>
                                </td>
                                <td className="py-4 px-5 text-slate-600">{st.catchment}</td>
                                <td className="py-4 px-5 font-semibold text-slate-900 tabular-nums">
                                  {st.rainfall1h} mm/hr
                                </td>
                                <td className="py-4 px-5 tabular-nums">
                                  <div className="font-semibold text-slate-900">{delta.effectiveStage} m</div>
                                  <div className="text-slate-500">Danger {st.dangerLevelM} m</div>
                                </td>
                                <td className="py-4 px-5 whitespace-nowrap">
                                  <span className={`inline-flex items-center gap-1.5 font-medium ${delta.textClass}`}>
                                    <span className={`w-2 h-2 rounded-full ${delta.dotClass}`} />
                                    {st.status}
                                  </span>
                                </td>
                                <td className="py-4 px-5 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => selectStationAndFocus(st, false, true)}
                                    className="font-semibold text-sky-700 hover:text-sky-900 transition-colors"
                                  >
                                    {isSel ? "Selected" : "Inspect →"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: ALERTS & RISK (CLEAN VERTICAL LIST + 3-COL OUTLOOK)        */}
        {/* ================================================================= */}
        {activeTab === "alerts" && (
          <div className="space-y-12">
            {/* Active Alerts Single-Column Editorial List */}
            <section className="max-w-4xl">
              <div className="mb-6">
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Active hazard alerts
                </h2>
                <p className="text-[14px] font-normal text-slate-500 mt-1">
                  Active river breaches and landslide warnings. Expand any item for impact details and recommended action.
                </p>
              </div>

              {filteredAnomalies.length === 0 ? (
                <div className="py-12 border-y border-slate-200/80 text-center space-y-2">
                  <div className="text-[15px] font-semibold text-slate-900">
                    No active threshold breaches in this filter
                  </div>
                  <p className="text-[14px] font-normal text-slate-500">
                    Clear your catchment or hazard filters to view all Uttarakhand alerts.
                  </p>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-2 text-[13px] font-semibold text-sky-700 hover:text-sky-900"
                    >
                      Show all catchments
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80 border-y border-slate-200/80">
                  {filteredAnomalies.map(anomaly => {
                    const matchedStation = TELEMETRY_STATIONS.find(s => s.stationId === anomaly.stationId);
                    const sevStyle = getSeverityDot(anomaly.severity);
                    const isExpanded = expandedAlertId === anomaly.id;
                    return (
                      <article key={anomaly.id} className="py-5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                          <div className="flex flex-wrap items-center gap-2 text-slate-500 tabular-nums">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${sevStyle.dot}`} />
                            <span className={`font-medium ${sevStyle.text}`}>{anomaly.severity}</span>
                            <span>· {anomaly.catchment} Basin</span>
                            <span>· {anomaly.stationId}</span>
                            <span>· {anomaly.timestamp}</span>
                          </div>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {anomaly.metricReading}
                          </span>
                        </div>

                        <h3 className="text-[15px] sm:text-[16px] font-semibold text-slate-900 leading-snug tracking-normal">
                          {anomaly.title}
                        </h3>

                        <p className="text-[14px] sm:text-[15px] font-normal text-slate-600 leading-relaxed">
                          {anomaly.impactSummary}
                        </p>

                        {isExpanded && (
                          <div className="pt-3 pl-4 border-l-2 border-slate-200 space-y-2 text-[14px] text-slate-600 leading-relaxed">
                            <p>
                              <strong className="font-semibold text-slate-900">What is happening:</strong> {anomaly.whatHappening}
                            </p>
                            <p>
                              <strong className="font-semibold text-slate-900">Where &amp; lead time:</strong> {anomaly.whereImpact}
                            </p>
                            <p>
                              <strong className="font-semibold text-slate-900">Recommended action:</strong> {anomaly.recommendedAction}
                            </p>
                            <p className="text-[13px] text-slate-500">
                              Source: {anomaly.source} · {LINEAGE_LABELS[anomaly.lineage] || anomaly.lineage}
                            </p>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-5 pt-1 text-[13px] font-medium">
                          <button
                            type="button"
                            onClick={() => setExpandedAlertId(isExpanded ? null : anomaly.id)}
                            className="text-slate-700 hover:text-slate-900 transition-colors"
                          >
                            {isExpanded ? "Hide briefing" : "Read full briefing"}
                          </button>
                          <button
                            type="button"
                            onClick={() => selectStationAndFocus(matchedStation || TELEMETRY_STATIONS[0], true, true)}
                            className="text-sky-700 hover:text-sky-900 transition-colors"
                          >
                            View on map
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInvestigateTrigger(anomaly)}
                            className="text-sky-700 hover:text-sky-900 transition-colors"
                          >
                            Open dossier &rarr;
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Short-Term Risk Outlook (Clean 3-Column Hairline Grid, No Heavy Boxes) */}
            <section className="pt-2">
              <div className="mb-6">
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  Short-term risk outlook
                </h2>
                <p className="text-[14px] font-normal text-slate-500 mt-1">
                  Hazard likelihood estimates over the next 90 minutes to 6 hours.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-slate-200/80">
                {PREDICTIVE_GAUGES.map(gauge => {
                  const scoreTone = gauge.tone === "crit"
                    ? "text-red-700"
                    : gauge.tone === "high"
                    ? "text-orange-700"
                    : "text-amber-800";

                  return (
                    <div key={gauge.id} className="space-y-3">
                      <div>
                        <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                          {gauge.label}
                        </h3>
                        <div className="text-[13px] font-normal text-slate-500 mt-0.5">
                          {gauge.catchmentFocus} · {gauge.timeframe}
                        </div>
                      </div>

                      <div className="flex items-baseline gap-2.5">
                        <span className={`text-[30px] font-bold tracking-tight tabular-nums leading-none ${scoreTone}`}>
                          {gauge.score}%
                        </span>
                        <span className="text-[13px] font-medium text-slate-600">
                          {gauge.level} · {LINEAGE_LABELS[gauge.lineage] || gauge.lineage}
                        </span>
                      </div>

                      <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${gauge.score}%`, backgroundColor: gauge.barColor }}
                        />
                      </div>

                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        {gauge.plainTrigger}
                      </p>

                      <p className="text-[13px] font-normal text-slate-500 leading-relaxed">
                        Areas to watch: {gauge.watchAreas}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: THRESHOLDS & ACTIONS (SPACIOUS SINGLE-COLUMN + LOG)        */}
        {/* ================================================================= */}
        {activeTab === "controls" && (
          <div className="max-w-4xl space-y-12">
            {/* Role Context & Guided Controls */}
            <section className="space-y-2">
              <div className="pb-6 border-b border-slate-200/80 space-y-1.5">
                <div className="text-[13px] font-normal text-slate-500 tabular-nums">
                  {currentRoleObj.roleTitle} ({currentRoleObj.authorityLevel}) · Focused gauge: {activeStation.shortName} ({activeStation.stationId})
                </div>
                <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                  {roleSectionHeading}
                </h2>
                <p className="text-[14px] sm:text-[15px] font-normal text-slate-600 leading-relaxed">
                  {currentRoleObj.guidance}
                </p>
              </div>

              {/* CITIZEN: Public Safety, Road Status & Helplines */}
              {activeRole === "citizen" && (
                <div className="divide-y divide-slate-200/80">
                  <div className="py-6 space-y-2">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-red-700">
                      <span className="w-2 h-2 rounded-full bg-red-600" />
                      <span>River &amp; flood safety · Red Alert</span>
                    </div>
                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                      Mandakini &amp; Alaknanda riverbanks are currently unsafe
                    </h3>
                    <ul className="space-y-1.5 text-[14px] sm:text-[15px] font-normal text-slate-600 leading-relaxed list-disc pl-5">
                      <li>Move to higher ground if you live near river ghats or mountain streams.</li>
                      <li>Do not cross flooded footbridges or drive through flowing water.</li>
                      <li>Follow evacuation instructions from district police and SDRF teams.</li>
                    </ul>
                  </div>

                  <div className="py-6 space-y-3">
                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                      Live Char Dham highway status
                    </h3>
                    <div className="divide-y divide-slate-200/70 border-y border-slate-200/70 text-[14px]">
                      {[
                        { road: "NH-107 (Sonprayag)", status: "Closed", tone: "text-red-700" },
                        { road: "NH-58 (Lambagarh)", status: "Restricted", tone: "text-red-700" },
                        { road: "NH-34 (Bhatwari)", status: "Daytime caution", tone: "text-amber-800" },
                        { road: "Dehradun–Haridwar Corridor", status: "Open", tone: "text-emerald-700" }
                      ].map((row, idx) => (
                        <div key={idx} className="py-3 flex items-center justify-between gap-4">
                          <span className="font-medium text-slate-900">{row.road}</span>
                          <span className={`font-semibold ${row.tone}`}>{row.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="py-6 space-y-3">
                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                      24×7 emergency helplines
                    </h3>
                    <div className="divide-y divide-slate-200/70 border-y border-slate-200/70 text-[14px]">
                      {[
                        { label: "State Disaster Control (USDMA)", num: "1070" },
                        { label: "National Emergency / Police", num: "112" },
                        { label: "District Emergency Operations", num: "1077" }
                      ].map((item, idx) => (
                        <div key={idx} className="py-3 flex items-center justify-between gap-4">
                          <span className="text-slate-600">{item.label}</span>
                          <strong className="text-[16px] font-bold text-red-700 tabular-nums">{item.num}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ANALYST: Calibration & Thresholds */}
              {activeRole === "analyst" && (
                <div className="divide-y divide-slate-200/80">
                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-3 max-w-xl flex-1">
                      <div>
                        <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                          Rainfall danger threshold
                        </h3>
                        <p className="text-[14px] font-normal text-slate-600 leading-relaxed mt-1">
                          Sets when automated cloudburst alarms trigger across rain gauges (IMD standard is 65 mm/hr).
                        </p>
                      </div>
                      <div className="space-y-2 max-w-md">
                        <div className="flex items-center justify-between text-[13px] tabular-nums">
                          <span className="text-slate-500">Current trigger</span>
                          <strong className="font-semibold text-red-700">{rainfallDangerThreshold} mm/hr</strong>
                        </div>
                        <input
                          type="range"
                          min="50"
                          max="100"
                          step="1"
                          aria-label="Rainfall danger threshold slider"
                          value={rainfallDangerThreshold}
                          onChange={(e) => setRainfallDangerThreshold(Number(e.target.value))}
                          className="w-full accent-sky-600 cursor-pointer"
                        />
                        <div className="flex items-center justify-between text-[12px] text-slate-500 tabular-nums">
                          <span>50 mm/hr</span>
                          <span>65 IMD</span>
                          <span>100 mm/hr</span>
                        </div>
                        <p className="text-[13px] text-slate-500 tabular-nums">
                          Breaching now:{" "}
                          <strong className="font-semibold text-slate-900">
                            {stationsExceedingThreshold.length} {stationsExceedingThreshold.length === 1 ? "station" : "stations"}
                          </strong>
                          {stationsExceedingThreshold.length > 0 && ` (${stationsExceedingThreshold.map(s => s.shortName).join(", ")})`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleExecuteRoleDecision(
                        `Calibrated rainfall danger threshold to ${rainfallDangerThreshold} mm/hr`,
                        `${catchmentFilter} · IMD AWS`
                      )}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      Apply Threshold ({rainfallDangerThreshold} mm/hr)
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        River gauge datum offset ({activeStation.shortName})
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Corrects ultrasonic stage readings when silt or debris shifts the riverbed baseline.
                      </p>
                      <p className="text-[13px] text-slate-500 tabular-nums pt-1">
                        Raw stage: <strong className="font-semibold text-slate-900">{activeStation.waterLevelM} m</strong> ·
                        Adjusted: <strong className="font-semibold text-sky-700">{activeStageInfo.effectiveStage} m</strong> (+{sensorCalibrationOffsetM.toFixed(2)}m)
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const nextOffset = Number((sensorCalibrationOffsetM + 0.15).toFixed(2));
                          setSensorCalibrationOffsetM(nextOffset);
                          handleExecuteRoleDecision(
                            `Calibrated gauge datum offset (+${nextOffset}m) on ${activeStation.stationId}`,
                            `${activeStation.name}`
                          );
                        }}
                        className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-[13px] font-semibold transition-colors"
                      >
                        Add +0.15m Offset
                      </button>
                      {sensorCalibrationOffsetM > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSensorCalibrationOffsetM(0.0);
                            handleExecuteRoleDecision(
                              `Reset gauge datum offset to 0.00m on ${activeStation.stationId}`,
                              `${activeStation.name}`
                            );
                          }}
                          className="px-3 py-2 text-[13px] font-medium text-slate-600 hover:text-slate-900 transition-colors"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className={`w-2 h-2 rounded-full ${flashFloodSignedOff ? "bg-emerald-600" : "bg-red-600"}`} />
                        <span className={flashFloodSignedOff ? "text-emerald-700" : "text-red-700"}>
                          {flashFloodSignedOff ? "Trigger issued" : "SEOC sign-off needed"}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Flash-flood trigger sign-off
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Verifies the {activeStation.rainfall1h} mm/hr rainfall reading and river rise for {activeStation.catchment} Basin ({activeStation.eventId}) so SEOC can declare Red Alert.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFlashFloodSignedOff(true);
                        handleExecuteRoleDecision(
                          `Issued flash-flood trigger for ${activeStation.stationId} (${activeStation.rainfall1h} mm/hr)`,
                          `${activeStation.catchment} Basin · ${activeStation.eventId}`
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {flashFloodSignedOff ? "Re-issue Flash-Flood Trigger" : "Issue Flash-Flood Trigger"}
                    </button>
                  </div>
                </div>
              )}

              {/* AUTHORITY: Executive Sign-Off */}
              {activeRole === "authority" && (
                <div className="divide-y divide-slate-200/80">
                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className={`w-2 h-2 rounded-full ${catchmentRedAlertDeclared ? "bg-red-600" : "bg-amber-600"}`} />
                        <span className={catchmentRedAlertDeclared ? "text-red-700" : "text-amber-800"}>
                          {catchmentRedAlertDeclared ? "Red Alert active" : "Currently Orange Watch"}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        {catchmentRedAlertDeclared ? "Catchment Red Alert declared" : "Escalate to basin Red Alert"}
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Places Rudraprayag, Chamoli, and Tehri Garhwal district EOCs on highest emergency alert and unlocks contingency funds.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCatchmentRedAlertDeclared(true);
                        handleExecuteRoleDecision(
                          "Declared catchment RED ALERT across Mandakini & Alaknanda",
                          "Rudraprayag, Chamoli & Tehri Garhwal"
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {catchmentRedAlertDeclared ? "Re-confirm Red Alert" : "Declare Catchment Red Alert"}
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className={`w-2 h-2 rounded-full ${evacuationOrdered ? "bg-red-600" : "bg-slate-400"}`} />
                        <span className={evacuationOrdered ? "text-red-700" : "text-slate-600"}>
                          {evacuationOrdered ? "Active across 14 villages" : "On standby"}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Riverfront evacuation order
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Directs district magistrates and SDRF teams to evacuate 14 low-lying riverside villages along the Mandakini and Alaknanda valleys.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEvacuationOrdered(true);
                        handleExecuteRoleDecision(
                          "Authorized mandatory evacuation for 14 riverfront villages",
                          "Mandakini & Alaknanda Floodplain"
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-red-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {evacuationOrdered ? "Update Evacuation Order" : "Order Mandatory Evacuation"}
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="flex items-center gap-2 text-[13px] font-medium">
                        <span className={`w-2 h-2 rounded-full ${capBroadcastApproved ? "bg-emerald-600" : "bg-sky-600"}`} />
                        <span className={capBroadcastApproved ? "text-emerald-700" : "text-sky-700"}>
                          {capBroadcastApproved ? "Broadcast sent" : "Ready for dispatch"}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        CAP early warning (NDMA SACHET)
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Pushes an official bilingual Hindi &amp; English SMS and cell-broadcast flood alert to 1.48 Lakh citizens in affected valleys.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCapBroadcastApproved(true);
                        handleExecuteRoleDecision(
                          "Approved official CAP broadcast via NDMA SACHET (1.48L recipients)",
                          "Rudraprayag, Joshimath & Devprayag"
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {capBroadcastApproved ? "Send CAP Update" : "Approve CAP Broadcast"}
                    </button>
                  </div>
                </div>
              )}

              {/* RESPONSE: Tactical Field Dispatch */}
              {activeRole === "response" && (
                <div className="divide-y divide-slate-200/80">
                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-[13px] font-medium text-slate-500">
                        {sdrfBoatsStaged ? "6 boats staged at river ghats" : "Currently at battalion HQ"}
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        SDRF flood rescue boats
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Pre-positions 6 inflatable motorboats and swift-water rescue teams at Tilwara and Srinagar ghats ahead of the flood crest.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSdrfBoatsStaged(true);
                        handleExecuteRoleDecision(
                          "Staged 6 SDRF rescue boats at Tilwara & Srinagar ghats",
                          "Mandakini-Alaknanda Confluence"
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {sdrfBoatsStaged ? "Log Boat Status" : "Stage SDRF Boats"}
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-[13px] font-medium text-amber-800">
                        {broExcavatorsDispatched ? "4 excavators dispatched" : "78% corridor landslide risk"}
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        BRO heavy excavators
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Sends 4 heavy earthmovers to NH-107 (Sonprayag) and NH-58 (Lambagarh) for rapid debris clearance.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBroExcavatorsDispatched(true);
                        handleExecuteRoleDecision(
                          "Dispatched 4 BRO excavators to NH-107 & NH-58 hotspots",
                          "NH-107 & NH-58 Corridors"
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {broExcavatorsDispatched ? "Update Dispatch" : "Dispatch BRO Excavators"}
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-[13px] font-medium text-slate-500">
                        {bridgeCordonConfirmed ? "Bridge cordon confirmed" : "Pending ground check"}
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Ground gauge &amp; bridge cordon ({activeStation.shortName})
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Confirms physical staff-gauge reading on site and closes low pedestrian bridges near {activeStation.shortName}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBridgeCordonConfirmed(true);
                        handleExecuteRoleDecision(
                          `Verified ground gauge & cordoned bridges near ${activeStation.stationId}`,
                          `${activeStation.name}`
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {bridgeCordonConfirmed ? "Re-verify Cordon" : "Confirm Ground Cordon"}
                    </button>
                  </div>
                </div>
              )}

              {/* RESEARCHER: Read-only Model Metrics & Dataset Export */}
              {activeRole === "researcher" && (
                <div className="divide-y divide-slate-200/80">
                  <div className="py-6 space-y-1.5">
                    <div className="text-[13px] font-medium text-emerald-700">
                      High calibration fit · Broadcast controls locked
                    </div>
                    <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                      Runoff prediction skill
                    </h3>
                    <div className="text-[16px] font-semibold text-slate-900 tabular-nums pt-1">
                      NSE = 0.88 · KGE = 0.85 · R² = 0.93
                    </div>
                    <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                      90-minute flood crest forecasts stay within ±0.21m error across 14 verified Uttarakhand cloudburst events.
                    </p>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Ground vs. satellite rain bias
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Compares IMD ground rain gauges against NASA GPM satellite estimates (currently −6.4% underestimation in narrow valley cores).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveBiasComparison("IMD_VS_GPM");
                        handleExecuteRoleDecision(
                          "Evaluated IMD AWS vs GPM IMERG bias (+6.4%)",
                          `${activeStation.stationId} · ${activeStation.catchment}`
                        );
                      }}
                      className={`px-4 py-2 rounded-lg text-[13px] font-semibold shrink-0 transition-colors ${
                        activeBiasComparison === "IMD_VS_GPM"
                          ? "bg-sky-600 hover:bg-sky-700 text-white"
                          : "bg-white text-slate-900 border border-slate-300"
                      }`}
                    >
                      Run Bias Comparison
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Export hydrograph series ({activeStation.shortName})
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        {exportedDatasetFormat
                          ? `Ready for download: ${activeStation.stationId}_hydrograph.${exportedDatasetFormat.toLowerCase()}`
                          : `Download calibrated hourly rainfall and river stage measurements for ${activeStation.stationId}.`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setExportedDatasetFormat("CSV");
                          handleExecuteRoleDecision(
                            `Exported CSV hydrograph (${activeStation.stationId})`,
                            `${activeStation.name}`
                          );
                        }}
                        className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold transition-colors"
                      >
                        Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExportedDatasetFormat("JSON");
                          handleExecuteRoleDecision(
                            `Exported JSON hydrograph (${activeStation.stationId})`,
                            `${activeStation.name}`
                          );
                        }}
                        className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-[13px] font-semibold transition-colors"
                      >
                        Export JSON
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* DATA ADMIN: Pipeline & Telemetry Controls */}
              {activeRole === "data-admin" && (
                <div className="divide-y divide-slate-200/80">
                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-[13px] font-medium text-slate-500">
                        Status:{" "}
                        <span className={quarantinedSensors.includes("UK-RUD-04") ? "text-amber-800" : "text-emerald-700"}>
                          {quarantinedSensors.includes("UK-RUD-04") ? "Quarantined" : "Live stream"}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Sensor quarantine (UK-RUD-04)
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Temporarily pulls Basukedar sensor out of automated alerting and switches to backup satellite rain estimates if readings drift.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const isQ = quarantinedSensors.includes("UK-RUD-04");
                        setQuarantinedSensors(isQ ? quarantinedSensors.filter(id => id !== "UK-RUD-04") : [...quarantinedSensors, "UK-RUD-04"]);
                        handleExecuteRoleDecision(
                          isQ ? "Restored sensor UK-RUD-04 to live pool" : "Quarantined drifting sensor UK-RUD-04",
                          "Station UK-RUD-04"
                        );
                      }}
                      className="px-4 py-2 rounded-lg bg-amber-700 hover:bg-red-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      {quarantinedSensors.includes("UK-RUD-04") ? "Restore Sensor" : "Quarantine Sensor"}
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-[13px] font-medium text-emerald-700 tabular-nums">
                        8 of 8 workers healthy · {workerLatencyMs} ms latency
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Ingestion worker pool
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Restarting clears queue backlog and lowers live feed latency across CWC and MOSDAC streams.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setWorkerLatencyMs(148);
                        handleExecuteRoleDecision("Restarted CWC/MOSDAC ingestion workers (148ms)", "SEOC Telemetry Broker");
                      }}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      Restart Ingestion Workers
                    </button>
                  </div>

                  <div className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div className="space-y-1.5 max-w-xl">
                      <div className="text-[13px] font-medium text-emerald-700 tabular-nums">
                        Current packet drop: {packetDropRate}
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 tracking-normal">
                        Packet integrity checksum
                      </h3>
                      <p className="text-[14px] font-normal text-slate-600 leading-relaxed">
                        Verifies telemetry checksums across all {liveModalityCount} online gauges to ensure zero corrupted river stage packets.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setPacketDropRate("0.02%");
                        handleExecuteRoleDecision("Audited telemetry packet checksums (0.02% drop)", "All 142 Stations");
                      }}
                      className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-[13px] font-semibold shrink-0 transition-colors"
                    >
                      Verify Checksums
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Clean Tabular Session Decision Log */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-[18px] font-semibold tracking-tight text-slate-900">
                    {activeRole === "citizen" ? "Latest official EOC updates" : "Session decision log"}
                  </h2>
                  <p className="text-[13px] font-normal text-slate-500 mt-0.5">
                    {activeRole === "citizen"
                      ? "Recent verified actions taken by state disaster authorities."
                      : "Chronological record of calibrations, alerts, and operational sign-offs."}
                  </p>
                </div>
                <span className="text-[13px] font-normal text-slate-500 tabular-nums">
                  {decisionExecutionLog.length} recorded
                </span>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/70 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="border-b border-slate-200/80 text-slate-500">
                      <tr>
                        <th className="py-3.5 px-4 font-medium">Time</th>
                        <th className="py-3.5 px-4 font-medium">Action taken</th>
                        <th className="py-3.5 px-4 font-medium">Role</th>
                        <th className="py-3.5 px-4 font-medium">Target area</th>
                        <th className="py-3.5 px-4 text-right font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70">
                      {decisionExecutionLog.slice(0, 6).map(entry => (
                        <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 text-slate-500 tabular-nums whitespace-nowrap">{entry.timestamp}</td>
                          <td className="py-3.5 px-4 font-medium text-slate-900">{entry.actionTitle}</td>
                          <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{entry.officer}</td>
                          <td className="py-3.5 px-4 text-slate-600">{entry.target}</td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap font-medium text-emerald-700">
                            {entry.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    );
  };

  window.DisasterViews = window.DisasterViews || {};
  window.DisasterViews.HazardMonitoringView = HazardMonitoringView;
  window.HazardMonitoringView = HazardMonitoringView;
})();
