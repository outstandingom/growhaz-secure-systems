import { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
}

/**
 * Lightweight page wrapper. Navbar, Footer, and NeuralBackground are mounted
 * persistently in App.tsx so route switches never flicker or unmount the shell.
 */
export function Layout({ children }: LayoutProps) {
  return <div className="w-full">{children}</div>;
}
