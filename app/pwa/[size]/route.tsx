import { renderIcon } from "@/lib/pwa-icon";

export function generateStaticParams() {
  return [{ size: "192" }, { size: "512" }, { size: "maskable" }];
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ size: string }> }
) {
  const { size } = await ctx.params;

  if (size === "maskable") return renderIcon(512, { maskable: true });
  if (size === "192") return renderIcon(192);
  if (size === "512") return renderIcon(512);

  return new Response("Not found", { status: 404 });
}