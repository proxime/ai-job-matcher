import { pathToFileURL } from "node:url";

const { handler } = await import(pathToFileURL(process.argv[2]).href);

const response = await handler(
  {
    version: "2.0",
    routeKey: "GET /{proxy+}",
    rawPath: "/profile",
    rawQueryString: "",
    headers: { host: "api.test" },
    requestContext: {
      http: { method: "GET", path: "/profile", protocol: "HTTP/1.1" },
      requestId: "bundle-test",
      domainName: "api.test",
    },
    isBase64Encoded: false,
  },
  {},
);

console.log(JSON.stringify(response));
