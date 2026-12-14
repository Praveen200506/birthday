// Compatibility export. Access control is now enforced by the server and proxy.
export default function GlobalLockWrapper({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
