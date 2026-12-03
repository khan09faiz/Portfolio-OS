import { Fraunces, Inter, JetBrains_Mono, Poppins } from "next/font/google";

// Portfolio fonts. Not preloaded: the browser only fetches the one a page uses.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", preload: false });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", preload: false });
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  preload: false,
});
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", preload: false });

export const portfolioFontVariables = [inter, jetbrains, poppins, fraunces]
  .map((f) => f.variable)
  .join(" ");
