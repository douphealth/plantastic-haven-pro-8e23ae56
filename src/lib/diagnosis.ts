import { lookupCatalogPlant } from "@/lib/plantCatalog";

export interface DiagnosisAnswers {
  plantName: string;
  mainProblem: string;
  lightLevel: string;
  wateringFrequency: string;
  potDrainage: string;
  soilMoisture: string;
  experienceLevel: string;
}

export interface CarePlan {
  reportId: string;
  date: string;
  plantName: string;
  answers: DiagnosisAnswers;
  title: string;
  description: string;
  whatToDoToday: string;
  rescueDays: string[];
  wateringAdvice: string;
  lightAdvice: string;
  soilPotAdvice: string;
  mistakes: string[];
  relatedGuides: Array<{ title: string; link: string }>;
  checklistState: boolean[];
  suggestedWaterIntervalDays: number;
}

export const CARE_PLAN_STORAGE_KEY = "plantastichaven_care_plan";

export function normalizeCarePlan(value: unknown): CarePlan | null {
  if (!value || typeof value !== "object") return null;
  const plan = value as Partial<CarePlan> & { whatToday?: string };
  if (typeof plan.plantName !== "string" || !Array.isArray(plan.rescueDays) || plan.rescueDays.length === 0 || !plan.rescueDays.every(day => typeof day === "string")) {
    return null;
  }

  const legacy = plan as { whatToday?: string };
  return {
    reportId: plan.reportId || "PH-LOCAL",
    date: plan.date || "",
    plantName: plan.plantName,
    answers: plan.answers || {
      plantName: plan.plantName,
      mainProblem: "",
      lightLevel: "",
      wateringFrequency: "",
      potDrainage: "",
      soilMoisture: "",
      experienceLevel: "",
    },
    title: plan.title || "Care plan",
    description: plan.description || "",
    whatToDoToday: plan.whatToDoToday || legacy.whatToday || "",
    rescueDays: plan.rescueDays,
    wateringAdvice: plan.wateringAdvice || "",
    lightAdvice: plan.lightAdvice || "",
    soilPotAdvice: plan.soilPotAdvice || "",
    mistakes: Array.isArray(plan.mistakes) ? plan.mistakes : [],
    relatedGuides: Array.isArray(plan.relatedGuides) ? plan.relatedGuides : [],
    checklistState: plan.rescueDays.map((_,i) => Array.isArray(plan.checklistState) && plan.checklistState[i] === true),
    suggestedWaterIntervalDays:
      typeof plan.suggestedWaterIntervalDays === "number"
        ? plan.suggestedWaterIntervalDays
        : 7,
  };
}

export function readStoredCarePlan(): CarePlan | null {
  try {
    const saved = localStorage.getItem(CARE_PLAN_STORAGE_KEY);
    if (!saved) return null;
    return normalizeCarePlan(JSON.parse(saved));
  } catch {
    return null;
  }
}

const finish = (
  answers: DiagnosisAnswers,
  plan: Omit<
    CarePlan,
    "reportId" | "date" | "plantName" | "answers" | "checklistState"
  >
): CarePlan => ({
  reportId: `PH-${Math.floor(100000 + Math.random() * 900000)}`,
  date: new Date().toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }),
  plantName: answers.plantName,
  answers,
  checklistState: Array(plan.rescueDays.length).fill(false),
  ...plan,
});

