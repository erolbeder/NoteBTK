import { Brain } from "lucide-react";

export function Header() {
  return (
    <header className="header">
      <div className="header-left">
        <div className="logo">
          <Brain size={22} />
        </div>

        <div>
          <h1 className="title">NoteBTK</h1>
          <p className="subtitle">
            Yapay zekâ destekli ders asistanı
          </p>
        </div>
      </div>
    </header>
  );
}