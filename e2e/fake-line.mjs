import { createServer } from "node:http";

// LINEの代わりに、送信を受け取る。GET / では、届いた内容の一覧を返す
const received = [];
createServer(async (request, response) => {
  response.setHeader("Content-Type", "application/json");
  if (request.url === "/") return response.end(JSON.stringify(received));
  let body = "";
  for await (const chunk of request) body += chunk;
  if (request.url === "/oauth2/v3/token") {
    const form = new URLSearchParams(body);
    if (form.get("client_id") !== "100" || form.get("client_secret") !== "line-secret") {
      return response.writeHead(400).end("{}");
    }
    return response.end(JSON.stringify({ access_token: "short", expires_in: 900 }));
  }
  if (request.headers.authorization !== "Bearer short") return response.writeHead(401).end("{}");
  if (request.url === "/v2/bot/info") return response.end(JSON.stringify({ basicId: "@test" }));
  received.push({ path: request.url, ...JSON.parse(body) });
  response.end("{}");
}).listen(3103);
