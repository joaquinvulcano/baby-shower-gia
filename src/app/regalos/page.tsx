import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { eventConfig } from "@/config/event";
import { fetchGiftRegistry } from "@/lib/gifts";
import { toggleGiftAction } from "@/app/actions/gifts";
import { AnonymousGiftRegistry } from "@/components/AnonymousGiftRegistry";

export const metadata: Metadata = {
  title: `Ideas de regalos para ${eventConfig.babyName} · ${eventConfig.parents}`,
  description: `Lista de regalos orientativa y 100% anónima para el Baby Shower de ${eventConfig.babyName}.`,
};

async function GiftRegistryLoader() {
  await connection();
  const registry = await fetchGiftRegistry();

  return (
    <AnonymousGiftRegistry
      babyName={eventConfig.babyName}
      parents={eventConfig.parents}
      subtitle={eventConfig.gifts.subtitle}
      alias={eventConfig.gifts.alias}
      aliasHolder={eventConfig.gifts.aliasHolder}
      initialItems={registry.items}
      mode={registry.mode}
      onToggleGift={toggleGiftAction}
    />
  );
}

function GiftRegistryFallback() {
  return (
    <main className="relative flex-1 px-4 py-14 text-center sm:px-6">
      <div className="mx-auto max-w-2xl rounded-3xl border border-subtle bg-surface p-12">
        <p className="font-serif text-2xl italic text-ink-muted">
          Cargando la lista de ideas para {eventConfig.babyName}...
        </p>
      </div>
    </main>
  );
}

export default function RegalosPage() {
  return (
    <Suspense fallback={<GiftRegistryFallback />}>
      <GiftRegistryLoader />
    </Suspense>
  );
}
