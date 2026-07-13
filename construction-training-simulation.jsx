import React, { useState, useEffect, useRef } from "react";
import {
  DollarSign, Clock, Wrench, HardHat, Users, PiggyBank, Building2, ArrowRight,
  RotateCcw, User, Lock, Timer, CheckCircle2, AlertCircle, RefreshCw, Trash2, LogOut,
} from "lucide-react";

/* ---------------------------------- tokens ---------------------------------- */
const COLORS = {
  bgDeep: "#0F1D26", bgPanel: "#16303F", paper: "#ECE4D3", paperDim: "#D9CFB8",
  ink: "#1E1B16", inkDim: "#5B5344", line: "rgba(236,228,211,0.10)",
  textLight: "#ECE4D3", textMuted: "rgba(236,228,211,0.55)",
  safety: "#E85D25", caution: "#F2B705", good: "#4F9D69", bad: "#C1443B",
};
function metricColor(v) {
  if (v <= 25) return COLORS.bad;
  if (v <= 50) return COLORS.safety;
  if (v <= 72) return COLORS.caution;
  return COLORS.good;
}
const METRIC_META = [
  { key: "cost", label: "COST", icon: DollarSign },
  { key: "schedule", label: "SCHEDULE", icon: Clock },
  { key: "quality", label: "QUALITY", icon: Wrench },
  { key: "safety", label: "SAFETY", icon: HardHat },
  { key: "stakeholder", label: "STAKEHOLDER", icon: Users },
];
const EFFECT_LABEL = { cost: "COST", schedule: "SCHED", quality: "QUAL", safety: "SAFE", stakeholder: "STAKE" };
const PHASES = { 1: "Land, Approvals & Design", 2: "Procurement & Mobilization", 3: "Construction Execution", 4: "Commissioning & Closeout" };
function phaseForTurn(turn) {
  if (turn <= 5) return 1;
  if (turn <= 8) return 2;
  if (turn <= 16) return 3;
  return 4;
}
const TOTAL_TURNS = 20;
const START_CONTINGENCY = 70;
const ROUND_SECONDS = 45;
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "Train@2026"; // change both before running your session
const TIER_LABELS = ["Best Practice", "Acceptable Trade-off", "Reactive / Risky"];
const TIER_POINTS = [10, 6, 2];

