import { createServer } from "node:http";

// AppleやGoogleの代わりに通知を受け取る。GET では、届いた通知の一覧を返す
const received = [];
createServer(async (request, response) => {
  if (request.method === "GET") return response.end(JSON.stringify(received));
  const endpoint = new URL(request.url, "http://localhost").searchParams.get("endpoint");
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const { authorization, ttl, "content-encoding": encoding } = request.headers;
  received.push({
    endpoint,
    authorization,
    ttl,
    encoding,
    body: Buffer.concat(chunks).toString("base64"),
  });
  // 使えなくなった送り先
  response.writeHead(endpoint.includes("gone") ? 410 : 201).end();
}).listen(3102);
