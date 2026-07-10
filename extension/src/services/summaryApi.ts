export async function summarize(
  transcript: string,
  mode: "short" | "detailed",
): Promise<string> {
  const response = await fetch("http://localhost:3000/summarize", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transcript,
      mode,
    }),
  });

  if (!response.ok) {
    throw new Error("Summary request failed");
  }

  const json = await response.json();

  return json.summary;
}