/* Demo data for the CRM workspace.
   EVERY company, person, publication and news story here is fictional.
   Emails use the reserved .example domain and phone numbers use Ofcom's
   reserved drama range. Dates are stored as offsets from "today" so the
   workspace never looks stale. */

const SELLER = { name: "Lozada", what: "cold-chain monitoring, traceability and route planning for food distributors" };
const ME = { name: "Sarah Beltrán", role: "Account Executive, Cold Chain", team: "cold" };

const TEAMS = {
  cold: { name: "Cold Chain", focus: "Dairy, frozen and seafood", lead: "Sarah Beltrán", color: "#2f6f9f" },
  produce: { name: "Fresh Produce", focus: "Growers, packers and importers", lead: "Tom Ashby", color: "#4c7a34" },
  food: { name: "Foodservice & Wholesale", focus: "Catering supply and dry goods", lead: "Leila Haddad", color: "#9a5b2e" },
};

const STAGES = [
  ["appointmentscheduled", "Discovery"],
  ["qualifiedtobuy", "Qualified"],
  ["presentationscheduled", "Proposal"],
  ["decisionmakerboughtin", "Verbal yes"],
  ["contractsent", "Contract sent"],
  ["closedwon", "Won"],
];

// [id, team, name, city, owner, annualValue, status, health, depots, vehicles, renewalInDays, products, summary]
const ACCOUNT_ROWS = [
  ["northgate", "cold", "Northgate Dairy Distribution", "Leeds", "Sarah Beltrán", 86400, "Customer", "at-risk", 4, 62, 54, ["Temperature sensors", "Traceability"], "Chilled dairy to 900+ retailers across Yorkshire. Renewal is close and the recall puts our traceability data in the spotlight."],
  ["harbourline", "cold", "Harbourline Seafoods", "Grimsby", "Sarah Beltrán", 64200, "Customer", "at-risk", 2, 28, 141, ["Temperature sensors"], "Chilled and frozen fish for restaurants and grocers. Single sensor product today, so there is room to add route planning."],
  ["polarcrate", "cold", "Polar Crate Frozen Foods", "Swindon", "Dan Whitlock", 118000, "Customer", "healthy", 5, 94, 212, ["Temperature sensors", "Route planning"], "Fast-growing frozen distributor. Champion in operations, strong usage."],
  ["meadowvale", "cold", "Meadowvale Creameries", "Taunton", "Dan Whitlock", 39500, "Prospect", "watch", 1, 19, null, [], "Creamery that distributes its own range. Evaluating us against spreadsheets and a cheaper logger."],
  ["fenland", "produce", "Fenland Fresh Co-op", "Spalding", "Tom Ashby", 72800, "Customer", "watch", 3, 47, 88, ["Route planning", "Traceability"], "Grower co-operative with 40 members. Seasonal peaks drive most support volume."],
  ["orchardrow", "produce", "Orchard Row Produce", "Hereford", "Tom Ashby", 28600, "Customer", "healthy", 1, 16, 167, ["Traceability"], "Top-fruit packer. Small, loyal, happy to be a reference."],
  ["saltmarsh", "produce", "Saltmarsh Greens", "Chichester", "Inés Romero", 51000, "Prospect", "healthy", 2, 31, null, [], "Salad and leaf supplier to two grocery chains. Audit deadline is pushing them to buy."],
  ["citrusquay", "produce", "Citrus Quay Imports", "Southampton", "Inés Romero", 93500, "Customer", "watch", 2, 38, 36, ["Temperature sensors", "Traceability"], "Imports citrus and tropical fruit. Margins depend on getting containers off the quay quickly."],
  ["copperpot", "food", "Copper Pot Foodservice", "Birmingham", "Leila Haddad", 104500, "Customer", "healthy", 3, 71, 119, ["Route planning", "Temperature sensors"], "Supplies schools, care homes and pubs across the Midlands."],
  ["brindle", "food", "Brindle & Sons Wholesale", "Manchester", "Leila Haddad", 77300, "Customer", "at-risk", 2, 43, 73, ["Route planning"], "Third-generation wholesaler. Ordering systems are old and fragile."],
  ["larkspur", "food", "Larkspur Catering Supply", "Bristol", "Sam Pereira", 33900, "Prospect", "watch", 1, 22, null, [], "Independent catering supplier. Budget-conscious, decision sits with the founder."],
  ["eastbank", "food", "Eastbank Dry Goods", "London", "Sam Pereira", 58700, "Customer", "healthy", 2, 26, 244, ["Traceability"], "Ambient goods for independent grocers. Expanding by acquisition."],
];

