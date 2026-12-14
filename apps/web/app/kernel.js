// A private MessagePort is the only path from the sandbox back to this page.
export async function kernel(onResult, onFailure, signal) {
  const get = async (name) => {
    const res = await fetch(
      (process.env.NEXT_PUBLIC_PAGES === "yes" ? "./" : "/") + name,
      { credentials: "omit", signal },
    );
    if (!res.ok) throw Error(name);
    return res;
  };
  const names = await (await get("python-runtime/assets.json")).json();
  const files = Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        await (await get("python-runtime/" + name)).arrayBuffer(),
      ]),
    ),
  );
  const script = await (await get("notebook-worker.js")).text();
  signal.throwIfAborted();
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.sandbox = "allow-scripts";
  frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src 'none'">
 <script>
 addEventListener('message',e=>{
  const port=e.ports[0]
  const worker=new Worker(URL.createObjectURL(new Blob([e.data.script],{type:'text/javascript'})))
  worker.onmessage=m=>port.postMessage(m.data)
  worker.onerror=m=>port.postMessage({error:m.message||'Worker error'})
  port.onmessage=m=>worker.postMessage(m.data)
  worker.postMessage({files:e.data.files},Object.values(e.data.files))
 },{once:true})
 </script>`;
  const channel = new MessageChannel();
  signal.addEventListener(
    "abort",
    () => {
      channel.port1.close();
      frame.remove();
    },
    { once: true },
  );
  return new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(new Error("Cancelled")), {
      once: true,
    });
    let ready = false;
    channel.port1.onmessage = ({ data }) => {
      if (ready) onResult(data);
      else if (data.ready) {
        ready = true;
        resolve((payload) => channel.port1.postMessage(payload));
      } else {
        onFailure(data.error);
        reject(new Error(String(data.error)));
      }
    };
    frame.onload = () =>
      frame.contentWindow.postMessage({ script, files }, "*", [
        channel.port2,
        ...Object.values(files),
      ]);
    document.body.append(frame);
  });
}
