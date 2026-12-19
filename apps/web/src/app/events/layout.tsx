import { ServerStateProvider } from "@/app/providers/server-state-provider";

/**
 * The fixed user the API assumes with AUTH_MODE=local_bypass. Replace it with
 * the signed-in user's ID when the Cognito guard lands.
 */
const LOCAL_OWNER_ID = "local-dev";

export default function EventsLayout({ children }: LayoutProps<"/events">) {
  return (
    <ServerStateProvider ownerId={LOCAL_OWNER_ID}>
      {children}
    </ServerStateProvider>
  );
}
