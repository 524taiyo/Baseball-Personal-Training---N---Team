import { createServer } from "node:http";

// 課題の文章にタグ名が入っていれば、そのタグを選ぶ。GET では、届いた文章の一覧を返す
const received = [];
createServer(async (request, response) => {
  if (request.method === "GET") return response.end(JSON.stringify(received));
  let body = "";
  for await (const chunk of request) body += chunk;
  if (request.url.includes("whisper")) {
    const { audio } = JSON.parse(body);
    const wav = Buffer.from(audio, "base64");
    received.push(`音声${wav.toString("latin1", 0, 4)}${Math.round((wav.length - 44) / 32000)}秒`);
    return response.end(JSON.stringify({ result: { text: " 話した課題 " }, success: true }));
  }
  const [system, user] = JSON.parse(body).messages.map(({ content }) => content);
  received.push(user);
  if (user.includes("故障")) return response.writeHead(500).end();
  if (system.includes("英語に訳す")) {
    const { name, steps } = JSON.parse(user);
    const answer = JSON.stringify({
      name: `Draft ${name.match(/[0-9a-f]{6}/)?.[0] ?? ""}`,
      purpose: "Keep the back leg steady",
      steps: steps.map((_, index) => `Step number ${index + 1}`),
    });
    return response.end(
      JSON.stringify({ choices: [{ message: { content: `\`\`\`json\n${answer}\n\`\`\`` } }] }),
    );
  }
  const numbers = [...system.matchAll(/^(\d+)\. (.+)$/gm)]
    .filter(([, , name]) => user.includes(name))
    .map(([, number]) => number);
  // 存在しない番号が混ざっても、画面に出ないことを確かめる
  const answer = `{"tags":[${[...numbers, 999].join(",")}]}`;
  response.setHeader("Content-Type", "application/json");
  response.end(JSON.stringify({ choices: [{ message: { content: answer } }] }));
}).listen(3101);
