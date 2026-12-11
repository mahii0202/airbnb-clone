import { Nunito_Sans } from "next/font/google";

// The one place the app font is chosen. Airbnb's own font is proprietary, so a close
// open-source face is used instead.
export const appFont = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-app",
  display: "swap",
});
