// Exit 1 lets npm start Vite. Never reuse an unrelated localhost service.
const url = "http://localhost:5173/";
const response = await fetch(url, {
  redirect: "error",
  signal: AbortSignal.timeout(1500),
}).catch(() => null);
const html = response?.ok ? await response.text() : "";
if (html.includes("<title>AFTERLIGHT ") && html.includes('src="/@vite/client"')) {
  console.log(`AFTERLIGHT вже запущено. Відкрийте ${url}`);
} else {
  process.exitCode = 1;
}