// [accountId, name, role, kind, lastContactDaysAgo]
const CONTACT_ROWS = [
  ["northgate", "Gareth Pryce", "Operations Director", "Decision maker", 3],
  ["northgate", "Anika Shah", "Quality & Compliance Manager", "Champion", 1],
  ["northgate", "Colm Devlin", "Transport Supervisor", "User", 18],
  ["harbourline", "Ruth Kettering", "Managing Director", "Decision maker", 26],
  ["harbourline", "Ollie Strand", "Depot Manager", "Champion", 6],
  ["polarcrate", "Hannah Voss", "Head of Operations", "Champion", 4],
  ["polarcrate", "Marcus Bell", "Finance Director", "Decision maker", 21],
  ["meadowvale", "Josie Amery", "Operations Director", "Decision maker", 2],
  ["meadowvale", "Ben Tolland", "Dispatch Lead", "User", 12],
  ["fenland", "Peter Adeyemi", "Co-op Manager", "Decision maker", 9],
  ["fenland", "Sian Rowlands", "Packhouse Lead", "Champion", 5],
  ["orchardrow", "Maddie Cole", "Owner", "Decision maker", 15],
  ["saltmarsh", "Arjun Mehta", "Technical Manager", "Champion", 2],
  ["saltmarsh", "Fiona Garside", "Commercial Director", "Decision maker", 14],
  ["citrusquay", "Lucía Ferrer", "Supply Chain Director", "Decision maker", 8],
  ["citrusquay", "Nate Okoro", "Port Logistics Coordinator", "User", 4],
  ["copperpot", "Denise Holloway", "Managing Director", "Decision maker", 11],
  ["copperpot", "Ravi Sandhu", "Fleet Manager", "Champion", 3],
  ["brindle", "Michael Brindle", "Director", "Decision maker", 19],
  ["brindle", "Carys Morgan", "Warehouse Systems Lead", "Champion", 2],
  ["larkspur", "Theo Larkin", "Founder", "Decision maker", 7],
  ["eastbank", "Yasmin Qureshi", "Chief Operating Officer", "Decision maker", 10],
  ["eastbank", "Louis Grant", "Compliance Officer", "User", 29],
];

// [id, accountId, name, value, stage, closeInDays, contact, nextStep]
const DEAL_ROWS = [
  ["d1", "northgate", "Northgate renewal + 2 depots", 104000, "presentationscheduled", 41, "Gareth Pryce", "Walk Gareth through the revised proposal"],
  ["d2", "harbourline", "Route planning add-on", 21500, "qualifiedtobuy", 63, "Ollie Strand", "Share two-week pilot plan"],
  ["d3", "polarcrate", "Newport depot rollout", 38400, "decisionmakerboughtin", 17, "Hannah Voss", "Get Marcus to confirm budget line"],
  ["d4", "meadowvale", "Meadowvale first fleet", 39500, "appointmentscheduled", 74, "Josie Amery", "Run site visit at Taunton"],
  ["d5", "fenland", "Member traceability portal", 26000, "presentationscheduled", 34, "Peter Adeyemi", "Present to the co-op committee"],
  ["d6", "saltmarsh", "Audit-ready traceability", 51000, "contractsent", 9, "Fiona Garside", "Chase signature before audit window"],
  ["d7", "citrusquay", "Container sensor expansion", 29800, "qualifiedtobuy", 52, "Lucía Ferrer", "Quantify spoilage from last quarter"],
  ["d8", "copperpot", "Schools contract vehicles", 46200, "appointmentscheduled", 80, "Ravi Sandhu", "Scope the new routes with Ravi"],
  ["d9", "brindle", "Hosted ordering integration", 18900, "qualifiedtobuy", 58, "Carys Morgan", "Technical call on order export"],
  ["d10", "larkspur", "Larkspur starter package", 14400, "presentationscheduled", 22, "Theo Larkin", "Answer pricing questions"],
  ["d11", "eastbank", "Acquired-site onboarding", 24600, "appointmentscheduled", 67, "Yasmin Qureshi", "Map the second site's systems"],
  ["d12", "orchardrow", "Traceability renewal", 28600, "closedwon", -12, "Maddie Cole", "Ask for a reference quote"],
];

