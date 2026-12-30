import { Suspense } from "react";
import { Providers } from "@/components/Providers";
import { KwachaApp } from "@/components/KwachaApp";

export default function Home() {
  return (
    <Providers>
      <Suspense fallback={null}>
        <KwachaApp />
      </Suspense>
    </Providers>
  );
}
