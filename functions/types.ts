export interface CfRequestProperties {
  country?: string;
}

export interface PagesEnv {
  ASSETS: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
}

export interface PagesContext<Env = PagesEnv> {
  request: Request & { cf?: CfRequestProperties };
  env: Env;
  params: Record<string, string | string[]>;
  waitUntil: (promise: Promise<unknown>) => void;
  next: (input?: Request | string, init?: RequestInit) => Promise<Response>;
}

export interface HtmlRewriterElement {
  setInnerContent: (content: string, options?: { html?: boolean }) => HtmlRewriterElement;
  setAttribute: (name: string, value: string) => HtmlRewriterElement;
  append: (content: string, options?: { html?: boolean }) => HtmlRewriterElement;
}

export interface HtmlRewriterHandler {
  element?: (element: HtmlRewriterElement) => void;
}

export interface HtmlRewriterInstance {
  on: (selector: string, handlers: HtmlRewriterHandler) => HtmlRewriterInstance;
  transform: (response: Response) => Response;
}

declare const HTMLRewriter: new () => HtmlRewriterInstance;

export function createHtmlRewriter(): HtmlRewriterInstance {
  return new HTMLRewriter();
}
