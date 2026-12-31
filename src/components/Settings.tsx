import { LogOut, Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type Theme } from "../device";
import { InstallButton } from "./Install";

const MODES: [Theme, string, typeof Sun][] = [["light", "Light", Sun], ["dark", "Dark", Moon], ["auto", "Auto", Monitor]];
export function Settings({ user, onSignOut }: { user: string; onSignOut(): void }) {
  const { choice, set } = useTheme();
  return (
    <div className="detail settings">
      <h2>Settings</h2>
      <h3>Appearance</h3>
      <div className="modes" role="group" aria-label="Appearance">{MODES.map(([id, name, Icon]) => <button key={id} aria-pressed={choice === id} onClick={() => set(id)}><Icon size={22} aria-hidden />{name}</button>)}</div>
      <p className="muted small">Auto follows your phone or computer.</p>
      <p className="m-user"><b aria-hidden>{user[0].toUpperCase()}</b>Signed in as {user}</p>
      <div className="setting-list"><InstallButton /><button onClick={onSignOut}><LogOut size={17} /><span>Sign out</span></button></div>
    </div>
  );
}
