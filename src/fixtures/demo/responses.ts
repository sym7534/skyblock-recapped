/**
 * Synthetic /v2/player, /v2/skyblock/museum, /v2/skyblock/garden and
 * /v2/skyblock/bingo responses for the demo player, in the live API's shapes.
 */
import { COOP_UUID, DEMO_UUID, MANGO_ID } from "./profiles";

const utc = (iso: string) => Date.parse(`${iso}Z`);

/** Museum entries carry the donated item(s) as gzipped NBT; an empty placeholder stands in. */
const NBT = { type: 0, data: "" };

export const demoPlayerResponse = {
  success: true,
  player: {
    uuid: DEMO_UUID,
    displayname: "RecappedDemo",
    firstLogin: utc("2019-07-02T15:20:00"),
    lastLogin: utc("2026-12-06T16:58:00"),
    newPackageRank: "MVP_PLUS",
    rankPlusColor: "RED",
    monthlyPackageRank: "NONE",
    achievements: { skyblock_harvester: 60, skyblock_excavator: 60 },
  },
};

export const demoMuseumResponse = {
  success: true,
  members: {
    [DEMO_UUID]: {
      value: 38_400_000_000,
      appraisal: true,
      items: {
        HYPERION: { donated_time: utc("2026-06-08T17:45:00"), items: NBT },
        TERMINATOR: { donated_time: utc("2026-09-19T03:12:00"), items: NBT },
        DARK_CLAYMORE: { donated_time: utc("2026-11-02T22:40:00"), items: NBT },
        JUJU_SHORTBOW: { donated_time: utc("2026-02-21T10:05:00"), items: NBT },
        GIANTS_SWORD: { donated_time: utc("2026-04-30T19:00:00"), items: NBT },
        SHADOW_FURY: { donated_time: utc("2026-08-14T08:30:00"), items: NBT },
        KISMET_FEATHER: { donated_time: utc("2026-01-03T13:00:00"), items: NBT },
        MIDAS_SWORD: { donated_time: utc("2025-11-12T09:00:00"), items: NBT },
        ASPECT_OF_THE_DRAGON: { donated_time: utc("2023-02-01T09:00:00"), items: NBT },
        LIVID_DAGGER: { donated_time: utc("2024-05-06T09:00:00"), items: NBT },
        SUPERIOR_DRAGON_ARMOR: { donated_time: utc("2022-08-08T09:00:00"), featured_slot: "armor", items: NBT },
        DAEDALUS_AXE: { donated_time: utc("2025-01-20T09:00:00"), borrowing: true, items: NBT },
      },
      special: [
        { donated_time: utc("2026-07-04T12:00:00"), items: NBT },
        { donated_time: utc("2024-12-25T12:00:00"), items: NBT },
      ],
    },
    [COOP_UUID]: { value: 900_000_000, appraisal: false, items: {}, special: [] },
  },
};

export const demoGardenResponse = {
  success: true,
  garden: {
    uuid: MANGO_ID,
    unlocked_plots_ids: [
      "beginner_1", "beginner_2", "beginner_3", "beginner_4",
      "intermediate_1", "intermediate_2", "intermediate_3", "intermediate_4",
      "advanced_1", "advanced_2", "advanced_3", "advanced_4", "advanced_5", "advanced_6", "advanced_7", "advanced_8",
      "expert_1", "expert_2", "expert_3", "expert_4", "expert_5", "expert_6", "expert_7", "expert_8",
    ],
    commission_data: {
      visits: { jacob: 120, rhys: 88, maeve: 41 },
      completed: { jacob: 118, rhys: 85, maeve: 40 },
      total_completed: 6_208,
      unique_npcs_served: 131,
    },
    resources_collected: {
      WHEAT: 2_902_400_000,
      SUGAR_CANE: 2_611_800_000,
      NETHER_STALK: 3_577_300_000,
      CARROT_ITEM: 1_301_000_000,
      MELON: 1_880_000_000,
      POTATO_ITEM: 990_000_000,
    },
    composter_data: { upgrades: { speed: 25, multi_drop: 25 } },
    garden_experience: 72_400,
    selected_barn_skin: "cabin",
    crop_upgrade_levels: { WHEAT: 9, NETHER_STALK: 9 },
    unlocked_barn_skins: ["default_1", "cabin"],
    garden_upgrades: {},
  },
};

/** Event key k is the month k months after December 2021 (key 60 = December 2026). */
export const demoBingoResponse = {
  success: true,
  events: [
    { key: 12, points: 64, completed_goals: ["collect_wheat", "kill_zombie"] },
    { key: 38, points: 88, completed_goals: ["collect_wheat", "kill_zombie", "fish_squid"] },
    { key: 44, points: 102, completed_goals: ["a", "b", "c", "d", "e", "f"] },
    { key: 49, points: 71, completed_goals: Array.from({ length: 17 }, (_, i) => `goal_${i + 1}`) },
    { key: 53, points: 96, completed_goals: Array.from({ length: 21 }, (_, i) => `goal_${i + 1}`) },
    { key: 56, points: 121, completed_goals: Array.from({ length: 25 }, (_, i) => `goal_${i + 1}`) },
    { key: 58, points: 84, completed_goals: Array.from({ length: 19 }, (_, i) => `goal_${i + 1}`) },
    { key: 60, points: 40, completed_goals: Array.from({ length: 15 }, (_, i) => `goal_${i + 1}`) },
  ],
};
