export type Player = {
  id: string;
  name: string;
  grade: string;
  positions: string[];
  issues: string[];
};

export type MenuCategory = "technical" | "physical";

export type TrainingMenu = {
  id: string;
  name: string;
  category: MenuCategory;
  purpose: string;
  instructions: string[];
};

export type Assignment = {
  id: string;
  playerId: string;
  /** YYYY-MM-DD（日本時間） */
  startDate: string;
  /** YYYY-MM-DD（日本時間）。この日も配信期間に含む */
  endDate: string;
  comment: string;
  items: { id: string; menuId: string }[];
  createdAt: string;
  canceledAt?: string;
};

export type AssignmentDraft = {
  playerId: string;
  menuIds: string[];
  startDate: string;
  weeks: 1 | 2;
  comment: string;
};
