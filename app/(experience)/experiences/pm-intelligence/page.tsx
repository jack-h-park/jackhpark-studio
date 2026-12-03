import type { Metadata } from "next";

import { Experience } from "@/components/pm-intelligence-world/Experience";
import { worldContent } from "@/content/pm-intelligence-world/content";
import { host } from "@/lib/config";
import { publicTabTitle } from "@/lib/tab-title";

const pageTitle = "PM Intelligence System — Interactive introduction";
export const metadata: Metadata = {
  title: publicTabTitle(pageTitle),
  description: worldContent.purpose,
  robots: { index: false, follow: false },
  alternates: { canonical: `${host}/experiences/pm-intelligence` },
  openGraph: { title: pageTitle, description: worldContent.purpose },
};

export default function PmIntelligencePage() {
  return <Experience content={worldContent} />;
}
