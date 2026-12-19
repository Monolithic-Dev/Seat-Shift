/** Runs before first paint, so the page never flashes the wrong theme. */
const SCRIPT = `(function(){var t;try{t=localStorage.getItem("seatshift-theme")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
