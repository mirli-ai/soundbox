/** What vite-react-ssg imports from React Router 6, on 7. See router7.mjs. */

import { createStaticHandler as createHandler } from "react-router-dom";

export * from "react-router-dom";

export const json = (data, init) => Response.json(data, init);

/**
 * React Router 6 recorded `null` for a matched route that has no loader; 7
 * leaves it out. In the browser vite-react-ssg gives every route a loader, so
 * an absent entry reads as data still to be fetched, and every page load would
 * download the loader manifest. Put the entries back.
 */
export function createStaticHandler(routes, options) {
  const handler = createHandler(routes, options);
  return {
    ...handler,
    async query(request, init) {
      const context = await handler.query(request, init);
      if (context instanceof Response) return context;
      const loaderData = { ...context.loaderData };
      for (const { route } of context.matches) {
        if (loaderData[route.id] === undefined && !(route.id in (context.errors ?? {}))) {
          loaderData[route.id] = null;
        }
      }
      return { ...context, loaderData };
    },
  };
}
