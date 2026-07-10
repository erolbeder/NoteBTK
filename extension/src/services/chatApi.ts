export async function askQuestion(
  transcript: string,
  question: string,
) {
  const response = await fetch("http://localhost:3000/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      transcript,
      question,
    }),
  });

  const json = await response.json();

  return json.answer;
}