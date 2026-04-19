import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { code } = await req.json();

  if (!code || typeof code !== "string") {
    return NextResponse.json({ error: "No code provided" }, { status: 400 });
  }

  // Wrap in fn main() if the user code doesn't define one
  const wrappedCode = code.includes("fn main")
    ? code
    : `fn main() {\n${code}\n}`;

  try {
    const res = await fetch("https://play.rust-lang.org/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channel: "stable",
        mode: "debug",
        edition: "2021",
        crateType: "bin",
        tests: false,
        code: wrappedCode,
        backtrace: false,
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Playground returned an error" },
        { status: 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json({
      success: data.success,
      stdout: data.stdout || "",
      stderr: data.stderr || "",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to reach Rust Playground" },
      { status: 502 }
    );
  }
}
