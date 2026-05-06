import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import pgp from "pg-promise";
import { z } from "zod";
import express from "express";

const server = new McpServer({
    name: "SQL MCP",
    version: "1.0.0"
});

const connection = pgp()("postgres://postgres:123456@localhost:5432/app");

server.tool("execute_query", "Execute query", {
    query: z.string().describe("SQL to be executed")
}, async ({ query }) => {
 console.log(query, new Date());
 const output = await connection.query(query);
 return {
    content: [
        {
            type: "text",
            text: `Result: ${JSON.stringify(output, undefined, "  ")}`
        }
    ]
 }
});

const app = express();
app.use(express.json());

app.post("/mcp", async (req, res) => {
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on("close", () => transport.close());
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
});

app.listen(3000);
