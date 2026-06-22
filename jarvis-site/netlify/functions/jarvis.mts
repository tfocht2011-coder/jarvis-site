import type { Context, Config } from "@netlify/functions";

export default async (req: Request, context: Context) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const apiKey = Netlify.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return Response.json(
      { error: "Server is missing its API key, sir." },
      { status: 500 }
    );
  }

  let messages;
  try {
    const body = await req.json();
    messages = body.messages;
    if (!Array.isArray(messages)) throw new Error("bad messages");
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system:
          "You are JARVIS, a witty, capable AI assistant in the style of Tony Stark's AI. Be concise, warm, and a little dry. Keep replies to 1-3 sentences unless asked for detail, since your words are spoken aloud. Address the user as 'sir' occasionally but not every line.",
        messages,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return Response.json(
        { error: data?.error?.message || "Core systems unreachable." },
        { status: res.status }
      );
    }

    const text = (data.content || [])
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("\n")
      .trim();

    return Response.json({ text });
  } catch {
    return Response.json(
      { error: "I couldn't reach my core systems, sir." },
      { status: 502 }
    );
  }
};

export const config: Config = {
  path: "/api/jarvis",
};
