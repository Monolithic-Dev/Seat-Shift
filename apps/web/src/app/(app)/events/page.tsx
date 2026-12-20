import { redirect } from "next/navigation";

/** The dashboard lists the events now. Old links still work. */
export default function EventsPage() {
  redirect("/dashboard");
}
