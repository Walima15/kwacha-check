import { NextResponse } from "next/server";
import { commerceCatalog } from "@/lib/agent-commerce";

export const dynamic = "force-static";

/** Public facts the agent network and other agent sites may read. No secrets. */
export async function GET() {
  return NextResponse.json(commerceCatalog(), {
    headers: {
      "Cache-Control": "public, max-age=60",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