export function buildCarePlan(answers: DiagnosisAnswers): CarePlan {
  const {
    plantName,
    mainProblem,
    lightLevel,
    wateringFrequency,
    potDrainage,
    soilMoisture,
  } = answers;

  const isOverwatered =
    mainProblem.includes("mushy") ||
    mainProblem.includes("root rot") ||
    soilMoisture === "Always soggy, wet, or muddy" ||
    soilMoisture.includes("wet/damp deep below") ||
    (soilMoisture === "Damp and moist" &&
      (potDrainage === "No drainage holes" || wateringFrequency === "Every single day"));

  // Wilting alone is ambiguous: damp roots can wilt too. Do not infer drought
  // from a calendar interval when the reported root-zone moisture disagrees.
  const catalog=lookupCatalogPlant(plantName);
  const dryTolerant=/^(snake plant|zz plant|aloe vera|jade plant)$/i.test(catalog?.name || "");
  const dehydrationSigns=/wilting|drooping|leaf drop/i.test(mainProblem);
  const isUnderwatered = soilMoisture === "Bone dry all the way down" && (!dryTolerant || dehydrationSigns);

  const isLowHumidity =
    (mainProblem.toLowerCase().includes("tips") || mainProblem.toLowerCase().includes("brown")) &&
    /calathea|fern|maranta|stromanthe|ctenanthe|goeppertia|peacock plant/i.test(plantName);

  const isLowLight =
    lightLevel === "Low light / dark corner" &&
    /slow|yellow/i.test(mainProblem);

  const isPests = /insects|pests|spots|powdery/i.test(mainProblem);
  const hasVisiblePests = /insects|pests/i.test(mainProblem);

  if (isOverwatered && !hasVisiblePests) {
    return finish(answers, {
      title: "Overwatering risk / possible root stress",
      description:
        "Your answers suggest excess moisture or impaired drainage. Wet roots can lose access to oxygen and develop rot, but the symptoms alone do not prove an infection. Check the root zone and drainage before intervening.",
      whatToDoToday:
        "Empty standing water and pause watering while the root zone is wet. If the plant continues to decline, the pot smells sour, or the stem base is soft, gently inspect the roots. Remove only clearly soft, rotten tissue and repot if needed.",
      rescueDays: [
        "Check drainage holes, standing water, soil moisture and the stem base.",
        "If symptoms worsen or rot is suspected, inspect roots. Keep firm roots intact.",
        "If rot or poorly draining media is confirmed, repot in clean, species-appropriate mix and a draining pot.",
        "Keep the plant in stable, species-appropriate light and temperature.",
        "Check moisture below the surface and compare with yesterday.",
        "Water only if the root zone has reached the appropriate dryness for this species; drain thoroughly.",
        "Review new symptoms and adjust moisture checks instead of watering on a fixed schedule.",
      ],
      wateringAdvice:
        "Check moisture below the surface, using a clean wooden stick in deeper pots if useful. Water when the species needs it, then allow excess water to drain. Empty the saucer.",
      lightAdvice:
        "Move to bright, indirect light. Higher light levels increase the rate of photosynthesis, helping the plant process soil moisture much faster.",
      soilPotAdvice:
        "Ensure your pot has drainage holes. Add perlite, pumice, or orchid bark (25-30%) to standard potting soil to increase drainage and aeration.",
      mistakes: [
        "Watering on a set calendar schedule.",
        "Letting the pot sit in standing water in the saucer.",
        "Using heavy garden soil or dense potting mix without aeration.",
      ],
      relatedGuides: [
        {
          title: "Avoiding Root Rot: The Golden Rule of Watering",
          link: "/guides?article=survival-guide&day=0",
        },
        {
          title: "Soil Architecture: Creating the Ultimate Mix",
          link: "/guides?article=survival-guide&day=2",
        },
      ],
      suggestedWaterIntervalDays: 14,
    });
  }

  if (isUnderwatered && !isPests) {
    return finish(answers, {
      title: "Possible Dehydration / Underwatering",
      description:
        "Very dry root-zone soil can cause moisture stress, wilting and crisp margins. However, some species naturally tolerate dry soil. Confirm the condition of the roots and the plant's typical needs before rehydrating.",
      whatToDoToday:
        "Confirm that the root zone is dry and the container drains. Rehydrate gradually with room-temperature water. If dry mix repels water, bottom watering in a draining pot may help; remove the pot when the mix is evenly moist and drain thoroughly.",
      rescueDays: [
        "Confirm drainage and rehydrate dry soil gradually; do not leave the pot standing in water.",
        "Move the plant slightly back from hot direct sun to reduce transpiration stress.",
        "Snip off completely crispy or dead leaves at the base using clean shears.",
        "Wipe leaves with a damp cloth to clear dust and improve moisture capture.",
        "Check soil moisture. It should feel cool, moist, and loose now.",
        "If leaves have firmed up, move the plant back to its optimal light source.",
        "Resume watering when the root zone reaches the appropriate dryness for your plant species.",
      ],
      wateringAdvice:
        "When you water, saturate the soil completely until water flows freely out of the drainage holes. Avoid giving small, frequent splashes of water, which only wet the top layer and starve lower roots.",
      lightAdvice:
        "Avoid placing a dehydrated plant in scorching, hot direct sun, which accelerates moisture loss.",
      soilPotAdvice:
        "If the mix repels water, apply it gradually in several passes. Consider repotting only if the mix or container no longer supports healthy roots.",
      mistakes: [
        "Giving small, shallow sips of water instead of saturating.",
        "Ignoring hydrophobic soil that refuses to absorb water.",
        "Placing dehydrated plants in hot direct window sunlight.",
      ],
      relatedGuides: [
        {
          title: "Avoiding Root Rot: The Golden Rule of Watering",
          link: "/guides?article=survival-guide&day=0",
        },
        {
          title: "The Art of Humidity: Tropical Oasis Hacks",
          link: "/guides?article=survival-guide&day=3",
        },
      ],
      suggestedWaterIntervalDays: 7,
    });
  }

  if (isLowHumidity && !isPests) {
    return finish(answers, {
      title: "Possible Low Humidity or Leaf-Tip Stress",
      description:
        "This plant may be sensitive to dry air, but brown tips can also reflect inconsistent watering, mineral buildup or root stress. Check those conditions before assuming humidity is the only cause.",
      whatToDoToday:
        "Relocate the plant away from active air conditioning vents, heaters, or drafts. Snip off dry brown leaf tips, leaving a tiny brown margin so you don't cut into healthy green tissue.",
      rescueDays: [
        "Move the plant away from drafty windows, air vents, or heaters.",
        "Group this plant tightly with other houseplants to create a humid microclimate.",
        "Measure room humidity if possible and compare with the needs of your species; keep pots out of standing water.",
        "Trim dry leaf tips with clean scissors, cutting just outside the green leaf tissue.",
        "Wipe leaves with a damp sponge to remove dust and support transpiration.",
        "Verify soil moisture. Low humidity areas dry out soil quicker.",
        "Evaluate the plant. If new tips are green, the environment has stabilized.",
      ],
      wateringAdvice:
        "Water when the top 2 inches of soil feel dry. Do not overwater the soil to compensate for dry air, as this leads to root rot.",
      lightAdvice:
        "Provide bright, filtered indirect light. Hot direct sunlight will exacerbate dry leaf tips.",
      soilPotAdvice:
        "Add organic compost or peat moss to the potting mix to hold moderate moisture, but ensure drainage remains excellent.",
      mistakes: [
        "Misting leaves with a spray bottle, which dries in minutes and can invite fungus.",
        "Placing tropical plants directly in front of dry air blowing from vents.",
        "Allowing soil to dry out completely for long periods.",
      ],
      relatedGuides: [
        {
          title: "The Art of Humidity: Creating a Tropical Oasis",
          link: "/guides?article=survival-guide&day=3",
        },
        {
          title: "Demystifying Light Levels: Shadow Tests",
          link: "/guides?article=survival-guide&day=1",
        },
      ],
      suggestedWaterIntervalDays: 7,
    });
  }

  if (isLowLight && !isPests) {
    return finish(answers, {
      title: "Possible insufficient light",
      description:
        "Low light can contribute to slower growth, yellowing and soil that stays wet. Compare the location with the plant’s species-specific light needs and check other possible causes before moving it.",
      whatToDoToday:
        "Move the plant closer to a window, or to a room with bright indirect light. Wipe dust off the leaves with a damp cloth so they can use the light they get.",
      rescueDays: [
        "Move the plant to a spot directly facing an East or West window.",
        "Wipe leaves with a damp cloth to clear dust blocking light absorption.",
        "Rotate the pot 90 degrees to ensure all sides receive equal light.",
        "Inspect soil moisture. Note how long it takes to dry now.",
        "Do not fertilize. A plant that is not growing cannot process extra nutrients.",
        "Trim off completely yellowed lower leaves to redirect energy to new shoots.",
        "Consider adding an LED grow light if natural window light is limited.",
      ],
      wateringAdvice:
        "Because a light-starved plant processes water extremely slowly, reduce watering frequency. Check moisture below the surface and water only at the dryness appropriate for the species.",
      lightAdvice:
        "Acclimate the plant gradually. Moving a plant from a dark corner directly into scorching direct sun will sunburn the leaves.",
      soilPotAdvice:
        "Use a porous pot, such as terra cotta, and a loose, fast-draining soil mix to offset the slower water absorption rate.",
      mistakes: [
        "Keeping plants in dark hallways or windowless bathrooms.",
        "Fertilizing a plant that isn't growing due to lack of light.",
        "Watering frequently in low-light environments.",
      ],
      relatedGuides: [
        {
          title: "Demystifying Light Levels: What Bright Indirect Means",
          link: "/guides?article=survival-guide&day=1",
        },
        {
          title: "Nutrients 101: Fertilizer Science and Cycles",
          link: "/guides?article=survival-guide&day=4",
        },
      ],
      suggestedWaterIntervalDays: 14,
    });
  }

  if (isPests) {
    return finish(answers, {
      title: "Possible Pest, Disease or Surface Residue",
      description:
        "Spots, residue and visible insects have different causes. Inspect leaf undersides, stems and soil to identify signs before selecting treatment. White mineral residue can resemble a disease.",
      whatToDoToday:
        "Separate the plant if pests or infectious disease are suspected. Photograph the affected areas and look for insects, webbing, soft tissue or powder. Do not apply a pesticide or fungicide until the likely cause is identified.",
      rescueDays: [
        "Separate the plant from others and inspect it closely.",
        "Record where spots or insects occur and check whether they spread.",
        "Check drainage and moisture; correct excess water if present.",
        "If a pest is confirmed, choose a treatment labeled for that pest and indoor plant and follow its directions.",
        "Remove clearly dead or severely affected tissue if appropriate; clean tools between plants.",
        "Recheck symptoms and follow the product label if repeat treatment is indicated.",
        "Keep the plant separate until signs have resolved and reassess if symptoms persist.",
      ],
      wateringAdvice:
        "Water according to the species and root-zone moisture. Avoid standing water and keep foliage dry when disease is suspected.",
      lightAdvice:
        "Keep light appropriate to the species. Follow any treatment label restrictions on light exposure.",
      soilPotAdvice:
        "If adult gnats are present, inspect the mix for excess moisture. Consider a labeled control only after identifying the pest.",
      mistakes: [
        "Leaving infested plants next to healthy ones.",
        "Spraying oil-based pesticides and putting the plant in direct hot sun.",
        "Keeping soil constantly wet, which invites fungus and gnats.",
      ],
      relatedGuides: [
        {
          title: "Common Pests & How to Defeat Them Naturally",
          link: "/guides?article=survival-guide&day=5",
        },
        {
          title: "Avoiding Root Rot: The Golden Rule of Watering",
          link: "/guides?article=survival-guide&day=0",
        },
      ],
      suggestedWaterIntervalDays: 10,
    });
  }

  return finish(answers, {
    title: "Uncertain Cause — Check Growing Conditions",
    description:
      "The answers do not establish one likely cause. Check moisture, drainage, light, temperature, recent changes, pests and mineral buildup. This checklist is a starting point, not a confirmed diagnosis.",
    whatToDoToday:
      "Check the root-zone moisture and drainage, inspect both sides of leaves and note recent changes. Avoid extra fertilizer or watering until you identify a plausible cause.",
    rescueDays: [
      "Position the plant in a stable location with bright indirect light and no drafts.",
      "Wipe dust off leaves to boost light capture and plant respiration.",
      "Verify soil moisture using the finger test.",
      "Review feeding history; do not add fertilizer to a stressed plant without evidence it needs nutrients.",
      "Rotate the pot 90 degrees to encourage balanced vertical growth.",
      "Inspect stems and leaf joints under a bright light for early pest signs.",
      "Set a weekly reminder to check soil moisture and inspect leaf health.",
    ],
    wateringAdvice:
      "Check moisture below the surface and water only when appropriate for the species. Drain the saucer.",
    lightAdvice:
      "Aim for several hours of bright, filtered indirect light. Move the plant if the spot is dark by mid-afternoon.",
    soilPotAdvice:
      "Check drainage and potting mix condition first. Do not add amendments until a specific need is identified.",
    mistakes: [
      "Applying full-strength fertilizer to dry soil.",
      "Moving the plant to different rooms constantly.",
      "Fertilizing heavily in winter when growth has slowed.",
    ],
    relatedGuides: [
      {
        title: "Nutrients 101: Fertilizer Science and Cycles",
        link: "/guides?article=survival-guide&day=4",
      },
      {
        title: "Pruning, Propagating & Styling Your Plants",
        link: "/guides?article=survival-guide&day=6",
      },
    ],
    suggestedWaterIntervalDays: 7,
  });
}
