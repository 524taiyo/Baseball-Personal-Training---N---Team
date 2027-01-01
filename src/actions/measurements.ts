"use server";

import { revalidatePath } from "next/cache";
import { parseMeasurement, type MeasureErrors } from "@/lib/measurements";
import { createClient } from "@/lib/supabase/server";

export type MeasureState = { errors?: MeasureErrors; message?: string; savedAt?: number };

/** 担当コーチか保護者だけが記録できることは、DBが判定する */
export async function recordMeasurement(
  playerId: string,
  _: MeasureState,
  form: FormData,
): Promise<MeasureState> {
  const { values, errors } = parseMeasurement(form);
  if (!values) return { errors };
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_measurement", {
    p_player_id: playerId,
    p_speed: values.current_speed_kmh,
    p_weight: values.weight_kg,
  });
  if (error) return { message: "保存できませんでした。時間をおいて、もう一度お試しください。" };
  revalidatePath("/", "layout");
  return { savedAt: Date.now() };
}

export async function deleteMeasurement(playerId: string, date: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("player_measurements")
    .delete()
    .eq("player_id", playerId)
    .eq("measured_on", date)
    .select("measured_on");
  revalidatePath("/", "layout");
  return !error && data.length > 0;
}
