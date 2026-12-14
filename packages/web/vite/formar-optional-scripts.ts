import { JSDOM } from "jsdom";
import type { Plugin } from "vite";

/** Keep managed analytics configured, but never make an unapproved script fetchable from the page. */
export default function formarOptionalScripts(): Plugin {
  return {
    name: "formaronline-optional-scripts",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const dom = new JSDOM(html);
        for (const script of dom.window.document.querySelectorAll<HTMLScriptElement>('script[src="/runable.js"]')) {
          script.dataset.optionalSrc = script.getAttribute("src") ?? "";
          script.removeAttribute("src");
          script.type = "application/json";
        }
        return dom.serialize();
      },
    },
  };
}