// [id, accountId, subject, priority, status, openedHoursAgo, contact, detail]
const TICKET_ROWS = [
  ["T-2041", "northgate", "Batch trace export timing out", "URGENT", "Waiting on us", 5, "Anika Shah", "Export of sensor history for the affected yoghurt batch fails after 30 seconds. Needed for the recall file."],
  ["T-2038", "harbourline", "Sensors offline at Grimsby cold store 2", "URGENT", "New", 3, "Ollie Strand", "Eleven sensors stopped reporting overnight."],
  ["T-2033", "brindle", "Route sync failing since this morning", "HIGH", "Waiting on us", 9, "Carys Morgan", "Orders are not reaching the route planner."],
  ["T-2027", "fenland", "Driver app loses signal near packhouse", "MEDIUM", "Waiting on client", 50, "Sian Rowlands", "Asked for handset model and app version."],
  ["T-2024", "citrusquay", "False high-temperature alerts on reefer 7", "HIGH", "Waiting on us", 30, "Nate Okoro", "Probe may need recalibration."],
  ["T-2019", "polarcrate", "Add 12 users for Newport depot", "LOW", "New", 20, "Hannah Voss", "User list attached."],
  ["T-2011", "copperpot", "Invoice shows old vehicle count", "LOW", "Waiting on us", 74, "Denise Holloway", "Billing shows 68 vehicles, they run 71."],
  ["T-2004", "eastbank", "Compliance report missing supplier IDs", "MEDIUM", "Resolved", 160, "Louis Grant", "Fixed in last release."],
];

// [id, accountId, contact, type, title, dueInDays, why]
const FOLLOWUP_ROWS = [
  ["f1", "saltmarsh", "Fiona Garside", "Call", "Chase the signed contract", -1, "Audit window opens soon and the contract went out 6 days ago."],
  ["f2", "meadowvale", "Josie Amery", "Email", "Confirm Taunton site visit date", -2, "Josie asked for two options last week."],
  ["f3", "northgate", "Anika Shah", "Call", "Update on trace export fix", 0, "Urgent ticket T-2041 is blocking their recall file."],
  ["f4", "larkspur", "Theo Larkin", "Email", "Send pricing comparison", 0, "Theo wants monthly and annual side by side."],
  ["f5", "polarcrate", "Marcus Bell", "Meeting", "Budget sign-off for Newport", 2, "Verbal yes from operations, finance not yet confirmed."],
  ["f6", "fenland", "Peter Adeyemi", "Meeting", "Prepare committee presentation", 4, "Committee meets once a month."],
  ["f7", "citrusquay", "Lucía Ferrer", "Call", "Renewal conversation", 5, "Renewal is 36 days away."],
  ["f8", "orchardrow", "Maddie Cole", "Email", "Request a reference quote", 9, "Renewed happily 12 days ago."],
  ["f9", "eastbank", "Yasmin Qureshi", "Call", "Discovery on acquired site", 12, "Second site runs different systems."],
];

// [accountId, daysAgo, type, who, text]
const ACTIVITY_ROWS = [
  ["northgate", 1, "Call", "Sarah Beltrán", "Anika flagged a temperature excursion on one chilled route. Promised sensor history."],
  ["northgate", 3, "Meeting", "Sarah Beltrán", "Quarterly review. Gareth wants two more depots included at renewal."],
  ["northgate", 12, "Email", "Sarah Beltrán", "Sent draft renewal terms."],
  ["harbourline", 6, "Call", "Sarah Beltrán", "Ollie interested in route planning for the restaurant round."],
  ["harbourline", 26, "Email", "Sarah Beltrán", "Shared annual usage summary with Ruth."],
  ["polarcrate", 4, "Meeting", "Dan Whitlock", "Hannah confirmed Newport opens in spring."],
  ["meadowvale", 2, "Email", "Dan Whitlock", "Josie asked for site visit dates."],
  ["fenland", 5, "Call", "Tom Ashby", "Sian reports patchy signal at the packhouse."],
  ["saltmarsh", 6, "Email", "Inés Romero", "Contract sent to Fiona."],
  ["citrusquay", 4, "Call", "Inés Romero", "Nate reports repeat alerts on reefer 7."],
  ["copperpot", 3, "Meeting", "Leila Haddad", "Ravi expects more school routes next term."],
  ["brindle", 2, "Call", "Leila Haddad", "Carys says the ordering server is overdue for replacement."],
  ["larkspur", 7, "Meeting", "Sam Pereira", "Demo went well. Price is the open question."],
  ["eastbank", 10, "Call", "Sam Pereira", "Yasmin mentioned an acquisition in progress."],
  ["orchardrow", 12, "Email", "Tom Ashby", "Renewal signed."],
];

