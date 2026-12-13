import { useEffect, useState } from "react";
export function useTheme() {
  const [dark, setDark] = useState(
    () => localStorage.getItem("tl-theme") !== "light",
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("tl-theme", dark ? "dark" : "light");
  }, [dark]);
  return { dark, setDark };
}