/* ---------------------------------- events ---------------------------------- */
const EVENTS = [
  { id: "row", phase: 1, category: "Land & Regulatory", title: "Right-of-Way Delay", desc: [
    "Survey teams report that two landowners along Chainage 14+200 to 15+800 have refused entry, blocking excavation on a stretch that includes a planned box culvert. Talks with the district land acquisition office have stalled for the third week running.",
    "This section sits on the critical path — the culvert must be cast before the embankment above it can begin, and three downstream work fronts are already sequenced against this milestone. Every week of delay here pushes the entire earthwork program to the right.",
    "The site team wants a decision today: escalate through legal channels, sit down with the landowners directly, or hold position and let due process run its course." ],
    choices: [
      { label: "Expedite via legal settlement", spend: 12, effects: { schedule: 6, stakeholder: -4 } },
      { label: "Negotiate directly with landowners", spend: 5, effects: { schedule: 2, stakeholder: 3 } },
      { label: "Wait for due process", spend: 0, effects: { schedule: -8, stakeholder: -2 } } ] },

  { id: "forest", phase: 1, category: "Land & Regulatory", title: "Environmental Clearance Pending", desc: [
    "The state forest department has raised a query on your environmental impact assessment, specifically around tree enumeration near the reserve forest boundary. Until the query is answered and cleared, work on three adjoining fronts is legally frozen.",
    "This isn't a paperwork formality. Continuing work without clearance exposes the project to a stop-work order and potential penalties under environmental law, and could damage the relationship with the regulator for the rest of the contract — but every day the fronts sit idle, the schedule buffer built into this phase shrinks.",
    "You need to decide how hard to push to get this resolved, and how much of the surrounding program you're willing to keep moving in the meantime." ],
    choices: [
      { label: "Hire consultant to fast-track review", spend: 10, effects: { schedule: 4, quality: 2 } },
      { label: "Resubmit with minor revisions", spend: 4, effects: { schedule: -2, quality: 1 } },
      { label: "Proceed on unaffected fronts only", spend: 0, effects: { schedule: -5, stakeholder: -3 } } ] },

  { id: "design-revision", phase: 1, category: "Planning & Design", title: "Client Requests Design Revision", desc: [
    "After reviewing the Issued-for-Construction drawings, the client's design team has asked for a realignment near the Km 22 interchange, citing a conflict with a planned service road that wasn't shown in the original brief.",
    "A rushed change here risks introducing a design error into a structure that's already been ordered in steel — rework after fabrication is far more expensive than catching it now. At the same time, the client is anxious about interchange geometry, and any delay in responding will be read as the contractor stalling.",
    "The design office is waiting on your instruction: run a full constructability review, make a fast revision without deep checking, or hold your ground on the original design." ],
    choices: [
      { label: "Full redesign with constructability review", spend: 8, effects: { quality: 5, schedule: -4 } },
      { label: "Quick revision, skip deep review", spend: 3, effects: { schedule: -1, quality: -3 } },
      { label: "Push back, hold the original design", spend: 0, effects: { stakeholder: -6, schedule: 1 } } ] },

  { id: "geotech", phase: 1, category: "Planning & Design", title: "Unexpected Soil Conditions", desc: [
    "Fresh boreholes at the proposed pier locations for the river crossing have come back showing soft, compressible clay well below what the original geotechnical report indicated. The design team flags that the current foundation type may not be adequate.",
    "Foundations are the one place where cutting corners doesn't show up until years later, in settlement, cracking, or worse. But a full re-investigation could add weeks to a structure that's already tight on schedule, and the client is asking pointed questions about why the original survey missed this.",
    "The structural engineer needs your call before piling can proceed: investigate further, adjust the design with added safety margin, or continue as designed." ],
    choices: [
      { label: "Commission additional investigation", spend: 9, effects: { quality: 4, schedule: -3 } },
      { label: "Adjust foundation design, add margin", spend: 4, effects: { cost: -3, quality: 2 } },
      { label: "Proceed with the original design", spend: 0, effects: { quality: -8, safety: -5 } } ] },

  { id: "utility-shift", phase: 1, category: "Land & Regulatory", title: "Buried Utility Conflict", desc: [
    "Excavation for a foundation pad has struck an unmapped telecom duct running directly beneath the planned footing. The duct wasn't shown on any utility drawing provided during design, and the owner hasn't been officially notified yet.",
    "This duct likely carries live services in the area. Damaging it further, or working around it without coordination, risks a service outage, a dispute with the utility owner, and a safety incident from the excavation itself — and it sits squarely under a structure on the critical path.",
    "The site engineer is holding all work at this footing until you decide: pay for emergency relocation, adjust the alignment locally, or halt and wait for the utility owner's schedule." ],
    choices: [
      { label: "Pay owner for emergency relocation", spend: 8, effects: { schedule: 2, cost: -4 } },
      { label: "Reroute the alignment locally", spend: 3, effects: { schedule: -3, quality: -1 } },
      { label: "Halt, wait for the utility owner", spend: 0, effects: { schedule: -7 } } ] },

  { id: "community", phase: 1, category: "Stakeholder Management", title: "Local Community Resistance", desc: [
    "Residents from the adjoining village have blocked the main haul road, citing dust and night-time noise from early earthworks. A crowd has gathered at the site gate and equipment operators are refusing to cross the line.",
    "Community relations set the tone for the rest of the project. A heavy-handed response now can turn a manageable grievance into sustained opposition that follows you through every remaining phase, while an unresolved access blockage stops material and labor movement outright.",
    "The site security head is asking for instructions: fund a liaison office and dust controls, call a public consultation meeting, or push equipment through under police escort." ],
    choices: [
      { label: "Fund liaison office + dust suppression", spend: 10, effects: { stakeholder: 8, schedule: 1 } },
      { label: "Hold a public consultation meeting", spend: 3, effects: { stakeholder: 4, schedule: -1 } },
      { label: "Push through with a police escort", spend: 0, effects: { stakeholder: -10, schedule: 3 } } ] },

  { id: "steel-price", phase: 2, category: "Cost Management", title: "Steel Price Escalation", desc: [
    "Your procurement team reports that international steel prices have jumped 18% in the last ten days, right as the mill order for the main girders is due to be placed. Two other EPC contractors in the region have already locked in supply at the new rate.",
    "This single order represents a meaningful share of the structural steel budget for the entire project. An 18% swing at this volume moves the cost baseline materially, and further delay risks prices moving even higher before you commit.",
    "Procurement needs a decision by end of day: lock in a forward contract now, split the order and buy only part immediately, or delay the order and hope prices soften." ],
    choices: [
      { label: "Lock in a forward contract now", spend: 10, effects: { cost: 2 } },
      { label: "Split the order, buy partial now", spend: 5, effects: { cost: -3 } },
      { label: "Delay the order, hope prices fall", spend: 0, effects: { cost: -6, schedule: -3 } } ] },

  { id: "import-delay", phase: 2, category: "Procurement & Supply Chain", title: "Long-Lead Equipment Delay", desc: [
    "The imported tunnel boring equipment has been sitting at the port for over two weeks, caught in a customs and berthing backlog with no sign of clearing soon. This is the single largest piece of plant mobilized for the underground works.",
    "Every other activity in the tunneling package is sequenced behind this equipment's arrival — crews, temporary works, even the client's monitoring team are standing by. A prolonged delay here doesn't just slip one activity, it stalls an entire package.",
    "The equipment manager wants direction: air-freight the critical components at a premium, re-sequence the program to absorb the wait, or simply wait it out." ],
    choices: [
      { label: "Air-freight the critical components", spend: 14, effects: { schedule: 6, cost: -4 } },
      { label: "Re-sequence works to absorb the delay", spend: 4, effects: { schedule: -2 } },
      { label: "Wait it out", spend: 0, effects: { schedule: -9 } } ] },

  { id: "vendor-insolvency", phase: 2, category: "Procurement & Supply Chain", title: "Key Vendor Insolvency Risk", desc: [
    "Your finance team has picked up signals that the precast concrete supplier, responsible for all segmental units on the elevated section, is showing signs of financial distress. Two recent invoices to sub-suppliers reportedly went unpaid.",
    "If this vendor fails mid-contract, you lose not just a supplier but weeks of qualified lead time on precast units that can't easily be replicated elsewhere at short notice. Acting early gives you options; waiting for confirmed insolvency leaves you with none.",
    "Procurement is asking whether to onboard a backup vendor now, offer an advance payment to stabilize the current one, or continue and simply monitor the situation." ],
    choices: [
      { label: "Onboard a backup vendor immediately", spend: 11, effects: { schedule: 2, cost: -3 } },
      { label: "Advance payment to stabilize vendor", spend: 7, effects: { schedule: 1, cost: -2 } },
      { label: "Continue and monitor", spend: 0, effects: { schedule: -6, quality: -3 } } ] },

  { id: "labor-shortage", phase: 2, category: "Human Resource", title: "Skilled Labor Shortage", desc: [
    "As mobilization ramps up, the site HR team reports a shortfall of certified welders and heavy equipment operators against the manning schedule submitted at contract award. Local hiring has fallen well short of projections.",
    "Skilled trades are the bottleneck for the entire structural works package. Unlike general labor, they can't be sourced overnight, and running structural activities with under-qualified operators raises real safety and quality risk on top of the schedule risk.",
    "You need to decide: recruit from other regions and fund housing, retrain general labor on the job, or proceed understaffed and hope to close the gap later." ],
    choices: [
      { label: "Recruit from other regions + housing", spend: 9, effects: { schedule: 3, cost: -2 } },
      { label: "Retrain general labor on the job", spend: 4, effects: { schedule: -1, quality: -2 } },
      { label: "Proceed understaffed", spend: 0, effects: { schedule: -6, safety: -4 } } ] },

  { id: "contractor-interface", phase: 2, category: "Construction Execution", title: "Contractor Interface Dispute", desc: [
    "The civil works contractor and the systems (E&M) contractor are disputing exactly where their scope boundaries lie at the junction box handover point. Neither is proceeding until the boundary is clarified in writing.",
    "Interface disputes like this are common on multi-package projects, but left unresolved they tend to escalate — each side starts documenting the delay to build a claim against the other, while the actual junction box work simply doesn't happen.",
    "The project controls team wants your call: bring in an independent interface manager, mediate the dispute directly yourself, or let the two contractors work it out between themselves." ],
    choices: [
      { label: "Bring in an independent interface manager", spend: 8, effects: { schedule: 2, stakeholder: 2 } },
      { label: "Mediate directly between contractors", spend: 3, effects: { schedule: 0, stakeholder: 1 } },
      { label: "Let the contractors resolve it themselves", spend: 0, effects: { schedule: -5, stakeholder: -3 } } ] },

  { id: "monsoon", phase: 3, category: "Schedule", title: "Heavy Monsoon Disruption", desc: [
    "An unseasonal spell of heavy rainfall has flooded three active work fronts overnight, including a section where concrete was poured just two days ago. Site access roads are waterlogged and equipment mobility is severely restricted.",
    "Beyond the immediate stoppage, standing water raises real questions about the integrity of the recent pour and the stability of nearby excavated slopes. Pushing through without addressing drainage risks compounding a weather problem into a quality and safety problem.",
    "The site engineer is asking whether to deploy dewatering pumps and temporary shelters, resequence toward indoor and finishing work, or simply pause until the weather clears." ],
    choices: [
      { label: "Deploy dewatering + temporary shelters", spend: 10, effects: { schedule: 3, cost: -3 } },
      { label: "Resequence to indoor / finishing works", spend: 4, effects: { schedule: -1 } },
      { label: "Pause and wait out the weather", spend: 0, effects: { schedule: -7 } } ] },

  { id: "equip-breakdown", phase: 3, category: "Plant & Equipment", title: "Major Equipment Breakdown", desc: [
    "The crawler crane assigned to girder erection has failed a routine inspection mid-shift, with a suspected fault in its load-bearing hydraulics. It's the only crane on site rated for the erection sequence currently underway.",
    "Girder erection is one of the most schedule-sensitive activities in the whole program. Every day this crane is down, the erection sequence and everything scheduled behind it slips in lockstep — and continuing to operate a faulty crane would be a serious safety violation.",
    "The plant manager needs a decision now: air-freight spare parts and expedite the repair, rent a replacement crane locally, or wait for the scheduled repair timeline." ],
    choices: [
      { label: "Air-freight spare parts, expedite repair", spend: 9, effects: { schedule: 3, cost: -2 } },
      { label: "Rent a replacement locally", spend: 6, effects: { schedule: 1, cost: -4 } },
      { label: "Wait for the scheduled repair", spend: 0, effects: { schedule: -6 } } ] },

  { id: "near-miss", phase: 3, category: "Safety", title: "Near-Miss at Height", desc: [
    "A worker on the elevated formwork narrowly avoided a serious fall this morning when an improperly secured scaffold tie gave way under load. No one was injured, but the scaffold section has been cordoned off pending review.",
    "A near-miss is a warning, not an isolated event. If the root cause is a systemic gap in scaffold inspection rather than a one-off error, the next incident may not end without injury — and how you respond here sets the safety tone for the rest of the structural works.",
    "The site safety officer is waiting on your direction: call a full site safety stand-down and audit, run targeted retraining for the crew involved, or log the incident and continue work." ],
    choices: [
      { label: "Full site safety stand-down + audit", spend: 8, effects: { safety: 10, schedule: -3 } },
      { label: "Targeted retraining for the crew", spend: 4, effects: { safety: 5, schedule: -1 } },
      { label: "Log the incident, continue work", spend: 0, effects: { safety: -6, stakeholder: -2 } } ] },

  { id: "ncr-concrete", phase: 3, category: "Quality", title: "Concrete Test Failure", desc: [
    "Cube test results from a recent pour on a load-bearing pier have come back at 82% of the specified 28-day strength, a clear non-conformance. The pour covers a section already scheduled to carry formwork loads next week.",
    "This isn't a cosmetic defect, it's a structural strength shortfall on a load-bearing element, and proceeding without resolving it could compromise the integrity of the structure. At the same time, demolition and repour is expensive and will visibly slip the schedule.",
    "The quality manager has raised a Non-Conformance Report and needs your decision: demolish and repour to spec, commission a third-party structural review before deciding, or accept the pour with an engineer's waiver." ],
    choices: [
      { label: "Demolish and repour to spec", spend: 11, effects: { quality: 8, schedule: -4, cost: -3 } },
      { label: "Commission a third-party structural review", spend: 6, effects: { quality: 3, schedule: -2 } },
      { label: "Accept with an engineer's waiver", spend: 0, effects: { quality: -9, stakeholder: -3 } } ] },

  { id: "congestion", phase: 3, category: "Construction Execution", title: "Congested Work Front", desc: [
    "Four different subcontractor crews have all been scheduled onto the same footprint this week — formwork, rebar, MEP rough-in, and a paving crew are all trying to work the same 200-meter stretch simultaneously.",
    "Beyond the obvious inefficiency, this kind of congestion is where site accidents happen: cranes swinging over occupied work areas, trip hazards from overlapping material stockpiles, and crews working around each other under time pressure.",
    "The site supervisor wants your input: bring in a dedicated logistics coordinator, stagger the crews across shifts, or leave them to sort out the sequencing themselves." ],
    choices: [
      { label: "Bring in a site logistics coordinator", spend: 7, effects: { schedule: 3, safety: 2 } },
      { label: "Stagger shifts across subcontractors", spend: 3, effects: { schedule: 1 } },
      { label: "Let them work it out on site", spend: 0, effects: { schedule: -4, safety: -3 } } ] },

  { id: "payment-delay", phase: 3, category: "Financial", title: "Client Payment Delay", desc: [
    "A certified milestone payment from the client is now 45 days overdue, well beyond the contractual payment period. Several subcontractors have started raising concerns directly with your site team about their own outstanding invoices.",
    "Subcontractor cash flow problems don't stay contained. Crews get pulled to better-paying jobs, material orders get deprioritized, and productivity quietly erodes well before anyone formally stops work — this can unravel weeks of progress on multiple fronts at once.",
    "Your commercial manager wants a decision: bridge the subcontractors from your own contingency reserve, escalate formally to the client's project management office, or let subcontractors slow down until the client pays." ],
    choices: [
      { label: "Bridge subcontractors from contingency", spend: 13, effects: { schedule: 2, stakeholder: 2 } },
      { label: "Escalate formally to the client's PMO", spend: 3, effects: { stakeholder: -1 } },
      { label: "Let subcontractors slow down", spend: 0, effects: { schedule: -6, stakeholder: -4 } } ] },

  { id: "variation-order", phase: 3, category: "Contract & Commercial", title: "Variation Order Dispute", desc: [
    "The client's quantity surveyor is disputing the cost impact you've claimed for a scope change that was approved in principle two months ago. The gap between your claimed value and their assessment is substantial.",
    "Unresolved variation disputes are one of the most common sources of major claims and arbitration on infrastructure contracts. The longer this sits open, the harder it becomes to reconstruct the record, and the more it can sour the broader commercial relationship.",
    "Your commercial team wants direction: engage a claims consultant to build a full record, negotiate a partial settlement now, or absorb the cost to preserve the relationship." ],
    choices: [
      { label: "Engage a claims consultant, build the record", spend: 9, effects: { cost: 3, stakeholder: -2 } },
      { label: "Negotiate a partial settlement", spend: 4, effects: { cost: -1, stakeholder: 1 } },
      { label: "Absorb the cost to preserve the relationship", spend: 0, effects: { cost: -7, stakeholder: 3 } } ] },

  { id: "fuel-spike", phase: 3, category: "Cost Management", title: "Fuel Price Spike", desc: [
    "A regional fuel shortage has pushed diesel prices up sharply overnight, directly affecting the running cost of every piece of heavy equipment on site: excavators, cranes, generators, and the entire haul fleet.",
    "Fuel is a significant recurring cost across the whole construction phase, not a one-time hit. If this price level holds, it compounds week after week across every fleet on site, quietly eating into margin that's hard to claw back later.",
    "The site accountant is asking whether to lock in a bulk fuel supply contract, focus on reducing equipment idle time to cut consumption, or simply absorb the increase for now." ],
    choices: [
      { label: "Lock in a bulk fuel contract", spend: 8, effects: { cost: 1 } },
      { label: "Reduce equipment idle time", spend: 3, effects: { cost: -2 } },
      { label: "Absorb the increase", spend: 0, effects: { cost: -6 } } ] },

  { id: "strike", phase: 3, category: "Human Resource", title: "Labor Strike Over Wages", desc: [
    "Site labor has walked off the job this morning, demanding a wage revision in light of rising local living costs. Roughly 200 workers are gathered outside the site gate, and all active work fronts have gone silent.",
    "A prolonged strike doesn't just cost the days it lasts. It can harden into an adversarial relationship with the workforce that resurfaces at every future flashpoint, and every idle day here cascades directly into schedule slippage across every trade on site.",
    "The HR manager wants your call before this escalates further: negotiate a fair wage adjustment, offer a partial concession with a phased return, or hold firm and wait them out." ],
    choices: [
      { label: "Negotiate a fair wage adjustment", spend: 10, effects: { schedule: 2, stakeholder: 3 } },
      { label: "Partial concession, phased return", spend: 5, effects: { schedule: -2, stakeholder: 1 } },
      { label: "Hold firm, wait them out", spend: 0, effects: { schedule: -8, stakeholder: -5 } } ] },

  { id: "punch-list", phase: 4, category: "Project Closeout", title: "Punch List Pile-Up", desc: [
    "With the handover date three weeks away, the closeout team's punch list has grown to several hundred open items — minor finishing defects, missing signage, incomplete touch-ups — spread across every section of the project.",
    "A long punch list at handover is exactly what damages a client's final impression of the project, regardless of how well the heavy engineering performed, and an incomplete list can also delay the formal completion certificate that triggers final payment.",
    "The closeout manager wants direction: bring in a dedicated closeout crew on extra shifts, focus only on the critical items, or hand over with the list still open." ],
    choices: [
      { label: "Dedicated closeout crew, extra shifts", spend: 9, effects: { schedule: 3, quality: 3 } },
      { label: "Prioritize critical items only", spend: 3, effects: { schedule: 1, quality: -1 } },
      { label: "Hand over with items still open", spend: 0, effects: { quality: -6, stakeholder: -4 } } ] },

  { id: "asbuilt", phase: 4, category: "Technology", title: "As-Built Drawing Discrepancies", desc: [
    "A spot audit of the documentation package has found that several field changes made during construction — reroutes, level adjustments, minor redesigns — were never properly reflected in the as-built drawings being prepared for handover.",
    "As-built accuracy isn't a paperwork nicety. The client's operations and maintenance team will rely on these drawings for the life of the asset, and discrepancies discovered later can trigger disputes over defect liability and erode trust in the whole handover package.",
    "The documentation lead needs your decision: commission a full as-built survey, update only the critical drawings, or hand over the documentation as it currently stands." ],
    choices: [
      { label: "Commission a full as-built survey", spend: 8, effects: { quality: 4, schedule: -2 } },
      { label: "Update critical drawings only", spend: 3, effects: { quality: 1 } },
      { label: "Hand over as-is", spend: 0, effects: { quality: -5, stakeholder: -3 } } ] },

  { id: "final-inspection", phase: 4, category: "Quality", title: "Final Inspection Flags Defects", desc: [
    "The client's final inspection team has walked several sections of the completed works and flagged a list of finishing defects — surface cracking, misaligned fittings, inconsistent paintwork — ahead of the scheduled handover.",
    "How you respond here shapes the client's lasting impression of the project and can directly affect the release of retention money and final sign-off. Disputing legitimate findings risks damaging trust right at the finish line, while full rectification takes time you may not have.",
    "The project manager wants your instruction: carry out full rectification before handover, fix the flagged items and defer the minor ones, or formally dispute the inspection findings." ],
    choices: [
      { label: "Full rectification before handover", spend: 10, effects: { quality: 7, schedule: -3 } },
      { label: "Rectify flagged items, defer minor ones", spend: 5, effects: { quality: 3, schedule: -1 } },
      { label: "Dispute the findings", spend: 0, effects: { stakeholder: -7, quality: -2 } } ] },

  { id: "retention", phase: 4, category: "Financial", title: "Retention Money Dispute", desc: [
    "The client has withheld the scheduled retention money release, citing a handful of unresolved items under the defect liability clause. Your finance team says this holds back a significant amount of working capital right when it's needed for closeout costs.",
    "Retention disputes at this stage can drag on for months if allowed to escalate formally, tying up cash that's already been earned. But pushing too hard on a client relationship you'll need again on future contracts carries its own cost.",
    "Your commercial manager wants a decision: negotiate a phased release backed by a bank guarantee, escalate the matter to the contract dispute board, or accept the delay in payment." ],
    choices: [
      { label: "Negotiate phased release w/ bank guarantee", spend: 7, effects: { cost: 2, stakeholder: 1 } },
      { label: "Escalate to the contract dispute board", spend: 4, effects: { stakeholder: -3, cost: 1 } },
      { label: "Accept the delay in payment", spend: 0, effects: { cost: -5 } } ] },

  { id: "media", phase: 4, category: "Stakeholder Management", title: "Media Scrutiny Over Delays", desc: [
    "A local news outlet has published a story questioning the project's cost overruns and repeated timeline slippage, quoting an anonymous source described as close to the project. The story is gaining traction on social media in the project region.",
    "Public narrative matters on a government-linked infrastructure project. Negative coverage can trigger closer scrutiny from regulators and funders, embolden opposition from other stakeholders, and shape how the project is remembered regardless of how it ultimately performs.",
    "The communications lead wants direction: hold a proactive press briefing with data to counter the narrative, issue a brief holding statement, or make no comment at all." ],
    choices: [
      { label: "Proactive press briefing with data", spend: 6, effects: { stakeholder: 6 } },
      { label: "Issue a brief statement only", spend: 2, effects: { stakeholder: 2 } },
      { label: "No comment", spend: 0, effects: { stakeholder: -6 } } ] },
];

