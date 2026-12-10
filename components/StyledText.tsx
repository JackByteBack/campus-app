// Legacy scaffold component intentionally unused by Campus App.
import type { ReactNode } from 'react';

export type StyledTextProps = { children?: ReactNode };

export default function StyledText({ children }: StyledTextProps) {
  return <>{children}</>;
}
