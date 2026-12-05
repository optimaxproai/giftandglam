import { DEFAULT_PAGE, type PageConfig } from "./campaignPage";
import { TRADITIONS, type CampaignConfig } from "./campaignConfig";
import type { IntakeMode } from "./intake";

/**
 * Starting wording for each campaign type. Choosing "Use suggested wording" copies one of these over the
 * words, tree-page text and intake choices. Dates, organization, drop-off, sponsors, uploaded artwork and any
 * custom intake questions are never touched, and every line stays editable afterwards.
 */
type Preset = {
  name: (year: number) => string; heroHeadline: string; welcome: string; motif: CampaignConfig["motif"]; tradition: string;
  childWord: string; sponsorWord: string; programWord: string; ctaWord: string; minGifts: string; page: Partial<PageConfig>; intake: Record<string, IntakeMode>;
};

const ways = (a: string, b: string, c: string, d: string): PageConfig["ways"] => [
  { icon: "♡", title: "Sponsor {a_child}", text: a },
  { icon: "$", title: "Make a Donation", text: b },
  { icon: "🎁", title: c.split("|")[0], text: c.split("|")[1] },
  { icon: "★", title: "Become a Volunteer", text: d },
];
const msgs = (a: string, b: string, c: string): string[] => [
  a, b, c,
  "Sponsor {a_child_lc} and see exactly what they need. {min} items from their list make a real difference, and everything comes back unwrapped to {dropoff}.",
  "Every ornament is a real child in our community. Pick one and be the reason someone feels cared for.",
];