const FAIL_NARRATIVE = {
  cost: "The project runs out of financial runway. Subcontractors down tools over unpaid bills, and the client terminates for lack of progress.",
  schedule: "Cumulative delays breach the contract's outer limit. The client invokes termination for default and re-tenders the remaining work.",
  quality: "A structural non-conformance triggers a regulator-ordered shutdown pending full forensic investigation.",
  safety: "A fatal incident halts the site immediately, triggering a regulatory investigation and the loss of the client's confidence.",
  stakeholder: "Sustained community and regulatory opposition escalates into a court injunction, halting all work indefinitely.",
};

function clamp(v) { return Math.max(0, Math.min(100, v)); }
function pickEvent(phase, usedIds) {
  let pool = EVENTS.filter((e) => e.phase === phase && !usedIds.includes(e.id));
  if (pool.length === 0) pool = EVENTS.filter((e) => e.phase === phase);
  return pool[Math.floor(Math.random() * pool.length)];
}
function grade(avg) {
  if (avg >= 88) return { letter: "S", title: "Flagship Delivery" };
  if (avg >= 75) return { letter: "A", title: "Delivered Ahead of Expectations" };
  if (avg >= 60) return { letter: "B", title: "Solid Project Delivery" };
  if (avg >= 45) return { letter: "C", title: "Delivered With Scars" };
  return { letter: "D", title: "Troubled Handover" };
}

