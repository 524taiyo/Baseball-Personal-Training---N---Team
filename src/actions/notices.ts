"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markNoticesRead(ids: string[]): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("mark_notices_read", { p_ids: ids });
  revalidatePath("/", "layout");
}
