"use server";

import { revalidatePath } from "next/cache";
import { toggleAnonymousGiftClaim, type ToggleGiftOutcome } from "@/lib/gifts";

export async function toggleGiftAction(
  giftId: string,
  claimed: boolean
): Promise<ToggleGiftOutcome> {
  const result = await toggleAnonymousGiftClaim(giftId, claimed);
  if (result.ok) {
    revalidatePath("/regalos");
  }
  return result;
}