/* ---------------------------------- storage helpers ---------------------------------- */
async function getParticipant(psNumber) {
  try {
    const res = await window.storage.get(`participant:${psNumber}`, true);
    return res ? JSON.parse(res.value) : null;
  } catch { return null; }
}
async function saveParticipant(record) {
  try {
    await window.storage.set(`participant:${record.psNumber}`, JSON.stringify(record), true);
    return true;
  } catch (e) { console.error("save failed", e); return false; }
}
async function listParticipants() {
  try {
    const res = await window.storage.list("participant:", true);
    if (!res || !res.keys) return [];
    const records = await Promise.all(
      res.keys.map(async (key) => {
        try {
          const r = await window.storage.get(key, true);
          return r ? JSON.parse(r.value) : null;
        } catch { return null; }
      })
    );
    return records.filter(Boolean);
  } catch (e) { console.error("list failed", e); return []; }
}
async function deleteAllParticipants() {
  try {
    const res = await window.storage.list("participant:", true);
    if (!res || !res.keys) return;
    await Promise.all(res.keys.map((k) => window.storage.delete(k, true).catch(() => null)));
  } catch (e) { console.error("reset failed", e); }
}

/* ---------------------------------- small components ---------------------------------- */
function Gauge({ label, Icon, value }) {
  const color = metricColor(value);
  return (
    <div className="flex flex-col items-center gap-1">
      <Icon size={14} style={{ color: COLORS.textMuted }} />
      <div className="relative w-7 h-24 rounded-sm overflow-hidden" style={{ background: "rgba(236,228,211,0.07)", border: `1px solid ${COLORS.line}` }}>
        {[20, 40, 60, 80].map((t) => (
          <div key={t} className="absolute left-0 right-0" style={{ bottom: `${t}%`, height: "1px", background: COLORS.line }} />
        ))}
        <div className="absolute bottom-0 left-0 right-0 transition-all duration-700 ease-out" style={{ height: `${value}%`, background: color }} />
      </div>
      <span className="font-mono text-xs" style={{ color: COLORS.textLight }}>{Math.round(value)}</span>
      <span style={{ fontSize: "9px", color: COLORS.textMuted, letterSpacing: "0.06em" }}>{label}</span>
    </div>
  );
}
function EffectChips({ effects, spend }) {
  return (
    <div className="flex flex-wrap gap-1 mt-2">
      {Object.entries(effects).map(([k, v]) => (
        <span key={k} className="font-mono px-1.5 py-0.5 rounded-sm" style={{ fontSize: "10px", background: v >= 0 ? "rgba(79,157,105,0.15)" : "rgba(193,68,59,0.15)", color: v >= 0 ? COLORS.good : COLORS.bad, border: `1px solid ${v >= 0 ? "rgba(79,157,105,0.35)" : "rgba(193,68,59,0.35)"}` }}>
          {EFFECT_LABEL[k]} {v >= 0 ? "+" : ""}{v}
        </span>
      ))}
      <span className="font-mono px-1.5 py-0.5 rounded-sm" style={{ fontSize: "10px", background: spend > 0 ? "rgba(242,183,5,0.15)" : "rgba(236,228,211,0.08)", color: spend > 0 ? COLORS.caution : COLORS.textMuted, border: `1px solid ${spend > 0 ? "rgba(242,183,5,0.35)" : COLORS.line}` }}>
        RESERVE {spend > 0 ? `-${spend}` : "0"}
      </span>
    </div>
  );
}
function StampTag({ children, bg }) {
  return (
    <div className="inline-block px-2 py-1 rounded-sm mb-2" style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.06em", color: COLORS.paper, background: bg || COLORS.ink, transform: "rotate(-1.5deg)" }}>
      {children}
    </div>
  );
}
function PrimaryButton({ children, onClick, icon: Icon }) {
  return (
    <button onClick={onClick} className="w-full rounded-sm py-2.5 flex items-center justify-center gap-2 font-display uppercase" style={{ background: COLORS.ink, color: COLORS.paper, fontSize: "14px", letterSpacing: "0.04em" }}>
      {children} {Icon && <Icon size={15} />}
    </button>
  );
}

