import { createContext, useContext, type ReactNode } from "react";
import { C, type TemaWarna } from "../theme";

const ThemeContext = createContext<TemaWarna>(C);

export function ThemeProvider({
  colors,
  children,
}: {
  colors: TemaWarna;
  children: ReactNode;
}) {
  return (
    <ThemeContext.Provider value={colors}>{children}</ThemeContext.Provider>
  );
}

export function useTemaWarna() {
  return useContext(ThemeContext);
}
