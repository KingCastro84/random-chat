export const dynamic = "force-dynamic";

export async function GET() {
  const client =
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "ca-pub-0000000000000000";
  const publisherId = client.replace(/^ca-/, "");

  const body = `# Google AdSense ads.txt verification file for random
google.com, ${publisherId}, DIRECT, f08c47fec0942fa0
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