/* ---------------------------------- login ---------------------------------- */
function LoginScreen({ onParticipantStart, onAdminEnter }) {
  const [mode, setMode] = useState("participant");
  const [name, setName] = useState("");
  const [ps, setPs] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  async function handleParticipant() {
    setError("");
    if (!name.trim() || !ps.trim()) { setError("Enter your name and PS number."); return; }
    setChecking(true);
    const existing = await getParticipant(ps.trim());
    setChecking(false);
    if (existing && existing.status === "completed") {
      setError(`This PS number already completed the training — score ${existing.score}/${TOTAL_TURNS * 10}. Ask your admin to reset it if you need a retake.`);
      return;
    }
    onParticipantStart(name.trim(), ps.trim());
  }
  function handleAdmin() {
    setError("");
    if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) { setError("Incorrect admin ID or password."); return; }
    onAdminEnter();
  }

  return (
    <div className="rounded-sm p-4" style={{ background: COLORS.paper, color: COLORS.ink }}>
      <div className="flex mb-4 rounded-sm overflow-hidden" style={{ border: `1px solid rgba(30,27,22,0.15)` }}>
        {[["participant", "Participant", User], ["admin", "Admin", Lock]].map(([key, label, Icon]) => (
          <button key={key} onClick={() => { setMode(key); setError(""); }} className="flex-1 flex items-center justify-center gap-1.5 py-2" style={{ background: mode === key ? COLORS.ink : "transparent", color: mode === key ? COLORS.paper : COLORS.inkDim, fontSize: "12.5px", fontWeight: 600 }}>
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {mode === "participant" ? (
        <>
          <div className="font-display uppercase" style={{ fontSize: "18px" }}>Enter the Site</div>
          <p style={{ fontSize: "12.5px", color: COLORS.inkDim, marginTop: 4 }}>
            Your name and PS number identify your scorecard on the trainer's dashboard.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full rounded-sm px-3 py-2" style={{ background: "white", border: "1px solid rgba(30,27,22,0.2)", fontSize: "13px", color: COLORS.ink }} />
            <input value={ps} onChange={(e) => setPs(e.target.value)} placeholder="PS number" className="w-full rounded-sm px-3 py-2" style={{ background: "white", border: "1px solid rgba(30,27,22,0.2)", fontSize: "13px", color: COLORS.ink }} />
          </div>
          {error && <div style={{ fontSize: "11.5px", color: COLORS.bad, marginTop: 8 }}>{error}</div>}
          <div className="mt-4">
            <PrimaryButton onClick={handleParticipant} icon={ArrowRight}>{checking ? "Checking…" : "Continue"}</PrimaryButton>
          </div>
        </>
      ) : (
        <>
          <div className="font-display uppercase" style={{ fontSize: "18px" }}>Trainer Dashboard</div>
          <p style={{ fontSize: "12.5px", color: COLORS.inkDim, marginTop: 4 }}>Sign in to view live scores.</p>
          <div className="mt-3 flex flex-col gap-2">
            <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Admin ID" className="w-full rounded-sm px-3 py-2" style={{ background: "white", border: "1px solid rgba(30,27,22,0.2)", fontSize: "13px", color: COLORS.ink }} />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-sm px-3 py-2" style={{ background: "white", border: "1px solid rgba(30,27,22,0.2)", fontSize: "13px", color: COLORS.ink }} />
          </div>
          {error && <div style={{ fontSize: "11.5px", color: COLORS.bad, marginTop: 8 }}>{error}</div>}
          <div className="mt-4">
            <PrimaryButton onClick={handleAdmin} icon={Lock}>Enter Dashboard</PrimaryButton>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------------------------------- briefing ---------------------------------- */
function BriefingScreen({ name, onBegin }) {
  return (
    <div className="rounded-sm p-4" style={{ background: COLORS.paper, color: COLORS.ink }}>
      <StampTag bg={COLORS.safety}>PROJECT CHARTER</StampTag>
      <div className="font-display uppercase" style={{ fontSize: "20px", lineHeight: 1.2 }}>45 km Highway Expansion, EPC Contract</div>
      <p className="mt-3" style={{ fontSize: "13.5px", color: COLORS.inkDim, lineHeight: 1.5 }}>
        Welcome, {name}. You are the Project Director on a 20-month build. Each round presents a
        real site situation — read the full write-up first, then reveal your options. You'll have{" "}
        <strong>45 seconds</strong> to decide once options appear, so understand the stakes before you reveal them.
      </p>
      <p className="mt-2" style={{ fontSize: "13.5px", color: COLORS.inkDim, lineHeight: 1.5 }}>
        Spending your contingency reserve protects performance; absorbing the hit saves reserve for
        later. Let any scorecard metric collapse to zero, and the project is terminated.
      </p>
      <div className="mt-4 flex flex-col gap-1.5" style={{ borderTop: `1px solid rgba(30,27,22,0.12)`, paddingTop: 12 }}>
        {[["Rounds", `${TOTAL_TURNS}, four phases`], ["Time per decision", `${ROUND_SECONDS} seconds`], ["Contingency reserve", `${START_CONTINGENCY} units`], ["Max score", `${TOTAL_TURNS * 10} points`]].map(([k, v]) => (
          <div key={k} className="flex justify-between" style={{ fontSize: "11.5px" }}>
            <span style={{ color: COLORS.inkDim }}>{k}</span>
            <span className="font-mono" style={{ color: COLORS.ink }}>{v}</span>
          </div>
        ))}
      </div>
      <div className="mt-5"><PrimaryButton onClick={onBegin} icon={ArrowRight}>Break Ground</PrimaryButton></div>
    </div>
  );
}

/* ---------------------------------- game ---------------------------------- */
function GameScreen({ participant, onFinish }) {
  const [turn, setTurn] = useState(1);
  const [metrics, setMetrics] = useState({ cost: 75, schedule: 75, quality: 80, safety: 85, stakeholder: 70 });
  const [contingency, setContingency] = useState(START_CONTINGENCY);
  const [usedIds, setUsedIds] = useState(() => {
    const first = pickEvent(1, []);
    return [first.id];
  });
  const [currentEvent, setCurrentEvent] = useState(() => EVENTS.find((e) => e.id === usedIds[0]));
  const [step, setStep] = useState("reading"); // reading | options | feedback
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [ending, setEnding] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (step !== "options") return;
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current);
          handleResolve(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function revealOptions() {
    setTimeLeft(ROUND_SECONDS);
    setStep("options");
  }

  function handleResolve(choiceIndex) {
    clearInterval(intervalRef.current);
    const timedOut = choiceIndex === null;
    const idx = timedOut ? 2 : choiceIndex;
    const choice = currentEvent.choices[idx];
    const points = timedOut ? 0 : TIER_POINTS[idx];

    const newMetrics = { ...metrics };
    Object.entries(choice.effects).forEach(([k, v]) => { newMetrics[k] = clamp(newMetrics[k] + v); });
    const newContingency = Math.max(0, contingency - choice.spend);
    const newScore = score + points;

    setMetrics(newMetrics);
    setContingency(newContingency);
    setScore(newScore);
    setFeedback({ timedOut, tier: TIER_LABELS[idx], points, choiceLabel: choice.label, effects: choice.effects, spend: choice.spend });

    const failedMetric = Object.entries(newMetrics).find(([, v]) => v <= 0);

    saveParticipant({
      name: participant.name, psNumber: participant.psNumber, score: newScore,
      maxScore: TOTAL_TURNS * 10, roundsCompleted: turn, totalRounds: TOTAL_TURNS,
      metrics: newMetrics, contingency: newContingency,
      status: failedMetric || turn >= TOTAL_TURNS ? "completed" : "in-progress",
      updatedAt: Date.now(),
    });

    if (failedMetric) { setEnding({ type: "fail", metric: failedMetric[0] }); setStep("feedback"); return; }
    setStep("feedback");
  }

  function nextRound() {
    if (ending) { onFinish({ type: ending.type, metric: ending.metric, score, metrics, contingency }); return; }
    if (turn >= TOTAL_TURNS) { onFinish({ type: "complete", score, metrics, contingency }); return; }
    const nextTurn = turn + 1;
    const nextPhase = phaseForTurn(nextTurn);
    const nextEvent = pickEvent(nextPhase, usedIds);
    setUsedIds((u) => [...u, nextEvent.id]);
    setCurrentEvent(nextEvent);
    setTurn(nextTurn);
    setStep("reading");
    setFeedback(null);
  }

  const phase = phaseForTurn(turn);
  const timerPct = (timeLeft / ROUND_SECONDS) * 100;
  const timerColor = timeLeft <= 10 ? COLORS.bad : timeLeft <= 20 ? COLORS.caution : COLORS.good;

  return (
    <>
      <div className="rounded-sm p-3 mb-4" style={{ background: COLORS.bgPanel, border: `1px solid ${COLORS.line}` }}>
        <div className="flex justify-between items-baseline mb-3">
          <span className="font-mono" style={{ color: COLORS.textLight, fontSize: "12px" }}>MONTH {turn} / {TOTAL_TURNS}</span>
          <span style={{ color: COLORS.safety, fontSize: "11px", letterSpacing: "0.04em" }}>{PHASES[phase]}</span>
        </div>
        <div className="flex justify-center gap-3 mb-3">
          {METRIC_META.map((m) => <Gauge key={m.key} label={m.label} Icon={m.icon} value={metrics[m.key]} />)}
        </div>
        <div className="flex items-center gap-2 pt-2" style={{ borderTop: `1px solid ${COLORS.line}` }}>
          <PiggyBank size={14} style={{ color: COLORS.caution }} />
          <span style={{ color: COLORS.textMuted, fontSize: "11px" }}>RESERVE</span>
          <div className="flex-1 h-2 rounded-sm overflow-hidden" style={{ background: "rgba(236,228,211,0.08)" }}>
            <div className="h-full transition-all duration-500" style={{ width: `${(contingency / START_CONTINGENCY) * 100}%`, background: COLORS.caution }} />
          </div>
          <span className="font-mono" style={{ color: COLORS.textLight, fontSize: "11px" }}>{contingency}</span>
          <span style={{ color: COLORS.textMuted, fontSize: "11px", marginLeft: 8 }}>SCORE</span>
          <span className="font-mono" style={{ color: COLORS.textLight, fontSize: "11px" }}>{score}</span>
        </div>
      </div>

      <div className="rounded-sm p-4 mb-4" style={{ background: COLORS.paper, color: COLORS.ink }}>
        <StampTag>{currentEvent.category.toUpperCase()}</StampTag>
        <div className="font-display uppercase" style={{ fontSize: "19px", lineHeight: 1.15 }}>{currentEvent.title}</div>
        <div className="mt-2 flex flex-col gap-2.5">
          {currentEvent.desc.map((para, i) => (
            <p key={i} style={{ fontSize: "13.5px", color: COLORS.inkDim, lineHeight: 1.5 }}>{para}</p>
          ))}
        </div>

        {step === "reading" && (
          <div className="mt-4"><PrimaryButton onClick={revealOptions} icon={ArrowRight}>Show Options</PrimaryButton></div>
        )}

        {step === "options" && (
          <>
            <div className="mt-4 mb-3">
              <div className="flex items-center gap-2 mb-1">
                <Timer size={13} style={{ color: timerColor }} />
                <span className="font-mono" style={{ fontSize: "13px", color: timerColor }}>{timeLeft}s</span>
              </div>
              <div className="w-full h-1.5 rounded-sm overflow-hidden" style={{ background: "rgba(30,27,22,0.1)" }}>
                <div className="h-full transition-all duration-1000 linear" style={{ width: `${timerPct}%`, background: timerColor }} />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {currentEvent.choices.map((choice, i) => {
                const affordable = choice.spend <= contingency;
                return (
                  <button key={i} disabled={!affordable} onClick={() => handleResolve(i)} className="text-left rounded-sm px-3 py-2" style={{ background: affordable ? COLORS.bgDeep : "rgba(30,27,22,0.15)", opacity: affordable ? 1 : 0.5, cursor: affordable ? "pointer" : "not-allowed", border: `1px solid ${affordable ? "rgba(236,228,211,0.15)" : "transparent"}` }}>
                    <div className="flex items-start justify-between gap-2">
                      <span style={{ fontSize: "13px", fontWeight: 600, color: COLORS.textLight }}>{choice.label}</span>
                      <ArrowRight size={14} style={{ color: COLORS.textMuted, flexShrink: 0, marginTop: 2 }} />
                    </div>
                    <EffectChips effects={choice.effects} spend={choice.spend} />
                    {!affordable && <div style={{ fontSize: "10px", color: COLORS.bad, marginTop: 4 }}>Not enough reserve</div>}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === "feedback" && feedback && (
          <div className="mt-4">
            <div className="rounded-sm p-3 mb-3" style={{ background: "rgba(30,27,22,0.05)", border: "1px solid rgba(30,27,22,0.12)" }}>
              <div className="flex items-center gap-2 mb-1">
                {feedback.timedOut ? <AlertCircle size={15} style={{ color: COLORS.bad }} /> : <CheckCircle2 size={15} style={{ color: COLORS.good }} />}
                <span style={{ fontSize: "13px", fontWeight: 600 }}>
                  {feedback.timedOut ? "Time's up — default outcome applied" : feedback.tier}
                </span>
                <span className="font-mono ml-auto" style={{ fontSize: "12px", color: COLORS.inkDim }}>+{feedback.points} pts</span>
              </div>
              <div style={{ fontSize: "12.5px", color: COLORS.inkDim }}>
                {feedback.timedOut ? "No decision was made in time." : `You chose: ${feedback.choiceLabel}`}
              </div>
              <div className="mt-2">
                {Object.entries(feedback.effects).map(([k, v]) => (
                  <span key={k} className="font-mono px-1.5 py-0.5 rounded-sm mr-1" style={{ fontSize: "10px", background: v >= 0 ? "rgba(79,157,105,0.15)" : "rgba(193,68,59,0.15)", color: v >= 0 ? COLORS.good : COLORS.bad }}>
                    {EFFECT_LABEL[k]} {v >= 0 ? "+" : ""}{v}
                  </span>
                ))}
              </div>
            </div>
            {ending ? (
              <PrimaryButton onClick={nextRound} icon={ArrowRight}>See Final Result</PrimaryButton>
            ) : (
              <PrimaryButton onClick={nextRound} icon={ArrowRight}>{turn >= TOTAL_TURNS ? "Finish Project" : "Next Round"}</PrimaryButton>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/* ---------------------------------- end screen ---------------------------------- */
function EndScreen({ result, participant, onRestart }) {
  const isFail = result.type === "fail";
  const avg = Object.values(result.metrics).reduce((a, b) => a + b, 0) / 5;
  const g = grade(avg);
  return (
    <div className="rounded-sm p-4" style={{ background: COLORS.paper, color: COLORS.ink }}>
      <StampTag bg={isFail ? COLORS.bad : COLORS.good}>{isFail ? "PROJECT TERMINATED" : "PROJECT COMPLETE"}</StampTag>
      {isFail ? (
        <>
          <div className="font-display uppercase" style={{ fontSize: "20px", lineHeight: 1.2 }}>{EFFECT_LABEL[result.metric]} Collapse</div>
          <p className="mt-3" style={{ fontSize: "13.5px", color: COLORS.inkDim, lineHeight: 1.5 }}>{FAIL_NARRATIVE[result.metric]}</p>
        </>
      ) : (
        <>
          <div className="flex items-baseline gap-3">
            <span className="font-display" style={{ fontSize: "56px", lineHeight: 1 }}>{g.letter}</span>
            <div>
              <div className="font-display uppercase" style={{ fontSize: "16px" }}>{g.title}</div>
              <div className="font-mono" style={{ fontSize: "12px", color: COLORS.inkDim }}>Scorecard average: {avg.toFixed(0)} / 100</div>
            </div>
          </div>
        </>
      )}
      <div className="mt-3 flex justify-between items-center rounded-sm px-3 py-2" style={{ background: "rgba(30,27,22,0.06)" }}>
        <span style={{ fontSize: "12.5px" }}>{participant.name} · {participant.psNumber}</span>
        <span className="font-mono" style={{ fontSize: "13px", fontWeight: 600 }}>{result.score} / {TOTAL_TURNS * 10} pts</span>
      </div>
      <div className="mt-4 flex flex-col gap-2" style={{ borderTop: "1px solid rgba(30,27,22,0.12)", paddingTop: 12 }}>
        {METRIC_META.map((m) => (
          <div key={m.key} className="flex items-center gap-2">
            <m.icon size={13} style={{ color: COLORS.inkDim, flexShrink: 0 }} />
            <span style={{ fontSize: "11.5px", color: COLORS.inkDim, width: 78 }}>{m.label}</span>
            <div className="flex-1 h-2 rounded-sm overflow-hidden" style={{ background: "rgba(30,27,22,0.1)" }}>
              <div className="h-full" style={{ width: `${result.metrics[m.key]}%`, background: metricColor(result.metrics[m.key]) }} />
            </div>
            <span className="font-mono" style={{ fontSize: "11px", width: 24, textAlign: "right" }}>{Math.round(result.metrics[m.key])}</span>
          </div>
        ))}
      </div>
      <p style={{ fontSize: "11.5px", color: COLORS.inkDim, marginTop: 12 }}>Your score has been recorded on the trainer's dashboard.</p>
      <div className="mt-4"><PrimaryButton onClick={onRestart} icon={RotateCcw}>Back to Login</PrimaryButton></div>
    </div>
  );
}

/* ---------------------------------- admin dashboard ---------------------------------- */
function AdminDashboard({ onExit }) {
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  async function refresh() {
    setLoading(true);
    const list = await listParticipants();
    list.sort((a, b) => (b.score || 0) - (a.score || 0));
    setParticipants(list);
    setLastRefreshed(new Date());
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 10000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleReset() {
    await deleteAllParticipants();
    setConfirmReset(false);
    refresh();
  }

  const completedCount = participants.filter((p) => p.status === "completed").length;
  const avgScore = participants.length ? Math.round(participants.reduce((a, p) => a + (p.score || 0), 0) / participants.length) : 0;

  return (
    <div className="rounded-sm p-4" style={{ background: COLORS.paper, color: COLORS.ink }}>
      <div className="flex items-center justify-between mb-3">
        <StampTag bg={COLORS.safety}>LIVE SCOREBOARD</StampTag>
        <button onClick={onExit} className="flex items-center gap-1" style={{ fontSize: "11px", color: COLORS.inkDim }}>
          <LogOut size={13} /> Log out
        </button>
      </div>
      <div className="flex gap-3 mb-3">
        <div className="flex-1 rounded-sm p-2" style={{ background: "rgba(30,27,22,0.06)" }}>
          <div style={{ fontSize: "10px", color: COLORS.inkDim }}>PARTICIPANTS</div>
          <div className="font-mono" style={{ fontSize: "16px" }}>{participants.length}</div>
        </div>
        <div className="flex-1 rounded-sm p-2" style={{ background: "rgba(30,27,22,0.06)" }}>
          <div style={{ fontSize: "10px", color: COLORS.inkDim }}>COMPLETED</div>
          <div className="font-mono" style={{ fontSize: "16px" }}>{completedCount}</div>
        </div>
        <div className="flex-1 rounded-sm p-2" style={{ background: "rgba(30,27,22,0.06)" }}>
          <div style={{ fontSize: "10px", color: COLORS.inkDim }}>AVG SCORE</div>
          <div className="font-mono" style={{ fontSize: "16px" }}>{avgScore}</div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-2">
        <span style={{ fontSize: "10.5px", color: COLORS.inkDim }}>
          {lastRefreshed ? `Updated ${lastRefreshed.toLocaleTimeString()}` : ""}
        </span>
        <button onClick={refresh} className="flex items-center gap-1" style={{ fontSize: "11px", color: COLORS.ink }}>
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="rounded-sm overflow-hidden" style={{ border: "1px solid rgba(30,27,22,0.12)" }}>
        <div className="grid grid-cols-12 px-2 py-1.5" style={{ background: COLORS.ink, color: COLORS.paper, fontSize: "10px", fontWeight: 600 }}>
          <div className="col-span-1">#</div>
          <div className="col-span-4">NAME</div>
          <div className="col-span-3">PS NO.</div>
          <div className="col-span-2 text-right">SCORE</div>
          <div className="col-span-2 text-right">STATUS</div>
        </div>
        {participants.length === 0 && !loading && (
          <div className="px-2 py-4 text-center" style={{ fontSize: "12px", color: COLORS.inkDim }}>No participants yet.</div>
        )}
        {participants.map((p, i) => (
          <div key={p.psNumber} className="grid grid-cols-12 px-2 py-1.5 items-center" style={{ fontSize: "11.5px", borderTop: "1px solid rgba(30,27,22,0.08)", background: i % 2 ? "rgba(30,27,22,0.02)" : "transparent" }}>
            <div className="col-span-1 font-mono">{i + 1}</div>
            <div className="col-span-4" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
            <div className="col-span-3 font-mono" style={{ color: COLORS.inkDim }}>{p.psNumber}</div>
            <div className="col-span-2 font-mono text-right">{p.score}/{p.maxScore}</div>
            <div className="col-span-2 text-right" style={{ fontSize: "10px", color: p.status === "completed" ? COLORS.good : COLORS.caution }}>
              {p.status === "completed" ? "DONE" : `${p.roundsCompleted}/${p.totalRounds}`}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4" style={{ borderTop: "1px solid rgba(30,27,22,0.12)", paddingTop: 12 }}>
        {!confirmReset ? (
          <button onClick={() => setConfirmReset(true)} className="flex items-center gap-1.5" style={{ fontSize: "11.5px", color: COLORS.bad }}>
            <Trash2 size={13} /> Reset all data for a new session
          </button>
        ) : (
          <div className="rounded-sm p-2" style={{ background: "rgba(193,68,59,0.08)", border: "1px solid rgba(193,68,59,0.3)" }}>
            <div style={{ fontSize: "11.5px", color: COLORS.ink, marginBottom: 6 }}>
              This permanently deletes every participant's score. Continue?
            </div>
            <div className="flex gap-2">
              <button onClick={handleReset} className="px-3 py-1 rounded-sm" style={{ background: COLORS.bad, color: "white", fontSize: "11.5px" }}>Yes, reset</button>
              <button onClick={() => setConfirmReset(false)} className="px-3 py-1 rounded-sm" style={{ background: "rgba(30,27,22,0.1)", fontSize: "11.5px" }}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------- root ---------------------------------- */
export default function ConstructionTraining() {
  const [view, setView] = useState("login");
  const [participant, setParticipant] = useState(null);
  const [result, setResult] = useState(null);

  return (
    <div className="min-h-screen w-full flex justify-center" style={{ background: COLORS.bgDeep, backgroundImage: "repeating-linear-gradient(0deg, rgba(236,228,211,0.035) 0px, rgba(236,228,211,0.035) 1px, transparent 1px, transparent 28px), repeating-linear-gradient(90deg, rgba(236,228,211,0.035) 0px, rgba(236,228,211,0.035) 1px, transparent 1px, transparent 28px)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap');
        .font-display { font-family: 'Oswald', sans-serif; }
        .font-mono { font-family: 'IBM Plex Mono', monospace; }
      `}</style>
      <div className="w-full max-w-md px-4 py-6" style={{ fontFamily: "'Inter', sans-serif" }}>
        <div className="flex items-center gap-2 mb-5">
          <div className="flex items-center justify-center rounded-sm" style={{ width: 32, height: 32, background: COLORS.safety }}>
            <Building2 size={18} color={COLORS.bgDeep} />
          </div>
          <div>
            <div className="font-display uppercase leading-none" style={{ color: COLORS.textLight, fontSize: "18px", letterSpacing: "0.03em" }}>NH-27 Highway Expansion</div>
            <div style={{ color: COLORS.textMuted, fontSize: "11px" }}>Project Control Training</div>
          </div>
        </div>

        {view === "login" && (
          <LoginScreen
            onParticipantStart={(name, ps) => { setParticipant({ name, psNumber: ps }); setView("briefing"); }}
            onAdminEnter={() => setView("admin")}
          />
        )}
        {view === "briefing" && participant && (
          <BriefingScreen name={participant.name} onBegin={() => setView("playing")} />
        )}
        {view === "playing" && participant && (
          <GameScreen participant={participant} onFinish={(res) => { setResult(res); setView("finished"); }} />
        )}
        {view === "finished" && result && participant && (
          <EndScreen result={result} participant={participant} onRestart={() => { setView("login"); setParticipant(null); setResult(null); }} />
        )}
        {view === "admin" && (
          <AdminDashboard onExit={() => setView("login")} />
        )}
      </div>
    </div>
  );
}