// FICTIONAL news. severity: critical | high | medium | opportunity
const ALERT_ROWS = [
  { id: "n1", account: "harbourline", hours: 2, severity: "critical", source: "Humber Trade Wire",
    headline: "Overnight fire damages Harbourline cold store in Grimsby",
    body: "Crews contained a fire in one of two cold stores. No injuries reported. The company says deliveries will be rerouted through its second unit.",
    why: "Their sensors at that store went offline (ticket T-2038). Product safety decisions depend on temperature history from before the fire.",
    play: ["Call Ollie Strand, not by email", "Pull sensor history up to the outage and send it unprompted", "Offer loan sensors for the second unit", "Pause the add-on sales conversation"],
    contact: "Ollie Strand" },
  { id: "n2", account: "northgate", hours: 6, severity: "critical", source: "Dairy Supply Bulletin",
    headline: "Northgate Dairy recalls yoghurt batch after chilled-chain fault",
    body: "The distributor has withdrawn one batch as a precaution after a temperature excursion on a delivery route.",
    why: "They need our traceability export to scope the recall, and the export is failing (ticket T-2041). Renewal is 54 days away.",
    play: ["Escalate T-2041 to engineering today", "Send a manual export while the fix is in progress", "Give Anika a named contact and update times", "Brief Gareth only after the data is delivered"],
    contact: "Anika Shah" },
  { id: "n3", account: "brindle", hours: 9, severity: "high", source: "North West Business Desk",
    headline: "Brindle & Sons reports cyber incident disrupting orders",
    body: "The wholesaler says its ordering system is offline and staff are taking orders by phone while specialists investigate.",
    why: "Ticket T-2033 (route sync) is likely a symptom. Do not reconnect integrations until their IT team confirms it is safe.",
    play: ["Ask Carys whether to disable the integration key", "Offer manual route upload as a stopgap", "Loop in our security lead", "Log every action on the account"],
    contact: "Carys Morgan" },
  { id: "n4", account: "fenland", hours: 20, severity: "high", source: "Lincolnshire Growers Weekly",
    headline: "Flooding cuts main access to Fenland Fresh packhouse",
    body: "Heavy rain has closed the usual lorry route. The co-op expects collections to be delayed for several days.",
    why: "Drivers need new routes now. This is a direct use of route planning they already pay for.",
    play: ["Offer a call to rebuild routes around the closure", "Send the road-closure setup guide to Sian", "Check the signal issue on T-2027 will not affect diversions"],
    contact: "Sian Rowlands" },
  { id: "n5", account: "citrusquay", hours: 28, severity: "high", source: "Port & Freight Report",
    headline: "Quayside terminal walkout threatens fruit container backlog",
    body: "A five-day stoppage at the terminal Citrus Quay uses could leave refrigerated containers waiting on the quay.",
    why: "Containers sitting longer raises spoilage risk and makes temperature monitoring more valuable. Renewal is close.",
    play: ["Fix reefer 7 alerts before the stoppage starts", "Set up dwell-time alerts for waiting containers", "Bring spoilage figures into the renewal call"],
    contact: "Nate Okoro" },
  { id: "n6", account: "meadowvale", hours: 47, severity: "medium", source: "West Country Food Journal",
    headline: "Meadowvale Creameries appoints new operations director",
    body: "Josie Amery takes over operations with a remit to modernise distribution.",
    why: "A new director often reviews suppliers in the first 90 days. She is already our contact.",
    play: ["Congratulate Josie", "Frame the site visit around her first-90-day goals"],
    contact: "Josie Amery" },
  { id: "n7", account: "copperpot", hours: 52, severity: "opportunity", source: "Midlands Catering News",
    headline: "Copper Pot wins three-year schools supply contract",
    body: "The foodservice firm will add vehicles and delivery routes from next term.",
    why: "More vehicles means more licences and a reason to review route capacity now.",
    play: ["Congratulate Denise", "Scope new routes with Ravi", "Update the open deal value"],
    contact: "Ravi Sandhu" },
  { id: "n8", account: "polarcrate", hours: 75, severity: "opportunity", source: "Logistics South West",
    headline: "Polar Crate confirms new Newport frozen depot",
    body: "The company expects the site to open in spring with around 20 vehicles.",
    why: "Backs the open Newport deal. Finance sign-off is the missing step.",
    play: ["Send Marcus a one-page rollout cost", "Agree sensor install dates with Hannah"],
    contact: "Marcus Bell" },
  { id: "n9", account: "eastbank", hours: 96, severity: "opportunity", source: "Independent Grocer Gazette",
    headline: "Eastbank Dry Goods to acquire a rival wholesaler",
    body: "The deal adds a second warehouse and several hundred independent grocery customers.",
    why: "The acquired site needs traceability. Move before they standardise on another tool.",
    play: ["Call Yasmin about integration plans", "Offer a systems audit of the new site"],
    contact: "Yasmin Qureshi" },
];
