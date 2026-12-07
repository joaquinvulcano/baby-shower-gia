import type { Metadata } from "next";
import { eventConfig } from "@/config/event";
import { AnonymousGiftRegistry } from "@/components/AnonymousGiftRegistry";

export const metadata: Metadata = {
  title: `Lista de regalos sugeridos · Baby Shower de ${eventConfig.babyName}`,
  description: `Ideas de regalos sugeridos para el Baby Shower de ${eventConfig.babyName}.`,
};

export default function RegalosPage() {
  return (
    <AnonymousGiftRegistry
      babyName={eventConfig.babyName}
      parents={eventConfig.parents}
      subtitle={eventConfig.gifts.subtitle}
      alias={eventConfig.gifts.alias}
      aliasHolder={eventConfig.gifts.aliasHolder}
    />
  );
}