export const PRESETS: Record<string, Preset> = {
  season: {
    name: (y) => `Christmas Gift Drive ${y}`, heroHeadline: "Help us bless a child this Christmas.", welcome: "Thank you for helping make Christmas brighter for a child!",
    motif: "tree", tradition: "christmas", childWord: "Angel", sponsorWord: "Sponsor", programWord: "Virtual Angel Tree", ctaWord: "Adopt an Angel", minGifts: "3–4",
    page: { ...DEFAULT_PAGE, show: DEFAULT_PAGE.show }, intake: {},
  },
  school: {
    name: (y) => `Back to School Drive ${y}`, heroHeadline: "Help a child start the school year ready.", welcome: "Thank you for helping a child walk into class with confidence!",
    motif: "gift", tradition: "none", childWord: "Student", sponsorWord: "Sponsor", programWord: "Back to School Wall", ctaWord: "Sponsor a Student", minGifts: "4–5",
    page: {
      eventLine2: "Back to School Giving Drive",
      intro: ["Every August, families choose between school supplies and everyday bills. This drive makes sure a child never starts the year behind.", "Choose a student, shop their list of supplies and clothing, or give a gift that helps us fill every backpack."],
      info: "Sponsor {a_child_lc} and you provide that child’s school year: shop their list (a minimum of {min} items, more if you’d like) and bring everything back unwrapped.",
      waysTitle: "Ways to Help", ways: ways("Cover a child’s supplies and clothing: a minimum of {min} items from their list.", "Give any amount to help fill backpacks.", "Donate Supplies|Not sponsoring a student? Drop off notebooks, pencils, backpacks or uniforms.", "Give your time and help us pack and hand out backpacks."),
      treeTitle: "Our {child} Wall", treeSubtitle: "Choose an ornament to send a student back ready.",
      steps: [{ title: "Choose {a_child_lc}", note: "" }, { title: "Shop their list", note: "{min} items minimum" }, { title: "Return everything unwrapped", note: "{due}" }, { title: "Backpack giveaway", note: "{event}" }],
      giftMessages: msgs("Every student on this wall needs a few things to start strong. Choose {a_child_lc} and send one back to class ready.", "Backpacks, shoes, notebooks: small things that change how a child walks into school.", "These students are our neighbors’ children. Click an ornament to meet one and help them begin the year with confidence."),
    },
    intake: { grade: "optional", socks: "optional", underwear: "optional" },
  },
  care: {
    name: (y) => `Children in Care Wish Program ${y}`, heroHeadline: "Brighten a hard season for a child.", welcome: "Thank you for bringing a little joy to a child who needs it most!",
    motif: "star", tradition: "none", childWord: "Star", sponsorWord: "Sponsor", programWord: "Wish Sky", ctaWord: "Choose a Star", minGifts: "3",
    page: {
      eventLine2: "Wishes for Children in Care",
      intro: ["Children facing long illness or time in care often miss out on the small joys. Each star here is a child with a wish and a few things that would make their days brighter.", "Choose a star, give toward our wish fund or lend your time. Children are shown by code, age and wishes only."],
      info: "Choose a star and you grant that child’s wishes: pick from their list (a minimum of {min} items) and bring them back unwrapped.",
      waysTitle: "Ways to Help", ways: ways("Grant a child’s wishes: a minimum of {min} items from their list.", "Give any amount to support our wish fund.", "Donate Comfort Items|Drop off new books, games, blankets or art supplies.", "Give your time to wrap, deliver or spend time with children."),
      treeTitle: "Our {child} Sky", treeSubtitle: "Choose a star to grant a wish.",
      steps: [{ title: "Choose {a_child_lc}", note: "" }, { title: "Pick from their wish list", note: "{min} items minimum" }, { title: "Return gifts unwrapped", note: "{due}" }, { title: "Delivery day", note: "{event}" }],
      giftMessages: msgs("Every star in this sky is a child with a wish. Choose {a_child_lc} and be the reason they smile this week.", "Small gifts carry a big message: someone is thinking of you.", "These stars are children in our community. Click one to read their wishes and find a way to brighten their day."),
    },
    intake: { allergies: "required", special: "optional", grade: "off", language: "optional", pickup: "optional" },
  },
  agingout: {
    name: (y) => `Launch Fund for Youth Aging Out ${y}`, heroHeadline: "Help a young adult launch into independence.", welcome: "Thank you for standing beside a young person leaving foster care!",
    motif: "star", tradition: "none", childWord: "Youth", sponsorWord: "Supporter", programWord: "Launch Fund", ctaWord: "Support a Youth", minGifts: "5",
    page: {
      eventLine2: "Launch Fund for Youth Aging Out of Foster Care",
      intro: ["Every year, young people turn 18 and leave foster care with a trash bag of belongings and no family safety net. This campaign gives each one a real start: bedding, kitchen basics, hygiene and a few things that say someone is in their corner.", "Choose a young person, shop their launch list, or give toward our fund. Every youth here is shown by first name and age only."],
      info: "Support {a_child_lc} by shopping their launch list (a minimum of {min} items) and bringing everything back new and unwrapped.",
      waysTitle: "Ways to Help", ways: ways("Provide a launch kit: a minimum of {min} items from their list.", "Give any amount toward move-in costs, transit passes and first-month needs.", "Donate Essentials|Drop off new bedding, towels, kitchen basics, luggage or gift cards.", "Mentor, drive or help us pack launch kits."),
      treeTitle: "Our {child} Sky", treeSubtitle: "Choose a young person to support.",
      steps: [{ title: "Choose {a_child_lc}", note: "" }, { title: "Shop their launch list", note: "{min} items minimum" }, { title: "Return everything", note: "{due}" }, { title: "Launch day", note: "{event}" }],
      giftMessages: msgs("Every young person here is about to start adult life on their own. Choose {a_child_lc} and help them begin well.", "A set of sheets and a few dishes can turn a room into a home.", "These are young people from our community. Click one to see what would help them most."),
    },
    intake: { allergies: "optional", special: "optional", grade: "off", language: "optional", pickup: "optional", socks: "optional", underwear: "optional", favColor: "off", pajamas: "optional" },
  },
  relief: {
    name: (y) => `Family Relief Fund ${y}`, heroHeadline: "Help a family rebuild after disaster.", welcome: "Thank you for standing with families who lost so much!",
    motif: "gift", tradition: "none", childWord: "Family", sponsorWord: "Sponsor", programWord: "Relief Board", ctaWord: "Support a Family", minGifts: "5",
    page: {
      eventLine2: "Disaster Relief Drive",
      intro: ["When disaster hits, families lose everyday things first: clothes, shoes, school supplies, a safe place to sleep. This drive matches neighbors with families who need to start over.", "Choose a family, shop their list of essentials or give any amount to our relief fund."],
      info: "Support {a_child_lc} by shopping their list of essentials (a minimum of {min} items) and bringing everything back to the drop-off point.",
      waysTitle: "Ways to Help", ways: ways("Provide essentials for a family: a minimum of {min} items from their list.", "Give any amount toward the relief fund.", "Donate Essentials|Drop off new clothing, blankets, hygiene items or non-perishable food.", "Give your time sorting and delivering donations."),
      treeTitle: "Our {child} Board", treeSubtitle: "Choose a family to support.",
      steps: [{ title: "Choose {a_child_lc}", note: "" }, { title: "Shop their list of essentials", note: "{min} items minimum" }, { title: "Return everything", note: "{due}" }, { title: "Delivery day", note: "{event}" }],
      giftMessages: msgs("Every family on this board is starting over. Choose {a_child_lc} and help them feel supported.", "Essentials today make rebuilding possible tomorrow.", "These families are your neighbors. Click an ornament to see what they need most."),
    },
    intake: { address: "optional", householdSize: "optional", pickup: "optional", favColor: "off", underwear: "optional" },
  },
  food: {
    name: (y) => `Food & Essentials Drive ${y}`, heroHeadline: "Help us put food on every table.", welcome: "Thank you for helping families eat well and stay stocked!",
    motif: "gift", tradition: "none", childWord: "Family", sponsorWord: "Sponsor", programWord: "Pantry Drive", ctaWord: "Sponsor a Family", minGifts: "10",
    page: {
      eventLine2: "Food & Essentials Drive",
      intro: ["Rising prices mean more families are skipping meals. This drive pairs neighbors with families who need groceries and household basics.", "Choose a family, shop their list or give toward our pantry fund."],
      info: "Sponsor {a_child_lc} by shopping their list (a minimum of {min} items) and bringing the groceries and basics to the drop-off point.",
      waysTitle: "Ways to Help", ways: ways("Fill a family’s pantry: a minimum of {min} items from their list.", "Give any amount to stock our pantry.", "Donate Food|Drop off non-perishable food, diapers, hygiene and cleaning supplies.", "Give your time packing and delivering boxes."),
      treeTitle: "Our {child} Pantry", treeSubtitle: "Choose a family to feed.",
      steps: [{ title: "Choose {a_child_lc}", note: "" }, { title: "Shop their list", note: "{min} items minimum" }, { title: "Return groceries", note: "{due}" }, { title: "Pantry day", note: "{event}" }],
      giftMessages: msgs("Every family here needs a full table. Choose {a_child_lc} and help them eat well this month.", "A bag of groceries is a bag of dignity and relief.", "These families live down the street. Click an ornament to see what their pantry needs."),
    },
    intake: { address: "optional", householdSize: "required", allergies: "required", pickup: "optional", favColor: "off", socks: "off", underwear: "off", pajamas: "off", hatGlove: "off" },
  },
  custom: {
    name: (y) => `Giving Campaign ${y}`, heroHeadline: "Help us make a difference.", welcome: "Thank you for giving to our community!",
    motif: "gift", tradition: "none", childWord: "Child", sponsorWord: "Sponsor", programWord: "Giving Campaign", ctaWord: "Sponsor a Child", minGifts: "3",
    page: {
      eventLine2: "Community Giving Campaign",
      intro: ["Tell your community why this campaign matters. Edit this paragraph under Settings, The Tree page.", "Choose someone to sponsor, make a donation or give your time."],
      info: "Sponsor {a_child_lc} by shopping their list (a minimum of {min} items) and bringing everything back unwrapped.",
      waysTitle: "Ways to Help", ways: ways("Provide what they need: a minimum of {min} items from their list.", "Give any amount to support our campaign.", "Donate Items|Drop off new, unwrapped items at the drop-off point.", "Give your time and help us make it happen."),
      treeTitle: "Our {child} Board", treeSubtitle: "Choose an ornament to get started.",
      steps: [{ title: "Choose {a_child_lc}", note: "" }, { title: "Shop their list", note: "{min} items minimum" }, { title: "Return everything unwrapped", note: "{due}" }, { title: "Event day", note: "{event}" }],
      giftMessages: msgs("Every ornament here is a real person in our community. Choose {a_child_lc} and make their day.", "Small gifts become big memories.", "These are our neighbors. Click an ornament to see how you can help."),
    },
    intake: {},
  },
};

/** Copy a type's suggested wording over the campaign. Keeps dates, organization, drop-off, sponsor settings, artwork and custom questions. */
export function applyPreset(c: CampaignConfig, type: string): CampaignConfig {
  const p = PRESETS[type];
  if (!p) return c;
  const t = TRADITIONS.find((x) => x.id === p.tradition);
  return {
    ...c, type, name: p.name(c.year), heroHeadline: p.heroHeadline, welcome: p.welcome, motif: p.motif, tradition: p.tradition,
    greeting: t?.greeting ?? c.greeting, childWord: p.childWord, sponsorWord: p.sponsorWord, programWord: p.programWord, ctaWord: p.ctaWord,
    gifts: { ...c.gifts, minGifts: p.minGifts },
    page: { ...DEFAULT_PAGE, ...p.page, show: c.page.show },
    intake: { ...c.intake, fields: { ...c.intake.fields, ...p.intake } },
  };
}
