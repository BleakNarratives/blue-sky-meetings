import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";
import { auth } from "./auth";
import { buildDeadEndsMarkdown } from "./deadEndsMarkdown";

const http = httpRouter();

auth.addHttpRoutes(http);

/**
 * Dead Ends as a plain file any agent can fetch:
 *   GET /deadends                  all projects
 *   GET /deadends?project=my-repo  one project
 */
http.route({
  path: "/deadends",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url);
    const project = url.searchParams.get("project") || undefined;
    const entries = await ctx.runQuery(
      api.deadEnds.list,
      project ? { project } : {},
    );
    return new Response(
      buildDeadEndsMarkdown(project ?? "all projects", entries),
      {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store",
        },
      },
    );
  }),
});

export default http;
