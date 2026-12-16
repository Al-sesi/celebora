import QRCode from "qrcode";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const data = (url.searchParams.get("data") ?? "").trim().slice(0, 700);
  if (!data) return new Response(JSON.stringify({ error: "Missing data" }), { status: 400, headers: { "Content-Type": "application/json" } });

  const sizeRaw = Number(url.searchParams.get("size"));
  const size = Number.isFinite(sizeRaw) ? Math.min(1024, Math.max(96, Math.round(sizeRaw))) : 320;
  const format = url.searchParams.get("format") === "svg" ? "svg" : "png";
  const download = url.searchParams.get("download") === "1" || url.searchParams.get("download") === "true";
  const rawName = (url.searchParams.get("name") ?? "celebora-qr").replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 50) || "celebora-qr";

  const baseOptions = {
    margin: 2,
    width: size,
    errorCorrectionLevel: "M" as const,
    color: { dark: "#17140f", light: "#ffffff" },
  };
  const headers: Record<string, string> = { "Cache-Control": "public, max-age=86400, s-maxage=86400" };

  try {
    if (format === "svg") {
      const svg = await QRCode.toString(data, { ...baseOptions, type: "svg" });
      headers["Content-Type"] = "image/svg+xml; charset=utf-8";
      if (download) headers["Content-Disposition"] = `attachment; filename="${rawName}.svg"`;
      return new Response(svg, { headers });
    }
    const png = await QRCode.toBuffer(data, { ...baseOptions, type: "png" });
    headers["Content-Type"] = "image/png";
    if (download) headers["Content-Disposition"] = `attachment; filename="${rawName}.png"`;
    return new Response(new Uint8Array(png), { headers });
  } catch {
    return new Response(JSON.stringify({ error: "Could not create a QR code for this link." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
