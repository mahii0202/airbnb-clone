import { redirect } from "next/navigation";

// New listings are created with the step-by-step setup.
export default function NewListingPage() {
  redirect("/become-a-host");
}
