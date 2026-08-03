import { redirect } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Hero } from "@/components/landing/Hero";
import { Mascot } from "@/components/mascot/Mascot";
import { getMe } from "@/lib/api";

export default async function HomePage() {
  const me = await getMe();
  if (me) redirect("/dashboard");

  return (
    <>
      <Header />
      <Hero />
      <Mascot />
    </>
  );
}
