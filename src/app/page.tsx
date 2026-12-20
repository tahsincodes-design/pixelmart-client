import type { Metadata } from "next";
import { Homepage } from "@/components/home/homepage";

export const metadata: Metadata = {
  title: "Digital products from independent creators",
  description:
    "Discover digital products made by independent creators on PixelMart.",
};

export default function Home() {
  return <Homepage />;
}
