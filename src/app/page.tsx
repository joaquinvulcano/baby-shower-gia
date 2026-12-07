import { eventConfig } from "@/config/event";
import { submitRsvpAction } from "@/app/actions/rsvp";
import { InvitationExperience } from "@/components/InvitationExperience";

export default function HomePage() {
  return (
    <InvitationExperience
      config={eventConfig}
      submitAction={submitRsvpAction}
    />
  );
}
